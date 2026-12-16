---
applyTo: ".github/workflows/*.{yml,yaml}"
---

# GitHub Actions / workflow instructions

- Treat workflows as security-sensitive (supply chain + secrets boundary). Use least-privilege `permissions` and avoid broad defaults.
- Secrets must come from GitHub secrets/vault-injected secrets only; never echo secrets, write them to artifacts, or pass them to untrusted fork PR contexts.
- Pin third-party actions to trusted versions/SHAs per repo policy; prefer maintained official actions.
- Any deploy/release/infra step must follow the contract: dry-run first, explicit human confirmation, Gate2 approval before production impact.
- Container/image build steps must produce multi-arch artifacts (`linux/amd64` + `linux/arm64`) unless a time-boxed ADR documents an exception.
- Keep workflows deterministic and auditable: explicit env names, no hidden side effects, clear job names, and failure on unsafe conditions.
- Validate workflow changes locally/mentally for shell quoting, untrusted input (`github.event.*`), and script injection risks.
- Do not comment style/nits; report real issues with `[CRITICO]/[ALTO]/[MEDIO]/[BAJO]` severity and affected zone.
