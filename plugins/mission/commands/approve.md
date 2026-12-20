---
description: "Prepare a Mission review and return its receipt"
argument-hint: "<intent> --class ACTION_CLASS"
---

# /mission:approve

1. Check `mcp__gomission__mission_status` and confirm the intended workspace. If unavailable, stop and suggest `/mission:doctor`.
2. Ask for missing action class, destination, exact change and scope. Never default an unknown action to a draft. Show the proposed class and effect for review. Keep secrets out of the summary.
3. Use `mcp__gomission__request_approval` with the supported action_class, summary and optional evidence string. Report any error without claiming a decision.
4. Return the hold and receipt ID. Suggest `/mission:receipts --id <id>`. A review receipt does not authorize execution. Stop here. A separate executor must validate current authority for the exact action before any external call.
