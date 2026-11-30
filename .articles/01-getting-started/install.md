---
title: Install with Docker
description: Run Revolveroo from the published image with a single command.
sidebar:
  order: 1
---

Revolveroo ships as a Docker image. Versioned images are published to GHCR on every release, so there is no build step.

```bash
docker run -d --name revolveroo -p 80:80 -v revolveroo-data:/data \
  ghcr.io/damianpokorski/revolveroo:latest
```

Or with Docker Compose:

```yaml
services:
  revolveroo:
    image: ghcr.io/damianpokorski/revolveroo:latest
    container_name: revolveroo
    ports:
      - "80:80"
    volumes:
      - revolveroo-data:/data
    restart: unless-stopped

volumes:
  revolveroo-data:
```

```bash
docker compose up -d
```

Then open `http://localhost`. The web UI and the API are served from the same address, so there is nothing else to expose.

## First boot

The first time it starts, Revolveroo creates a data file (`revolver.yaml`, inside the `revolveroo-data` volume) and seeds it with a few example tabs, one Display and some time windows to explore. There is no separate setup step.

The tabs point at example hostnames (`ha.media.server` and similar), so expect blank frames until you replace them with your own. The [first kiosk walkthrough](/revolveroo/getting-started/first-kiosk/) covers that.

## Pin a version

`latest` moves on every release. For repeatable upgrades, pin a version instead, for example `ghcr.io/damianpokorski/revolveroo:1.4.0`. The [Releases page](https://github.com/damianpokorski/revolveroo/releases) has the changelog.

## Keep your data

Everything you configure lives in the `/data` volume. Keep that volume (or bind-mount a directory to `/data`) when you replace the container, and your tabs, displays and settings carry over. See [The data file](/revolveroo/concepts/data-file/) for how it is stored and how to edit it by hand.

For routine backups, [Settings → Backup](/revolveroo/guides/backup/) is the easiest path — a single downloadable YAML file you can restore from the UI. For disaster recovery (replacing a lost host entirely, not just a lost container), back up the volume itself instead:

```bash
# Back up
docker run --rm -v revolveroo-data:/data -v "$(pwd)":/backup alpine \
  tar czf /backup/revolveroo-data-backup.tar.gz -C /data .

# Restore onto a fresh volume
docker run --rm -v revolveroo-data:/data -v "$(pwd)":/backup alpine \
  tar xzf /backup/revolveroo-data-backup.tar.gz -C /data
```

A volume backup is a straight file-for-file copy, so unlike the Settings export it isn't redacted — the Music Assistant API token (if set) is stored in plain text in `revolver.yaml`. Treat the archive like you would any other credentials backup.

## Logs

Revolveroo logs to stdout — `docker logs revolveroo` (or `docker logs -f` to follow) is the only place to look; there's no log file inside the container or a separate logging service to run. Every API request is logged as it completes (method, path, status, duration), which is usually enough to answer "why did the kiosk stop updating" without reproducing anything.

Docker's default `json-file` log driver doesn't rotate on its own and will grow unbounded for a long-running kiosk. Cap it per-container:

```bash
docker run -d --name revolveroo -p 80:80 -v revolveroo-data:/data \
  --log-opt max-size=10m --log-opt max-file=3 \
  ghcr.io/damianpokorski/revolveroo:latest
```

(or the equivalent `logging:` block in Compose) — or set a default in the Docker daemon config if you'd rather apply it fleet-wide.

## Health check

The image includes a Docker `HEALTHCHECK` that polls `/api/health`. You can hit the same endpoint yourself to confirm the app is up, and to see when the data file was last (re)loaded — useful if you hand-edit `revolver.yaml` and want to confirm an edit actually took effect (a `dataStore.lastExternalEditError` here means it didn't, and Revolveroo kept serving its last-good state instead):

```bash
curl http://localhost/api/health
```

## Running from source

To develop on Revolveroo or build the image yourself, see [CONTRIBUTING.md](https://github.com/damianpokorski/revolveroo/blob/main/CONTRIBUTING.md).
