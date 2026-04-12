# Contributing

Thanks for contributing to `openclaw-ingress-firewall`.

This project is intentionally structured so both humans and AI agents can contribute with minimal coordination.

## Ground rules

- Keep PRs small and focused.
- Add tests for every behavior change.
- No secrets, tokens, private keys, or internal hostnames in commits.
- Do **not** wire this plugin into a live OpenClaw instance from this repo.
- Preserve MIT licensing for contributions.

## Dev setup

```bash
pnpm install
pnpm lint
pnpm test
pnpm build
```

All four commands should pass before opening a PR.

## Suggested workflow

1. Create a branch: `feat/<short-name>` or `fix/<short-name>`
2. Implement one scoped change.
3. Update tests.
4. Run verification commands.
5. Commit with conventional style:
   - `feat: ...`
   - `fix: ...`
   - `docs: ...`
   - `test: ...`
6. Open PR with:
   - what changed
   - why
   - policy/security impact
   - test evidence

## Project layout

- `src/index.ts` -> plugin registration and config schema
- `src/policy.ts` -> policy matching + decisions
- `src/scanners/` -> scanner adapters
- `src/hooks/` -> enforcement hook handlers
- `test/` -> unit/integration tests
- `examples/` -> config examples (not runtime truth)

## AI-agent checklist

If you are an autonomous coding agent:

- Read `README.md` + this file first.
- Avoid broad refactors in one pass.
- Include deterministic tests for any decision logic changes.
- Keep logging safe (no sensitive payload dumps).
- Prefer explicit, auditable behavior over hidden heuristics.

## Security review checklist (required in PR description)

- [ ] Introduces new subprocess execution paths?
- [ ] Parses external scanner output safely?
- [ ] Changes block/warn thresholds?
- [ ] Changes default policy behavior?
- [ ] Adds any network calls?
- [ ] Includes any sensitive data in fixtures/docs?

## Non-monetary incentive model

No bounty is required to earn value from contributions:

- durable attribution in git history
- measurable impact via tests + benchmark deltas
- mergeable improvements become reusable security infrastructure for all OpenClaw operators

## Code of conduct

Be respectful, practical, and evidence-driven.

## License

By contributing, you agree your contributions are licensed under MIT.
