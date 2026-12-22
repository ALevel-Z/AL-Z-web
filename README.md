# AL-Z Web

<p>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
</p>

Offline-first web application for Sri Lankan G.C.E. Advanced Level Z-score calculation, subject analytics, and goal planning across all six streams. Independently developed; not affiliated with the Department of Examinations or the University Grants Commission.

## Status

In progress. Pure TypeScript Z-score domain engine, 62-subject catalog validator, dataset manifest/SHA-256 validator, and shared cross-platform golden-vector tests are implemented; interactive calculator UI is next.

## What it does

- Computes single-subject Z-scores, three-subject overall Z-scores, scenario envelopes, required third-subject marks (`targetMark`), and integer reverse ranges (`reverseInteger`) locally with strict input bounds.
- Validates the full 62-code Sri Lankan A/L subject catalog (excluding supplementary code `13` General English and preventing duplicate history variants `25A`/`25B`/`25C`).
- Verifies dataset manifests, semantic constraints, and SHA-256 file hashes using Web Crypto (`SubtleCrypto`).

## Stack

| Area | Technology | Purpose |
| --- | --- | --- |
| Language | TypeScript (strict) | Domain math, contracts, and UI |
| UI | React 19 + Vite 8 | Single-page application and build |
| Testing | Vitest | Unit and shared golden-vector tests |
| Quality | ESLint + Prettier | Linting and consistent formatting |
| Hosting (planned) | Cloudflare Pages | Static PWA and immutable JSON dataset CDN |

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

## License

MIT. See [LICENSE](LICENSE).
