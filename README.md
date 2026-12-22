# AL-Z Web

<p>
  <a href="https://github.com/ALevel-Z/AL-Z-web/actions/workflows/ci.yml">
    <img src="https://github.com/ALevel-Z/AL-Z-web/actions/workflows/ci.yml/badge.svg" alt="Web CI" />
  </a>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
</p>

Offline-first web application for Sri Lankan G.C.E. Advanced Level Z-score calculation, goal planning, and subject analytics across all six streams. Independently developed; not affiliated with the Department of Examinations or the University Grants Commission.

## Status

MVP vertical slice implemented (manual parameter calculator, target Z solver, synthetic scenario envelope demo, and 62-code subject catalog). Official DoE datasets, Sinhala/Tamil UI translations, PWA service-worker caching, Cloudflare Pages deployment, and deferred Supabase backend integration are planned for upcoming milestones.

## What it does

- **Manual Z-score calculator (`User-supplied parameters`):** enter raw marks (0–100), subject means, and SDs to compute individual subject Z-scores and the overall 3-subject Z-score locally in the browser with zero network transmission.
- **Target Z-score solver:** given a target Z-score, two known marks, and three subject parameters, solves for the required third-subject mark and distinguishes parameter-level infeasibility from official exam impossibility.
- **Scenario envelope demo (`Synthetic fixture`):** illustrates multi-scenario conservative Z envelopes using clearly labelled synthetic data (not official DoE statistics).
- **62-code subject catalog & provenance panel:** searchable union catalog of all 62 Sri Lankan A/L subject codes with 6 stream filter presets (navigation only, `Eligibility: Not checked`), rejecting code `13` (General English) and duplicate history variants (`25A`/`25B`/`25C`).
- **Privacy-first local persistence:** opt-in device-only storage (off by default) with a one-click clear-local-data control.

## Stack

| Area | Technology | Purpose |
| --- | --- | --- |
| Language | TypeScript (strict) | Pure domain math, contracts, and UI |
| UI | React 19 + Vite 8 | Single-page application and bundling |
| Testing | Vitest 5 | Unit, use-case, and shared golden-vector tests |
| Quality | ESLint 10 + Prettier | Static analysis and formatting |
| Hosting (planned) | Cloudflare Pages | Static PWA and immutable JSON dataset CDN |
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
```

## Project structure

- `contracts/golden-vectors.json` — cross-platform Z-score contract fixtures synced from `AL-Z-docs`.
- `src/domain/` — pure domain logic (`zscore.ts`, `catalog.ts`, `dataset.ts`, `syntheticFixture.ts`).
- `src/useCases/` — UI input parsing and calculation evaluation logic.
- `src/components/` — accessible manual calculator, synthetic scenario demo, and subject catalog views.
- `public/_headers` — Cloudflare Pages cache-control and security headers template.

## License

MIT. See [LICENSE](LICENSE).
