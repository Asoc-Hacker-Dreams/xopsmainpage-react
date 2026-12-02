# R2 — Code review: PR #234 (archivar Dubái 2026 y publicar Dubái 2027)

Branch `web/archive-2026-dubai-2027` · base `origin/main` · fixes committed in `ae213a6` (not pushed).

Verdict: APPROVE

(Approve is conditional on the fixes in `ae213a6` being included. Nothing blocking remains. The decided points were left untouched: no exact 2027 date (`exactDate: null`), agenda gaps not filled (10 talks), no registration, no Event JSON-LD on /dubai, no CFP block while `cfp.open === false`, newsletter via `mailto:`, numbers only from repo data.)

Findings:

- [major] src/components/DubaiProgrammeTimeline.jsx:~75 / src/pages/Dubai2026Archive.jsx:~46 — the archive of an already-past event still offered the "add to calendar" (.ics) button. Fixed: new `showCalendar` prop (default `true`, so any other consumer is unaffected); the archive passes `showCalendar={false}`. Covered by a new test.
- [major] src/i18n/locales/{en,es}.json `cityEvent.dubaiProgramme.summitDisclaimer` / `sessionInSpanish` — archive copy still read as upcoming ("timings may change", "any language change will be announced"). Fixed: both strings rewritten in the past tense / as-scheduled wording in en and es. Covered by a test that rejects `timings may change|will be announced|to be announced`.
- [major] src/App.jsx:71 (cityPath / routeCity / isArchivePage / isCityPage) — nginx `try_files` 301s the prerendered dir to `/dubai/2026/`; with the trailing slash the pathname did not match, so the archive rendered the generic hero and the wrong navbar. Fixed: pathname is normalised (`replace(/\/+$/, '') || '/'`) before the city/archive checks.
- [minor] src/App.jsx (Dubai navbar) — NavLink active-state bugs: at `/dubai` three items got `aria-current="page"` (hash is ignored by `isActive`) and "Dubai 2027" stayed active at `/dubai/2026`. Fixed: `end` on the `/dubai` NavLink, `#newsletter` / `#patrocinio` entries are plain `Link`s, navbar CTA in Dubai context is a `Link` to `/dubai#newsletter`.
- [minor] src/pages/Dubai2027Page.jsx / Dubai2027Page.css — newsletter: status messages were concatenated, the email field had no `aria-invalid`, and the submit button had no visible focus style. Fixed: only the current status is shown (`opened` prefix only when `status === 'ok'`), `aria-invalid` on error, `:focus-visible` outline on the button and a red border for the invalid field. Covered by a new test (invalid email → message + `aria-invalid`).
- [minor] src/i18n/locales/{en,es}.json `dubai2027.numbers.text`, `cityEvent.mediaPartners.intro`, `cityEvent.dubaiSpeakers.intro` — numbers copy attributed sponsor/media-partner counts to "the programme"; the two intros read as upcoming. Fixed: reworded in en and es; en/es key parity re-checked (no keys in one and not the other, no raw keys rendered, interpolations and `_one/_other` plurals resolve).
- [minor] src/i18n/locales/{en,es}.json — orphaned keys: `registration.*`, `cityEvent.dubaiProgramme.disclaimer`, old Dubai `cityEvent.*`. Not fixed, because removing them is cleanup with no user impact and risks churn in a PR that must stay reviewable; safe to delete in a follow-up.
- [minor] src/adapters/triskelgate/client.ts, types.ts — the `/api/registro` method is now unused (the form and `/registro` route are gone). Not fixed, because it is an adapter contract with tests and may still be wanted for 2027; follow-up decision for the owner.
- [minor] src/data/cityEvents.js (`dubai`: `dateRange`/`startDate` 2026-11-30, 2026 Sessionize `cfpUrl`) and `TicketModal.getCountdownTargetDate` — stale 2026 data; on the root domain the countdown could pick the already-past Dubai date. Not fixed, because the countdown/ticket flow is Madrid-driven and out of scope here; flag for a follow-up. `src/utils/dubaiCalendar.js` also still references the Dubai host (now unused by the archive).
- [minor] src/i18n/locales (`dubai2027.noTickets`) — "tickets open later" is a soft promise about 2027. Not fixed, because it is product copy the owner decided; flagging only.
- [minor] src/i18n/locales (`dubaiSponsors.disclaimer`) — claims "Logos are shown with the authorisation of each company". Not verified from the repo. Not fixed, because only the owner can confirm it; needs confirmation before launch.
- [minor] ARCHIVE_STRUCTURE.md:127 — names the two speakers whose sessions did not take place (Harmeet Singh, Tanvi Mittal), while the served site deliberately does not. Not fixed, because it is an internal doc, not served; mentioned so nobody copies it into public content.
- [minor] Dubai2026Archive.jsx — hreflang en/es alternates point to the same URL (single-URL i18n by client-side language), and the "30 NOV · MON" kicker is hardcoded. Not fixed, because both match how the other city pages behave today; harmless.
- [minor] Dubai2027Page.jsx — the mailto flow reports `ok` even when no mail client handles the link. Not fixed: documented/decided behaviour (newsletter via `mailto:`); the visible alternative address line covers it.

Verified OK (no action): broken links/anchors (`#agenda #ponentes #patrocinadores #media-partners #newsletter #patrocinio #numbers` all exist); redirects (`/registro`, `/registration` → `/dubai`; `/agenda`, `/summit`, `/Summit`, `/ponentes`, `/events/x-ops-conference-dubai-2026` → `/dubai/2026`; `/events/…/buy` → `/dubai`) with no loops; `TicketModal` Dubai tier → `/dubai`; prerender/sitemap routes; sponsorship dossier PDFs exist and open; 10 speakers = 10 sessions; no Harmeet/Tanvi/MetLife text in served content; Archive JSON-LD has valid dates/offset and is generated from repo data; no Event JSON-LD on /dubai; Madrid postponement copy intact; no `undefined` rendering.

Tests run:
- `npx vitest run` → Test Files 43 passed (43), Tests 453 passed (453) (after the fixes)
- `npx vite build` → ✓ built, succeeds
- `npx eslint src` → exit 1, with hundreds of errors that are **pre-existing and outside this PR** (e.g. `semi` in `*.test.jsx`, TS files `*.ts/*.tsx` that the config parses as JS: `src/adapters/triskelgate/*.ts`, `Analytics.tsx`, `Speaker.tsx`…; `react/no-unescaped-entities` in `pages/archive/**`). Linting only the files this PR touches (`App.jsx`, `DubaiSponsors2026.jsx`, `EditionsSection.jsx`, `TicketModal.jsx`, `DubaiProgrammeTimeline.jsx`, `data/dubai*.js`, `CityEventPage.jsx`, `Dubai2026Archive.jsx`, `Dubai2027Page.jsx`, `Home.jsx`, `termsContent.js`, `DubaiPages.test.jsx`) → 19 errors, all `security/detect-object-injection` (accepted, not "fixed") except two in `TicketModal.jsx` (`eqeqeq` line 388, `no-empty` line 968) that are in lines this PR does not modify. No new class of lint error was introduced.
- i18n parity script (en vs es, recursive keys) → missing in es: `[]`, missing in en: `[]`.

Notes for R3:
- Newsletter: `mailto:info@xopsconference.com?subject=…&body=…`; the user-typed email goes through a regex check and `encodeURIComponent`. No network call, no data stored.
- Static PDF downloads in `public/dossier/` (EN/ES sponsorship dossier); external links use `rel="noopener noreferrer"`.
- `/registro` and `/registration` redirects are client-side only (SPA `Navigate`); nginx serves `index.html` for them, so no server redirect exists.
- Archive JSON-LD is built from repo data (speaker photo and LinkedIn URLs, sponsor/partner URLs); `EventScheduled` for a past event is valid. No Event JSON-LD on `/dubai`.
- No new third-party scripts; analytics remain gated by `ConsentContext`.
- The R2 fixes in `ae213a6` have not been seen by R3 yet: App.jsx routing/navbar logic, `showCalendar` prop, newsletter status/aria changes, and copy rewrites.
- `R2-REVIEW.md` and `.r2-review-brief.md` are intentionally uncommitted.
