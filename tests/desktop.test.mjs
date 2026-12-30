import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { payload } from "../plugins/vantix-hub/hooks/event.mjs";

async function desktop(t) {
  const home = mkdtempSync(join(tmpdir(), "hub-native-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(join(home, "state_5.sqlite"));
  db.exec("CREATE TABLE threads(id TEXT PRIMARY KEY, source TEXT, archived INTEGER, title TEXT)");
  const save = id => db.prepare("INSERT INTO threads VALUES (?, 'vscode', 0, 'Never send this prompt')").run(id);
  t.after(() => db.close());
  const index = join(home, "session_index.jsonl");
  const title = (id, thread_name) => appendFileSync(index, JSON.stringify({ id, thread_name }) + "\n");
  const emit = (session_id, hook_event_name, fields = {}, options = {}) =>
    payload("Codex", { session_id, hook_event_name, prompt: "Never send this prompt", ...fields },
      { home, enabled: true, shareTitles: true, originator: "Codex Desktop", ...options });
  return { home, save, title, emit, db };
}

test("two Desktop turns, two transient helpers, one chat titled at first Stop", async t => {
  const { save, title, emit } = await desktop(t);
  const rows = new Map();
  function accept(event) {
    if (!event) return;
    assert.equal(event.source, "Desktop");
    assert.ok(!JSON.stringify(event).includes("Never send this prompt"));
    const row = rows.get(event.sessionId) ?? {};
    if (event.title) row.title = event.title;
    if (event.event === "prompt") row.status = "working";
    if (event.event === "stop") row.status = "idle";
    rows.set(event.sessionId, row);
  }
  const chat = "saved-chat";
  accept(await emit(chat, "SessionStart"));
  save(chat);
  accept(await emit(chat, "UserPromptSubmit"));
  assert.equal(rows.get(chat)?.status, "working");
  assert.equal(rows.get(chat)?.title, undefined);
  // The index publication races the first Stop, with no second prompt yet.
  const stop = emit(chat, "Stop");
  const timer = setTimeout(() => title(chat, "Respond to greeting"), 60);
  t.after(() => clearTimeout(timer));
  accept(await stop);
  assert.deepEqual(rows.get(chat), { status: "idle", title: "Respond to greeting" });
  for (const helper of ["helper-one", "helper-two"]) {
    for (const event of ["SessionStart", "UserPromptSubmit", "PostToolUse", "Stop"]) {
      const args = await emit(helper, event, { thread_name: "Background job" });
      assert.equal(args, undefined, event);
    }
    if (helper === "helper-one") {
      accept(await emit(chat, "UserPromptSubmit"));
      accept(await emit(chat, "PostToolUse"));
      accept(await emit(chat, "Stop"));
    }
  }
  assert.equal(rows.size, 1);
  assert.deepEqual(rows.get(chat), { status: "idle", title: "Respond to greeting" });
});

test("Desktop excludes unsaved sessions even with a title, preserves separate chats with identical names", async t => {
  const { save, title, emit } = await desktop(t);
  assert.equal(await emit("transient", "SessionStart", { conversation_title: "Valid looking label" }), undefined);
  assert.equal(await emit("absent", "UserPromptSubmit", {}, { shareTitles: false }), undefined);
  for (const id of ["a", "b"]) {
    save(id);
    title(id, "Same title");
    const entry = await emit(id, "UserPromptSubmit");
    assert.equal(entry.title, "Same title");
    assert.equal(entry.sessionId, id);
    assert.equal(await emit(id, "Stop", { private: true }), undefined);
    assert.equal(await emit(id, "SessionStart", { ephemeral: true }), undefined);
    assert.equal((await emit(id, "Stop", {}, { shareTitles: false })).title, undefined);
    assert.equal((await emit(id, "Stop", { title_sensitive: true })).title, undefined);
    assert.equal(await emit(id, "SubagentStart", { agent_id: "child" }), undefined);
    assert.equal(await emit(id, "SubagentStop", { agent_id: "child" }), undefined);
  }
});

test("Desktop can use a matching saved index record if SQLite is unavailable", async t => {
  const home = mkdtempSync(join(tmpdir(), "index-only-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const send = id => payload("Codex", { session_id: id, hook_event_name: "UserPromptSubmit" },
    { enabled: true, originator: "Codex Desktop", home, shareTitles: true });
  assert.equal(await send("saved"), undefined);
  writeFileSync(join(home, "session_index.jsonl"), '{"id":"saved","thread_name":"Late title"}\n{');
  assert.equal((await send("saved")).title, "Late title");
  assert.equal(await send("save"), undefined);
});

test("a chat first persisted during Stop needs no second message, even without project data", async t => {
  const { emit, save, title } = await desktop(t);
  assert.equal(await emit("late", "UserPromptSubmit"), undefined);
  const timer = setTimeout(() => {
    save("late");
    title("late", "Review Mac tracking");
  }, 50);
  t.after(() => clearTimeout(timer));
  const end = await emit("late", "Stop");
  assert.equal(end.sessionId, "late");
  assert.equal(end.event, "stop");
  assert.equal(end.title, "Review Mac tracking");
});

test("archived and internal threads are excluded even when an old label is indexed", async t => {
  const { emit, title, db } = await desktop(t);
  for (const [id, source, archived] of [["archived", "vscode", 1], ["internal", "internal", 0]]) {
    db.prepare("INSERT INTO threads VALUES (?, ?, ?, NULL)").run(id, source, archived);
    title(id, "Old display label");
    assert.equal(await emit(id, "UserPromptSubmit"), undefined);
  }
});
