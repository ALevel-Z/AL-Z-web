# AL-Z Web

<p>
  <a href="https://github.com/ALevel-Z/AL-Z-web/actions/workflows/ci.yml">
    <img src="https://github.com/ALevel-Z/AL-Z-web/actions/workflows/ci.yml/badge.svg" alt="Web CI" />
  </a>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright" />
</p>

Offline-first Progressive Web App for Sri Lankan G.C.E. Advanced Level Z-score calculation, goal planning, and subject analytics across all six streams. Independently developed; not affiliated with the Department of Examinations (DoE) or the University Grants Commission (UGC).

## Status

P0/P1 web foundation implemented and verified by unit and Playwright browser tests (manual parameter calculator, target Z solver, synthetic scenario envelope demo, 62-code subject catalog, trilingual UI architecture, PWA offline shell, SHA-256 dataset loader, and Cloudflare Pages deployment prep). Sinhala and Tamil translations are draft strings pending native-speaker review. No official DoE dataset is currently published; Cloudflare Pages live hosting awaits owner project connection, and Supabase backend integration is deferred to P1/P2.

## What it does

- **Manual Z-score calculator (`User-supplied parameters`):** enter raw marks (0–100), subject means, and SDs to compute individual subject Z-scores and the overall 3-subject Z-score locally in the browser with zero network transmission.
- **Target Z-score solver:** given a target Z-score, two known marks, and three subject parameters, solves for the required third-subject mark and distinguishes parameter-level infeasibility from official exam impossibility.
- **Scenario envelope demo (`Synthetic fixture`):** illustrates multi-scenario conservative Z envelopes using clearly labelled synthetic data (not official DoE statistics).
- **62-code subject catalog & provenance panel:** searchable union catalog of all 62 Sri Lankan A/L subject codes with 6 stream filter presets (navigation only, `Eligibility: Not checked`), rejecting code `13` (General English) and duplicate history variants (`25A`/`25B`/`25C`), plus live dataset release status.
- **English, Sinhala, and Tamil UI (`en`, `si`, `ta`):** persistent language switcher, localized digit normalization to ASCII, and a draft-translation notice banner pending native-speaker review.
- **Offline PWA & verified dataset loader:** installable web app manifest, geometric icon, versioned Service Worker (`public/sw.js`), and manifest-driven loader (`src/data/datasetRepository.ts`) verifying `application/json` content type, byte length, `SubtleCrypto` SHA-256 digest, and schema before atomic caching.
- **Privacy-first local persistence:** opt-in device-only storage (off by default) with a one-click clear-local-data control.

## Stack

| Area | Technology | Purpose |
| --- | --- | --- |
| Language | TypeScript (strict) | Pure domain math, contracts, i18n, and UI |
| UI & PWA | React 19 + Vite 8 + Service Worker | Installable offline-first web app |
| Unit tests | Vitest 5 | Domain, use-case, i18n, and golden-vector tests |
| Browser tests | Playwright (Chromium) | End-to-end UI, localization, and privacy checks |
| Quality | ESLint 10 + Prettier | Static analysis and formatting |
| Hosting | Cloudflare Pages | Static PWA and immutable JSON dataset CDN |
| Backend (deferred P1/P2) | Supabase (PostgreSQL + RLS) | Relational UGC cutoffs and optional opt-in sync |

## Run locally

Prerequisites: Node.js 24+ and npm.

```sh
git clone https://github.com/ALevel-Z/AL-Z-web.git
cd AL-Z-web
npm install
npm run dev
```

## Validate

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run test:e2e
```

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Cloudflare Pages Git integration, header verification, manual `workflow_dispatch` deployment, and dataset publication/rollback rules.

## Project structure

- `contracts/golden-vectors.json` — cross-platform Z-score contract fixtures synced from `AL-Z-docs`.
- `src/domain/` — pure domain logic (`zscore.ts`, `catalog.ts`, `dataset.ts`, `syntheticFixture.ts`).
- `src/data/` — manifest-driven SHA-256 verified dataset loader and offline cache repository.
- `src/i18n/` — trilingual dictionaries, digit normalization, and `useLocale` hook.
- `src/useCases/` — UI input parsing and calculation evaluation logic.
- `src/components/` — accessible calculator, synthetic scenario demo, and subject catalog panels.
- `e2e/` — Playwright Chromium end-to-end tests.
- `public/` — PWA manifest, icon, Service Worker, Cloudflare Pages `_headers`, and inactive `data/manifest.json`.
- `docs/DEPLOYMENT.md` — Cloudflare Pages hosting and release guide.

## License

MIT. See [LICENSE](LICENSE).
