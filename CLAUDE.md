# CLAUDE.md

Conventions for working on this repo, for both human contributors and Claude Code. This is a solo/personal-scale project (a self-hosted kiosk tab-rotation app) — keep recommendations here pragmatic, not enterprise-heavy. For running the app from source, project structure, and the scripts table, see `CONTRIBUTING.md`; for features and getting-started steps, see `README.md`; this file focuses on SDLC conventions instead and shouldn't duplicate that content.

## SDLC

This repo follows the shared SDLC practices. **`.claude/sdlc.md` is the project profile** — the gate command, board coordinates, decision-log path, device targets and commit authority. Read it before running commands or starting work on a card.

The practices themselves are the `sdlc-*` plugins: how a card gets scoped and built, how commits are prepared, how the board works, how a visual surface gets reviewed. **Don't restate them here** — this file holds what is specific to this repo, and wins on conflict.

### Where this repo deviates

Each line is a deliberate exception to a shared practice. Anything not listed here follows the shared default.

- **Commit authority is `read-only`, not `ask-per-item`** — the shared default permits per-item commits; the section directly below bans git writes outright, and `.claude/settings.json` denies them. _No entry yet._
- **No decision log, and no `docs/` directory at all** — the shared practice is `docs/decisions.md` with cited IDs. Settled positions are stated inline in the topical sections of this file instead, which is why no line here can cite one. _No entry yet._
- **Most Biome formatter values are left implicit** — `biome.json` sets `indentStyle: space`, `indentWidth: 2` and `quoteStyle: double`, matching the recommendation, but leaves `lineWidth` unset (the recommendation is `100`; Biome's default is `80`) along with every other formatter option. A default that changes on a Biome upgrade reformats the whole repo in one commit. _No entry yet._
- **Tailwind utility classes coexist with hand-rolled `--rv-*` tokens** — the shared recommendation is tokens only. Tailwind is kept for layout; `app.css` and `lib/styles/controls.css` own colour, border, radius and sizing. Acknowledged as debt here before the shared practices existed. _No entry yet._
- **No coverage gate** — the shared default is 80% line coverage per workspace with tests, enforced in CI. This repo reports only, deliberately. (`apps/server` in fact measures ~97% of lines, so the gate would pass today; `apps/web` has no test suite to measure.) _No entry yet._
- **The release and Pages deploys live in `ci.yml`, not separate workflows** — one file, six jobs, each gated on the one before. _No entry yet._
- **The gate typechecks `apps/server` only** — `apps/web`'s `svelte-check` (`vp run --filter web check`) is in neither `bun run check-types` nor CI. _No entry yet._
- **Accessibility AA is asserted, not enforced** — no axe in the e2e suite, no contrast tests over the `--rv-*` ramps. Three `[Accessibility]` cards on the board name concrete gaps. _No entry yet._
- **One captured viewport** — the visual suite covers 1280x720 Chromium only, for a product aimed at tablets, TVs and wall monitors. No tier model. _No entry yet._
- **No PR template.** _No entry yet._

Nothing else. A deviation that is not on this list is drift, not a choice.

**Every line above is marked _no entry yet_, and that is the finding** — this repo has no decision log, so none of these choices was ever written down as a decision with a reason. Each needs either a recorded basis or a reversal; until then this list is the only record that they were choices at all.

## Claude Code: no git/GitHub write actions, ever

Claude Code must never run `git commit`, `git push`, or any `gh` (GitHub CLI) command that changes remote or repo state (creating/merging/closing PRs or issues, tags, releases, branch push/delete, etc.) in this repo — no exceptions, and this stands even if a future request explicitly asks for it ("just commit this", "push it up", "open a PR"). Always stop once changes are staged (or a PR description/commit message is drafted) and hand off to the user to review and run those commands themselves. Read-only git/`gh` commands (`status`, `diff`, `log`, `show`, `gh pr view`, etc.) are fine. This is enforced at the permission level too, via `.claude/settings.json`'s `deny` list — the prose rule and the settings file should stay in sync if either changes.

**No Claude attribution in commit messages or PR descriptions.** Never add a `Co-Authored-By: Claude …` trailer, a "Generated with Claude Code" line, or any equivalent attribution to a drafted commit message or PR body. This deliberately overrides the default attribution lines Claude Code injects elsewhere — a commit message here describes the change and nothing else. Authorship belongs to whoever runs `git commit`: a human reads every message, edits it as needed, and commits it themselves, so the commit is genuinely theirs.

**Everything Claude produces around committing is a draft, not an approval.** The `prep-commit` skill — and any other commit-adjacent helper — exists to make the process quicker: gathering the diff, flagging convention slips, proposing a message, assembling the commands to run. It is not a review sign-off and does not make a message final. A human reviews the staged diff and the drafted message before anything is committed, every time.

## Issue tracking: GitHub Projects, not `TODO.md`

The backlog lives on a GitHub Projects board — "@damianpokorski's Revolveroo Kanban", project `#1` under the `damianpokorski` user account, private. **There is no `TODO.md` any more**: it was migrated onto the board card-for-card and deleted. Don't recreate it, and don't park follow-up work in a markdown checklist elsewhere in the repo either — review findings, deferred cleanups and feature ideas all become cards.

**Claude Code reaches the board through the `github-projects` MCP server** (GitHub's hosted Projects toolset, authenticated with a `GH_PROJECTS_TOKEN` PAT carrying the `project` scope). Writing to the board is allowed: the git/`gh` prohibition above covers repo state — commits, pushes, PRs, **issues**, tags, releases — and still stands in full, board access or not.

Hints from the migration, worth keeping:

- **Columns** are the `Status` single-select: `Backlog` (everything else), `Backlog - Features`, `Backlog - Improvements`, `In progress`, `Done`. Resolve option IDs via `list_project_fields` instead of hardcoding them — they change whenever a column is renamed.
- **Cards are draft issues, not repo issues**, deliberately — most are notes rather than work anyone has committed to. Issues are disabled outright on `damianpokorski/revolveroo` (`has_issues: false`) and the repo is public, so anything opened there would be world-readable; GitHub has no per-issue privacy, which is exactly why the backlog sits on a private board instead. Don't propose converting cards into issues or re-enabling the issue tracker. Keep the board private as well: card bodies carry candid internal notes.
- **Work flows card → branch → commit → PR, with no issue in between.** Draft cards have no number, so `Fixes #12`-style auto-linking isn't available — reference a card by its title in the commit body when a trail is wanted, and move its `Status` by hand once the work lands. Attaching the PR itself to the board (`add_project_item` with `item_type: pull_request`) is what unlocks Projects' built-in "PR merged → Done" workflow; that automation cannot act on drafts.
- **Titles carry a group prefix** — `[Docs]`, `[Operability]`, `[Backend]`, `[Frontend UX]`, `[Accessibility]`, `[Feature]` — capped at ~90 characters, with the untruncated detail in the card body. A prefix can't be grouped or filtered on in the board UI; a custom single-select "Area" field would do that properly, but it has to be added by hand in project settings first.
- **Which call to make for a given board operation** lives in the shared `project-board` skill (the `sdlc-board` plugin), not here: the MCP server's reach and its gaps, the GraphQL mutations that cover them, and the ID/owner-type traps. The repo-local copy under `.claude/skills/` was deleted once the shared version superseded it.

## Architecture overview

Bun workspaces monorepo: a SvelteKit static SPA (`apps/web`) talks to a Bun-native Elysia API (`apps/server`), backed by a single YAML data file rather than a database. `apps/server/src/store/YamlStore.ts` owns that file: it creates a default file on first boot if none exists, watches it for hand-edits (debounced, with self-write detection), and persists every mutation atomically (temp file + rename) using the `yaml` package's `Document` API so hand-added comments survive app-initiated writes. Shared env-var validation and TypeScript config live in `packages/env` and `packages/config`. The task runner across all of this is `vp` (vite-plus) — root `package.json` scripts like `dev`, `build`, `check-types`, `lint` all delegate to it, usually filtered per workspace (`vp run --filter <name> <script>`).

## Codebase conventions

**Backend layering (`apps/server`)** — strict Controller → Service → Repository per feature (see `controllers/tabs.ts`, `services/TabsService.ts`, `db/TimeRangesRepository.ts` as the reference implementation):

- **Controller**: an Elysia sub-app scoped to a route prefix. Defines TypeBox (`t.Object`) request/response schemas, registers named response models via `.model()` so they can be referenced by string (`response: { 200: "Tab", 404: "NotFoundError" }`). Handlers stay thin — just delegate to a service method. Service + repository are instantiated manually at module scope (`new TabsService(new TabsRepository())`) — there's no DI container, keep it that way.
- **Service**: business logic lives here. Existence checks before update/delete (throwing `NotFoundError`), defaulting, and API-shape transforms. No direct store access. **Exception**: ID generation is a Repository concern here, not a Service one — `TabsRepository`/`TimeRangesRepository` derive a human-readable slug from the title/name (via `store/slug.ts`) and check it for collisions against the store's current keys, which naturally lives alongside the store's own key bookkeeping. This parallels the pre-YAML `TabsRepository.create`, which likewise computed a derived value (`position`, via `SELECT max`) internally rather than in the service.
- **Repository**: thin wrappers over `store/YamlStore.ts` only (`findAll`/`findById`/`create`/`update`/`delete`, plus feature-specific methods like `reorder`). No business logic.
- Rule of thumb: if you're writing an `if` that isn't a not-found check, it belongs in the service, not the repository.

**Error handling** — centralized in `apps/server/src/errors.ts`: an abstract `HttpError` base carries an HTTP status; concrete subclasses (`BadRequestError`, `NotFoundError`, `UnprocessableEntityError`, etc.) are thrown directly from services. A shared `errorPlugin` registers TypeBox response models per error type and a global `.onError()` maps any `HttpError` to `{ status, message }` JSON. New error types should extend `HttpError` and get registered in the plugin.

**Validation** — Elysia's built-in TypeBox (`t` from `"elysia"`) for every request/response schema, not zod. TypeBox _is_ JSON Schema, so `@elysia/openapi` emits it into the committed spec with no conversion step — that is the reason routes use it. Zod owns data-at-rest instead: the YAML data file (`store/schema.ts`), env vars (`packages/env`), and uploaded backup files (`services/BackupService.ts`), where per-field `.default()` and per-entity `safeParse` are what make hand-edits and new fields forward-compatible. Don't introduce zod for route validation. (`router.ts`'s `mapJsonSchema: { zod: z.toJSONSchema }` is an adapter for zod schemas appearing in routes — no route uses one, and removing it regenerates a byte-identical spec.)

**Web separation of concerns (`apps/web`)**:

- Form components (`TabForm`, `TimeWindowForm`, `DisplayForm`) are pure/controlled: props in, callback props out (`onsave`/`oncancel`), no internal fetch calls. The parent route page owns all state and API orchestration.
- Domain logic lives in `src/lib/` (e.g. `visibility.ts`'s `visible()` function, which implements display/window matching and is deliberately duplicated server-side — see its own in-file comment — rather than shared via a new workspace package), not inside components.
- Wire types (`src/lib/api.ts`, derived from the Eden Treaty client via `Awaited<ReturnType<...>>`) are kept separate from edit-model types (`src/lib/types.ts`); forms bind to edit models, save handlers convert between the two.
- API calls follow a `{ data, error }` destructure-and-guard pattern (`if (error) { console.error(...); return; }`). This is ad hoc today (no centralized error/toast handling) — a reasonable future improvement, but not required for new features.

**Svelte version** — Svelte 5 runes (`$props()`, `$state()`, `{@render}`) throughout; the codebase has fully migrated off legacy syntax (`export let`, `on:click`). Keep new components on runes.

**Styling** — a mix of Tailwind utility classes and hand-rolled scoped `<style>` blocks using Catppuccin `--ctp-*` custom properties (`app.css`). There's duplicated button/input CSS across form components — worth consolidating eventually, but don't fix it incidentally as part of unrelated work.

**General conventions** — 2-space indentation, double quotes, `workspace:*` for internal package deps, `catalog:` in root `package.json` for deps shared across 2+ workspaces (currently `dotenv`, `zod`, `typescript`, `@types/bun`).

## Docs site

User-facing docs are an Astro + Starlight site in `apps/docs`, deployed to GitHub Pages by the `docs-build` / `docs-deploy` jobs in `.github/workflows/ci.yml`, gated by its `changes` job on `.articles/` or `apps/docs/` (Pages Actions deploy — nothing is pushed to `main`). **There is no `docs.yml`**. See `CONTRIBUTING.md` for the scripts and `.articles/README.md` for writing conventions; only the non-obvious rules are here:

- **Content lives in the root `.articles/`** (plain `.md`, no MDX), symlinked into `apps/docs/src/content/docs`. Numbered folders (`01-getting-started`, ...) sort sections on disk; numeric prefixes are stripped from URLs.
- **Scripts are named `docs:*`, not `dev`/`build`**, so `vp run -r dev|build` and the Dockerfile's `bun run build` skip the site. Don't rename them. The Dockerfile's `deps` stage still `COPY`s `apps/docs/package.json` (frozen-lockfile installs need every workspace manifest) but the docs site never ships in the image.
- **Base path**: the site is served at `/revolveroo`, and Markdown links are not auto-prefixed — internal links are written with the base (`/revolveroo/guides/tabs/`). If the base changes, update `astro.config.mjs` and find-and-replace it in `.articles/`.
- **Screenshots are generated, not hand-taken**: `bun run docs:screenshots` runs `apps/web/e2e/showcase/screenshots.spec.ts` via its own config; the main config's `testIgnore` keeps it out of `test:e2e`. Regenerate and review the PNGs when a documented screen changes.
- **Keep docs in sync with behavior**: when a change alters a documented setting, env var, or data-file field, update the matching page in `.articles/04-reference/` (env vars, data file schema, security) in the same change.
- **Theme values are copied** from `apps/web/src/app.css` into `apps/docs/src/styles/revolveroo.css`, not imported — sync by hand if the palette changes.
- **Commit type**: docs-only changes should use `docs(...)`. A `feat(docs)` commit still triggers a release; that's tolerated here (ship fast), but it isn't necessary.
- CI builds the site on every PR (`bun run docs:build` in `ci.yml`), so broken frontmatter fails before merge.

## Linting & formatting

**Biome is the only linter and the only formatter.** `biome.json` is the single source of truth (2-space everywhere via `formatter.indentStyle`/`indentWidth`), and every entry point calls Biome directly:

| Script                        | What it does                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| `bun run lint`                | `biome ci .` — read-only, **used by CI**; fails on lint, format or assist diagnostics |
| `bun run check`               | `biome check --write .` — rules + format + assist, writes fixes                       |
| `bun run format`              | `biome format --write .` — formatting only                                            |
| `bun run staged` (pre-commit) | `scripts/biome-staged.sh` — the same over staged files                                |

Because `bun run lint` is `biome ci .`, **CI now enforces formatting as well as lint rules**. A file that was reformatted but never re-staged will fail the build, which is exactly what `scripts/biome-staged.sh` re-stages to prevent — read its header before changing it.

**This replaced two other tools that arrived with `vite-plus` and were never deliberately chosen.** `vite-plus` ships `oxlint` and `oxfmt` as hard dependencies (they are in its `bin`, not in our `package.json`), so the repo had them from its first commit without ever opting in:

- `oxfmt` was what `bun run format` really called until `188a758`. It disagreed with `biome.json`, and the pre-commit hook ran both formatters back to back, reformatting every staged file twice per commit — which had quietly split the codebase into a ~50/50 tabs-vs-space mix. Dropped.
- `oxlint` was what `bun run lint` really called until it was dropped in favour of `biome ci .`. It ran on stock defaults (there was never an `.oxlintrc.json`), and because its defaults classify everything as a _warning_, the CI lint step exited 0 no matter what — a `debugger` statement and a duplicate object key both passed it. Meanwhile `biome.json`'s `linter` section never ran in CI at all.

Neither can be uninstalled, since `vite-plus` depends on them; they are simply never invoked. **`vp` is kept only as the task runner (`vp run -r <script>`) and the git-hook dispatcher (`vp config`).** `vite.config.ts` is deliberately an empty `defineConfig({})` — it is the file that would wire oxlint/oxfmt back in, so if you find yourself adding a `lint`, `fmt` or `staged` block there, that is the regression this section exists to prevent.

Svelte/Vue files intentionally disable a few Biome lint rules (`useConst`, `useImportType`, unused-vars) since the Svelte compiler handles them differently — don't "fix" this by re-enabling them. A pre-commit hook already runs `bun run staged` over staged files (wired via `bun run hooks:setup`, which points `core.hooksPath` at the committed `.vite-hooks/` scripts); run that once after cloning if hooks aren't active.

## Unit testing

**Server** (`apps/server`) uses **`bun:test`** (Bun's built-in test runner) — not Vitest. This supersedes an earlier plan to use Vitest via the root `package.json`'s `vitest` → `@voidzero-dev/vite-plus-test` override; that override is unrelated to and untouched by server tests, which use Bun's own runner directly. It remains a live option only if `apps/web` adopts Vitest later (still an open question, see below).

- **Location**: colocate tests next to source as `<file>.ts` → `<file>.test.ts`.
- **AAA convention**: every test body has explicit `// Arrange` / `// Act` / `// Assert` comment sections, even when a section is trivial. This is a repo rule, not a suggestion.
- **Controller tests** (implemented — see `src/controllers/tabs.test.ts` as the reference): controllers instantiate their service/repository at module scope with real dependencies (`const service = new TabsService(new TabsRepository())`), and the repository ultimately touches the real `YamlStore` singleton as an import-time side effect (`store/YamlStore.ts`). To test a controller in isolation, use `mock.module("../services/XService", () => ({...}))` and `mock.module("../db/XRepository", () => ({...}))` to replace both with test doubles, then bring in the controller via a **dynamic `await import("./x")`** placed _after_ those `mock.module()` calls (static imports are hoisted above `mock.module`, so they won't pick up the fakes). Drive requests via the exported Elysia instance's `.handle(new Request(...))` — this exercises real routing, TypeBox validation, and `errorPlugin`'s error-to-JSON mapping without a real HTTP server or data file. Reset mocks in `beforeEach`.
- **Service tests** (implemented — see `src/services/TabsService.test.ts`, `TimeRangesService.test.ts`, `ConfigService.test.ts`): construct the service directly with a hand-written fake repository (`{ findAll: mock(), findById: mock(), ... } as unknown as XRepository`) — no `mock.module` needed here, since the service only ever imports its repository as a TypeScript type (`import type`), which is erased at runtime and never touches the real store-backed class. Cover existence checks (`NotFoundError`/`BadRequestError` guards) and defaulting — happy-path plus the guard clauses, not exhaustive.
- **Store tests** (implemented — see `src/store/YamlStore.test.ts`, `slug.test.ts`): `YamlStore` is constructed directly against a temp file (`mkdtempSync` under the OS temp dir, cleaned up in `afterEach`) rather than mocked — it's cheap enough to exercise for real, and the behavior worth covering (atomic writes, mutex-serialized concurrent mutations, the file watcher's self-write vs. external-edit disambiguation, per-entity partial-apply validation) only shows up end-to-end. `notifyDataChanged` is faked via `mock.module("../events", ...)` before a dynamic `await import("./YamlStore")`, same hoisting reason as controller tests above.
- **`mock.module` is process-global and irreversible, not file-scoped**: once a controller test calls `mock.module("../services/XService", () => ({...}))`, that fake permanently replaces the module for every other test file in the same `bun test` process — including files that import the real class directly (like the service tests above) — and calling `mock.module` again with the original export does **not** undo it (verified empirically; Bun does not restore the original module record). Bun test files also don't get separate module registries by default. The fix is the `--isolate` flag (`bun test ./src --isolate`, already wired into both `"test"` and `"test:coverage"` in `apps/server/package.json`), which runs each test file with a fresh global object so `mock.module` in one file can't leak into another. **Always keep `--isolate` on both scripts** — removing it will silently reintroduce cross-file contamination between controller tests and any test file that imports the real service/repository classes.
- **Scripts**: `"test": "bun test ./src --isolate"` per workspace with tests — note the explicit `./src` path: bare `bun test` (or any pattern without a leading `./`) double-counts matching files under the installed Bun version (1.3.14) due to a discovery/glob quirk, so always pass an explicit `./`-prefixed path.
- **Coverage**: `apps/server` exposes `"test:coverage": "bun test ./src --coverage --isolate"`, with `apps/server/bunfig.toml` setting `coverageReporter = ["text", "lcov"]` so runs print a terminal summary and emit `coverage/lcov.info` (already gitignored) for future tooling. No coverage thresholds are enforced — reporting only. Run across workspaces via the root `bun run test:coverage` (`vp run -r test:coverage`), which currently only picks up `apps/server` and will pick up more workspaces automatically as they add their own `test:coverage` script.
- **Web** (`apps/web`): test framework choice is still an open question — prioritize pure-logic tests in `src/lib/` once decided, especially `tabs.ts`'s `TabCondition` subclasses and their `evaluator()` methods, since they're framework-free and highest-value to cover. Add component tests only where a component's internal logic is complex enough to warrant it; most form components are thin/controlled and don't need them.
- Don't over-invest: no coverage thresholds, no additional mocking library beyond `bun:test`'s built-in `mock`/`spyOn`.

## End-to-end testing

**Playwright** (`@playwright/test`) in `apps/web/e2e/`, implemented as a small, deliberately scoped set of critical-path specs rather than exhaustive UI coverage:

- `settings-tabs.spec.ts` — Settings CRUD: create/edit/delete a tab, inline URL validation.
- `displays-and-windows.spec.ts` — a Display's query-param matching, and a time window's day/window selection persisting through Settings.
- `kiosk-rotation.spec.ts` — Kiosk root view: tabs rotate on the configured interval, HUD-only tabs are excluded from autoplay but reachable manually.
- `playback-controls.spec.ts` — autoplay toggle, tap-to-pause, tab picker, `kioskControls`-forced HUD mode.
- `kiosk-reload.spec.ts` — outage-recovery full reload, periodic tab refresh without blanking, and the configured daily full reload (and its unreachable-server skip).
- `overview.spec.ts` — the read-only `/overview` page's on-screen/`—` status per display.
- `proxy.spec.ts` — the optional Caddy reverse-proxy, its header/cookie/`localStorage` injection, and framing/host isolation.

`apps/web/playwright.config.ts`'s `webServer` config starts real server + web dev processes against a disposable YAML data file (`apps/web/e2e/.e2e.yaml`, path from `e2e/data-file-path.ts`); the server command wipes that file before calling `.listen()`, and the server's own boot sequence re-creates it with default data — Playwright's readiness check polls `/api/health` so specs never race server startup. Specs run serially (`workers: 1`) since they share one data file. Run via `bun run test:e2e` (`bun run test:e2e:install` once, to fetch Chromium). Reserve e2e coverage for flows that would be costly to break silently (data loss, broken rotation, broken persistence) — don't expand it to every UI state.

## Snapshot & screenshot / visual regression testing

Playwright's built-in `toHaveScreenshot()` rather than a separate service (Chromatic, Percy, etc.) — no external/paid dependency for a personal project. Baselines are PNGs committed to the repo, generated/updated locally via `bun run test:e2e:visual:update` and reviewed by hand before committing.

- **Specs**: `apps/web/e2e/visual-kiosk.spec.ts` (default, empty, non-default/HUD-cell-selected, and forced-slimline states), `apps/web/e2e/visual-settings.spec.ts` (Settings empty state, populated state, and one form-open state), and `apps/web/e2e/visual-overview.spec.ts` (Overview default state) — together catching styling regressions in the hand-rolled CSS. Matched by the `*visual*.spec.ts` glob.
- **Flakiness mitigations**: `page.emulateMedia({ reducedMotion: "reduce" })` (relevant given the rotation progress bar); wait on `document.fonts.ready` before snapshotting; `maxDiffPixelRatio: 0.02` tolerance rather than pixel-perfect matching; only commit Linux baselines since CI always runs Linux — regenerate locally in a Linux environment (or CI) if your machine renders differently.
- **Gated at commit time**: `.vite-hooks/pre-commit` runs `bun run test:e2e:visual` whenever a staged file is under `apps/web/` or `packages/`, and blocks the commit on any diff or missing baseline. To accept an intentional UI change: `bun run test:e2e:visual:update`, review the new PNGs, `git add` them, and commit again.
- **CI**: no separate job — the visual specs run as part of the existing `bun run test:e2e` step in `ci.yml`, as a redundant check against the pre-commit gate.
- **Scripts**: `test:e2e:visual` (`playwright test visual`) and `test:e2e:visual:update` (`playwright test visual --update-snapshots`) in `apps/web/package.json`, mirrored at the root via `vp run --filter web`.

## Continuous integration

`.github/workflows/ci.yml` runs on push to `main` and on pull requests, as a single sequential job (deliberately not split into a matrix or multiple parallel jobs for a project this size):

1. Checkout, read the Bun version out of `mise.toml` via `scripts/mise-tool-version.sh` (the single source of truth), set up that Bun version, then run `bun run check-versions` (`scripts/check-tool-versions.sh`) to fail fast if `package.json`'s `packageManager` or the Dockerfile's `oven/bun:` pin have drifted from `mise.toml`.
2. Cache the Bun install cache and Playwright browser binaries (keyed on `bun.lock` / `apps/web/package.json`).
3. `bun install --frozen-lockfile`, then `bun run fonts:setup` (self-hosted Nerd Font needed before both build and e2e).
4. `bun run check-types`, `bun run lint` (`biome ci .` — lint _and_ formatting, repo-wide), `bun run test` (root `"test": "vp run -r test"` — currently exercises `apps/server`'s `bun:test` suite; will pick up more workspaces automatically as they add their own `test` script), then the OpenAPI drift check (regenerate the spec and fail on any diff — a backstop for the pre-commit hook, which only protects people who ran `bun run hooks:setup`), then `bun run build`.
5. Install Playwright's Chromium (`--with-deps`, since GitHub-hosted runners have sudo) and run `bun run test:e2e`; upload the Playwright report as an artifact on failure. This also runs the visual-regression specs (see the section above) — Playwright picks up all specs by default, so no separate step is needed.
6. Build the Docker image and smoke-test it: run the container, poll `/api/health` until healthy (or fail after ~30s), then tear the container down.

Third-party actions are pinned to full commit SHAs (with a version comment) rather than tags — `scripts/mise-tool-version.sh` and `scripts/check-tool-versions.sh` are plain, repo-agnostic scripts kept in sync with `.github/workflows/ci.yml`, which is the only workflow that reads `mise.toml`. A `concurrency` group cancels superseded runs on the same ref.

The `release` and `docker` jobs in the same file cut and publish a version — see "Releases & versioning" below. **There is no separate `release.yml`**, despite what this file claimed until 2026-12-27.

## Dockerization

The existing multi-stage `Dockerfile` (base → deps → builder → runtime) is solid: per-workspace layer caching for prod deps, isolated-linker `node_modules`, no compile step needed for the Bun-native server, static SvelteKit output served from Elysia, `VOLUME /data` for YAML data-file persistence. Keep this structure.

The Dockerfile has a `HEALTHCHECK` instruction that polls the server's `/api/health` route (`router.ts`), which also backs the CI smoke test above — keep both pointed at the same endpoint if either changes. `/api/health`'s `dataStore` field (`YamlStore.getHealth()`) is diagnostic only, not a healthiness signal — a failing hand-edit doesn't flip `status`, since the store keeps serving its last-good in-memory state regardless (restarting wouldn't fix a bad file on disk). Every request is also logged (method/path/status/duration) by `loggingPlugin` (`apps/server/src/logging.ts`), mounted globally in `router.ts` — this is the extent of this project's logging/observability by design, not a placeholder for more.

A couple of notes:

- When adding a new workspace or a `packages/*` with runtime deps, remember to add corresponding `COPY` lines for its `package.json` (deps stage) and its `node_modules`/source (runtime stage) — the Dockerfile doesn't auto-discover workspaces.
- Don't add docker-compose. Local dev already has a lower-friction path via `bun run dev` (the data file needs no separate service to start), and the existing `docker`/`docker:stop` scripts already cover testing the production image locally. Revisit only if a second dependent service is introduced.

## Releases & versioning

Commits must follow [Conventional Commits](https://www.conventionalcommits.org/) (Angular-derived: `feat:`, `fix:`, `chore:`, `docs:`, etc., optionally scoped like `feat(tabs): ...`) — this is what drives automated versioning, so it's enforced, not just a style preference.

- **Enforcement is local, via `vp`'s built-in git hook dispatcher** (`.vite-hooks/`) — not husky or lefthook. This repo already has a hook manager through the `vp` task runner (`vp config`), so adding a second one would be redundant. Run `bun run hooks:setup` once per clone to install it.
  - `.vite-hooks/pre-commit` runs three steps, in this order:
    1. `bun run docs:openapi`, unconditionally — regenerates the committed OpenAPI spec and `git add`s it if it changed. It goes first precisely so step 2 formats and re-stages it in the same pass.
    2. `bun run staged` (Biome lint + format + assist over staged files, re-staging its own fixes).
    3. The conditional visual-regression gate described above, only when `apps/web/` or `packages/` is staged.
  - Steps 1 and 2 fix-and-stage; step 3 blocks. That split is deliberate: machine-deterministic output gets staged for you, anything needing human eyes stops the commit.
  - `.vite-hooks/commit-msg` runs `bunx commitlint --edit "$1"` against `commitlint.config.js` (`@commitlint/config-conventional`, no repo-specific scope enum).
  - Both scripts are project-owned and committed; the generated dispatcher internals under `.vite-hooks/_` are gitignored and regenerated by `vp config`.
- **Versioning is fully automated by [semantic-release](https://semantic-release.gitbook.io/)** (`.releaserc.json`), run by the `release` job **inside `.github/workflows/ci.yml`**, gated on the `ci` job passing on a push to `main`. It computes the next version from commits since the last release, tags the commit, and publishes a GitHub Release with generated notes — then the `docker` job builds the Dockerfile and pushes `ghcr.io/damianpokorski/revolveroo:<version>` + `:latest`.
- **`package.json` has no `"version"` field, and it should stay that way** — this is a self-hosted app deployed as a Docker image, not an npm package. Version lives only as the git tag / GitHub Release / Docker tag. `@semantic-release/npm` is deliberately not in the plugin list.
- **There is no committed `CHANGELOG.md`** — release notes live only on the GitHub Releases page, published via `@semantic-release/github` (a GitHub API call, not a git push).
- Run `bun run release:dry` locally to sanity-check `.releaserc.json` and see how the current commit history would be classified, without publishing anything.

## New feature checklist

When adding a new API-backed resource (modeled on how `tabs`/`time-ranges` were built):

1. Add the type to `apps/server/src/store/types.ts` and its zod schema (with `.default(...)` per field) to `apps/server/src/store/schema.ts`. Add default seed data to `apps/server/src/store/defaultData.ts` if the resource should ship with example entries. Wire a new top-level YAML section into `YamlStore` (getters, mutation methods) following the `tabs`/`timeRanges` pattern — no migration step needed, new fields just pick up their zod default on next boot.
2. Add a repository (`apps/server/src/db/<Feature>Repository.ts`) — thin wrappers over the store only.
3. Add a service (`apps/server/src/services/<Feature>Service.ts`) — business logic, `HttpError` subclasses as needed, transforms.
4. Add a controller (`apps/server/src/controllers/<feature>.ts`) — TypeBox schemas, named response models including error models, thin handlers; wire it into `router.ts`.
5. Add unit tests: service tests with the repository mocked, store tests against a temp-directory `YamlStore` instance.
6. Update `apps/web/src/lib/api.ts` type derivations (should mostly fall out automatically from Eden's typed client) and `src/lib/types.ts` for new edit-model types.
7. Add/update Svelte components and routes, following the controlled-component and runes conventions above.
8. If the feature touches a critical path, add or update a Playwright e2e spec and, if it changes a key screen's rendering, a visual baseline.
9. Update `README.md` if the feature is user-facing.
