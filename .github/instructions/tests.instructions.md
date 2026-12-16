---
applyTo: "**/*.test.{js,jsx,ts,tsx},**/*.spec.{js,jsx,ts,tsx},src/test/**/*,tests/**/*,e2e/**/*"
---

# Tests instructions

- Use Vitest + React Testing Library patterns already present; place tests near components (`__tests__`) or in existing test locations consistently.
- Test behavior and contracts, not implementation details. Cover success, failure, empty, and edge states for changed logic.
- For integration/adapter changes, mock network boundaries; assert timeouts, error mapping, and circuit-breaker/fallback behavior where relevant.
- Do not weaken assertions to make flaky tests pass. Fix the root cause or mark the limitation explicitly.
- Keep tests deterministic: no real secrets, no real external services, no time-dependent flakiness without control.
- Maintain or improve coverage; run `npm test` / `npm run test:coverage` for meaningful changes.
- Name tests clearly by user-visible behavior or contract (e.g., "shows error when checkout status fails").
- Review findings must use `[CRITICO]/[ALTO]/[MEDIO]/[BAJO]` severity labels (see `.github/copilot-instructions.md`).
