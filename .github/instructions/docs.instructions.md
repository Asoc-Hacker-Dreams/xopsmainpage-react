---
applyTo: "docs/**/*.{md,mdx}"
---

# Documentation instructions

- Docs must be factual and match the code/config. Do not document secrets or real credential values; use placeholder names.
- Architecture/operational decisions require an ADR in `docs/` (or `docs/adr/`) with context, decision, consequences, and status.
- When documenting deploy/ops flows, include the contract: dry-run + explicit confirmation + Gate2 before production impact.
- Note zone boundaries and controls when relevant (browser, edge/hosting, backend integrations, CI/CD, secrets).
- Keep runbooks actionable: prerequisites, commands, expected result, rollback/abort conditions.
- Prefer updating existing canonical docs (`ARCHITECTURE.md`, `INTEGRATIONS.md`, `SETUP.md`, etc.) over creating duplicates.
- Use clear file paths/links and concise language; avoid speculative claims not backed by the repo.
