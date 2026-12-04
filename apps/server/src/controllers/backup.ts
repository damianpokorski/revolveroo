import { Elysia, t } from "elysia";
import { BackupRepository } from "../db/BackupRepository";
import { ConfigRepository } from "../db/ConfigRepository";
import { errorPlugin } from "../errors";
import { BackupService } from "../services/BackupService";

const ImportSummaryModel = t.Object({
  mode: t.Union([t.Literal("replace"), t.Literal("merge")]),
  tabs: t.Object({ imported: t.Number(), skipped: t.Number() }),
  windows: t.Object({ imported: t.Number(), skipped: t.Number() }),
  displays: t.Object({ imported: t.Number(), skipped: t.Number() }),
});

const service = new BackupService(
  new BackupRepository(),
  new ConfigRepository(),
);

export const backupController = new Elysia({ prefix: "/backup" })
  .use(errorPlugin)
  .model({ ImportSummary: ImportSummaryModel })
  // Returns raw YAML text, not a typed JSON model — like proxy.ts's /seed/:tabId
  // route, Elysia passes a plain string response through untouched. Called via
  // a plain fetch() frontend-side, bypassing Eden (which decodes bodies per the
  // response schema, not a fit for a file download).
  .get(
    "/export",
    async ({ query, set }) => {
      const yaml = await service.export(query.includeSecrets === "true");
      const date = new Date().toISOString().slice(0, 10);
      set.headers["Content-Type"] = "application/yaml; charset=utf-8";
      set.headers["Content-Disposition"] =
        `attachment; filename="revolveroo-backup-${date}.yaml"`;
      return yaml;
    },
    {
      query: t.Object({ includeSecrets: t.Optional(t.String()) }),
      detail: {
        summary:
          "Export tabs/windows/displays/config as YAML (secrets redacted unless includeSecrets=true)",
        tags: ["backup"],
      },
    },
  )
  .post(
    "/import",
    async ({ body }) => service.import(body.fileContents, body.mode),
    {
      body: t.Object({
        fileContents: t.String(),
        mode: t.Union([t.Literal("replace"), t.Literal("merge")]),
      }),
      response: { 200: "ImportSummary", 400: "BadRequestError" },
      detail: {
        summary:
          "Import tabs/windows/displays (and config, replace mode only) from a YAML backup",
        tags: ["backup"],
      },
    },
  );
