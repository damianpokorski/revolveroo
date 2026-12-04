import {
  type EntitySnapshot,
  type ImportCounts,
  store,
} from "../store/YamlStore";

export class BackupRepository {
  getSnapshot(): EntitySnapshot {
    return {
      tabs: store.listTabs(),
      windows: store.listWindows(),
      displays: store.listDisplays(),
    };
  }

  async replaceAllEntities(data: EntitySnapshot): Promise<void> {
    await store.replaceAllEntities(data);
  }

  async mergeEntities(data: EntitySnapshot): Promise<ImportCounts> {
    return store.mergeEntities(data);
  }
}
