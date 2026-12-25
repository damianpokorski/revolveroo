#!/usr/bin/env bash
# Formats + lints the staged files with Biome, then re-stages whatever it rewrote.
#
# Three things this works around:
#
# 1. `biome check --write --staged` writes its fixes to the WORKING TREE but does
#    not re-stage them. Without the re-add at the bottom, the commit captures the
#    unfixed version and leaves the fixed one behind as a dirty diff. That used to
#    be cosmetic; now that `bun run lint` is `biome ci .`, it would fail CI.
#
# 2. Biome exits non-zero with "No files were processed in the specified paths."
#    when none of the staged paths are a type it handles. That is a no-op, not a
#    failure. This used to be the common case for Markdown-only commits — Biome
#    formats Markdown as of 2.x, so it now only fires for e.g. a PNG-only commit.
#
# 3. Partially staged files (`git add -p`) are deliberately NOT re-added: doing so
#    would sweep in the hunks you chose to leave out. They are reported instead,
#    for you to inspect and stage yourself.
set -uo pipefail

mapfile -t staged < <(git diff --cached --name-only --diff-filter=ACMR)
if [ ${#staged[@]} -eq 0 ]; then
  echo "biome-staged: nothing staged - skipping."
  exit 0
fi

# Staged *and* dirty in the working tree, before Biome runs = partially staged.
mapfile -t partial < <(git diff --name-only --diff-filter=ACMR)

output="$(bunx biome check --write --staged 2>&1)"
status=$?

if [ $status -ne 0 ] && echo "$output" | grep -q "No files were processed in the specified paths."; then
  echo "$output"
  echo "biome-staged: no staged files are processable by Biome - skipping."
  exit 0
fi

echo "$output"
if [ $status -ne 0 ]; then
  exit $status
fi

for file in "${staged[@]}"; do
  skip=0
  for dirty in ${partial[@]+"${partial[@]}"}; do
    if [ "$file" = "$dirty" ]; then
      skip=1
      break
    fi
  done
  if [ $skip -eq 1 ]; then
    echo "biome-staged: $file is partially staged - not re-adding it."
    echo "  If Biome reformatted it, review 'git diff -- $file' and stage that yourself."
    continue
  fi
  git add -- "$file"
done

exit 0
