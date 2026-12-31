import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const plugin = "plugins/vantix-hub";
const read = path => readFileSync(path, "utf8");
const skillPath = plugin + "/skills/grokbot-reporting/SKILL.md";
const rulePath = "setup/grokbot-instructions.txt";
const skill = read(skillPath);
const rule = read(rulePath);
const guide = read("README.md").split("### Grok Bot onboarding")[1].split("### Codex Desktop")[0];
const server = JSON.parse(read(plugin + "/.mcp.json")).mcpServers.vantix;

const teamPath = "setup/vantix-hub-reporting/SKILL.md";
const team = read(teamPath);

test("the team guide gives the owner the published opt-in before any manual setup", () => {
  const onboarding = guide.split("#### Existing bots and troubleshooting")[0];
  const message = "Enable Vantix Hub tracking for this bot under its current name for all eligible work and routines until I pause.";
  assert.equal(onboarding.match(/^> (.+)$/m)?.[1], message);
  assert.ok(guide.includes(teamPath));
  assert.ok(onboarding.includes(server.url));
  assert.doesNotMatch(onboarding, /<BOT_ID>|uuidgen|start_session/);
  assert.match(team, /^---\nname: vantix-hub-reporting\ndescription: .+\n---/);
  assert.equal(team.match(/^“(.+)”$/m)?.[1], message);
  assert.match(team, /Installing this skill never enrolls a bot/);
  assert.match(team, /verified owner in this bot’s private chat/);
  assert.match(team, /sync_session.*list_agents\(\{\}\).*top-level agentId null/);
  assert.match(team, /Do not create a test task or call Hub to register during setup/);
});

test("marketplace enrollment preserves one private identity and the pilot reporting cycle", () => {
  assert.match(team, /verified existing mapping.*grokbot-reporting.*Use only one reporter/);
  assert.match(team, /Never appropriate an existing card by name/);
  assert.match(team, /first owner opt-in.*UUIDv4 once as sessionId/);
  assert.match(team, /Pause immediately.*same mapping.*owner authorization and the saved ID/);
  const reporting = "## Before reporting";
  assert.ok(team.includes(reporting) && skill.includes(reporting));
  assert.equal(team.slice(team.indexOf(reporting)), skill.slice(skill.indexOf(reporting)));
});

test("Grok onboarding links both local files and separates access checks from writes", () => {
  for (const value of [skillPath, rulePath, server.url, "agents:read", "sessions:write", "sessions:heartbeat"]) {
    assert.ok(guide.includes(value), value);
  }
  assert.match(guide, /list_agents\(\{\}\).*agentId is null.*sync_session.*Do not write/);
  assert.match(guide, /Auto-review/);
  assert.match(guide, /same card/);
  assert.match(guide, /Pause tracking/);
});

test("the shared skill and per-bot rule agree on identity and never register a second session", () => {
  const status = read(plugin + "/skills/hub-status/SKILL.md");
  assert.match(status, /grokbot-reporting[\s\S]*Skip the registration paths below/);
  assert.match(skill, /^---\nname: grokbot-reporting\ndescription: .+\n---/);
  const base = JSON.parse(skill.match(/```json\n([^\x60]+)\n```/)[1]);
  assert.deepEqual(base, {
    platform: "Grokbot", source: "Cloud", sessionId: "<BOT_ID>", title: "<BOT_NAME>", event: "prompt",
  });
  for (const value of [base.platform, base.source, base.sessionId, base.title, "grokbot-reporting", "sync_session"]) {
    assert.ok(rule.includes(value), value);
  }
  for (const instructions of [rule, skill]) {
    assert.match(instructions, /Never call .?start_session/);
    assert.match(instructions, /private.*excluded.*paused/i);
    assert.match(instructions, /read-only Hub checks/);
    assert.doesNotMatch(instructions, /[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}/i);
  }
});

test("Grok examples use only valid sync_session transitions and preserve the base identity", () => {
  const updates = [...skill.matchAll(/\| `(\{.+?\})` \|/g)].map(match => JSON.parse(match[1]));
  const states = [];
  for (const update of updates) {
    if (update.event === "milestone") {
      assert.ok(["working", "approval", "reply", "blocked", "completed"].includes(update.status));
      if (update.activity) assert.ok(["Planning", "Research", "Implementation", "Testing", "Review", "Documentation"].includes(update.activity));
      assert.ok(Object.keys(update).every(key => ["event", "status", "activity"].includes(key)));
    } else {
      assert.deepEqual(Object.keys(update), ["event"]);
    }
    states.push(update.status ?? update.event);
  }
  assert.deepEqual(states.sort(), ["approval", "blocked", "completed", "prompt", "pulse", "reply", "stop", "working"]);
});

test("only the bounded pilot pauses after three requests and resumption preserves identity", () => {
  const pilot = guide.split("#### One-bot pilot")[1].split("#### Resume an existing bot")[0];
  const resume = guide.split("#### Resume an existing bot")[1].split("#### Daily use")[0];
  assert.match(guide, /next three synthetic requests.*Pause automatically/);
  assert.match(pilot, /Recent activity/);
  assert.match(pilot, /heartbeat/);
  assert.match(resume, /original private sessionId/);
  assert.match(resume, /unattended runs/);
  assert.doesNotMatch(resume, /<BOT_ID>|uuidgen|start_session/);
  assert.match(rule, /eligible work and routines until I pause tracking/);
  assert.doesNotMatch(rule, /pilot|three requests|automatic cutoff/i);
  assert.match(skill, /pilot limit/);
  assert.match(skill, /same saved identity/);
});

test("the execution turn owns reporting across routine delivery and actual resumption", () => {
  const cycle = skill.split("## One reporting cycle per run")[1].split("## Report through one session")[0];
  assert.match(cycle, /execution turn sends one prompt.*one outcome/);
  assert.match(cycle, /make no Hub calls.*delivery starts a new turn/);
  assert.match(cycle, /distinct scheduled occurrence.*even if the question is identical/);
  assert.match(cycle, /only when actual work resumes after that wait/);
  assert.doesNotMatch(skill, /Before each eligible request, routine or resumption/);
  assert.match(rule, /Only the executing turn reports each routine occurrence/);
  assert.match(rule, /Skip delivery-only follow-ups/);
});
