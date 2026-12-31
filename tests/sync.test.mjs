import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { membership, nativeProject } from "../plugins/vantix-hub/hooks/project.mjs";
import { payload } from "../plugins/vantix-hub/hooks/event.mjs";
import { syncEvent } from "../setup/adapter.mjs";

const root = resolve("plugins/vantix-hub");

const input = { session_id: "thr_123", cwd: join(root, "hooks"), prompt: "secret", hook_event_name: "SessionStart" };

test("hook payloads contain only lifecycle identifiers and fixed metadata", () => {
  const { hooks } = JSON.parse(readFileSync(join(root, "hooks/hooks.json")));
  assert.deepEqual(Object.keys(hooks), ["SessionStart", "UserPromptSubmit", "PostToolUse", "Stop", "SubagentStart", "SubagentStop"]);
  for (const [name, groups] of Object.entries(hooks)) {
    assert.equal(groups[0].hooks.length, 1, name);
    assert.equal(groups[0].hooks[0].type, "command");
    assert.match(groups[0].hooks[0].command, /context.mjs/);
  }
});

test("title sharing requires opt-in and follows host renames", async () => {
  const send = (fields, shareTitles = true) => syncEvent(r => r.arguments, "Claude",
    { ...input, thread_name: "Review notes", ...fields }, { enabled: true, shareTitles });
  assert.equal((await send({}, false)).title, undefined);
  assert.equal((await send({})).title, "Review notes");
  assert.equal((await send({ hook_event_name: "ThreadRenamed", thread_name: "Release notes" })).title, "Release notes");
  assert.equal((await send({ thread_name: "token abc" })).title, undefined);
  assert.equal((await send({ sensitive: true })).title, undefined);
  assert.equal((await send({ hook_event_name: "SubagentStart", agent_id: "child" })).title, undefined);
  assert.equal(await send({ excluded: true }), undefined);
  assert.equal(await send({ paused: true }), undefined);
});

test("external host adapter is opt-in and filters private events", async () => {
  const calls = [];
  const send = data => { calls.push(data); return {}; };
  const opts = { enabled: true };
  await syncEvent(send, "Claude", input);
  await syncEvent(send, "Claude", { ...input, private: true }, opts);
  await syncEvent(send, "Claude", input, opts);
  assert.deepEqual(calls, [{ name: "sync_session", arguments: {
    platform: "Claude", event: "start", sessionId: "thr_123",
  }}]);
});

test("exception install is repeatable and removal preserves original bytes", t => {
  const home = mkdtempSync(join(tmpdir(), "vantix-policy-"));
  t.after(() => rmSync(home, { recursive: true }));
  const file = join(home, "AGENTS.md");
  writeFileSync(file, "Keep existing rules");
  const run = action => execFileSync(process.execPath, ["setup/agents.mjs", action],
    { env: { ...process.env, CODEX_HOME: home } });
  run("install");
  run("install");
  assert.equal(readFileSync(file, "utf8").split("vantix-hub-sync:begin").length, 2);
  run("remove");
  assert.equal(readFileSync(file, "utf8"), "Keep existing rules");
});

test("desktop membership follows explicit assignment, not directory or sidebar", async t => {
  const home = mkdtempSync(join(tmpdir(), "project-"));
  t.after(() => rmSync(home, { recursive: true }));
  const project = { id: "native-secret", name: "Design · 2026", rootPaths: [input.cwd] };
  const save = data => writeFileSync(join(home, ".codex-global-state.json"), JSON.stringify(data));
  save({ "local-projects": { [project.id]: project },
    "thread-project-assignments": { [input.session_id]: { projectKind: "local", projectId: project.id } } });
  const fields = await nativeProject(home, input.session_id);
  assert.equal(fields.project, project.name);
  assert.equal(fields.nativeProjectId.length, 64);
  assert.ok(!JSON.stringify(fields).includes(project.id));
  assert.equal(await nativeProject(home, "unknown"), undefined);

  save({ "projectless-thread-ids": [input.session_id] });
  assert.deepEqual(await nativeProject(home, input.session_id), { projectState: "none" });
});

test("native SQLite thread records resolve without desktop state", async t => {
  const { DatabaseSync } = await import("node:sqlite");
  const home = mkdtempSync(join(tmpdir(), "native-"));
  t.after(() => rmSync(home, { recursive: true }));
  const db = new DatabaseSync(join(home, "state_5.sqlite"));
  db.exec("CREATE TABLE threads(id, project_id); CREATE TABLE projects(id, name); INSERT INTO threads VALUES ('thread', 'abc'); INSERT INTO projects VALUES ('abc', 'Design')");
  db.close();
  assert.deepEqual(await nativeProject(home, "thread"), membership({ id: "abc", name: "Design" }));
});

test("external host keeps project identity on rename and distinguishes missing and empty", async () => {
  const send = async project => (await syncEvent(request => request, "Claude", { ...input, project }, {enabled:true})).arguments;
  const first = await send({ id: "a", name: "Design" });
  assert.equal(first.nativeProjectId, (await send({id:"a",name:"Renamed"})).nativeProjectId);
  assert.equal((await send(null)).projectState, "none");
  assert.equal((await send(undefined)).projectState, undefined);
  assert.equal((await send({ id:"x", name:"/private" })).projectState, undefined);
});

test("Desktop follows delayed titles and renames without changing the harness or leaking prompt text", async t => {
  const home = mkdtempSync(join(tmpdir(), "title-"));
  t.after(() => rmSync(home, { recursive: true }));
  const send = (fields = {}, options = {}) => payload("Codex", { ...input, ...fields },
    { enabled: true, home, shareTitles: true, originator: "Codex Desktop", ...options });
  // The native chat is already saved, but its title has not been generated.
  writeFileSync(join(home, "session_index.jsonl"), JSON.stringify({ id: input.session_id, thread_name: "New chat" }));
  const first = await send();
  assert.equal(first.platform, "Codex");
  assert.equal(first.source, "Desktop");
  assert.equal(first.title, undefined);
  assert.equal(JSON.stringify(first).includes("secret"), false);
  const index = join(home, "session_index.jsonl");
  const row = name => JSON.stringify({ id: input.session_id, thread_name: name });
  writeFileSync(index, row("Plan UI/UX work"));
  assert.equal((await send({ thread_name: "New chat" })).title, "Plan UI/UX work");
  writeFileSync(index, [row("Plan UI/UX work"), row("Review dashboard filters"), "{"].join("\n"));
  assert.equal((await send({ hook_event_name: "Stop" })).title, "Review dashboard filters");
  assert.equal((await send({ sensitive: true })).title, undefined);
  assert.equal((await send({}, { shareTitles: false })).title, undefined);
  assert.equal((await send({}, { originator: "terminal" })).source, undefined);
  assert.equal((await send({}, { originator: "Codex Cloud" })).source, "Cloud");
  for (const thread_name of ["https://private.test", "/Users/name/file", "File ~/private", "API key xyz"])
    assert.equal((await send({ thread_name })).title, undefined);
  assert.equal(await send({ private: true }), undefined);
});

test("saved Desktop chats report the most specific saved workspace project", async t => {
  const home = mkdtempSync(join(tmpdir(), "workspace-project-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = join(home, "registered");
  const project = join(root, "nested");
  writeFileSync(join(home, "session_index.jsonl"), JSON.stringify({ id: input.session_id, thread_name: "Saved chat" }));
  writeFileSync(join(home, ".codex-global-state.json"), JSON.stringify({
    "electron-saved-workspace-roots": [root, project],
    "electron-workspace-root-labels": { [project]: "Design" },
    "projectless-thread-ids": ["projectless"],
  }));
  const send = (fields = {}, options = {}) => payload("Codex", { ...input, cwd: join(project, "src"), ...fields },
    { enabled: true, home, originator: "Codex Desktop", ...options });
  const assigned = await send();
  assert.equal(assigned.project, "Design");
  assert.match(assigned.nativeProjectId, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(assigned).includes(root));
  assert.equal((await send({ cwd: root + "-other" })).projectState, undefined);
  assert.equal((await send({}, { originator: "terminal" })).projectState, undefined);
  assert.equal((await send({ project: { id: "host-id", name: "Direct" } })).project, "Direct");
  assert.equal((await send({ project: null })).projectState, "none");
  assert.equal(await send({ session_id: "unsaved" }), undefined);
  assert.equal((await nativeProject(home, "projectless", project)).projectState, "none");
});
