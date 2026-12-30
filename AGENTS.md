# AGENTS.md — ResuAi

Concise repo guide for AI coding assistants (Codex, Cursor, Claude Code, etc.).

## Commands
- `npm run dev` — Starts Express + Vite middleware dev server (`tsx server.ts`) on port `3000`.
- `npm run lint` — Runs TypeScript check (`tsc --noEmit`).
- `npm run build` — Builds production frontend into `dist/` (`vite build`).
- `npm start` — Runs `node server.ts` (or `npx tsx server.ts` on older Node versions).

## Architecture
- **Frontend SPA**: `src/App.tsx` switches between 6 views (`home`, `templates`, `pricing`, `use-ai`, `reddit`, `account`). Top navbar intentionally keeps 4 primary links: `Product Templates`, `Pricing`, `Use AI`, `Check with Reddit`.
- **Theme**: Light mode is default (`html.theme-light`), dark mode is `html.theme-dark`. Persisted in `localStorage` key `resuai_theme_v1`. Light overrides live in `src/index.css` — never override styles inside `.resume-paper-sheet`.
- **Backend**: `server.ts` serves `/api/*` routes using `@google/genai` (`GEMINI_API_KEY` stays strictly server-side).
- **Firebase**: `src/lib/firebase.ts` and `src/lib/firebaseData.ts` handle Google Sign-In and Firestore sync. `firestore.rules` locks `plan` to `'free'` on create and keeps it immutable on update.
- **No paid checkout UI**: All subscriptions, Pro, and Lifetime tiers were removed; core/Plus features are free (`PricingSaaSView.tsx` + `FUTURE_ROADMAP_ITEMS`). Legacy billing endpoints remain optional/unused in `server.ts`.

## Conventions & Safety
- Never commit `.env` files or API keys. Keep secrets server-side only.
- Never show fake connection states, fake timestamps, or simulated payment upgrades.
- Wrap external AI fetches in `src/lib/api.ts` using `fetchWithTimeout` so UI never hangs.
- Run `npm run lint` and `npm run build` after changes.
