---
applyTo: "src/adapters/**/*.{ts,tsx},src/api/**/*.{ts,tsx},src/hooks/**/*.{ts,tsx},src/contracts/**/*.{json,ts}"
---

# TypeScript adapters / API / hooks instructions

- New adapters and API/BFF code must be TypeScript (`.ts`/`.tsx`) with explicit types; keep public types in `types.ts` or contract-aligned interfaces.
- Use the existing adapter layout: `src/adapters/{service}/client.ts`, `types.ts`, `index.ts`. Reuse the browser singleton; do not create ad-hoc client instances in UI.
- External calls must have bounded timeouts and safe failure behavior. Preserve/use circuit-breaker patterns for remote services (e.g., TriskelGate).
- Validate and narrow unknown API responses before using them; do not trust external payload shape.
- Never log or persist secrets, tokens, or full PII. Keep credentials in vault/GitHub secrets; env vars carry names/config only.
- Contracts are source-of-truth: when changing request/response shapes, update `src/contracts/*` (versioned) and the adapter types together.
- Keep hooks side-effect safe (cleanup, abort/guard stale async updates, explicit error states).
- Prefer small, testable pure functions for mapping/validation logic; add/update tests for contract and failure paths.
- Flag findings with `[CRITICO]/[ALTO]/[MEDIO]/[BAJO]` and note the affected zone (client, integration, CI/CD, secrets).
