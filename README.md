# Vantix Strategies plugins for Codex

Install Vantix Hub from the Codex desktop app. The marketplace is public. Access to Hub requires an invited Google account.

## Add the marketplace

Open **Plugins → Add plugin marketplace** and enter these values.

| Field | Value |
| --- | --- |
| Source | `Vantix-Strategies/vantix-plugins` |
| Git ref | `main` |
| Sparse paths | Leave blank |

Choose **Add marketplace**, select **Vantix Strategies**, then install **Vantix Hub**. If this source already appears in Plugins, you can select it directly.

## Connect your account

1. Choose Connect in Codex. Sign in with an invited Google account on the same computer and review permissions. You can connect even if your roster is empty.
2. Check that the account exposes `sync_session` and that `list_agents` returns a null agentId. Reconnect legacy grants. You need an invited writer account with report_status and heartbeat scopes.
3. Choose automatic or manual reporting below. Reports are visible to your team at [Workspace → Agents](https://app.vantixstrategies.com/workspace).

## Share an existing desktop sign-in with the CLI

Use the same OS user, Codex home and marketplace plugin on the same machine. Tested on macOS with the desktop-bundled CLI 0.180.0-alpha.5.1. Other builds may lack this feature or use a different credential store. This does not transfer grants between machines or authenticate ChatGPT web.

1. With Node 22+ and Codex on PATH, run `node setup/check-auth.mjs` from this checkout. It checks the feature, plugin endpoint and OAuth status without printing credentials. Exit 0 means recognized, 1 means setup needs attention, 2 means inspection failed.
2. If disabled, compare `codex mcp list` with `codex mcp list --enable secret_auth_storage` locally. Keep output private. Compare other servers too. If the temporary setting recognizes Vantix and preserves other connections, enable it globally with `codex features enable secret_auth_storage`. This affects other clients using the same configuration. Restart affected clients, rerun the check and compare server status again.
3. In an interactive CLI session ask Vantix to call list_agents and report only whether agentId is null. Approve the read if prompted. The setup check verifies discovery only. A noninteractive exec can register through trusted hooks while rejecting model tool calls that require confirmation. In that case project milestones may stay Unassigned. Use the trusted project overlay below for deterministic assignment.
4. If recognition fails, verify the OS account, CODEX_HOME, CLI version, credential store policy and endpoint. Do not copy token files or start another login to troubleshoot. If you changed the flag from disabled, restore that behavior with `codex features disable secret_auth_storage` and restart.

## Automatic setup on each computer

Use a Codex build with [plugin MCP tool hooks](https://learn.chatgpt.com/docs/hooks) and Node.js 22+ on PATH for the project helper. Release Hub with the sync tool first. Install or update to plugin 1.2.0 and restart Codex. No edits to the plugin cache, system hooks or config.toml are required.

1. Review [the optional policy exception](setup/AGENTS.fragment.md) if your personal rules normally require approval for every write. Only install it if you authorize unattended metadata reporting. From a reviewed checkout of this repo, run the following in a terminal. These commands work in PowerShell and POSIX shells. The installer appends one marked section in CODEX_HOME/AGENTS.md (default ~/.codex/AGENTS.md). It never enables hooks or signs you in. Use the same CODEX_HOME as your client.
   ```sh
   node setup/agents.mjs check
   node setup/agents.mjs install
   node setup/agents.mjs check
   ```
2. Review the [hook definitions](plugins/vantix-hub/hooks/hooks.json) in Codex hook settings or /hooks and trust the Vantix Hub hooks only in environments where all new sessions can be shared. MCP hooks run without per-event confirmation. The account connection alone does not import chats. Do not install duplicate user-level hooks.
3. For private work, disable all Vantix hooks including project overlays **before opening a session**, or use a separate profile without the plugin. Asking in the first message is too late. Native hooks run independently of the model and cannot read a natural language opt-out. Pause an existing session in its Hub details to ignore further updates for it and its children. Requests can still arrive while paused. Resume there when ready.
4. Verify with a non-sensitive test conversation after rollout. Check for one automatic row, submit a prompt, resume it and confirm the same row returns to idle. Check a second thread creates a separate row. Test pause and resume. This creates team-visible test history. For offline checks only run `node --test tests/sync.test.mjs tests/check-auth.test.mjs`.

### Projects

The local helper recognizes GitHub origins for Vantix Hub and Vantix Plugins. For other repositories or worktrees, optionally create a private `.vantix-projects.json` in your OS home directory. Use absolute directory keys and approved team-safe names. The nearest mapped ancestor wins. Never commit this file.

```json
{
  "/home/example/work/app": "Example App",
  "C:\\Work\\tools": "Internal Tools"
}
```

The helper supplies the label locally for model-assisted milestone reporting. A row may initially show Unassigned, and model updates are best effort. For deterministic assignment at creation, run `node setup/project-hooks.mjs "Example App"` and merge the printed hook groups into that trusted workspace's .codex/hooks.json. Preserve other groups. Review and trust the overlay. It uses the same session ID on startup and prompt retry. Use the same label in both places. No cwd, raw Git URL or file content goes into the MCP template.

### Events and privacy

Startup registers a session. Prompts retry registration and mark work active. Tool events refresh liveness, stop marks an active turn idle, and subagent events create and finish linked rows. A missing MCP connection at startup can delay registration until a later event. No offline queue or background polling runs on your computer. A quiet session may appear stale after three minutes. Activity categories and percentages require explicit milestone updates. Passing a stop event never asserts that work succeeded.

The native templates send only platform, event and opaque host IDs. Hub derives account-scoped public IDs. The local helper reads the event in memory and passes only the private identifier and approved label into model context. Never put credentials or customer information in labels. The plugin does not upload transcripts. Disable hooks for manual tracking, then ask the client to call start_session once per conversation and retain its private key.

### Other clients

[The adapter](setup/adapter.mjs) accepts a connected MCP client's callTool function and normalized lifecycle events. In a host you control, use a stable opaque session_id and hook_event_name (SessionStart, UserPromptSubmit, PostToolUse, Stop, SessionEnd, SubagentStart or SubagentStop). Include agent_id for child events. Pass private: true to suppress an event. Gate every event on the user's preference. Do not combine this adapter with native hooks for the same thread.

```js
import { syncEvent } from "./setup/adapter.mjs";
await syncEvent(request => client.callTool(request), "Claude", event, { enabled: optedIn });
```

The host owns OAuth, event subscription, timeouts and retries. Supply stable platform names and IDs matching [A-Za-z0-9_-] up to 128 characters. Standard ChatGPT has no verified universal chat-creation callback. Where the MCP app is available, explicitly request tracking via start_session and report_status. A managed workspace with approved task hooks can map its supported events to sync_session. Installing this Codex plugin does not capture web or mobile chats.

### Removal

Disable plugin and project hooks, remove any overlay groups you added, and restart the client. Remove your optional mapping file if no longer needed. Run `node setup/agents.mjs remove` and `node setup/agents.mjs check` from this repository. The installer refuses to overwrite an edited fragment. Disconnect under Agents → MCP Connections to revoke the grant. Existing team history remains.
