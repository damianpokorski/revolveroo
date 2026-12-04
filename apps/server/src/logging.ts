import { Elysia } from "elysia";

// A minimal request log — method, path, status, duration — so "why did the
// kiosk stop updating" is answerable from `docker logs` alone, without
// pulling in a logging library for a single-process personal app.
export const loggingPlugin = new Elysia({ name: "logging-plugin" })
  .derive({ as: "global" }, () => ({ requestStartedAt: Date.now() }))
  .onAfterResponse(
    { as: "global" },
    ({ request, path, set, requestStartedAt }) => {
      const durationMs = Date.now() - requestStartedAt;
      console.log(
        `${request.method} ${path} ${set.status ?? 200} ${durationMs}ms`,
      );
    },
  );
