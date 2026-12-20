---
description: Save one pending local review on explicit request, without authorizing or dispatching the action.
disable-model-invocation: true
---
Only proceed if the user explicitly requests a local save. Call mission_status and match a supported action class. Show the target and summary, explain that local storage is plaintext and ask for missing details or confirmation if ambiguous. Omit secrets. Use request_approval once with action_class, target and summary. Return the actual pending ID and expiry. No external actions. If unavailable or interrupted, stop and explain what remains unknown.
