import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { z } from "zod";
import type { BackupRepository } from "../db/BackupRepository";
import type { ConfigRepository } from "../db/ConfigRepository";
import { BadRequestError } from "../errors";
import { notifyDataChanged } from "../events";
import {
  ConfigSchema,
  DisplayEntrySchema,
  TabEntrySchema,
  TimeWindowEntrySchema,
} from "../store/schema";
import type { Config, Display, Tab, TimeWindow } from "../store/types";

export type ImportMode = "replace" | "merge";

export interface ImportSummary {
  mode: ImportMode;
  tabs: { imported: number; skipped: number };
  windows: { imported: number; skipped: number };
  displays: { imported: number; skipped: number };
}

interface ParsedBackup {
  config: Config | null;
  tabs: Tab[];
  windows: TimeWindow[];
  displays: Display[];
}

// Validates the whole file shape wholesale — unlike YamlStore's own per-entry
// hand-edit tolerance (keep the previous value, log and move on), one invalid
// entry here rejects the entire import. The user explicitly submitted this
// file and deserves a clear rejection, not a partially-applied result.
const BackupFileSchema = z.object({
  config: ConfigSchema.optional(),
  tabs: z.record(z.string(), TabEntrySchema).default({}),
  windows: z.record(z.string(), TimeWindowEntrySchema).default({}),
  displays: z.record(z.string(), DisplayEntrySchema).default({}),
});

export class BackupService {
  constructor(
    private readonly backupRepo: BackupRepository,
    private readonly configRepo: ConfigRepository,
  ) {}

  async export(includeSecrets: boolean): Promise<string> {
    const { tabs, windows, displays } = this.backupRepo.getSnapshot();
    const config = await this.configRepo.get();
    return stringifyYaml({
      config: includeSecrets ? config : { ...config, maApiToken: "" },
      tabs: Object.fromEntries(tabs.map(({ id, ...rest }) => [id, rest])),
      windows: Object.fromEntries(windows.map(({ id, ...rest }) => [id, rest])),
      displays: Object.fromEntries(
        displays.map(({ id, ...rest }) => [id, rest]),
      ),
    });
  }

  async import(fileContents: string, mode: ImportMode): Promise<ImportSummary> {
    const parsed = this.parseFile(fileContents);

    if (mode === "replace") {
      if (!parsed.config) {
        throw new BadRequestError("Import file is missing a config section");
      }
      await this.backupRepo.replaceAllEntities(parsed);
      await this.configRepo.update(parsed.config);
      notifyDataChanged();
      return {
        mode,
        tabs: { imported: parsed.tabs.length, skipped: 0 },
        windows: { imported: parsed.windows.length, skipped: 0 },
        displays: { imported: parsed.displays.length, skipped: 0 },
      };
    }

    const counts = await this.backupRepo.mergeEntities(parsed);
    notifyDataChanged();
    return { mode, ...counts };
  }

  private parseFile(text: string): ParsedBackup {
    let raw: unknown;
    try {
      raw = parseYaml(text);
    } catch (err) {
      throw new BadRequestError(
        `File is not valid YAML: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const result = BackupFileSchema.safeParse(raw);
    if (!result.success) {
      throw new BadRequestError(
        `Import file failed validation: ${result.error.issues.map((i) => i.message).join("; ")}`,
      );
    }

    return {
      config: result.data.config ?? null,
      tabs: Object.entries(result.data.tabs).map(([id, rest]) => ({
        id,
        ...rest,
      })),
      windows: Object.entries(result.data.windows).map(([id, rest]) => ({
        id,
        ...rest,
      })),
      displays: Object.entries(result.data.displays).map(([id, rest]) => ({
        id,
        ...rest,
      })),
    };
  }
}
