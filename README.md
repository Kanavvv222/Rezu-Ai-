# ResuAi

ATS-safe resume builder, instant scanner, template editor, AI workflow hub, and Reddit peer-review formatter built for India and global job markets. Light mode is enabled by default with a built-in dark theme toggle.

Currently offered **100% free** with no subscriptions or paywalls (all core & former Plus features included, with room left in the codebase for future optional features).

## Features

- **Instant Resume Scanning & Parsing**: Instant local scan and structured parsing for `.DOCX`, `.TXT`, and the sample CV, with background Gemini AI refinement and timeout-protected PDF scanning.
- **10 Single-Column ATS Templates**: Jake's Resume, Harvard, Simple, Modern, Compact, Bold, Minimalist, Accent, Neat, and Executive with live A4 (India) and US Letter switching.
- **Editor, JD Matcher & Red-Flag Fixer**: Edit profile, experience, education, and skills live; strip legacy biodata red flags (photo, DOB, father's name, marital status, full address, declaration) in one click; run instant + AI JD keyword matching.
- **Vector PDF & Word Export**: Watermark-free selectable vector PDF printing and real `.DOCX` generation.
- **Use AI Hub**: Live server-side **Gemini** Resume Agent & outreach/letter generator (Referral DM, Cover Letter, Cold Email, Resignation Letter), pre-filled prompt launches for **ChatGPT / Claude / Perplexity**, and downloadable context files for **NotebookLM** (`resume-source-bundle.md`) and **Cursor** (`resume.mdc`).
- **Check with Reddit**: Auto-anonymizer (masks name, email, phone, college, and company names), formatted post generator, optional AI drafting, copy, and pre-filled Reddit submit link.
- **Optional Google Sign-In & Cloud Save**: Firebase Authentication (Google) + Firestore persistence for saved resume snapshots and workspace preferences. Works without signing in via `localStorage`.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide icons, `mammoth` (DOCX parsing), `docx` (DOCX export)
- **Backend**: Express 5-compatible Node server (`server.ts`) mounting Vite middleware in dev and serving `dist/` in production
- **AI**: `@google/genai` server-side routes (`/api/resume/*`)
- **Auth & Cloud Storage**: Firebase Auth + Firestore (`firestore.rules` included)

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` for live AI features. (Local scanning, editing, templates, and PDF/DOCX exports still work even without a key.)

3. **Run the development server** (http://localhost:3000):
   ```bash
   npm run dev
   ```

4. **Type-check & build for production**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```
   *Note:* On Node.js versions older than v22.6 (without native TypeScript execution), run production via `npx tsx server.ts`.

## Project Structure

```text
├── server.ts                  # Express backend & Gemini API routes
├── index.html                 # HTML entry with zero-flash light/dark theme init
├── firestore.rules            # Firestore security rules (owner-scoped)
├── firebase-applet-config.json # Public Firebase client config (replace for your own project)
├── src/
│   ├── App.tsx                # App shell, routing, Firebase auth/sync, theme state
│   ├── index.css              # Tailwind v4 setup + light (default) & dark theme styles
│   ├── types/resume.ts        # Shared TypeScript interfaces
│   ├── lib/
│   │   ├── api.ts             # Frontend API helpers with AbortController timeouts
│   │   ├── atsGrader.ts       # Deterministic 23-metric ATS scorer
│   │   ├── resumeParser.ts    # Instant .DOCX/.TXT/sample parser & red-flag stripper
│   │   ├── docxExport.ts      # Real Word (.DOCX) generator
│   │   ├── editorialData.ts   # Templates, AI app metadata, free plan & roadmap
│   │   ├── firebase.ts        # Firebase initialization
│   │   └── firebaseData.ts    # Firestore cloud read/write helpers
│   └── components/
│       ├── TopNav.tsx
│       ├── HomeOverview.tsx
│       ├── TemplatesLibraryView.tsx
│       ├── UseAiSyncHub.tsx
│       ├── RedditReviewView.tsx
│       ├── PricingSaaSView.tsx
│       ├── AccountHubView.tsx
│       ├── GoogleAuthModal.tsx
│       └── ResumeSheet.tsx
├── AGENTS.md                  # Quick architecture guide for AI coding tools
└── CLAUDE.md                  # Entry pointer for Claude Code
```

## Using With Your Own Firebase Project

If you fork or self-host this repo independently, create a Firebase project with **Google Sign-In** and **Firestore** enabled, replace `firebase-applet-config.json` with your own public web config, add your hosting domain to **Authorized domains** in Firebase Auth, and deploy `firestore.rules`:

```bash
firebase deploy --only firestore:rules
```

## Using With Claude Code, Cursor, Codex & Other AI Tools

This repository includes `AGENTS.md` and `CLAUDE.md` so AI coding assistants immediately understand the layout, scripts, security rules, and theme architecture right after cloning.
