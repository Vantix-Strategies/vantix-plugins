import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { compose, prepare, rule } from "../setup/cloud.mjs";

test("one cloud opt-in preserves user instructions and removes cleanly", () => {
  for (const old of ["", "Keep existing rules.\n", "Other settings\n\n"]) {
    const next = compose(old, "enable");
    assert.equal(compose(next, "enable"), next);
    assert.equal(compose(next, "remove"), old);
    assert.equal(compose(old, "remove"), old);
  }
});
test("reject modified and duplicate blocks without overwriting them", () => {
  for (const old of [rule + rule, rule.slice(5), rule.replace("heartbeat", "changed")])
    for (const action of ["enable", "remove"]) assert.throws(() => compose(old, action));
});
test("require discovery on enable and allow offline removal", async () => {
  const offline = async () => { throw Error("offline"); };
  await assert.rejects(prepare("", "enable", offline), /offline/);
  assert.equal(await prepare(rule, "remove", offline), "");
  assert.equal(await prepare("", "enable", async () => {}), rule);
});
test("cloud rule uses account sessions, per-turn liveness and privacy exclusions", () => {
  assert.ok(rule.length <= 1600);
  for (const word of ["Every Codex Cloud turn", "short calculations", "Before solving", "Before final reply", "agentId is null", "start_session once", "sessionKey", "report_status", "heartbeat",
    "operationId", "private", "paused", "team-visible", "Never bypass approvals"]) assert.ok(rule.includes(word));
  assert.doesNotMatch(rule, /sync_session|send_message|read_inbox/);
});

test("only the exact legacy cloud policy upgrades; descriptive fallback and rename stay in one chat", () => {
  const previous = readFileSync("setup/cloud-v1.txt", "utf8").trim();
  assert.equal(compose("Personal rules\n\n" + previous, "enable"), "Personal rules\n\n" + rule);
  assert.equal(compose("Personal rules\n\n" + previous, "remove"), "Personal rules");
  assert.throws(() => compose(previous.replace("Cloud session", "custom"), "enable"));
  assert.throws(() => compose(previous + rule, "enable"));
  assert.match(rule, /actual visible chat title/);
  assert.match(rule, /descriptive 3-7 word/);
  assert.match(rule, /rename.*title in report_status/);
  assert.doesNotMatch(rule, /with name "Cloud session"/);
});

test("v2 upgrades in place, removes offline, and rejects ambiguous instructions", () => {
  const v2 = readFileSync("setup/cloud-v2.txt", "utf8").trim();
  const v1 = readFileSync("setup/cloud-v1.txt", "utf8").trim();
  const original = "Keep my rules.\n\n" + v2 + "\nOther rules.";
  assert.equal(compose(original, "enable"), "Keep my rules.\n\n" + rule + "\nOther rules.");
  assert.equal(compose(original, "remove"), "Keep my rules.\nOther rules.");
  for (const bad of [v2 + v2, v1 + v2, v2 + rule, v2.replace("heartbeat", "custom")])
    for (const mode of ["enable", "remove"]) assert.throws(() => compose(bad, mode));
});

test("v4 registers with one caller-generated private key and retries only the same start", () => {
  assert.ok(rule.startsWith("[Vantix Cloud tracking v4]"));
  assert.match(rule, /Before first registration.*secure generator.*random UUIDv4 sessionKey.*start_session once with that key/);
  assert.match(rule, /retry once with identical arguments and same key/);
  assert.match(rule, /Never use agent\.id/);
  assert.match(rule, /key missing.*stop tracking/);
  assert.doesNotMatch(rule, /no sessionKey|omit sessionKey|without sessionKey/i);
});

test("v3 upgrades to native project fields while preserving personal instructions", () => {
  const old = readFileSync("setup/cloud-v3.txt", "utf8").trim();
  assert.equal(compose(old + "\nPersonal rules", "enable"), rule + "\nPersonal rules");
  assert.throws(() => compose(old.replace("heartbeat", "custom"), "enable"));
  assert.match(rule, /nativeProjectId and nativeProjectName together/);
  assert.match(rule, /If absent, omit both/);
});
