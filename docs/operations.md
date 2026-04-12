# Operations

## Alerts to track

- blocked inbound message count
- blocked tool call count
- scanner error count
- median scanner latency

## Incident triage

1. Confirm route and policy hit.
2. Inspect scanner findings.
3. If false positive, adjust route thresholds only (not global bypass).
4. If scanner unhealthy, decide fail-open/fail-closed by route (`onScannerError`).

## Maintenance

- Keep scanner binaries pinned.
- Re-run test suite on OpenClaw upgrades.
