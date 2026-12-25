import { describe, expect, test } from "bun:test";
import { ConfigSchema, TabEntrySchema } from "./schema";

describe("TabEntrySchema inject", () => {
  test("defaults to an empty list for entries written before the field existed", () => {
    // Arrange
    const entry = { title: "Grafana", url: "http://grafana.internal/" };

    // Act
    const parsed = TabEntrySchema.parse(entry);

    // Assert
    expect(parsed.inject).toEqual([]);
  });

  test("accepts valid rows", () => {
    // Arrange
    const entry = {
      title: "HA",
      url: "http://ha.internal/",
      inject: [
        {
          kind: "localStorage",
          key: "dockedSidebar",
          value: '"always_hidden"',
        },
        { kind: "requestHeader", key: "X-Remote-User", value: "kiosk" },
      ],
    };

    // Act
    const result = TabEntrySchema.safeParse(entry);

    // Assert
    expect(result.success).toBe(true);
  });

  test("rejects a hand-edited row that would inject extra Caddyfile lines", () => {
    // Arrange
    const entry = {
      title: "HA",
      url: "http://ha.internal/",
      inject: [
        {
          kind: "requestHeader",
          key: "X-A",
          value: "1\n}\nreverse_proxy evil",
        },
      ],
    };

    // Act
    const result = TabEntrySchema.safeParse(entry);

    // Assert
    expect(result.success).toBe(false);
  });

  test("rejects a Host override and an unknown kind", () => {
    // Arrange
    const hostOverride = {
      title: "HA",
      url: "http://ha.internal/",
      inject: [{ kind: "requestHeader", key: "host", value: "x" }],
    };
    const unknownKind = {
      title: "HA",
      url: "http://ha.internal/",
      inject: [{ kind: "sessionStorage", key: "a", value: "b" }],
    };

    // Act
    const results = [
      TabEntrySchema.safeParse(hostOverride),
      TabEntrySchema.safeParse(unknownKind),
    ];

    // Assert
    expect(results.map((result) => result.success)).toEqual([false, false]);
  });
});

describe("ConfigSchema URL fields", () => {
  test("accepts a ws:// Sendspin endpoint, the scheme the docs and Settings' placeholder use", () => {
    // Arrange
    const config = { sendspinUrl: "ws://192.168.1.50:8927/sendspin" };

    // Act
    const parsed = ConfigSchema.parse(config);

    // Assert
    expect(parsed.sendspinUrl).toBe("ws://192.168.1.50:8927/sendspin");
  });

  test("accepts every scheme `new WebSocket()` resolves, plus the empty sentinel", () => {
    // Arrange
    const urls = [
      "",
      "ws://ma.local:8927/sendspin",
      "wss://ma.local:8927/sendspin",
      "http://ma.local:8927/sendspin",
      "https://ma.local:8927/sendspin",
    ];

    // Act
    const results = urls.map(
      (sendspinUrl) => ConfigSchema.safeParse({ sendspinUrl }).success,
    );

    // Assert
    expect(results).toEqual([true, true, true, true, true]);
  });

  test("rejects a scheme the browser cannot open a socket on", () => {
    // Arrange
    const config = { sendspinUrl: "ftp://ma.local/sendspin" };

    // Act
    const result = ConfigSchema.safeParse(config);

    // Assert
    expect(result.success).toBe(false);
  });

  test("keeps maApiBaseUrl http(s)-only, since the server fetches it directly", () => {
    // Arrange
    const urls = ["", "http://ma.local:8095", "ws://ma.local:8095"];

    // Act
    const results = urls.map(
      (maApiBaseUrl) => ConfigSchema.safeParse({ maApiBaseUrl }).success,
    );

    // Assert
    expect(results).toEqual([true, true, false]);
  });
});
