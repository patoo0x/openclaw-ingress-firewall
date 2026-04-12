# Rollout Guide

## Phase 1 (canary)

1. Keep plugin disabled in production config.
2. Enable only in staging/sandbox.
3. Set `warnOnly: true` for first pass.
4. Collect false positives for 3-7 days.

## Phase 2 (enforcement)

1. Set Tier A routes (`pulse`, hooks) to strict thresholds.
2. Keep Tier B (`discord internal`) warn-first if needed.
3. Flip `warnOnly: false`.

## Rollback

- Set `plugins.entries.ingress-firewall.enabled = false` and restart gateway.
- Keep the plugin installed for forensic review.
