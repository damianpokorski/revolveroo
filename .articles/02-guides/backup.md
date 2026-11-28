---
title: Backup and restore
description: Export the data file as a download, and import it back in replace or merge mode.
sidebar:
  order: 10
---

The data file is already a single, hand-editable YAML file, so you can always back it up by copying it directly. **Settings → Backup** wraps that in a download/upload flow, with redaction and validation handled for you.

## Exporting

**Download backup** fetches a YAML file containing your tabs, time windows, displays and settings — the same shape as the [data file](/revolveroo/reference/data-file-schema/) itself.

:::note
The Music Assistant API token is **redacted** in the export by default. Tick **Include secrets** first if you need the real token in the file — for example, to restore a complete backup onto a fresh install without re-entering it. The downloaded file then contains that token in plain text; treat it like a password.
:::

## Importing

Choose a previously-exported (or hand-written) YAML file, pick a mode, and click **Import**:

- **Merge** — adds any tabs, time windows or displays from the file whose id doesn't already exist. Anything that collides with an existing id is **skipped**, never overwritten. Settings are never touched in this mode. This is the one to use for pulling in a shared or curated tab list without disturbing anything already set up.
- **Replace** — wipes and replaces tabs, time windows, displays, **and** settings entirely with the file's contents. This is a full restore, and it's exactly as destructive as that sounds — a confirmation step shows how many tabs/windows/displays are about to be replaced before it commits. There's no in-between "replace the collections but keep my settings" mode; pick merge if that's what you want instead.

A file that fails validation (malformed YAML, or any single tab/window/display/setting with the wrong shape) is rejected outright with an error — nothing is partially applied.

:::caution
Import's replace mode is unauthenticated, same as the rest of Revolveroo's API — see the [security model](/revolveroo/reference/security/). Anyone who can reach your Revolveroo instance can wipe and replace everything with one request, not just through the Settings UI.
:::
