# Contributing to Revolver

This document covers running Revolver from source, the codebase layout, testing, and internals — for anyone building, extending, or sending a PR. For installing and using a released build, see [README.md](./README.md). For repo-specific SDLC conventions (commit style, linting, backend layering, etc.) that both human contributors and Claude Code are expected to follow, see [CLAUDE.md](./CLAUDE.md).

---

## Running from source

**Prerequisites:** [Bun](https://bun.sh) v1.3+.

```bash
# 1. Install dependencies
bun install

# 2. Fetch the self-hosted Nerd Font used by the tab icon picker (one-time)
bun run fonts:setup

# 3. Start the dev server
bun run dev
```

A default data file (`local.yaml` at the repo root) is created automatically on first boot — no separate setup step needed. The web UI is at `http://localhost:5173` and the API at `http://localhost:3000`.

### Building the Docker image locally

```bash
bun run docker       # build the production image and run it locally
bun run docker:stop  # stop and remove the local container started above
```

---

## Project structure

```
revolver/
├── apps/
│   ├── web/          # SvelteKit frontend (kiosk view + settings)
│   ├── server/       # Elysia REST API + the YAML data store (src/store/)
│   └── docs/         # Astro + Starlight docs site (deployed to GitHub Pages)
├── packages/
│   ├── env/          # Shared environment variable schemas
│   └── config/       # Shared TypeScript config
├── .articles/        # Markdown source of the docs site (symlinked into apps/docs)
```

---

## Scripts

| Command                          | Description                                                                       |
| -------------------------------- | --------------------------------------------------------------------------------- |
| `bun run dev`                    | Start web and server in development mode                                          |
| `bun run dev:server`             | Start just the server in development mode                                         |
| `bun run dev:web`                | Start just the web app in development mode                                        |
| `bun run dev:kill`               | Kill any lingering dev processes bound to the server/web/Caddy ports              |
| `bun run build`                  | Build all apps                                                                    |
| `bun run fonts:setup`            | One-time: fetch the self-hosted Nerd Font used by the tab icon picker             |
| `bun run hooks:setup`            | One-time: point `core.hooksPath` at the committed `.vite-hooks/` scripts          |
| `bun run check`                  | Run Biome lint + format checks, applying fixes                                    |
| `bun run lint`                   | `biome ci .` — read-only lint + format check, used by CI                          |
| `bun run format`                 | Run Biome's formatter only, applying fixes                                        |
| `bun run staged`                 | Run Biome against staged files only, applying fixes and re-staging them           |
| `bun run check-types`            | TypeScript type-check across all packages                                         |
| `bun run check-versions`         | Cross-check the pinned Bun version across `mise.toml`/`package.json`/`Dockerfile` |
| `bun run test`                   | Run server unit tests                                                             |
| `bun run test:coverage`          | Run server unit tests with coverage reporting                                     |
| `bun run test:e2e:install`       | One-time: download the Chromium browser Playwright needs                          |
| `bun run test:e2e`               | Run the Playwright end-to-end suite                                               |
| `bun run test:e2e:visual`        | Run just the visual regression specs                                              |
| `bun run test:e2e:visual:update` | Regenerate visual regression baseline screenshots                                 |
| `bun run docs:dev`               | Start the docs site's dev server                                                  |
| `bun run docs:build`             | Build the docs site (also run by CI)                                              |
| `bun run docs:preview`           | Serve the built docs site locally                                                 |
| `bun run docs:screenshots`       | Regenerate the docs site's screenshots (Playwright, disposable data file)         |
| `bun run docs:openapi`           | Regenerate the OpenAPI spec exposed on the docs site                              |
| `bun run release:dry`            | Dry-run semantic-release locally without publishing anything                      |
| `bun run docker`                 | Build the production Docker image and run it locally                              |
| `bun run docker:stop`            | Stop and remove the local Docker container started by `docker`                    |

---

## End-to-end testing

Playwright specs live in `apps/web/e2e/`, covering the flows that would be costly to break silently: tab CRUD, displays & time windows, kiosk autoplay rotation, playback controls, outage/periodic/daily reload recovery, the overview page, and the optional reverse proxy.

**Additional prerequisite: `caddy` on `PATH`**, pinned via `mise.toml` (run `mise install` after cloning if it isn't already active). The e2e server process spawns Caddy for its optional per-tab reverse-proxy feature — always, not just for `proxy.spec.ts` (see `apps/web/playwright.config.ts`'s `PROXY_DOMAIN`/`PROXY_PORT`/`PROXY_APP_ORIGINS` env). Everyday `bun run dev` does **not** need this — Caddy is only ever spawned in dev/e2e when `PROXY_DOMAIN` is set. CI installs its own Caddy via `apt` rather than mise (see `ci.yml`) — update both if the pinned version changes.

```bash
# One-time: download the Chromium browser
bun run test:e2e:install

# Run the suite
bun run test:e2e
```

This spins up the server and web dev servers for you (Playwright's `webServer` config) against a **disposable, seeded YAML data file** (`apps/web/e2e/.e2e.yaml`, gitignored) — never your own `local.yaml`. Before the server starts listening, its startup command wipes that file; the server's own boot sequence then re-creates it with default data, so all spec files share one consistent set of fixture tabs.

**Don't run `bun run test:e2e` while `bun run dev` is already up** — both bind the same ports (3000/5173), and the e2e run needs those ports for its own server pointed at the disposable data file. Stop your dev servers first.

### Visual regression testing

Spec files matching `apps/web/e2e/*visual*.spec.ts` (`visual-kiosk.spec.ts`, `visual-settings.spec.ts`, with matching `-snapshots/` folders) capture baseline screenshots of the kiosk view and settings pages, compared via Playwright's `toHaveScreenshot()`. These are gated at commit time: the pre-commit hook (`.vite-hooks/pre-commit`) runs `bun run test:e2e:visual` whenever a staged file is under `apps/web/` or `packages/`, and **blocks the commit** if a screenshot differs from (or is missing) its committed baseline. CI runs the same specs as part of its existing `bun run test:e2e` step, as a redundant check.

To accept an intentional UI change:

```bash
bun run test:e2e:visual:update
```

Review the regenerated PNGs, `git add` them, and commit again. Only commit Linux-rendered baselines — CI always runs Linux, so a baseline generated on another OS will fail there.

---

## Docs site

User-facing guides live in `.articles/` as plain markdown and are built into a static site by `apps/docs` (Astro + Starlight). The `changes` → `docs-build` → `docs-deploy` jobs in `.github/workflows/ci.yml` deploy it to GitHub Pages at <https://damianpokorski.github.io/revolveroo/> whenever `.articles/` or `apps/docs/` change on `main`. `.articles/README.md` covers page frontmatter, linking under the base path, and screenshots.

The docs scripts are named `docs:*` rather than `dev`/`build` so the recursive `bun run dev`/`bun run build` (and the Docker build) skip them.

Screenshots are generated by `apps/web/e2e/showcase/screenshots.spec.ts` (`bun run docs:screenshots`), which has its own Playwright config and is not part of `bun run test:e2e`. Review the changed PNGs by hand before committing. The same command also records the homepage's looping hero video (`hero-video.spec.ts`) as a raw file; turning that into the committed `.webm`/`.mp4` is a separate manual `ffmpeg` pass — see `.articles/README.md`'s "Hero video" section.

---

## Internals

### Architecture

Revolver is a Bun monorepo with two apps that run side by side:

- **`apps/web`** (SvelteKit, `:5173`) — the browser-facing app. Two routes: `/` renders the kiosk carousel, `/settings` renders the management UI. All data fetching goes through a thin API client in `src/lib/api.ts` that talks to the server.
- **`apps/server`** (Elysia, `:3000`) — the REST API, with a controller per resource in `src/controllers/`: `tabs` (CRUD + reorder), `windows` (CRUD for day/time-of-day windows), `displays` (named physical screens, matched by hostname or query param), `config` (playback interval, autoplay, theme, and Music Assistant/Sendspin settings), `backup` (export/import the whole data file), `commands` (force a tab onto one or more displays), `notifications` (push a toast, e.g. from Home Assistant), `overview` (read-only display/tab status), `proxy` (the optional per-tab Caddy reverse proxy), `musicAssistant` (guest-QR link and token), and `events` (SSE change notifications). OpenAPI docs are generated automatically and available at `/api/openapi`.
- **`apps/server/src/store`** — the YAML data store. On boot, `YamlStore` creates a default data file if none exists, parses and validates the existing one otherwise, and watches it for external hand-edits (debounced, with self-write detection so the app's own saves don't trigger a spurious reload). All reads/writes go through a nested `config:`/`tabs:`/`timeRanges:` structure keyed by human-readable slugs (e.g. `front-door-camera`) rather than opaque IDs; tab/time-range order is simply the order entries appear in the file. Writes use the `yaml` package's `Document` API (not a plain-object round-trip) so hand-added comments survive app-initiated saves, and are applied atomically (write to a temp file, then rename). A per-entity validation pass means one malformed hand-edit only drops or reverts that one tab/time-range rather than the whole file.

### Tab visibility (displays & time windows)

A tab's visibility is driven by two dedicated resources rather than a generic condition system: **Displays** (a named physical screen, matched by hostname or a `?query=param`) and **Windows** (a reusable day-of-week/time-of-day range). A tab lists which display IDs and window IDs it applies to (`displays`/`windows` fields); no match in either list means "always". The matching formula itself is a small pure function, `visible()` in `apps/web/src/lib/visibility.ts`, deliberately re-implemented (not shared via a package) in `apps/server/src/visibility.ts` for the server-side evaluation Overview/commands need — see that file's own comment. Keep both in sync by hand if the formula changes.

Adding a new kind of visibility rule would follow the `displays`/`windows` pattern: a store section + zod schema (`apps/server/src/store/schema.ts`) with its own `.default(...)`, a repository/service/controller trio per the New feature checklist below, a matching field on `TabEntrySchema`, UI in `apps/web/src/routes/settings/+page.svelte` plus a form component, and a mirrored branch in both `visibility.ts` files.

---

## Tech stack

| Package                                                                                           | Role                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Bun](https://bun.sh)                                                                             | Runtime and package manager                                                                                                                             |
| [SvelteKit](https://kit.svelte.dev)                                                               | Frontend framework — file-based routing, reactive UI                                                                                                    |
| [Elysia](https://elysiajs.com)                                                                    | Type-safe HTTP framework for the API server                                                                                                             |
| [yaml](https://eemeli.org/yaml/)                                                                  | Comment-preserving YAML parsing/serialization for the data file                                                                                         |
| [Biome](https://biomejs.dev)                                                                      | Linting and formatting (replaces ESLint + Prettier)                                                                                                     |
| [Vite+](https://viteplus.dev)                                                                     | Monorepo task runner built on Vite/Rolldown                                                                                                             |
| [svelte-dnd-action](https://github.com/isaacs/svelte-dnd-action)                                  | Drag-and-drop reordering in the settings UI                                                                                                             |
| [Catppuccin](https://catppuccin.com)                                                              | Colour source for four of the twelve `--rv-*` theme palettes (mocha, macchiato, frappe, latte) — values copied into `app.css`, not an installed package |
| [Zod](https://zod.dev)                                                                            | Data-at-rest validation: the YAML data file, env vars, and uploaded backups (routes use Elysia's TypeBox, which feeds OpenAPI directly)                 |
| [Astro](https://astro.build) / [Starlight](https://starlight.astro.build)                         | Docs site, deployed to GitHub Pages                                                                                                                     |
| [Playwright](https://playwright.dev)                                                              | End-to-end browser testing, including visual regression                                                                                                 |
| [commitlint](https://commitlint.js.org) / [semantic-release](https://semantic-release.gitbook.io) | Conventional Commit enforcement and automated versioning/release                                                                                        |
