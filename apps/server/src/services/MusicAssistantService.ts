import type { ConfigRepository } from "../db/ConfigRepository";
import { BadGatewayError, BadRequestError } from "../errors";

const MA_REQUEST_TIMEOUT_MS = 5000;

// Mirrors Caddy's `{env.NAME}` placeholder convention (see CaddyProxyService's
// caddyQuote, security.md) for maApiToken specifically — the first TS-side
// resolver of this syntax, since this token is consumed directly by our own
// fetch() and never spliced into a Caddyfile for Caddy to expand itself.
const ENV_PLACEHOLDER_PATTERN = /^\{env\.([A-Za-z_][A-Za-z0-9_]*)\}$/;

// Never returns the literal placeholder string — an unresolvable reference
// must not leak out as if it were a real bearer token.
function resolveToken(token: string): string | null {
  const match = token.match(ENV_PLACEHOLDER_PATTERN);
  if (!match) return token;
  return process.env[match[1] as string] ?? null;
}

export class MusicAssistantService {
  constructor(private readonly repo: ConfigRepository) {}

  async getGuestUrl(): Promise<string> {
    const config = await this.repo.get();
    const token = config.maApiToken ? resolveToken(config.maApiToken) : null;
    if (!config.maApiBaseUrl || !token) {
      throw new BadRequestError("Music Assistant is not configured");
    }

    try {
      const response = await fetch(`${config.maApiBaseUrl}/api`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ command: "party/url", args: {} }),
        signal: AbortSignal.timeout(MA_REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`Music Assistant returned ${response.status}`);
      }
      const url = await response.json();
      if (typeof url !== "string") {
        throw new Error("Unexpected response shape from Music Assistant");
      }
      return url;
    } catch (err) {
      throw new BadGatewayError(
        `Failed to reach Music Assistant: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async setApiToken(token: string): Promise<void> {
    await this.repo.update({ maApiToken: token });
  }

  // Lets the kiosk decide whether to show the "Show guest QR" HUD action at
  // all, without ever exposing maApiToken itself to the browser.
  async isConfigured(): Promise<boolean> {
    const config = await this.repo.get();
    const token = config.maApiToken ? resolveToken(config.maApiToken) : null;
    return Boolean(config.maApiBaseUrl && token);
  }
}
