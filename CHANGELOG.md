# Changelog

## 0.2.0-beta.4

- Use @gomission/mcp@0.3.0-beta.4 for local startup, installation and verification.
- Stop at advisory review and reconcile missing receipts with provider history before retrying.

## 0.2.0-beta.2

- Write session logs only to an explicitly selected existing workspace/file, with no personal-directory fallback.
- Pin the local MCP adapter to reviewed 0.2.3, which contains workspace chat isolation safeguards.
- Document disabled chat forwarding and retired legacy hosted endpoints.
- Add synthetic workspace tests, private security reporting and read-only CI.
