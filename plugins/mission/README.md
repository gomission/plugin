# Mission — Claude Code Plugin

Mission is the Trust Graduation gate for agentic work. Claude prepares real work. Mission decides what Claude is allowed to do by action class, evidence, approval, and receipt. This plugin targets Mission Pro/Team and Mission Gate; Mission Lite is deliberately local-only and does not expose consequential tools.

This plugin gives Claude Code a today/week/month execution surface backed by the Mission MCP server.

## Install

```
/plugin marketplace add gomission/plugin
/plugin install mission@gomission
```

The plugin wires `gomission` to a local Mission MCP server via `npx -y @gomission/mcp@0.2.3 serve`. The exact version is pinned so a future npm release is not silently selected. This local stdio connection does not perform a hosted sign-in. Review package updates before changing the pin.

Commands are **surface-agnostic** — they try the structured Mission tool first (`mission_today`, `mission_open_loops`, etc.) and fall back to `mission_ask` (natural-language proxy to the local Mission web instance) when the structured tool isn't exposed. Local serve exposes only `mission_ask` + the four gate tools; the hosted remote endpoint exposes the full structured surface. Either works.

**Note on `mission_ask`:** it proxies to a local Mission web instance on `http://127.0.0.1:8814`. Start it with `mission web 8814` in a separate terminal. If the web instance isn't running, `mission_ask` returns a clear error and the plugin surfaces it verbatim.

**Optional: opt into wrap enforcement**

If you also have other consequential MCP servers (Gmail, Slack, etc.), run:

```
/mission:install --wrap
```

This uses `@gomission/mcp install-claude --wrap` to intercept those MCPs at your user-config layer with an approval ceremony.

**Optional: use the hosted remote MCP**

The legacy `https://gomission.io/mcp/` endpoint is retired. The separate legacy `https://claude.gomission.io/mcp/` endpoint is also retired. Do not use either as a fallback or paste bearer tokens into chat. The package's default remote URL is legacy; remote setup remains unavailable until an operator supplies a reviewed, active endpoint and its supported sign-in flow. This plugin's default remains local stdio.

## Optional daily log

The Stop hook is off unless you explicitly set one of these environment variables for the session:

- `MISSION_DAILY_LOG=/absolute/path/to/daily-log.md` selects that existing file.
- `MISSION_WORKSPACE=/absolute/path/to/workspace` selects the existing `trackers/daily-log.md` inside that workspace.

`MISSION_DAILY_LOG` takes precedence. A missing, relative, unwritable or symlinked log is ignored; an invalid explicit file never falls back to another workspace. The workspace tracker directory must remain inside the selected workspace. The hook creates no files or directories and never searches home-directory projects. It appends only the local date/time and a “session closed” marker, not conversation content.

## Commands

Slash commands are namespaced under `mission:`. Type any of:

- `/mission:mission` — required `mission_status` first-call + today's answer
- `/mission:today` — reshapes `mission_today` into a compact ship / reply / state / next block
- `/mission:week` — client-side synthesis over open loops, drafts, and receipts (until Mission ships a server-side week tool)
- `/mission:month` — client-side synthesis over `mission_search` sweeps + receipt coverage + drift zones
- `/mission:approve <intent>` — walks a planned action through the Trust Graduation ceremony (`mission_classify` → `request_approval` → `mission_check_approval` → `log_action` → `get_receipt`)
- `/mission:drafts` — `mission_draft_queue`
- `/mission:loops` — `mission_open_loops` with silent-5+-days flag
- `/mission:receipts` — `mission_receipts` coverage + recent evidence, or `--id` for a specific receipt
- `/mission:review <title|ref>` — creates or opens an approval packet
- `/mission:install [--wrap|--local|--remote]` — escalate the boundary
- `/mission:verify` — confirm boundary is live
- `/mission:doctor` — diagnose install + surface next actions

## Agent

- `mission-executor` — walks any planned consequential action through the Trust Graduation ceremony. Used by `/mission:approve` and by the mobile "run on desktop" relay for custom prompts.

## Skills

- `today-prompt` — reshapes `mission_today` into Ronen's voice
- `week-prompt` — client-side synthesis over open_loops + draft_queue + receipts + today
- `month-prompt` — client-side synthesis over search sweeps + receipts + drift
- `custom-run` — converts a free-form instruction into a Mission-executable intent

## Trust Graduation

Nothing external happens without approval. Mission does not execute — it gates. The tool that performs the work (Gmail, Slack, publish, etc.) runs only after `mission_check_approval` returns `should_proceed = true`. Receipts are the truth. A run with no receipt is a failed run.

## Ground rules

- Prompts are grounded in Mission state. If state is unreachable, commands refuse and point at `/mission:doctor` rather than fabricating.
- Voice on all generated text: short sentences, no em dashes, declarative, concrete.
- Trust Graduation applies to every consequential action. The ceremony is the product.

## Links

- Mission for Claude: https://claude.gomission.io/
- MCP package: https://www.npmjs.com/package/@gomission/mcp
- Trust Graduation: https://trustgraduation.org/
- Mission Gate 0.2 profile: https://trustgraduation.org/profiles/mission-gate/0.2/
- Mission Lite: https://gomission.app/

## Chat availability

MCP 0.2.3 keeps advisory holds and receipt tools available. Local chat forwarding is disabled pending a supported workspace-scoped desktop authentication handoff. Status probing requires an explicit absolute `MISSION_WORKSPACE` and explicit loopback `MISSION_LOCAL_URL` or `MISSION_LOCAL_PORT`; the adapter verifies workspace identity and never assumes port 8814 belongs to the selected workspace.
