---
name: vantix-pages
description: Publish a self-contained HTML file as a public Vantix Page or manage a page you own with Vantix Hub MCP.
---

Use the connected Vantix Hub account and its Pages permissions. If the tools are missing, reconnect the plugin with the Pages scopes and verify publishing is enabled on the Hub.

- Prepare a single UTF-8 HTML file up to 128 KiB. Inline CSS and JavaScript and embed any necessary images or fonts. Published pages run in a sandbox with external resources and forms blocked.
- Publish only when the user asks to share the file publicly. Inspect it for credentials or private data before sending it. Ask before publishing if you find material that might be private.
- To create a page, call `publish_page` with the title, requested slug and complete HTML text. Slugs use letters, numbers and hyphens. Return the public URL from the tool.
- To edit a page, call `list_published_pages`, identify the intended page and pass its ID and revision to `publish_page` along with the desired title and slug. Send HTML only when replacing the file. Changing the slug retires the old URL.
- If a save reports a revision conflict or the outcome is uncertain, list the user's pages again before deciding whether to retry.
