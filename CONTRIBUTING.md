# Contributing

Thanks for improving Website Cloner JP. This repository is a Next.js studio site plus an agent workflow for rebuilding pages you are allowed to copy. Pull requests should improve the site, its checks, the `/clone-website` skill, or the docs.

## Rules

Maintainers may close a pull request that ignores these rules. Every pull request needs maintainer review before it is merged.

1. Open or claim an issue before any non-trivial pull request. Comment on the issue so it is clear you are working on it. A typo, or an equally small documentation correction, does not need a prior issue.
2. One focused change per pull request.
3. Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, or `chore:`, with an optional scope. Example: `fix(about): keep the title scale on reverse scroll`.
4. Branch from `master`. Name the branch `type/short-description`, for example `fix/about-scroll` or `docs/contributing`.
5. The change must build, lint, and pass the relevant tests on your machine before you open the pull request. Commands are in `package.json`:
   - `npm run lint`
   - `npm run typecheck`
   - `npm run build`
   - `npm run check` runs those three in order.
   - Run the `npm run test:*` or `npm run validate:*` script that covers the code you changed. `package.json` defines those scripts individually.
   - `npm run qa` checks a site that is already running. It reads `QA_BASE_URL`, which defaults to `http://127.0.0.1:3000`.
6. Do not add a dependency without discussing it in the issue first.
7. Do not commit secrets, credentials, or personal data.
8. Do not submit generated or bulk AI-dumped code that you have not reviewed. You are responsible for every line in the pull request.
9. Fill in the pull request template. Link the issue, for example `Closes #123`, when the pull request finishes that issue.

## Ways to contribute

- Fix bugs in the Next.js app, including motion, routes, and the asset route.
- Improve `.agents/skills/clone-website/` for pages the contributor is allowed to study or rebuild.
- Keep agent support accurate. Codex, Cursor, and OpenCode read the canonical skill. Claude Code enters through `.claude/commands/clone-website.md`, which must stay a thin bridge to that skill.
- Improve the README and the other docs in this repository.

## Development setup

Node.js `>=20.9.0` is required (`package.json` `engines`). `.nvmrc` and CI use Node.js 24. Use 24 if you want to match CI.

```bash
git clone https://github.com/Jithin-J-Nair/Website-Cloner-JP.git
cd Website-Cloner-JP
npm ci
npm run dev
```

`.npmrc` sets `legacy-peer-deps=true`. `npm ci` picks that up from the lockfile setup.

## Source-of-truth files

Project instructions for agents live in `AGENTS.md`. The canonical cloning workflow lives in `.agents/skills/clone-website/` and is read directly by Codex, Cursor, and OpenCode. Claude Code enters through `.claude/commands/clone-website.md`, which must remain a thin bridge rather than a second copy of the workflow.

Edit the canonical skill and its references directly. There is no generation or synchronization step.

## Questions

Use a GitHub issue template for bugs and feature requests. For a vulnerability, follow [SECURITY.md](SECURITY.md). Do not put vulnerability details in a public issue.
