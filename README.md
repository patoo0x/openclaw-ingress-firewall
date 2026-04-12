# Ingress Firewall (OpenClaw Plugin)

Policy-driven middleware guardrails for inbound OpenClaw traffic.

## What it does

- Scans inbound text before model execution (`before_agent_reply`)
- Scans risky tool calls before execution (`before_tool_call`)
- Applies route-aware enforcement policy (allow/warn/block)
- Supports local text scanner and pluggable external scanners
- Supports optional adapter to existing `steg-sanitizer` script

## Design goals

- Reusable across any OpenClaw instance
- Fail-closed for strict routes
- Channel/agent/tool-aware policy matching
- No automatic activation on install

## Install (local path)

```bash
openclaw plugins install --link /path/to/openclaw-ingress-firewall
```

## Build

```bash
pnpm install
pnpm build
```

## Configure

```json5
{
  plugins: {
    entries: {
      "ingress-firewall": {
        enabled: false, // keep false until approved
        config: {
          enabled: true,
          warnOnly: false,
          riskyTools: ["web_fetch", "browser", "pdf", "image", "read"],
          scanners: {
            localText: { enabled: true },
            stegSanitizer: {
              enabled: true,
              command: "python3",
              scriptPath: "~/.openclaw/skills/steg-sanitizer/sanitize.py",
              timeoutMs: 5000
            }
          },
          routes: [
            {
              id: "pulse-strict",
              match: { agentId: "pulse" },
              warnAt: "LOW",
              blockAt: "MEDIUM",
              onScannerError: "block"
            },
            {
              id: "discord-internal-balanced",
              match: { channelId: "discord" },
              warnAt: "MEDIUM",
              blockAt: "HIGH",
              onScannerError: "warn"
            }
          ],
          fallback: {
            warnAt: "MEDIUM",
            blockAt: "HIGH",
            onScannerError: "warn"
          }
        }
      }
    }
  }
}
```

## Notes

- For strict customer-facing routes, set `onScannerError: "block"`.
- For internal team routes, start with warn-first and tighten later.
- This repo ships middleware only. It does not auto-wire itself into any running OpenClaw instance.

## License

MIT
