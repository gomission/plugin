# Mission

Before sending an email or publishing a post, check exactly what would change and who would see it. Mission turns your draft into a review you can inspect. In Claude Code, you can save the proposal on this computer and check its receipt after a restart.

## Try it

1. “Review a draft announcing a Friday release to our customers. What details are missing? Don’t save anything.” Expect a preview and questions about the audience and wording.
2. “Save a pending review for a public post to the demo board saying ‘Preview starts Friday’. Do not publish.” Expect a local review ID. Keep it for the next step.
3. “Look up the review ID I just saved. Did the post go live?” Expect a pending status and a suggestion to check the provider. The receipt alone cannot establish delivery.

In Claude Code use `/mission:review` for a preview, `/mission:hold` to save a proposal, and `/mission:receipt` with the full ID for a lookup. A changed proposal needs a new review. Never infer permission from a chat reply, a receipt, or a matching hash. Mission cannot send, publish, authorize or stop actions made through other tools.

## Requirements and limits

The text review works with the information you provide. Local tools require Node.js 20 or newer on PATH and a host that can start a local MCP server. Claude Code is the tested target. Claude on the web cannot launch this local server. In a session without tools, you can still prepare a review in chat. No Mission account, API key, payment or network service is required.

If saving is unavailable, check that Node is installed, the plugin is enabled and the current user can write to their home directory. Restart Claude Code after setup. If a lookup fails, check the ID and use the same operating-system account. Check the provider’s own history before retrying an interrupted action.

## Data and permissions

The plugin runs bundled JavaScript with Node over standard input and output. It does not download code at launch, install hooks, contact a provider or read your inbox. It provides three tools for status, saving a proposed action and looking up one local review. Claude receives tool results in your session. Your Claude account settings govern chat history.

Saving writes the target, action class, summary, time, ID and binding metadata in plaintext to `~/.gomission-review/<id>.json`. Targets and summaries can contain personal information. Use sample names during evaluation and keep credentials and sensitive details out of proposals. Files share a store across projects for the same OS user. They remain until you delete them. The ten-minute binding expiry does not delete the file or grant permission. The lookup shows limited metadata and cannot verify the author of a local file. Remove the corresponding JSON file to delete a local review. Removing the plugin leaves existing files in place.

This edition does not read earlier Mission workspaces or desktop receipts. Its local review IDs apply only to this edition.

## Support and licensing

Contact support@gomission.io for help or security@gomission.io for security reports. Omit private proposals and credentials. Plugin documentation and prompts use the MIT license. Server code, including main.mjs, uses Apache-2.0 and includes the protocol and action binding helpers from @gomission/mcp 0.3.0-beta.4. See LICENSE and server/LICENSE.
