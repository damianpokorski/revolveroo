import { afterEach, describe, expect, test } from "bun:test";
import { dataEvents } from "../events";
import { eventsController } from "./events";

// `waitForAnyEvent` registers its listeners synchronously when the generator
// starts, but starting the generator itself happens on the first pull of the
// response body — give it a tick before emitting, same real-timer approach
// YamlStore.test.ts already uses for its own debounced-watcher assertions.
async function nextTick(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 10));
}

// Elysia's SSE stream enqueues plain strings, not encoded bytes, so the
// reader's chunks come back as strings directly — no TextDecoder involved.
async function readOneSseChunk(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Response has no body");
  const { value } = await reader.read();
  await reader.cancel();
  return String(value);
}

let controller: AbortController;

afterEach(() => {
  controller?.abort();
});

describe("GET /events", () => {
  test("relays a dataEvents 'change' as an SSE 'change' event", async () => {
    // Arrange
    controller = new AbortController();
    const request = new Request("http://localhost/events", {
      signal: controller.signal,
    });

    // Act
    const responsePromise = eventsController.handle(request);
    await nextTick();
    dataEvents.emit("change");
    const chunk = await readOneSseChunk(await responsePromise);

    // Assert
    expect(chunk).toContain("event: change");
    expect(chunk).toContain("data: change");
  });

  test("relays a dataEvents 'show-tab' as an SSE event carrying its JSON payload", async () => {
    // Arrange
    controller = new AbortController();
    const request = new Request("http://localhost/events", {
      signal: controller.signal,
    });
    const payload = { tabId: "dashboard", targets: "all", until: null };

    // Act
    const responsePromise = eventsController.handle(request);
    await nextTick();
    dataEvents.emit("show-tab", payload);
    const chunk = await readOneSseChunk(await responsePromise);

    // Assert
    expect(chunk).toContain("event: show-tab");
    expect(chunk).toContain(`data: ${JSON.stringify(payload)}`);
  });

  test("ends the stream once the request is aborted", async () => {
    // Arrange
    controller = new AbortController();
    const request = new Request("http://localhost/events", {
      signal: controller.signal,
    });

    // Act — `handle()` doesn't resolve until the generator's first yield, so
    // abort has to happen while it's still pending, not after.
    const responsePromise = eventsController.handle(request);
    await nextTick();
    controller.abort();
    const response = await responsePromise;
    const result = await response.body?.getReader().read();

    // Assert
    expect(result?.done).toBe(true);
  });
});
