// Print a project-scoped overlay for a trusted workspace. Never edit a checkout.
const project = process.argv[2];
if (!project || !/^[A-Za-z0-9][A-Za-z0-9 _-]{0,79}$/.test(project))
  throw Error("Supply a team-safe project label");
const hooks = {};
for (const name of ["SessionStart", "UserPromptSubmit"]) {
  hooks[name] = [{ hooks: [{
    type: "mcp_tool", server: "vantix", tool: "sync_session", timeout: 4,
    input: { platform: "Codex", sessionId: "${session_id}", event: "start", project },
  }] }];
}
console.log(JSON.stringify({ hooks }, null, 2));
