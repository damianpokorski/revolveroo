import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { BackupRepository } from "../db/BackupRepository";
import type { ConfigRepository } from "../db/ConfigRepository";
import { BadRequestError } from "../errors";
import { BackupService } from "./BackupService";

const getSnapshotMock = mock();
const replaceAllEntitiesMock = mock();
const mergeEntitiesMock = mock();
const getMock = mock();
const updateMock = mock();
const allMocks = [
  getSnapshotMock,
  replaceAllEntitiesMock,
  mergeEntitiesMock,
  getMock,
  updateMock,
];

const fakeBackupRepo = {
  getSnapshot: getSnapshotMock,
  replaceAllEntities: replaceAllEntitiesMock,
  mergeEntities: mergeEntitiesMock,
} as unknown as BackupRepository;

const fakeConfigRepo = {
  get: getMock,
  update: updateMock,
} as unknown as ConfigRepository;

const service = new BackupService(fakeBackupRepo, fakeConfigRepo);

const sampleConfig = {
  playbackInterval: 5000,
  autoplayEnabled: true,
  theme: "mocha",
  tabTransition: "crossfade",
  kioskControls: "auto",
  kioskControlsSize: "s",
  dailyReloadTime: null,
  sendspinUrl: "",
  nowPlayingPopupCorner: "top-left",
  audioUnlockPromptEnabled: true,
  maApiBaseUrl: "http://ma.local:8095",
  maApiToken: "super-secret-token",
};

const sampleSnapshot = {
  tabs: [
    {
      id: "dashboard",
      title: "Dashboard",
      url: "https://example.com",
      inLoop: true,
      displays: null,
      windows: null,
      customDuration: null,
      refreshInterval: null,
      icon: null,
      useProxy: false,
      inject: [],
    },
  ],
  windows: [
    { id: "weekdays", name: "Weekdays", startTime: "00:00", endTime: "23:59" },
  ],
  displays: [
    {
      id: "office",
      name: "Office",
      match: { kind: "queryParam" as const, key: "room", value: "office" },
    },
  ],
};

beforeEach(() => {
  for (const m of allMocks) m.mockReset();
});

describe("export", () => {
  test("redacts maApiToken by default", async () => {
    // Arrange
    getSnapshotMock.mockReturnValue(sampleSnapshot);
    getMock.mockResolvedValue(sampleConfig);

    // Act
    const yaml = await service.export(false);

    // Assert
    expect(yaml).toContain('maApiToken: ""');
    expect(yaml).not.toContain("super-secret-token");
  });

  test("includes the real token when includeSecrets is true", async () => {
    // Arrange
    getSnapshotMock.mockReturnValue(sampleSnapshot);
    getMock.mockResolvedValue(sampleConfig);

    // Act
    const yaml = await service.export(true);

    // Assert
    expect(yaml).toContain("super-secret-token");
  });
});

describe("import — replace", () => {
  test("requires a config section", async () => {
    // Arrange
    const fileWithoutConfig = "tabs: {}\nwindows: {}\ndisplays: {}\n";

    // Act & Assert
    await expect(service.import(fileWithoutConfig, "replace")).rejects.toThrow(
      BadRequestError,
    );
  });

  test("replaces entities and config, returning counts", async () => {
    // Arrange
    replaceAllEntitiesMock.mockResolvedValue(undefined);
    updateMock.mockResolvedValue(sampleConfig);
    const file = [
      "config:",
      "  playbackInterval: 5000",
      "  autoplayEnabled: true",
      "  theme: mocha",
      "  tabTransition: crossfade",
      "  kioskControls: auto",
      "  kioskControlsSize: s",
      "  dailyReloadTime: null",
      "  sendspinUrl: ''",
      "  nowPlayingPopupCorner: top-left",
      "  audioUnlockPromptEnabled: true",
      "  maApiBaseUrl: ''",
      "  maApiToken: ''",
      "tabs:",
      "  dashboard:",
      "    title: Dashboard",
      "    url: https://example.com",
      "windows: {}",
      "displays: {}",
    ].join("\n");

    // Act
    const summary = await service.import(file, "replace");

    // Assert
    expect(replaceAllEntitiesMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(summary.mode).toBe("replace");
    expect(summary.tabs).toEqual({ imported: 1, skipped: 0 });
  });
});

describe("import — merge", () => {
  test("only calls mergeEntities, never touches config", async () => {
    // Arrange
    mergeEntitiesMock.mockResolvedValue({
      tabs: { imported: 1, skipped: 0 },
      windows: { imported: 0, skipped: 0 },
      displays: { imported: 0, skipped: 0 },
    });
    const file = [
      "config:",
      "  playbackInterval: 5000",
      "  autoplayEnabled: true",
      "  theme: mocha",
      "  tabTransition: crossfade",
      "  kioskControls: auto",
      "  kioskControlsSize: s",
      "  dailyReloadTime: null",
      "  sendspinUrl: ''",
      "  nowPlayingPopupCorner: top-left",
      "  audioUnlockPromptEnabled: true",
      "  maApiBaseUrl: ''",
      "  maApiToken: ''",
      "tabs:",
      "  dashboard:",
      "    title: Dashboard",
      "    url: https://example.com",
      "windows: {}",
      "displays: {}",
    ].join("\n");

    // Act
    const summary = await service.import(file, "merge");

    // Assert
    expect(mergeEntitiesMock).toHaveBeenCalledTimes(1);
    expect(updateMock).not.toHaveBeenCalled();
    expect(summary).toEqual({
      mode: "merge",
      tabs: { imported: 1, skipped: 0 },
      windows: { imported: 0, skipped: 0 },
      displays: { imported: 0, skipped: 0 },
    });
  });

  test("works without a config section at all", async () => {
    // Arrange
    mergeEntitiesMock.mockResolvedValue({
      tabs: { imported: 0, skipped: 0 },
      windows: { imported: 0, skipped: 0 },
      displays: { imported: 0, skipped: 0 },
    });

    // Act & Assert
    await expect(
      service.import("tabs: {}\nwindows: {}\ndisplays: {}\n", "merge"),
    ).resolves.toBeDefined();
  });
});

describe("import — validation", () => {
  test("rejects malformed YAML", async () => {
    // Act & Assert
    await expect(
      service.import("tabs: [this is not: valid", "merge"),
    ).rejects.toThrow(BadRequestError);
  });

  test("rejects the whole import when one entry fails schema validation", async () => {
    // Arrange — a tab missing its required `url` field.
    const file = ["tabs:", "  bad-tab:", "    title: Missing URL"].join("\n");

    // Act & Assert
    await expect(service.import(file, "merge")).rejects.toThrow(
      BadRequestError,
    );
    expect(mergeEntitiesMock).not.toHaveBeenCalled();
  });
});
