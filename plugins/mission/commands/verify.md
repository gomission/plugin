---
description: "Verify Mission's MCP boundary and Trust Graduation config"
allowed-tools: ["Bash(npx -y @gomission/mcp@0.3.0-beta.4 verify)"]
---

# /mission verify

Check the separate Claude Desktop configuration. The plugin can work without a Desktop entry. A local advisory server cannot authorize execution.

## Execution

```!
npx -y @gomission/mcp@0.3.0-beta.4 verify
```

Report only the mode and verification result. Omit secrets and private paths. Use `/mission:doctor` to check the active plugin separately.
