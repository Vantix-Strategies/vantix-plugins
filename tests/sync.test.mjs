import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { context, projectFor } from "../plugins/vantix-hub/hooks/project.mjs";
import { syncEvent } from "../setup/adapter.mjs";

const root = resolve("plugins/vantix-hub");
const config = { [root]: "Hub", [resolve("plugins")]: "Team" };
const input = { session_id: "thr_123", cwd: join(root, "hooks"), prompt: "secret", hook_event_name: "SessionStart" };

test("hook payloads contain only lifecycle identifiers and fixed metadata", () => {
  const { hooks } = JSON.parse(readFileSync(join(root, "hooks/hooks.json")));
  assert.deepEqual(Object.keys(hooks), ["SessionStart", "UserPromptSubmit", "PostToolUse", "Stop", "SubagentStart", "SubagentStop"]);
  for (const [name, groups] of Object.entries(hooks)) {
    const handler = groups[0].hooks[0];
    assert.equal(handler.server, "vantix");
    assert.equal(handler.tool, "sync_session");
    const { event, ...args } = handler.input;
    assert.ok(event);
    assert.deepEqual(args, { sessionId: "${session_id}", platform: "Codex",
      ...(name.startsWith("Subagent") ? {childId: "${agent_id}"} : {}) });
  }
});

test("context uses the closest approved label and never includes a path or prompt", () => {
  assert.equal(projectFor(input.cwd, config), "Hub");
  assert.equal(projectFor(input.cwd, { [root]: "/secret" }), undefined);
  const text = context(input, config);
  assert.ok(text.includes('"project":"Hub"'));
  assert.ok(!text.includes(root) && !text.includes("secret"));
  assert.equal(context({ ...input, session_id: "bad input" }, config), undefined);
});

test("external host adapter is opt-in and filters private events", async () => {
  const calls = [];
  const send = data => { calls.push(data); return {}; };
  const opts = { enabled: true, projects: config };
  await syncEvent(send, "Claude", input);
  await syncEvent(send, "Claude", { ...input, private: true }, opts);
  await syncEvent(send, "Claude", input, opts);
  assert.deepEqual(calls, [{ name: "sync_session", arguments: {
    platform: "Claude", event: "start", sessionId: "thr_123", project: "Hub",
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

test("project overlay labels startup and retry without forwarding cwd", () => {
  const { hooks } = JSON.parse(execFileSync(process.execPath, ["setup/project-hooks.mjs", "Team Hub"]));
  for (const name of ["SessionStart", "UserPromptSubmit"]) {
    assert.deepEqual(hooks[name][0].hooks[0].input, {
      sessionId: "${session_id}", event: "start", platform: "Codex", project: "Team Hub",
    });
  }
});

test("recognized origins inherit a fixed label", t => {
  const dir = mkdtempSync(join(tmpdir(), "vantix-origin-"));
  t.after(() => rmSync(dir, { recursive: true }));
  execFileSync("git", ["init", "-q", dir]);
  execFileSync("git", ["-C", dir, "remote", "add", "origin", "https://github.com/Vantix-Strategies/vantix-hub.git"]);
  assert.equal(projectFor(dir, {}), "Vantix Hub");
  assert.equal(projectFor(dir, { [dir]: "Override" }), "Override");
});

test("startup and prompt hooks use only the current thread's latest title", t => {
  const home = mkdtempSync(join(tmpdir(), "vantix-titles-"));
  t.after(() => rmSync(home, { recursive: true }));
  const { hooks } = JSON.parse(readFileSync(join(root, "hooks/hooks.json")));
  const run = (event, extra = {}) => {
    assert.match(hooks[event][0].hooks[1].command, /hooks\/context\.mjs/);
    const result = JSON.parse(execFileSync(process.execPath, [join(root, "hooks/context.mjs")], {
      env: { HOME: home, CODEX_HOME: home },
      input: JSON.stringify({ ...input, cwd: home, hook_event_name: event, ...extra }),
    })).hookSpecificOutput;
    assert.equal(result.hookEventName, event);
    assert.doesNotMatch(result.additionalContext, /secret|Other chat|Old title/);
    return result.additionalContext;
  };
  assert.doesNotMatch(run("SessionStart"), /"title":/);
  writeFileSync(join(home, "session_index.jsonl"), [
    { id: input.session_id, thread_name: "Old title" },
    { id: input.session_id, thread_name: "Review changes" },
    { id: input.session_id + "4", thread_name: "Other chat" },
  ].map(row => JSON.stringify(row)).join("\n"));
  assert.match(run("UserPromptSubmit"), /"title":"Review changes"/);
  assert.match(run("SessionStart", { thread_name: "Host title" }), /"title":"Host title"/);
  assert.doesNotMatch(run("SessionStart", { thread_name: "New chat" }), /"title":/);
});
