import { beforeEach, describe, expect, mock, test } from "bun:test";

const exportMock = mock();
const importMock = mock();

// Must run before the controller is imported: it builds
// `new BackupService(new BackupRepository(), new ConfigRepository())` at
// module scope, so all three need to be faked first (same pattern as other
// controller tests).
mock.module("../services/BackupService", () => ({
  BackupService: class {
    export = exportMock;
    import = importMock;
  },
}));
mock.module("../db/BackupRepository", () => ({
  BackupRepository: class {},
}));
mock.module("../db/ConfigRepository", () => ({
  ConfigRepository: class {},
}));

const { backupController } = await import("./backup");
const { BadRequestError } = await import("../errors");

beforeEach(() => {
  exportMock.mockReset();
  importMock.mockReset();
});

describe("GET /backup/export", () => {
  test("returns the YAML text with download headers", async () => {
    // Arrange
    exportMock.mockResolvedValue("tabs: {}\n");

    // Act
    const response = await backupController.handle(
      new Request("http://localhost/backup/export"),
    );
    const body = await response.text();

    // Assert
    expect(response.status).toBe(200);
    expect(body).toBe("tabs: {}\n");
    expect(response.headers.get("Content-Disposition")).toContain("attachment");
    expect(response.headers.get("Content-Disposition")).toContain(".yaml");
    expect(exportMock).toHaveBeenCalledWith(false);
  });

  test("passes includeSecrets=true through to the service", async () => {
    // Arrange
    exportMock.mockResolvedValue("tabs: {}\n");

    // Act
    await backupController.handle(
      new Request("http://localhost/backup/export?includeSecrets=true"),
    );

    // Assert
    expect(exportMock).toHaveBeenCalledWith(true);
  });
});

describe("POST /backup/import", () => {
  test("passes the body through to the service and returns its summary", async () => {
    // Arrange
    const summary = {
      mode: "merge",
      tabs: { imported: 1, skipped: 0 },
      windows: { imported: 0, skipped: 0 },
      displays: { imported: 0, skipped: 0 },
    };
    importMock.mockResolvedValue(summary);
    const requestBody = { fileContents: "tabs: {}\n", mode: "merge" };

    // Act
    const response = await backupController.handle(
      new Request("http://localhost/backup/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      }),
    );
    const body = await response.json();

    // Assert
    expect(response.status).toBe(200);
    expect(body).toEqual(summary);
    expect(importMock).toHaveBeenCalledWith("tabs: {}\n", "merge");
  });

  test("maps BadRequestError to a 400", async () => {
    // Arrange
    importMock.mockImplementation(() => {
      throw new BadRequestError("Import file failed validation");
    });

    // Act
    const response = await backupController.handle(
      new Request("http://localhost/backup/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileContents: "bad", mode: "replace" }),
      }),
    );
    const body = await response.json();

    // Assert
    expect(response.status).toBe(400);
    expect(body).toEqual({ message: "Import file failed validation" });
  });

  test("rejects an invalid mode value", async () => {
    // Act
    const response = await backupController.handle(
      new Request("http://localhost/backup/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileContents: "tabs: {}\n", mode: "wipe" }),
      }),
    );

    // Assert
    expect(response.status).toBe(422);
    expect(importMock).not.toHaveBeenCalled();
  });
});
