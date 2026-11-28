---
title: Add to home screen
description: Install the kiosk as a standalone app on Android and iOS, and keep the screen awake.
sidebar:
  order: 4
---

Revolveroo ships a web app manifest, so a tablet can add the kiosk to its home screen and launch it full-screen, without the browser's address bar. It also tries to keep the screen awake while open.

:::note
This hides browser chrome and attempts to keep the screen on — it is not a replacement for a dedicated kiosk-lockdown app (such as Fully Kiosk Browser on Android) or your OS's own kiosk mode. Auto-launch on boot, disabling the status bar, and preventing the user from leaving the app are all outside what a web page can do; see "What this doesn't do" below.
:::

## Android

Open the kiosk URL in Chrome, then **⋮ → Add to Home screen → Install**. It launches standalone (no address bar) from its home-screen icon from then on.

## iOS / iPadOS

Open the kiosk URL in Safari, tap the **Share** icon, then **Add to Home Screen**. There's no install prompt to trigger from the page itself — this is always a manual step on iOS.

:::caution
**In the EU specifically**, iOS 17.4 and later no longer launch home-screen web apps standalone at all — the icon just opens a regular Safari tab instead, due to a browser-engine change required by the EU's Digital Markets Act. Everywhere else, standalone launch still works as described above.
:::

## Keeping the screen awake

Once installed, Revolveroo tries to acquire a [Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API) to stop the device sleeping while the kiosk is open. It re-acquires automatically if the tab is briefly hidden and becomes visible again. There is nothing to configure — it's silent and automatic when supported, and does nothing when it isn't.

:::caution
The Wake Lock API requires a **secure context** — HTTPS, or `localhost`. Revolveroo serves plain HTTP by design (see [HTTPS behind a reverse proxy](/revolveroo/getting-started/https-reverse-proxy/)), so **on the default deployment, this silently has no effect.** It only works once you've put an external HTTPS reverse proxy in front of Revolveroo per that guide.

On iOS specifically, Wake Lock has worked in ordinary Safari tabs since iOS 16.4, but **not in a standalone home-screen app until iOS 18.4** — an older iPad added to the home screen per above may show no address bar but still let the screen sleep.
:::

## What this doesn't do

A web page has no OS-level privileges, so none of the following are possible from here, regardless of browser or platform:

- Launching automatically on device boot.
- Hiding the system status bar or navigation bar.
- Pinning the device to this one app so a user can't leave it (Android's "Screen Pinning" and iOS's "Guided Access" are the real, OS-level equivalents — both are features you enable on the device itself, not something Revolveroo can trigger).
- Remote reboot, screenshots, or device management.

If you need any of that, pair Revolveroo with a dedicated kiosk-lockdown app (Fully Kiosk Browser is the common choice on Android) or your device's own kiosk/guided-access mode — they operate at a different, OS level that a web app fundamentally can't reach.
