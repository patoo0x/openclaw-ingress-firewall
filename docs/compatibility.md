# Compatibility

- Target OpenClaw: `>=2026.4.0`
- Requires plugin hooks:
  - `before_agent_reply`
  - `before_tool_call`

## Optional integrations

- `steg-sanitizer` script (python)
- external scanners via command adapters

If optional scanners are missing, behavior follows route `onScannerError` policy.
