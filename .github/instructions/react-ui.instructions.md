---
applyTo: "src/pages/**/*.{js,jsx,ts,tsx},src/components/**/*.{js,jsx,ts,tsx}"
---

# React UI instructions (pages/components)

- Follow the existing component pattern: function component, default export, `PropTypes` for JSX components, Bootstrap layout primitives where already used.
- Keep UI in JSX for new components unless there is a clear reason to use TSX (match surrounding layer).
- Use `useTranslation()` and `t('...')` for every user-facing string; add keys to both `src/i18n/locales/en.json` and `src/i18n/locales/es.json`.
- Include the `SEO` component on new pages (title, description, path; add structured data for event pages).
- Preserve accessibility: semantic headings, labels for form controls, alt text for images, keyboard-accessible actions.
- Do not hardcode secrets, tokens, or environment-specific private URLs in components. Read config from env-backed modules.
- Handle async UI states explicitly: loading, success, empty, and error. Do not leave mocked `setTimeout` flows in production paths.
- Keep changes consistent with existing routing/i18n patterns in `src/App.jsx` (including multilingual aliases when applicable).
- Do not add style/nit-only churn; follow existing local formatting and Bootstrap/Tailwind usage.
- Flag security issues as `[CRITICO]/[ALTO]/[MEDIO]/[BAJO]` per `.github/copilot-instructions.md`.
