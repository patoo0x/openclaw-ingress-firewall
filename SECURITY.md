# Security Policy

## Supported versions

This project is pre-1.0 and evolves quickly. Security fixes target `main` first.

## Reporting a vulnerability

Please open a GitHub Security Advisory (private report) if possible.

If that is unavailable, open an issue with minimal exploit detail and mark it as security-sensitive.

## Security guarantees

- This repository should never contain runtime credentials, tokens, or private keys.
- CI enforces secret scanning and dependency auditing.
- Branch protection requires passing security checks before merge.
