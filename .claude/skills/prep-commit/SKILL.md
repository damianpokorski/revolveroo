---

name: prep-commit
description: Draft a Conventional-Commit-compliant message for the currently staged changes and review them against this repo's CLAUDE.md conventions that no tool checks mechanically, before the user runs `git commit`. Use when the user asks for a commit message, asks "is this ready to commit", or wants staged changes double-checked.
---

# Prep commit

Draft a commit message for whatever is currently staged, and review the staged diff for the judgment-call conventions from `CLAUDE.md` that no linter or hook can check — without ever running `git commit`, `git push`, or any state-changing `gh` command. Per `CLAUDE.md`, Claude Code never performs git/GitHub write actions in this repo; this skill only prepares things for the user to commit themselves.

**Everything this skill produces is a suggestion, not a sign-off.** It exists to cut the busywork out of committing — gathering the diff, catching convention slips, proposing wording, assembling the commands — so the human review is quick, not so it can be skipped. The user reads the staged diff and the drafted message, changes whatever they disagree with, and runs the commit. Never describe a draft as approved, verified or ready to go in as-is.

**Division of labor, deliberately not duplicated here:** `.vite-hooks/pre-commit` already runs `bun run staged` (Biome) and a Playwright visual-regression gate for `apps/web`/`packages` changes, `.vite-hooks/commit-msg` already runs `bunx commitlint --edit` on the message, and `bun run check-types` / `bun run test` are the standing scripts for type/test correctness. Those are all static, mechanical, and already automated — this skill does not re-run or re-implement any of them. If the user wants to double-check one of those before staging/committing, point them at the actual command (`bun run staged`, `bun run check-types`, `bun run test`) rather than running it yourself as part of this skill. This skill's entire value-add is the fuzzy, semantic half: reading the diff the way a reviewer would, then drafting a message that fits it.

## Process

### 1. Confirm there's something staged

Run `git status --short` and `git diff --cached --stat`. If nothing is staged, say so and stop — don't silently fall back to unstaged changes. Ask whether the user wants to stage something first.

### 2. Gather the full staged diff and context

- `git diff --cached` — the actual diff.
- `git diff --cached --name-only` — file list.
- `git log -8 --oneline` — recent message style/tone reference from this repo's real history.

### 3. Review the diff against conventions no tool enforces

Read the staged diff (and surrounding file context where a hunk alone doesn't show enough — e.g. a full test function to check its comments) for:

- Backend changes preserve Controller → Service → Repository layering: no direct `store/YamlStore.ts` access from a controller, no business-logic `if` in a repository, existence/not-found checks live in the service — except ID generation, which is a deliberate Repository concern here (slug derivation via `store/slug.ts`).
- Route validation uses Elysia's TypeBox (`t`), not zod; zod stays scoped to `store/schema.ts` and env-var validation.
- New or changed `bun:test` test bodies have explicit `// Arrange` / `// Act` / `// Assert` comments, even for trivial sections — this is a repo rule, not a suggestion.
- `bun test` scripts keep the explicit `./src` path and `--isolate` flag — don't let either get dropped.
- Svelte files use runes (`$props()`, `$state()`, `{@render}`) for new components, not legacy `export let` / `on:click` syntax; existing legacy files don't need migrating incidentally.
- No manual bump of any `package.json` `"version"` field, and no new/edited `CHANGELOG.md` — versioning is semantic-release-only.
- No new Tailwind/Catppuccin-CSS duplication beyond what's already acknowledged as debt — don't let unrelated changes grow it further.

This step is advisory — flag anything that looks off, don't silently rewrite it.

### 4. Draft the commit message(s)

Conventional Commits / Angular style per `commitlint.config.js` (stock `@commitlint/config-conventional`, no repo-specific scope enum): `type(scope): subject`, subject not sentence-cased, no trailing period, header ≤100 chars. The `commit-msg` hook will enforce this mechanically at actual commit time — no need to independently validate it here, just follow the format when drafting.

Pick `type` deliberately — it drives semantic-release's version bump (`feat` → minor, `fix`/`perf` → patch, a `BREAKING CHANGE:` footer → major). If the diff's actual impact doesn't match the type that'd naturally fit (e.g. a pure refactor drafted as `feat`), flag that mismatch to the user rather than silently picking one.

Only add a body when the _why_ isn't obvious from the subject + diff alone.

**No Claude attribution**, per `CLAUDE.md`: no `Co-Authored-By: Claude …` trailer, no "Generated with Claude Code" line, nothing equivalent — in a commit message or a PR description. This overrides the default attribution lines Claude Code adds in other repos. The message describes the change; the human who runs `git commit` is its author.

### 5. Report back

One combined summary:

1. Any convention concerns found in step 3.
2. One or two suggested commit messages — each as a fenced block to read, immediately followed by a copy-pasteable one-line `git commit` invocation of that same message, so the user can either paste the prose into an editor or run the one-liner as-is.
3. A one-line reminder that `bun run staged` / `check-types` / `test` and the commit hooks still run at commit time and aren't duplicated here — worth running by hand first if the change is large or touches multiple workspaces.

**Assembling the one-liner.** Pass one `-m` per paragraph — git joins them with a blank line between, so the subject and each body paragraph get their own `-m`:

```sh
git commit -m 'docs: replace TODO.md with the project board' -m $'The 36 entries now live as draft cards, so the in-repo checklist tracks\nnothing at all any more.' -m $'The remaining pointers lose only the pointer; each sentence already carried\nits own reasoning.'
```

- **Hard-wrap every body paragraph at 90 characters, using `$'...'` ANSI-C quoting with `\n` between lines.** `@commitlint/config-conventional` enforces `body-max-line-length: 100`, and a `-m` value is passed through as a single unwrapped line — so a plain `-m 'long paragraph…'` fails the `commit-msg` hook even though the prose is fine. The subject takes ordinary `'...'` quoting; only the body paragraphs need `$'...'`. Note that `$'...'` is a bash/zsh/ksh feature, not POSIX `sh`.
- **Never double-quote a `-m` value.** Drafted messages routinely contain backticks and `$`, and a double-quoted shell string would run the backticks as command substitution and expand the `$`, silently committing something other than what was reviewed. (`$'...'` is safe here: it expands backslash escapes only, not variables or backticks.)
- **An apostrophe ends either quoting form early.** Prefer rephrasing over escaping ("the board's cards" → "the cards on the board"); use `'\''` only when the phrasing genuinely cannot change.
- **The fenced block and the one-liner must say exactly the same thing**, differing only in line wrapping. If they drift, the fenced block is authoritative.
- Worth verifying rather than eyeballing, since the failure mode is a rejected commit: write the drafted message to a file under the scratchpad directory and pipe it through `bunx commitlint` (it reads stdin without `--edit`). That is a read-only check and does not commit anything.
- Keep both forms even when the message is long and the one-liner gets unwieldy, and note that a bare `git commit` (no `-m`) is the comfortable path for editing in place.

Do not run `git commit`. Hand off for the user to review and commit themselves. Writing out the `git add`/`git commit` commands for them to run — including as a single chained line — is the handoff working as intended, not a way around it; just never execute them.
