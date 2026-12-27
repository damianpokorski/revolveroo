# Decisions

Settled architectural, dependency and tooling choices for this repo. Cite their
IDs (e.g. D-3) in commits and card bodies. Decisions here are settled — if one
blocks you or looks wrong, stop and ask rather than working around it.

Amending: keep the ID, rewrite the text, and add a line to **Amendments** at the
bottom saying what changed and when.

Created 2026-12-27, when this repo adopted the shared SDLC practices. Before
that, settled positions lived inline in CLAUDE.md's topical sections with no IDs
to cite — which is why every deviation this repo declared read as "no entry
yet". These entries are those positions, written down properly for the first
time.

---

### D-1 — Claude Code never writes to git here

**2026-12-27 · settled**

`git commit`, `git push`, and every state-changing `gh` command are off limits,
with no exception for "but this is clearly done". Enforced at the permission
level in `.claude/settings.json`'s `deny` list as well as stated in CLAUDE.md.

**Why:** the owner is the only committer, so their review sits on every change.
The shared SDLC default permits per-item commit authority; this repo declines
it.

### D-2 — Biome formatter options are set explicitly

**2026-12-27 · settled**

Every formatter option this repo relies on is written in `biome.json` rather
than left to Biome's defaults.

**Why:** an unset option is a silent dependency on a tool default. When that
default changes in a Biome release, the next formatter run rewrites the whole
repo and buries whatever real change rode along with it.

**Note:** the values written are this repo's existing behaviour made explicit —
`lineWidth: 80` and `semicolons: "always"` are Biome's own defaults, now stated.
Nothing was reformatted.

### D-3 — The release and Pages deploys live in `ci.yml`

**2026-12-27 · settled**

One workflow, six jobs, each gated on the one before: `ci`, `release`
(semantic-release), `docker` (GHCR), `changes`, `docs-build`, `docs-deploy`.
There is no `release.yml` and no `docs.yml`.

**Why:** the dependency graph is readable in one file. The shared SDLC default
suggests separate workflows, which would split it.

**Note:** CLAUDE.md named a `release.yml` three times and both CLAUDE.md and
CONTRIBUTING.md named a `docs.yml`, none of which existed. Corrected
2026-12-27.

### D-4 — Tailwind coexists with the `--rv-*` token layer

**2026-12-27 · settled, with a revisit condition**

Tailwind utility classes are kept for layout; `app.css` and
`lib/styles/controls.css` own colour, border, radius and sizing through 333
`--rv-*` semantic properties across twelve `data-theme` palettes.

**Why accepted:** the shared practice is tokens-only, because a utility
framework's default scales fight a deliberate token system. Here the split is
along a clean line — Tailwind never sets a colour or a radius — so the two have
not actually collided.

**Already resolved, so not part of this:** the duplicated button/input CSS this
was once bundled with is gone. `lib/styles/controls.css` replaced it.

**Revisit when:** a Tailwind utility is reached for to set a colour, spacing
scale or radius. That is the collision this entry is watching for.

### D-5 — Coverage is reported, not gated

**2026-12-27 · settled, with a concrete unblock condition**

The shared SDLC default gates at 80% lines per workspace. `apps/server` reports
only.

**Why not gated yet, specifically:** the workspace aggregate is ~97% lines, but
bun:test checks `coverageThreshold` **per file** (verified, bun 1.4.2), and two
ordinary services sit below 80%: `DisplaysService` (65%) and `WindowsService`
(79%). Both are plainly testable with a hand-written fake repository, per the
service-test pattern CLAUDE.md already documents. **This is a real testing gap,
not an exemption** — which is why the gate is off rather than the bar lowered to
fit.

`CaddyProxyService` is separately exempt on its own merits: it spawns and
supervises a real Caddy subprocess, and the uncovered half is process lifecycle
that cannot run in a unit test.

**Unblock by:** covering those two services, then uncommenting the two lines
already present in `apps/server/bunfig.toml`.

### D-6 — The gate typechecks `apps/server` only

**2026-12-27 · settled, with a revisit condition**

`bun run check-types` covers `apps/server`. `apps/web`'s `svelte-check`
(`vp run --filter web check`) is in neither the gate nor CI.

**Why accepted for now:** `svelte-check` on this codebase reports pre-existing
diagnostics that would fail the gate on day one, so adding it is a cleanup task
rather than a config change.

**Revisit when:** someone does that cleanup, or a type error in `apps/web`
reaches `main`. The second is the condition that should force it.

### D-7 — Accessibility AA is asserted, not enforced

**2026-12-27 · settled, with a revisit condition**

WCAG 2.2 AA is the stated bar. There is no `axe` in the e2e suite and no
contrast test over the `--rv-*` ramps. Three `[Accessibility]` cards on the
board name concrete gaps.

**Revisit when:** those cards are picked up. Adding `axe` to the existing
Playwright run is the cheaper half and need not wait for them.

### D-8 — One captured viewport

**2026-12-27 · settled, with a revisit condition**

The visual-regression suite captures 1280x720 Chromium only, for a product
aimed at tablets, TVs and wall monitors. There is no tier model.

**Why accepted:** the kiosk layout is deliberately resolution-agnostic — it
scales rather than reflowing at breakpoints — so one capture catches the
regressions that matter today.

**Revisit when:** a breakpoint or an orientation-dependent layout is
introduced. At that point one viewport stops being representative and the
shared tier model in `references/targets.md` applies.
