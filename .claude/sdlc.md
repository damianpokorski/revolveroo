# SDLC profile

Read by the shared SDLC skills. Headings are a contract — keep them, and write
`none` rather than deleting a line. Every command here must have been run and
seen to work.

**No deviations section belongs here.** Where this repo differs from a shared
default, the fields below carry the operational fact and CLAUDE.md's deviation
list is the authoritative record.

Verified 2026-12-27.

## Identity

- **Name:** revolveroo
- **Scale:** solo
- **Repo:** github.com/damianpokorski/revolveroo, public (issues disabled,
  `has_issues: false` — the backlog is a private board instead)
- **Shape:** Shape B, monorepo server + web — Bun workspaces, SvelteKit static
  SPA (`apps/web`) over a Bun-native Elysia API (`apps/server`), single YAML
  data file instead of a database. `packages/config` (tsconfig) and
  `packages/env` (zod env validation) beside them, Astro Starlight docs site in
  `apps/docs` fed from the repo-root `.articles/`. Task runner is `vp`
  (vite-plus); the local checkout directory is `revolveroo-draft`.

## Commands

- **Check (full):** `bun run check-types && bun run lint && bun run test`
  — **verified 2026-12-27, all three exit 0**: tsc clean, Biome checked 193
  files with no fixes applied, 267 tests pass / 0 fail across 35 files (528
  `expect()` calls, ~2.9s). Note `bun run check` is **not** the gate here — it
  is `biome check --write .`, a writing formatter pass.
- **Types:** `bun run check-types` (`vp run -r check-types`) — **only
  `apps/server` has a `check-types` script**, so this does not typecheck
  `apps/web`. The SPA's typecheck is `vp run --filter web check`
  (`svelte-kit sync && svelte-check`) and is in neither the gate nor CI.
- **Lint:** `bun run lint` (`biome ci .` — lint, format and assist, read-only,
  the same command CI runs)
- **Unit tests:** `bun run test` (`vp run -r test` → `bun test ./src --isolate`
  in `apps/server`; no other workspace has a `test` script). Keep the explicit
  `./src` path and `--isolate`.
- **E2E:** `bun run test:e2e` (`playwright test` in `apps/web`, Chromium only,
  `workers: 1`). **Verified 2026-12-27: 26 passed, 6 failed in ~2.0 min.** All
  six failures are in `e2e/proxy.spec.ts` and are environmental, not a code
  regression: the config points the embedded Caddy at `localtest.me`, which on
  this machine resolves to `::1` only (no `127.0.0.1` A record), so nothing
  reaches the IPv4 proxy listener on `PROXY_PORT` 8080. The other 26 specs,
  including every visual spec, pass. CI resolves the name differently and runs
  the full suite green.
- **Visual regression:** `bun run test:e2e:visual` (`playwright test visual`) —
  **verified 2026-12-27: 8 passed in 19.5s**, matching the eight committed
  baselines. Accept an intended change with `bun run test:e2e:visual:update`.
  The suite binds fixed ports 3000, 5173 and 4310 with
  `reuseExistingServer: false`, so free those ports first; a crashed run leaves
  a server holding 3000, and a concurrent run of a sibling project on the same
  ports makes `globalSetup` fail with `tabs is not iterable` (seen once on
  2026-12-27 before the ports were clear). Note also that `global-setup.ts`
  claims it "runs once, after the webServer entries are already up", while
  `playwright.config.ts` states the opposite in its own comment — the config is
  right, and that race is the failure mode.
- **Run it:** `bun run dev` (`vp run -r --parallel dev`), or `mise run dev` for
  the tmux split, or `bun run dev:server` / `bun run dev:web` individually.
  `bun run dev:kill` frees 3000/5173/8080/2019.
- **Release dry run:** `bun run release:dry`
  (`semantic-release --dry-run --no-ci`) — **verified 2026-12-27 and it fails
  locally**: `ENOGHTOKEN No GitHub token specified`, because
  `@semantic-release/github`'s `verifyConditions` needs `GH_TOKEN` or
  `GITHUB_TOKEN`, which CI supplies and a workstation does not. It gets as far
  as loading every plugin and confirming push access, then stops before
  classifying any commits. Treat it as a CI-only command unless a token is
  exported.
- **Check (fast):** same
- **Gate covers:** every workspace via `vp run -r check-types` and `vp run -r test`, and Biome over the whole repo via `biome ci .`
- **Mutating look-alikes:** `bun run check` = `biome check --write .` (writes); the gate uses `bun run lint` = `biome ci .`

## Version control

- **Commit authority:** read-only
- **Never, regardless:** push, PR, merge, tag, release, branch delete, any
  remote-touching `gh` command. Also `git add` and `git commit` — CLAUDE.md's
  first section bans them outright ("no exceptions, and this stands even if a
  future request explicitly asks for it") and `.claude/settings.json` denies
  `git commit`, `git push` and every state-changing `gh` subcommand.
- **Attribution in commit messages:** none — no `Co-Authored-By`, no "Generated
  with Claude Code", nothing equivalent, in a commit message or a PR body.
  Enforced by `.claude/settings.json`'s `attribution` block — both `commit` and
  `pr` set to the empty string, added 2026-12-27 — as well as stated in
  CLAUDE.md, so the rule binds rather than relying on the prose being read.
- **Hooks:** `.vite-hooks/` — `pre-commit` runs `bun run docs:openapi` (staging
  the regenerated spec), then `bun run staged` (Biome over staged files,
  re-staging its fixes), then the Playwright visual gate when `apps/web/` or
  `packages/` is staged. `commit-msg` runs `bunx commitlint --edit "$1"`.
- **Hook install:** `bun run hooks:setup` (`vp config`) — **verified installed
  in this clone 2026-12-27**: `git config core.hooksPath` returns
  `.vite-hooks/_`, and the generated dispatcher plus the `commit-msg` and
  `pre-commit` shims are present. Both hooks are firing.
- **Commitlint config:** `commitlint.config.js`,
  `@commitlint/config-conventional`, no repo-specific scope enum. **Verified
  2026-12-27:** `echo 'security(deck): harden input' | bunx commitlint` exits 1
  with `type must be one of [build, chore, ci, docs, feat, fix, perf, refactor,
  revert, style, test] [type-enum]`; `echo 'feat(tabs): add a thing' | bunx
  commitlint` exits 0.
- **Release automation:** semantic-release via `.releaserc.json`
  (`commit-analyzer`, `release-notes-generator`, `@semantic-release/github`,
  `@semantic-release/exec`; no `@semantic-release/npm`, and `package.json`
  carries no `version` field). It runs as the **`release` job inside
  `.github/workflows/ci.yml`** (line 172), gated on the `ci` job passing on a
  push to `main`; a `docker` job (line 213) then pushes
  `ghcr.io/damianpokorski/revolveroo:<version>` and `:latest`. **There is no
  `release.yml`** — CLAUDE.md named one three times until 2026-12-27.
- **Commit scopes in use:** no enum — omit rather than invent. Scopes seen in
  recent history are bare-type commits plus occasional feature scopes; nothing
  is enforced.
- **Hooks installed in THIS clone:** yes; `core.hooksPath` is `.vite-hooks/_`
- **Format on write:** PostToolUse hook in `.claude/settings.json`

## CI/CD

- **CI workflow(s):** `.github/workflows/ci.yml` and
  `.github/workflows/dependabot-auto-merge.yml` — **those two files are all
  that exist** (verified 2026-12-27). `ci.yml` holds six jobs: `ci`,
  `release`, `docker`, `changes`, `docs-build`, `docs-deploy`. Neither
  `release.yml` nor `docs.yml` exists, though CLAUDE.md referenced the first
  three times and CLAUDE.md plus CONTRIBUTING.md referenced the second once
  each.
- **Coverage gate:** waived — see the deviation list in CLAUDE.md. For the
  record, `apps/server` currently measures **95.37% of functions and 96.99% of
  lines** (verified 2026-12-27), so the shared 80% gate would pass today for
  the one workspace that has tests.
- **Coverage reporting:** `bun run test:coverage` (`vp run -r test:coverage`,
  currently only `apps/server`). `apps/server/bunfig.toml` sets
  `coverageReporter = ["text", "lcov"]`, emitting a terminal table and
  `apps/server/coverage/lcov.info` (gitignored). `apps/web` has no
  `test:coverage` script — there is a board card for it.
- **Dependabot:** `github-actions` (weekly, 7-day cooldown, `ci` commit prefix)
  and `bun` (weekly, 5-day cooldown, 3 open PRs max, `chore` prefix with
  scope). `vite`, `vitest` and `vite-plus` are on the `ignore` list because the
  `package.json` `overrides` alias them to `@voidzero-dev/vite-plus-*` and
  Dependabot misreads the alias. Minor/patch and major are grouped separately
  in both ecosystems.
- **Auto-merge:** minor/patch via `.github/workflows/dependabot-auto-merge.yml`
  (`dependabot/fetch-metadata`, then `gh pr merge --auto --squash`); majors get
  a PR to eyeball.
- **Security scanning:** none. Checkov does not apply — there is no
  infrastructure as code, only a Dockerfile. **Semgrep is a real candidate**:
  `apps/server` serves LAN clients, spawns and configures an embedded Caddy
  reverse proxy (`CaddyProxyService`), injects headers/cookies/`localStorage`
  into framed third-party pages, and proxies Music Assistant calls with a
  stored API token.
- **PR template:** `.github/pull_request_template.md`
- **Deploys on:** two, both from `ci.yml` on a push to `main`. The `docker` job
  pushes the GHCR image once `release` publishes a version; `docs-deploy`
  publishes the Starlight site to GitHub Pages (a Pages Actions deploy, nothing
  pushed to `main`), gated by the `changes` job on `.articles/` or
  `apps/docs/`. There is no self-hosted deploy target. The agent never fires
  either.
- **CI observed failing:** no (not yet observed on purpose)

## Data

- **Store:** one YAML file owned by `apps/server/src/store/YamlStore.ts`. Path
  comes from `DATA_FILE` (`packages/env/src/server.ts`, default
  `../../local.yaml`); the Docker image puts it on the `/data` volume. Created
  with `defaultData.ts` seed content on first boot, watched for hand-edits
  (debounced, with self-write detection), and written atomically (temp file +
  rename) through the `yaml` package's `Document` API.
- **Migration regime:** schema defaults **plus one-time transforms** — new
  fields pick up their zod `.default()` on next boot, and
  `apps/server/src/store/migrate.ts` additionally rewrites the pre-Display /
  pre-TimeWindow file shape (a `timeRanges` section, or a tab carrying its own
  `conditions` key) into the current one. There is no version field anywhere in
  the store, so the old shape is detected structurally. It runs at boot from
  `YamlStore.load()` and again from `handleExternalChange()`, never throws, and
  logs a warning naming the affected tab where the collapse is lossy.
  CLAUDE.md's new-feature checklist still says "no migration step needed".
- **Backfill on boot:** yes, all fields — every field in
  `apps/server/src/store/schema.ts` carries a `.default(...)`, and entries are
  validated independently (per-entity `safeParse`, partial apply) so one bad
  hand-edit cannot take the whole file down.
- **Hand-editable:** yes — comments and ordering must survive a write, which is
  the reason for the `Document` API rather than parse-and-dump.
- **Schema self-test:** `apps/server/src/store/schema.test.ts`,
  `migrate.test.ts` and `YamlStore.test.ts` exercise the schema, the structural
  migration and the store against a real temp-directory file. The committed
  OpenAPI spec (`apps/docs/public/openapi.json`) has its own drift check — the
  `pre-commit` hook regenerates and stages it, and `ci.yml` regenerates it and
  fails on any diff.

## Documentation

- **README audience:** consumers — what Revolveroo is, features, install,
  configuration. Developer material lives in CONTRIBUTING.md.
- **CONTRIBUTING:** yes — running from source, project structure, the scripts
  table, docs-site workflow.
- **Docs site:** Astro Starlight in `apps/docs`, published at
  <https://damianpokorski.github.io/revolveroo> (base path `/revolveroo`;
  Markdown links are not auto-prefixed, so internal links carry the base).
  Content is the repo-root `.articles/` symlinked into
  `apps/docs/src/content/docs`. Scripts are `docs:dev` / `docs:build` /
  `docs:preview` — never `dev` / `build`.
- **Reference pages that mirror code:** `.articles/04-reference/` —
  `data-file-schema.md`, `environment-variables.md`, `http-api.md`,
  `security.md`. Update the matching page in the same change. Also
  `apps/docs/public/openapi.json`, which is generated rather than written.
  `apps/docs/src/styles/revolveroo.css` copies theme values out of
  `apps/web/src/app.css` by hand.
- **Data model doc:** none — one YAML file whose shape is already documented at
  `.articles/04-reference/data-file-schema.md` and typed in
  `apps/server/src/store/schema.ts`. Deliberate, not an omission.
- **Diagrams:** none — no Mermaid anywhere in `.articles/` or `apps/docs/`.

## Decision log

- **Path:** `docs/decisions.md`
- **ID format:** `D-N`
- **Amendments:** keep the ID, rewrite the text, add a dated line to the
  `Amendments` section at the bottom
- **Also settled in:** CLAUDE.md states the rules; the log holds why and what
  they cost. Created 2026-12-27 — before that, positions lived inline in
  CLAUDE.md with no IDs to cite.

## Board

- **Owner:** damianpokorski, user
- **Project number:** 1 — "@damianpokorski's Revolveroo Kanban", private, node
  id `PVT_kwHOAYkB3M4BxGLF`. Re-read the id rather than trusting this line.
- **Card type:** draft issues — all 36 items are `DraftIssue`, verified
  2026-12-27. Issues are disabled on the repo and the repo is public, so this
  is deliberate and should not be converted.
- **Columns (Status):** Backlog, Backlog - Features, Backlog - Improvements,
  In progress, Done — **read from the live board 2026-12-27, in that order.
  CLAUDE.md's list was correct, including `In progress`.** Current occupancy:
  1 Backlog, 4 Backlog - Features, 11 Backlog - Improvements, 20 Done, 0 In
  progress.
- **In-progress column:** yes
- **Fields in use:** Status, Priority (P0, P1, P2), Size (XS, S, M, L, XL).
  `Estimate`, `Start date` and `Target date` exist on the board but are unused.
- **Title prefixes:** [Docs], [Operability], [Backend], [Frontend UX],
  [Accessibility], [Feature] — verified as the complete set actually in use
  (9 [Operability], 8 [Frontend UX], 7 [Docs], 5 [Backend], 4 [Feature],
  3 [Accessibility]; every card carries one). Capped at ~90 characters with
  the untruncated detail in the card body. A prefix cannot be grouped or
  filtered on in the board UI; an "Area" single-select would do that properly
  and has to be added by hand in project settings.
- **Create/retitle path:** `sdlc board` (create, set-status, body get/put); the MCP route is no longer used
- **Ready columns:** Backlog, Backlog - Features, Backlog - Improvements
- **Parked columns:** none

## Visual surface

- **Render command:** `bun run test:e2e:visual` for the committed baselines;
  `bun run docs:screenshots` (`playwright test --config=playwright.showcase.config.ts`)
  for the docs-site PNGs, which the main config's `testIgnore` keeps out of
  `test:e2e`.
- **Review size:** 1280x720, Playwright's `Desktop Chrome` device, Chromium
  only — confirmed from the eight committed baseline PNGs, all
  `*-chromium-linux.png` at 1280x720. Only Linux baselines are committed,
  because CI always runs Linux.
- **Themes to check:** the kiosk baselines are captured with
  `colorScheme: "dark"` against the default `mocha` theme. Twelve themes ship
  (`mocha`, `macchiato`, `frappe`, `latte`, `rose-pine`, `rose-pine-dawn`,
  `tokyo-night`, `tokyo-night-day`, `kanagawa`, `kanagawa-lotus`, `nord`,
  `dracula`) and **only the default is covered by a baseline**; the rest are
  reviewed by eye through the settings theme picker's swatch tiles.
- **Visual direction:** hand-rolled tokens, with Tailwind doing layout only
- **Component system:** tokens only, plus a shared `.rv-*` control layer at
  `apps/web/src/lib/styles/controls.css` — not a component library
- **Tokens:** `apps/web/src/app.css` — 25 semantic `--rv-*` custom properties,
  declared 325 times across one `:root[data-theme="…"]` block per theme (twelve
  of them) plus an unconditional `:root` fallback, each block also targeting
  `.swatch-mini[data-theme="…"]`. The `:root` prefix on every block is
  load-bearing: a bare attribute selector loses the source-order tiebreak to
  the unconditional `:root` fallback and silently pins the app to mocha.
  **There are no `--ctp-*` Catppuccin custom properties anywhere in the repo**,
  although CLAUDE.md described the styling that way until 2026-12-27.

## Targets

- **Tiers:** single breakpoint — the suite captures one viewport (1280x720
  desktop Chromium) and nothing else. The product targets tablets, TVs and
  wall monitors, so the captured viewport is narrower than the audience.
- **Reference viewports:** 1280x720 only
- **Partial parity:** every non-desktop surface — tablet and TV rendering has
  no captured baseline at all, and the HUD is the surface most exposed to it
- **Custom device:** none

## Accessibility

- **Level:** AA
- **Target size:** 24px AA minimum — not measured anywhere
- **Font scaling cap:** none chosen
- **Enforced by:** not enforced — asserted only. No axe in the e2e suite, no
  contrast tests over the `--rv-*` ramps, no automated check of any kind. Three
  `[Accessibility]` cards sit in `Backlog - Improvements` naming concrete gaps:
  icon-glyph-only HUD cells with no accessible name, no keyboard path to switch
  tabs or pause autoplay on the kiosk view, and `IconPicker.svelte`'s arrow-key
  navigation moving a `focusedIndex` that does not move real focus.
- **Reduce-motion respected:** partially — one
  `@media (prefers-reduced-motion: reduce)` block in
  `apps/web/src/routes/+page.svelte` covers the rotation progress hairline.
  Nothing else in the app checks it; the visual specs call
  `page.emulateMedia({ reducedMotion: "reduce" })` for snapshot stability,
  which is not the same as the app honouring it.

## Known deliberate gaps

`docs/decisions.md` — D-1 through D-8, created 2026-12-27, with an `Amendments`
section at the bottom. CLAUDE.md's deviation list summarises them and cites the
IDs.
