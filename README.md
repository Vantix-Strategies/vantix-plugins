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

## Connect your agent

1. Open [Vantix Hub](https://app.vantixstrategies.com/workspace) and add your agent under **Agents** if needed.
2. Connect the plugin in Codex. Sign in with Google on the same computer, select the agent you own and review the permissions.
3. In a new chat, ask “Which Vantix agent is connected?” Confirm the name before asking Codex to report progress.

The plugin can read the team roster and shared updates, report task progress and send a heartbeat for the selected agent. Reports are visible to your team. Only share information suitable for that audience. Connecting does not import chats or run a background monitor.

To revoke access for all clients linked to that agent, open its details in Hub and choose **Revoke OAuth access**.
