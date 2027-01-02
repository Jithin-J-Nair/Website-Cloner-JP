# Website Cloner JP

A local Next.js studio site for learning how an interactive, bilingual page is built, and for prototyping sites you own or have permission to copy.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)](https://www.typescriptlang.org/)
[![CI](https://github.com/Jithin-J-Nair/Website-Cloner-JP/actions/workflows/ci.yml/badge.svg)](https://github.com/Jithin-J-Nair/Website-Cloner-JP/actions/workflows/ci.yml)

説明は英語です。ホームと About の画面コピーには日本語があります。

## What it is

This repository is a Next.js application. It renders a studio homepage, an about page, and a projects archive with detail routes. Page content comes from captured reference data in `src/data/reference/` and from components under `src/components/`.

It is useful in two ways:

- Study a scroll-driven site: WebGL scenes, motion, audio, and Japanese and English copy in one App Router project.
- Prototype a page you are allowed to rebuild. Coding agents follow `.agents/skills/clone-website/`, a written workflow in this repository.

A passing production build checks compilation and static generation. Visual match is a separate check. Comparison notes live under `docs/validation/`.

## Responsible use

Use this project for learning, and for prototyping sites you own or have permission to copy. Do not reproduce another site's pages, copy, or media when you do not have the right to do so. Do not commit credentials, private personal data, or media you are not allowed to redistribute. Reference files in this repository are study material, not a license to republish someone else's work.

## Key features

| Area | What the code does |
| --- | --- |
| Home | Hero with a 3D hollow-cross stage, showreel, featured projects, a goal and tunnel scene, closing call to action, and footer. |
| About | Long-scroll page with Japanese and English copy, a team block, and expertise cards. |
| Projects | Archive at `/projects` and detail pages at `/projects/[slug]`, generated from the reference data. |
| Motion | GSAP, Lenis smooth scroll, and Framer Motion. Reduced motion is supported. |
| Graphics | Three.js, React Three Fiber, and custom GLSL. |
| Audio | Site bed and UI sounds through the audio helper in `src/lib/`. |
| Assets | Guarded route at `src/app/assets/[...path]/route.ts`. It serves tracked files under `public/assets/` and bundled media under `media-bundle/`. |
| Agents | Canonical workflow in `.agents/skills/clone-website/`. Claude Code reaches it through `.claude/commands/clone-website.md`. |

Redirects and unpublished routes:

| Route | Behavior |
| --- | --- |
| `/contact` | Redirects to `/#footer-section`. |
| `/work`, `/work/[slug]` | Redirect into `/projects`. |
| `/labs` | Redirects to an external URL set in `src/app/labs/page.tsx`. |
| `/design-system` | Returns 404. |

## Tech stack

Versions below are the ones pinned or ranged in `package.json`.

| Piece | Version in this repo |
| --- | --- |
| Node.js | `>=20.9.0` (`engines`). `.nvmrc` and CI use 24. |
| Next.js | 16.4.6, App Router, `output: "standalone"` |
| React | 19.2.4 |
| TypeScript | 5, `strict` |
| Tailwind CSS | 4 |
| three / React Three Fiber | 0.186.1 / 9.8.2 |
| GSAP, Lenis, Framer Motion | 3.15.0, 1.3.27, 14.5.0 |
| Zustand | 5.0.15 |
| UI kit | shadcn/ui primitives are in the scaffold (`components.json`, `src/components/ui`). Studio pages are custom components. |

## Quick start

```bash
git clone https://github.com/Jithin-J-Nair/Website-Cloner-JP.git
cd Website-Cloner-JP
npm ci
npm run dev
```

`npm run dev` starts Next.js on `0.0.0.0:3000`. `.npmrc` sets `legacy-peer-deps=true`, so `npm ci` uses that setting.

Production build and start:

```bash
npm run build
npm run start
```

`npm run start` serves the standalone server with `HOSTNAME=0.0.0.0` and `PORT` (default `3000`).

Checks:

```bash
npm run lint
npm run typecheck
npm run build
npm run check
```

`npm run check` runs lint, typecheck, and build. There is no `npm test` script. Focused checks are `npm run test:*` and `npm run validate:*` in `package.json`. `npm run qa` expects a site already running at `QA_BASE_URL` (default `http://127.0.0.1:3000`).

Optional Docker. The dev service uses `Dockerfile.dev` and publishes `DEV_PORT` (default `3001`). The production service builds `Dockerfile` and publishes `PORT` (default `3000`).

```bash
docker compose up dev
docker compose up app
```

## Configuration

The dev server starts without any environment variable set. `.gitignore` ignores `.env` files. Do not commit secrets.

| Name | Role |
| --- | --- |
| `PORT` | Port for `npm run start` and the Compose production service. Default `3000`. |
| `DEV_PORT` | Host port for the Compose dev service. Default `3001`. |
| `HOSTNAME` | Set to `0.0.0.0` by the `start` script. |
| `NODE_ENV` | Standard Node environment. Docker sets it. |
| `NEXT_TELEMETRY_DISABLED` | Set to `1` in the Dockerfiles and Compose file. |
| `NEXT_PUBLIC_BUILD_SHA` | Optional. The about page writes it to `data-build-commit`, or `development` when unset. |
| `QA_BASE_URL` | Optional. Base URL for `npm run qa`. Default `http://127.0.0.1:3000`. |

`src/app/assets/[...path]/route.ts` also reads two optional variables that opt into a local inspection directory. They do nothing unless set. Validation scripts read `BASE_URL` and output-path variables. Each script sets its own default.

## Project structure

```
src/app/                  routes, including the asset route
src/components/           studio UI, home, about, projects, WebGL
src/data/reference/       reference data the pages read at runtime
src/lib/                  shared helpers
public/                   static files
media-bundle/             bundled media the asset route can serve
scripts/                  QA, motion, and capture scripts
docs/validation/          comparison notes
.agents/skills/clone-website/   canonical agent workflow
```

## Roadmap

This file was written with no open feature issues to schedule from. Work already visible in the tree:

- Visual differences are still recorded under `docs/validation/`. `npm run build` does not close them.
- `/design-system` is intentionally unpublished (`notFound()`).
- `/contact`, `/work`, and `/labs` are redirects, not standalone pages.

Propose anything else with a feature request, and open or claim an issue before a non-trivial pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. The code of conduct is [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Report vulnerabilities through GitHub Security Advisories, as described in [SECURITY.md](SECURITY.md).

## License

MIT. Terms are in [LICENSE](LICENSE).

## Author

Built by [Jithin J Nair](https://github.com/Jithin-J-Nair).
