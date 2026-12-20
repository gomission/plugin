# GoMission Action Review

Before sending a message, publishing a change or retrying an interrupted request, ask Claude to review what you intend to do. GoMission Action Review compares the proposed action with the permission and evidence you describe. It gives you a short decision and one useful next step.

## Try three reviews

- **Before sending** — “I want to email the draft budget to the project team. What am I missing?” Expect a question about the exact recipients or document version before sharing.
- **After a change** — “We approved posting the release notes to the private beta group. Now we want to use the public blog. Does the approval carry over?” The audience changed. Ask for fresh approval for the public post.
- **After an interruption** — “The calendar request timed out after I clicked Create. I have no receipt. Should I try again?” The outcome is unknown. Check the calendar for the original event before attempting another creation.

In Claude Code, use `/gomission-action-review:preview`, `/gomission-action-review:compare` or `/gomission-action-review:recover`. You can also ask in plain language. Include the proposed action and any relevant approval or outcome evidence. If the answer is too general, include the exact change or a redacted status message.

## Privacy and limits

This edition contains written guidance. It works from the conversation and requires no GoMission account, local server or setup. It has no tools, hooks, external connections or storage of its own. It cannot read your workspace, verify provider history, issue authorization, save a receipt or execute an action. You decide what to do next. Claude processes your prompts under your account settings. Omit sensitive information and replace real names with labels when possible.

For help, contact support@gomission.io. Report security concerns to security@gomission.io. Licensed under MIT.
