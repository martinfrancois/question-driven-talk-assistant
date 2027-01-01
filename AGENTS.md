# AGENTS

## Repository Overview

- React + TypeScript web application built with Vite.
- Styling with Tailwind CSS and shadcn/ui.
- State management via Zustand.
- Bun is the package manager and script runner. Use the version pinned in `package.json` under `packageManager`.

## Directory Structure

- `src/` – application source code.
  - `components/` – React components.
  - `components/ui/` – reusable UI components.
  - `App.tsx` – main application component.
  - `**/*.spec.ts` and `**/*.spec.tsx` – unit and component tests.
- `e2e/` – Playwright end-to-end tests.
- `public/` – static assets served at runtime.
- `scripts/` – repository tooling that workflows run, with its tests next to it.
- Config files: `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `tsconfig*.json`.

## Tooling and Code Style

- Linting with ESLint configured for TypeScript and React.
- Prettier (with tailwindcss plugin) formats code; a pre-commit hook auto-formats staged files, and `bun run format:check` fails on any file that isn't formatted.
- Unit tests use Vitest and run in a Playwright-provided Chromium browser.
- End-to-end tests use Playwright.
- When running tests, include the `--browser.headless` flag to ensure headless execution.
- Playwright browsers **must** be installed before running any tests (including unit tests):
  ```bash
  bun x playwright install --with-deps
  ```

## Conventions

- Unit/integration tests are in the same folder as the code, with the same filename as the file that is tested, ending in `.spec.ts`/`.spec.tsx`
- Mocks for unit/integration tests are in the `__mocks__` folder at the repository root
- Property-based tests with fast-check are in a separate file ending in `.property.spec.ts`
- Automated end-to-end tests using Playwright are in the `e2e` folder, and are using the page object pattern.
  - Page objects are in the `pageobjects` subfolder.
  - All page objects extend `AppPage`
  - Test files end with `.spec.ts`
- File name conventions:
  - React components: PascalCase with `.tsx` suffix.
  - Pure logic/utils/hooks/constants/etc.: kebab-case with `.ts` suffix.

## Contributing for Someone Else

martinfrancois's rule for outside contributions, and for any agent working for an outside contributor: contributors shouldn't spend time on pull requests that collide with someone else's work or that he wouldn't accept. So a contribution takes one of three paths (see "Three ways to contribute" in CONTRIBUTING.md):

- Small fix (bug fix, typo, docs improvement or similar): open a pull request directly, no issue needed. If an issue for it exists, claim it first as below.
- Existing issue: check its assignees and linked pull requests, post `/take` on the issue, and start only once the assignment comes back. Never open a pull request for an issue that isn't assigned to the contributor you work for, and don't start on one that someone else holds or that an open pull request already addresses.
- New feature: open a thread in the Ideas category of GitHub Discussions. Wait until martinfrancois approves it and opens an issue, then claim that issue with `/take`. Never open a feature pull request without an approved issue assigned to your contributor.

## Development Workflow

1. Install dependencies: `bun install`.
2. Lint: `bun run lint`.
   Check formatting: `bun run format:check`.
3. Type check: `bun x tsc -p tsconfig.json --noEmit`.
4. Build: `bun run build`.
5. Install Playwright browsers (required even for unit tests): `bun x playwright install --with-deps`.
6. Run unit tests: `bun run test:unit -- --browser.headless`.
   Run property-based tests: `bun run test:property -- --browser.headless`.
7. Run end-to-end tests: `bun run test:e2e`.
   They need the build from step 4. Playwright starts the preview server on port 5173 itself, or uses a server that already runs there, so stop `bun dev` first.
8. Update unit test snapshots when necessary: `bun run test:unit:update`.
9. Write commit messages in the imperative mood with concise summaries.

With the browsers installed, `bun run check` runs steps 2 to 4, 6 and 7.

## Documentation-only Changes

For commits that modify only documentation files:

1. Install dependencies: `bun install`.
2. Lint: `bun run lint`.
   Check formatting: `bun run format:check`.

Other checks (type checking, tests, build) are unnecessary.

## Continuous Integration

GitHub Actions execute the same workflow: lint → format check → type check → build → install Playwright browsers → unit tests → property-based tests → end-to-end tests. Matching these steps locally increases the likelihood of passing CI.

The dependency audit workflow is separate and isn't a pull request check. It runs `bun audit` on `main` every Monday and whenever `bun.lock` changes there, because Dependabot doesn't read `bun.lock`. While `bun audit` reports advisories, it keeps one open issue labelled `security` that lists them, and it closes that issue once the lockfile is clean. To see the report for another commit without touching the issue, run `scripts/bun-audit-issue/main.ts` locally as the comment at its top describes.
