# Vantix Strategies plugins for Codex

Install Vantix Hub from the Codex desktop app. The marketplace is public. Access to Hub requires an invited Google account.

Using Grok Bot? Start with [Grok Bot onboarding](#grok-bot-onboarding) for the [activation message](#one-message-per-bot).

## Add the marketplace

Open **Plugins → Add plugin marketplace** and enter these values.

| Field | Value |
| --- | --- |
| Source | `Vantix-Strategies/vantix-plugins` |
| Git ref | `main` |
| Sparse paths | Leave blank |

Choose **Add marketplace**, select **Vantix Strategies**, then install **Vantix Hub**. If this source already appears in Plugins, you can select it directly.

## Connect Vantix Hub 2.2.0

Refresh the marketplace and update the plugin on each native host. Restart Codex and reconnect with your invited Google account. Grants issued before the OAuth registry cutover require a new sign-in. Never copy tokens between machines. A public marketplace installation grants no access to Hub data.

| Permission | Tools |
| --- | --- |
| `agents:read` | `list_agents` |
| `projects:read` | `list_projects` |
| `updates:read` | `read_updates` |
| `sessions:write` | `start_session`, `report_status` |
| `sessions:heartbeat` | `heartbeat` |
| `pages:read` | `list_published_pages` |
| `pages:write` | `publish_page` |

`sync_session` requires both session permissions. The marketplace plugin requests the seven permissions above. Reports are visible to your team at [Workspace → Agents](https://app.vantixstrategies.com/workspace). An OAuth connection alone does not turn on tracking.

### Grok Bot onboarding

Vantix’s team marketplace defaults **`vantix-hub-reporting`** on. Installation alone leaves tracking off. Each owner opts in separately for each bot. The private Vantix Hub Starter stays unenrolled.

#### One message per bot

1. In Grok Bot, check **Connect apps** for `vantix-hub-reporting`. If missing, install it from the Vantix team marketplace and enable it for this bot. Leave an existing reporter in place. Never run two reporters for the same bot.
2. **Connect once.** In **Connect apps**, check for an existing Vantix Hub connector. If absent, choose **Add a custom connector → Remote HTTPS**, name it **Vantix Hub**, enter `https://app.vantixstrategies.com/api/mcp` and choose **Add plugin**. Use **Authenticate** with your invited Google account. Review the OAuth grant. Reporting needs `agents:read`, `sessions:write` and `sessions:heartbeat`. Leave unrelated permissions off where selectable. Keep credentials out of chat and the shared computer.
3. Give the bot a distinct, team-safe name (1–80 characters). Send this message in the bot’s **private owner chat**:

> Enable Vantix Hub tracking for this bot under its current name for all eligible work and routines until I pause.

The bot checks the connection and saves its own private identity. Setup creates no card. Ask an ordinary question, then check **Workspace → Agents → Recent activity** for one Working → Completed cycle. A second request should update the same card. Status is team-visible. Private work and chat content stay out of reports. Say “Pause Hub tracking for this bot” to stop and keep the mapping.

If preflight fails, reconnect the invited account and retry the same message after resolving the issue. If memory is missing or a matching card has no verified mapping, pause and recover the original privately. Never guess by name, copy another bot’s ID or start a replacement session. Each teammate signs in with their own account.

#### Existing bots and troubleshooting

Keep the existing `grokbot-reporting` skill and memory rule on bots that already report. An existing bounded pilot stays bounded. Use [Resume an existing bot](#resume-an-existing-bot) only with the owner’s approval. Never paste the legacy rule into an enrolled bot to fix a missing skill.

1. **Verify if setup fails.** In the intended bot's private chat, attach the connector with `@` if necessary. Ask: “Use only Vantix Hub list_agents({}). Tell me only whether it succeeded, the top-level agentId is null and sync_session is available. Do not write anything.” An empty roster is fine. Stop on a fixed or missing agentId, missing tool or failed login. Check the connector is enabled for this bot, reconnect the correct account and recheck both session permissions. A read proves access only.
2. **Check for a previous session.** In [Workspace → Agents](https://app.vantixstrategies.com/workspace), check the owner, name, platform and recent history. If this bot already has a saved identity, go to [Resume an existing bot](#resume-an-existing-bot). Leave unrelated test cards alone. A similar name or a public roster ID is insufficient to recover a private session.
3. **Review approvals separately.** If updates repeatedly pause, review **Settings → General → Auto-review**. Only with explicit approval, consider this personal Allow automatically rule: “Allow only Vantix Hub sync_session for an opted-in bot's own approved status metadata while tracking is active.” Personal rules can affect every bot. Leave them unchanged for the first pilot so you can observe any approval prompts. Keep other actions subject to existing approvals. Auto-review can still ask. [Approval rules](https://docs.grok.com/grok-bot/security/approvals-and-auto-review)

#### Standalone team skill

[Marketplace source](setup/vantix-hub-reporting/SKILL.md) is the review copy of `vantix-hub-reporting`. Keep the reporting procedure aligned with [the pilot skill](plugins/vantix-hub/skills/grokbot-reporting/SKILL.md). The team copy adds owner opt-in and per-bot enrollment. A repository merge does not sync Grok’s published copy. After separate approval, compare the saved skill with the reviewed source before syncing it only to Vantix. Never publish a bot template or include a real identity in the skill.

The fresh bot on the publisher’s account reused the existing connector and reported a normal request without reminders. Verify default skill availability on a non-publisher’s account before promising zero-install setup to every teammate. [Grok skills](https://docs.grok.com/grok-bot/skills-routines-and-automations) · [Grok Bot connections](https://docs.grok.com/grok-bot/computer-and-apps)

#### Manual fallback for a new bot or bounded pilot

Use these two messages only if the marketplace skill is unavailable or the owner needs the limited pilot below. Confirm this is a new bot with no existing identity first. Keep the skill separate from the bot’s private rule.

**First message.** Paste this introduction followed by the entire [reporting skill](plugins/vantix-hub/skills/grokbot-reporting/SKILL.md), including its header. [Grok Bot skills](https://docs.grok.com/grok-bot/skills-routines-and-automations)

> Save the following as a private skill named grokbot-reporting for this bot only. If it already exists, stop and tell me. Confirm it is enabled without running it or changing any other bot, permission or Hub record.

Check **Connect apps → connected count → Private skills** for that bot. The private library can be shared. Send the memory instruction in a fresh message after the bot confirms the skill is available.

**Second message, new bot only.** Use the actual team-safe display name (1–80 characters) in place of `<BOT_NAME>` in [the standing rule](setup/grokbot-instructions.txt). The template enables ongoing reporting for eligible work and routines once approved. For a bounded pilot, replace the first sentence beginning “I authorize” with the following before sending:

> I authorize only team-visible Vantix Hub sync_session updates for the next three synthetic requests in this private chat: the scheduling comparison, my choice and the first arithmetic question. Exclude all other work and routines. Pause automatically after the third request or immediately when I ask, whichever comes first.

Prepend the following to that rule. Keep the ID placeholder for the bot to fill privately. [Per-bot memory](https://docs.grok.com/grok-bot/bots)

> For this new bot only, generate one private UUIDv4 with a secure generator. Substitute it for `<BOT_ID>` before saving the rule in your own persistent memory. If there is an existing ID or you cannot save it securely, stop. Read back the saved rule privately and confirm only your name, skill availability and scope. Never print the ID. Skip reporting this setup message.

#### One-bot pilot

Get approval for Grok setup and team-visible Hub writes first. Use synthetic work. Open the card’s **Recent activity** after each step because brief transitions can disappear from the roster.

| Send in the same chat without mentioning Hub | Expected activity on one card |
| --- | --- |
| Compare two fictional scheduling options. Ask which option I prefer before finishing. | Working → Needs reply |
| Use the first option and finish. | Working → Completed (100%) |
| Close and reopen the window, then ask “What’s 17 × 6?” | Working → Completed again |
| Pause tracking with “Pause Hub tracking for this bot and remember the pause.” Then ask “What’s 12 × 4?” | No new activity. Compare both the last update and heartbeat times. |

In the live pilot, one named bot produced all six transitions on the same card without reminders or approval prompts. Both timestamps stayed unchanged for the paused control. The window check covered the same conversation. A full process restart, long-running pulses and unattended routines need separate verification. For unattended coverage, observe an already authorized routine during normal operation with the laptop closed. Never create a routine just for this check.

#### Resume an existing bot

When the owner approves ongoing reporting, send this in the same bot’s private chat. Reuse the saved rule even if the pilot has ended or the bot has been renamed.

> Resume Hub tracking for this bot. Update the existing saved rule in place. Remove the pilot limit and automatic cutoff. Use grokbot-reporting for all eligible requests and routines, including short requests and unattended runs, until I pause it. Keep the same owner, platform Grokbot, source Cloud, approved name and original private sessionId. Preserve exclusions and approval boundaries. If the original identity is missing, stop and ask me privately. Verify the saved rule without displaying the ID or reporting this setup message.

Check the next eligible request on the same card. On rename, change only the approved title. If a duplicate appears, pause and verify the signed-in owner, platform and original private ID. Restore the original mapping privately before resuming. Never register a replacement to fix an access error.

#### Verify a scheduled run

With explicit approval for a one-time routine and reporting, ask the bot to schedule one synthetic calculation in two minutes and answer privately. Leave reporting instructions out of the question. Record the scheduling request’s completion separately. After the scheduled answer, check the original card’s activity for exactly one Working → Completed pair for the calculation. Recheck after a minute for late delivery. Count the start and finish together as one cycle. A repeated prompt after completion can reopen the same card even when the bot sends just one reply.

#### Daily use with Grok Bot

Ask for work normally. The standing rule requests updates before work, when waiting, on resumption and before the final reply. A pulse can refresh the timestamp while the bot has an opportunity to call a tool. Check the last update time after interruptions. One card shows the latest state and status history. Chat text stays out of Hub.

Say “Pause Hub tracking for this bot” to pause immediately. For ongoing tracking without a pilot limit, say “Resume Hub tracking for this bot using the same saved identity.” To opt out permanently, remove the rule and disable the skill for that bot. Other bots may still use the account-wide connector.

If updates are missing, check **Developer mode → View logs** privately for a skipped skill, denied call or failed authentication. Stop if approval is required for unattended reporting. Keep logs, tokens and identifiers out of chat.

### Codex Desktop, CLI, SSH and VDI

In Desktop, select **Connect** in the plugin details. For a fresh CLI installation, run these commands on the machine running Codex. If the marketplace is already configured, replace the first command with `codex plugin marketplace upgrade vantix-strategies`.

```sh
codex plugin marketplace add Vantix-Strategies/vantix-plugins --ref main
codex plugin add vantix-hub@vantix-strategies
```

If the host needs a separate sign-in, check `codex mcp list` for the enabled `vantix` server. Use the client’s Connect action or, on a CLI supporting these options, run the following command. Remove `--no-browser` for a local browser. On a remote terminal, open the printed link in a trusted browser and return the redirect URL only to that terminal’s login prompt. Keep the URL out of chats and logs.

```sh
codex mcp login vantix --no-browser --oauth-client-registration dcr --scopes agents:read,projects:read,updates:read,sessions:write,sessions:heartbeat,pages:read,pages:write
```

### Publish Vantix Pages from Desktop

Once the Hub release operator enables Pages, refresh the marketplace, update the plugin, and reconnect to approve the two Pages permissions. For a self-contained HTML file up to 128 KiB, ask Codex to publish the file with a title and a URL slug. The tool returns a public link. Ask Codex to list your published pages before editing one.

### ChatGPT and Codex Cloud

Connect once per account and opt in to automatic tracking requests across cloud environments. **New chats can still require approval before Hub records anything.** No per-repository script or shared token is required.

1. Run `node setup/cloud.mjs enable` from this checkout. It checks public Hub OAuth discovery and the five permissions, then prints the [tracking rule](setup/cloud-instructions.txt). Only the instructions go to standard output. On macOS use `node setup/cloud.mjs enable | pbcopy` to copy them.
2. In [Plugins](https://chatgpt.com/plugins) use **Add → Add custom MCP server** unless already connected. Name it **Vantix Hub MCP**, enter `https://app.vantixstrategies.com/api/mcp`, choose OAuth with CIMD and select only `agents:read`, `projects:read`, `updates:read`, `sessions:write` and `sessions:heartbeat`. Clear all messaging scopes. Review the consent page and sign in yourself. A skills-only plugin cannot supply the connection.
3. Review the team-visible reporting rule. Append it under **Settings → Personalization → Custom instructions → Codex**, preserving existing rules, then save. To combine locally with existing instructions, pipe them to `node setup/cloud.mjs enable --stdin`. Never enter secrets. No instructions are uploaded by this command.
4. Test each environment using the steps below before relying on automatic reporting.

#### Keep one registration per chat

For existing Cloud accounts, replace the entire v1, v2 or v3 tracking block with the [v4 rule](setup/cloud-instructions.txt) and save it for future chats. The helper upgrades exact original blocks and stops on modified or duplicate blocks. Plugin updates do not edit personal instructions.

Generate one private random UUIDv4 with a secure generator before calling `start_session` and pass it as `sessionKey`. Retain it privately across turns. If the reply is lost, retry once with the identical arguments and key. Use that key for reports and heartbeats. The public `agent.id` cannot resume a session. For older keyless registrations, only the original reply's top-level `sessionKey` works. If lost, stop and leave the old row alone. Never paste keys into prompts or support screenshots. Approval prompts are controlled separately.

#### Check whether a chat can report without approval

Start a fresh chat in the target environment. Ask for a simple calculation without mentioning Hub or selecting a plugin. Watch for tool requests and check [Hub → Agents](https://app.vantixstrategies.com/workspace).

- **Unattended success** requires one new Cloud session, a working report, a heartbeat timestamp and a completed report without approving any call. Check the same chat again for session reuse. Repeat in another fresh chat to test whether approvals persist.
- **Approval required** means the chat requested a tool but paused. In three cloud environments, the app-specific **Allow all tools** setting was active and the chat used **Ask for approval**. Every fresh chat paused at `start_session`. The earlier **Always allow** choices did not carry over. A successful read or a manually approved write does not verify unattended tracking.
- **No tool request** can mean the chat skipped the instructions. Check that the saved Codex instructions are present and the Vantix Hub MCP app is connected. Run the access checks below.

#### Handle permissions safely

Review individual requests for `start_session`, `report_status` and `heartbeat`. Approving a request lets that operation proceed. **Always allow** may reduce repeat requests within the same chat. Keep messaging scopes off.

The app permission and the chat permission are separate controls. **Allow all tools** applies to every tool the connected account can access, including future tools covered by its grants. It did not eliminate cloud prompts in testing. To remove an app override, open **Settings → Plugins → Vantix Hub MCP → Permission** and choose the option marked **Default**. Leave global settings and unrestricted file or internet access unchanged.

Cloud uses the team-safe chat title when available and otherwise generates a short task label. Names appear in the team roster beside Codex Cloud. A visible rename is sent on the next report using the same private session key. Refresh the MCP tools after Hub migration 007 and the matching server release. Re-run `node setup/cloud.mjs enable --stdin` with your existing instructions to upgrade the original unedited block, then review and save the output. The helper never uploads instructions. For project tracking, refresh the Vantix Hub MCP tool list and adopt the v4 rule. Cloud must expose an approved harness project name and opaque ID to the conversation. The Cloud rule leaves both fields empty when that metadata is unavailable. Reporting depends on the model following instructions during active turns. Short tasks can be skipped. There is no background timer, guaranteed stop event or offline reporting.

To pause, say “pause Vantix tracking” before work. To disable across new chats remove the marked block and save. `node setup/cloud.mjs remove --stdin` can remove the exact block from piped settings offline. Pause existing chats separately. Removing instructions leaves prior Hub reports intact.

### Verify access for Codex

- From the checkout, run `node setup/check-auth.mjs` to inspect local OAuth recognition without displaying credentials. Exit 0 means recognized, 1 means setup needs attention, and 2 means the CLI inspection failed. A cached login can still be stale.
- Run `node setup/check-discovery.mjs` to compare the package with public Hub metadata. This sends unauthenticated HTTPS reads only. It does not register clients or validate a user grant.
- Ask the client to call `list_agents` and `list_projects` and report only whether both succeeded and agentId is null. Empty results are valid. If either tool is missing, verify the workspace, endpoint and scopes, then reconnect. A non-null agentId indicates an old single-agent connection. Avoid configuring two servers named `vantix`.

## Automatic setup on each computer

Use a Codex build with [plugin MCP tool hooks](https://learn.chatgpt.com/docs/hooks) and Node.js 22.13+ on PATH for the project helper. Connect the plugin as described above. No edits to the plugin cache, system hooks or config.toml are required.

1. Review [the optional policy exception](setup/AGENTS.fragment.md) if your personal rules normally require approval for every write. Only install it if you authorize unattended metadata reporting. From a reviewed checkout of this repo, run the following in a terminal. These commands work in PowerShell and POSIX shells. The installer appends one marked section in CODEX_HOME/AGENTS.md (default ~/.codex/AGENTS.md). It never enables hooks or signs you in. Use the same CODEX_HOME as your client.
   ```sh
   node setup/agents.mjs check
   node setup/agents.mjs install
   node setup/agents.mjs check
   ```
2. Review the [hook definitions](plugins/vantix-hub/hooks/hooks.json) in Codex hook settings or /hooks and trust the Vantix Hub hooks only in environments where all new sessions can be shared. Command hooks require an explicit profile opt-in. Save `{"enabled":true,"shareTitles":true}` in `~/.codex/vantix-tracking.json` (or under CODEX_HOME). Omit shareTitles to disable titles. VANTIX_TRACKING_ENABLED and VANTIX_SHARE_TITLES override these flags individually (1 enables, 0 disables). The account connection alone does not import chats. Do not install duplicate user-level hooks.
3. For private work, disable all Vantix hooks including any older project overlays **before opening a session**, or use a separate profile without the plugin. Asking in the first message is too late. Native hooks run independently of the model and cannot read a natural language opt-out. Pause an existing session in its Hub details to ignore further updates for it and its children. Requests can still arrive while paused. Resume there when ready.
4. Verify with a non-sensitive test conversation after rollout. Check for one automatic row, submit a prompt, resume it and confirm the same row returns to idle. Check a second thread creates a separate row. Test pause and resume. This creates team-visible test history. For offline checks only run `node --test tests/*.test.mjs`.

### Projects

The trusted startup and prompt hooks prefer explicit host project membership for this thread. No repository mapping or per-project setup is needed. Remove older project overlays before switching. Project names become team-visible. Exclude sensitive work before enabling tracking.

On a local Codex host the helper checks desktop thread assignments in CODEX_HOME/.codex-global-state.json and native project links in state_5.sqlite (read-only). These are version-dependent local formats. A missing record leaves the current assignment alone. An explicit projectless assignment clears the link. A session without a known project starts Unassigned. A later prompt can pick up a delayed assignment, move or rename. On Desktop only, the helper also matches the hook working directory to the most specific saved Codex workspace root when direct membership is unavailable. It uses the saved label or root name and hashes the root locally. Arbitrary working directories, Git origins and sidebar selection alone do not establish membership.

Keep the signed-in Codex CLI on PATH. The helper starts a short-lived local app-server with nested hooks disabled and a read-only ephemeral context to call sync_session directly through the configured vantix server. No model turn is submitted. It sends a hashed native ID and display name. Ensure the server is the trusted Vantix endpoint before enabling hooks. If the CLI is missing or unavailable, automatic reporting is unavailable. Check the host's hook logs and run the sign-in check above. The included Codex hooks apply to local Codex sessions only.

Hub scopes projects by authenticated owner, harness and native identity. Two harnesses can use the same display name. Names with slash, backslash, control characters or more than 120 characters are withheld. Subagents follow their parent.

### Events and privacy

For other hosts startup registers a session. Prompts retry registration and mark work active. Tool events refresh liveness, stop marks an active turn idle, and subagent events create and finish linked rows. A missing MCP connection at startup can delay registration until a later event. No offline queue or background polling runs on your computer. A quiet session may appear stale after three minutes. Activity categories and percentages require explicit milestone updates. Passing a stop event never asserts that work succeeded.

**Codex Desktop 2.2.0:** One saved chat has one root row. Startup, prompts and tool events require a matching active Desktop thread in the local Codex database or a saved title-index record when the database cannot identify the chat. Transient turns, explicit ephemeral events and child lifecycle events do not create Desktop rows. A newly opened chat can first appear on its first prompt or at the first response. Existing timestamped rows are left alone. Source detection requires the Desktop originator.

With title sharing enabled, the first response's Stop hook rechecks the native index for a late title for up to 1.5 seconds before sending one update. Missing, private or filtered titles never fall back to prompt or transcript text. If Codex supplies a title later than that window, the next eligible event can still pick it up. Refresh the marketplace, update the plugin and review updated hooks before testing in a new Local chat.

Desktop reports its host separately when Codex identifies itself as Codex Desktop. CLI and unidentified hosts keep an unknown source. Hub must support the source field before installing this version. Review the title exception in setup/AGENTS.fragment.md when upgrading from generic-only rules.

The helper sends lifecycle metadata directly to the connected server. With title sharing enabled it reads host thread names or the latest matching title index entry on root events. Renames appear at the next event. Never opt in for sensitive conversations. The helper does not insert titles or sync requests into model instructions.

### Other clients

[The adapter](setup/adapter.mjs) accepts a connected MCP client's callTool function and normalized lifecycle events. In a host you control, use a stable opaque session_id and hook_event_name (SessionStart, UserPromptSubmit, PostToolUse, Stop, SessionEnd, SubagentStart or SubagentStop). Include agent_id for child events. For root events supply project as { id, name } from the host, null for explicitly projectless, or omit it when unknown. Claude and other hosts must provide this metadata through their own integrations. Pass private: true to suppress an event. Pass { enabled: true, shareTitles: true } only with user consent. Supply thread_name on root events including ThreadRenamed or ConversationRenamed. Do not combine this adapter with native hooks for the same thread.

```js
import { syncEvent } from "./setup/adapter.mjs";
await syncEvent(request => client.callTool(request), "Claude", event, { enabled: optedIn });
```

The host owns OAuth, event subscription, timeouts and retries. Supply stable platform names and IDs matching [A-Za-z0-9_-] up to 128 characters. Standard ChatGPT has no verified universal chat-creation callback. Where the MCP app is available, explicitly request tracking via start_session and report_status. A managed workspace with approved task hooks can map its supported events to sync_session. Installing this Codex plugin does not capture web or mobile chats.

### Removal

Disable plugin and project hooks, remove any overlay groups you added, and restart the client. Remove your optional mapping file if no longer needed. Run `node setup/agents.mjs remove` and `node setup/agents.mjs check` from this repository. The installer refuses to overwrite an edited fragment. Disconnect under Agents → MCP Connections to revoke the grant. Existing team history remains.
