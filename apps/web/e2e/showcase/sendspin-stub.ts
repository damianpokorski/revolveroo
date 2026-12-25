import type { Page } from "@playwright/test";

// Stands in for @sendspin/sendspin-js while the docs screenshots are taken, so the
// now-playing popup has something to render.
//
// Why a stub and not a fake server: Sendspin mandates an encrypted transport. The
// real client opens the socket, sends `client/init`, and then expects a `server/init`
// carrying the server's static X25519 key followed by a Noise handshake, after which
// every control message is an AEAD-encrypted binary frame (see the vendored
// `core/transport.js`). Anything else and it closes the socket. A stand-in server
// would therefore have to reimplement Noise plus the AEAD framing — far more
// machinery than a documentation screenshot justifies, and crypto that would rot
// against the next protocol bump.
//
// Stubbing the one vendor module instead keeps everything this screenshot is meant
// to show genuinely real: the kiosk's own store (`$lib/sendspinPlayer.svelte`), the
// popup component, the configured corner, and the artwork fetched over HTTP from the
// e2e fixture server. Only the transport underneath is faked. This is for docs
// assets only — none of the e2e specs in `e2e/` use it.
export const FAKE_NOW_PLAYING = {
  title: "Night Drive",
  artist: "The Warm Static",
  artworkUrl: "http://localhost:4310/album-art.svg",
};

// Vite serves the dependency pre-bundled, as
// /node_modules/.vite/deps/@sendspin_sendspin-js.js?v=<hash>.
const SENDSPIN_MODULE_URL = /@sendspin_sendspin-js\.js/;

// Only `SendspinPlayer` is imported at runtime — the store's other imports from this
// module are `import type` and erase at compile time.
const STUB_MODULE = `
export class SendspinPlayer {
  constructor(config) {
    this.config = config;
  }

  async connect() {
    this.config.onStateChange?.({
      isPlaying: true,
      serverState: {
        metadata: {
          title: ${JSON.stringify(FAKE_NOW_PLAYING.title)},
          artist: ${JSON.stringify(FAKE_NOW_PLAYING.artist)},
          artwork_url: ${JSON.stringify(FAKE_NOW_PLAYING.artworkUrl)},
        },
        controller: { supported_commands: ["play", "pause", "next"] },
      },
    });
  }

  sendCommand() {}

  async unlock() {}
}
`;

/** Call before `page.goto()` — the store connects on the kiosk's first render. */
export async function stubSendspin(page: Page): Promise<void> {
  await page.route(SENDSPIN_MODULE_URL, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: STUB_MODULE,
    }),
  );
}
