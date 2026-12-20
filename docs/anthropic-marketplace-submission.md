# Preparing Mission for Anthropic’s directory

The [previous GitHub submission](https://github.com/anthropics/claude-plugins-official/pull/4416#issuecomment-5055966309) closed automatically. Use the [developer portal](https://claude.ai/directory/manage) for submissions. The [GoMission marketplace](../.claude-plugin/marketplace.json) continues to distribute the full Claude Code plugin from `plugins/mission`.

## Candidate

Use `gomission/plugin`, folder `directory/mission`, with a reviewed branch or tag containing these files. Check for an earlier submission under either folder before starting a new one. Do not install both editions together. They share the Mission namespace but have separate local stores.

This directory edition packages an action review skill, three commands and a local Node server. It excludes package downloads, automatic logging, shell commands, desktop discovery, external actions and hosted integrations. It imports the protocol and binding helpers from the published @gomission/mcp 0.3.0-beta.4 archive as bundled source, with its Apache license. The entry point is adapted for a separate advisory store.

## Reproduce

Run from the repository root in a clean environment with Node 20+ and Claude Code installed.

```sh
node --test test/*.test.mjs
claude plugin validate ./directory/mission --profile directory --strict
claude --plugin-dir "$PWD/directory/mission" mcp list
```

Use the three examples in the [listing](../directory/mission/README.md). For a synthetic miss, look up `gm-00000000000000000000000000000000` in a fresh home. Expect an unknown outcome. Never retry an external action based on a miss.

Follow the [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist) and [submission guide](https://claude.com/docs/plugins/submit). Local checks do not cover listing conflicts, human review or portal policy checks. Revalidate after any code change.
