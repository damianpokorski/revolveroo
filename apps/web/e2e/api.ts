import type { APIRequestContext } from "@playwright/test";

const API_BASE = "http://localhost:3000/api";

export interface SeededTab {
  id: string;
  title: string;
  inLoop: boolean;
  displays: string[] | null;
  windows: { windowId: string; days: number[] }[] | null;
}

export async function fetchTabs(
  request: APIRequestContext,
): Promise<SeededTab[]> {
  const res = await request.get(`${API_BASE}/tabs`);
  return res.json();
}

export async function fetchTabByTitle(
  request: APIRequestContext,
  title: string,
): Promise<SeededTab> {
  const tabs = await fetchTabs(request);
  const tab = tabs.find((t) => t.title === title);
  if (!tab) throw new Error(`No seeded tab titled "${title}"`);
  return tab;
}

export interface Config {
  playbackInterval: number;
  autoplayEnabled: boolean;
  theme: string;
  tabTransition: string;
  kioskControls: string;
  kioskControlsSize: string;
  dailyReloadTime: string | null;
  sendspinUrl: string;
  nowPlayingPopupCorner: string;
  audioUnlockPromptEnabled: boolean;
  maApiBaseUrl: string;
}

// PUT /config replaces the whole config object (no partial-update support), so a
// patch has to be merged onto the current config before sending — otherwise fields
// the caller didn't mention would fail the route's "all fields required" validation.
export async function putConfig(
  request: APIRequestContext,
  patch: Partial<Config>,
) {
  const current = await getConfig(request);
  const body = { ...current, ...patch };
  const res = await request.put(`${API_BASE}/config`, { data: body });
  if (!res.ok()) {
    throw new Error(`PUT /config failed: ${res.status()} ${await res.text()}`);
  }
}

export async function getConfig(request: APIRequestContext): Promise<Config> {
  const res = await request.get(`${API_BASE}/config`);
  return res.json();
}

// Full tab shape (beyond SeededTab's subset), used by tests that need to back up and
// restore seeded tabs around a destructive operation (e.g. an empty-state screenshot).
export async function fetchTabsRaw(
  request: APIRequestContext,
): Promise<Record<string, unknown>[]> {
  const res = await request.get(`${API_BASE}/tabs`);
  return res.json();
}

export async function deleteTab(request: APIRequestContext, id: string) {
  const res = await request.delete(`${API_BASE}/tabs/${id}`);
  if (!res.ok()) {
    throw new Error(
      `DELETE /tabs/${id} failed: ${res.status()} ${await res.text()}`,
    );
  }
}

export async function createTab(
  request: APIRequestContext,
  body: Record<string, unknown>,
) {
  const { id: _id, ...rest } = body;
  const res = await request.post(`${API_BASE}/tabs`, { data: rest });
  if (!res.ok()) {
    throw new Error(`POST /tabs failed: ${res.status()} ${await res.text()}`);
  }
  return res.json();
}

export async function updateTab(
  request: APIRequestContext,
  id: string,
  body: Record<string, unknown>,
) {
  const res = await request.put(`${API_BASE}/tabs/${id}`, { data: body });
  if (!res.ok()) {
    throw new Error(
      `PUT /tabs/${id} failed: ${res.status()} ${await res.text()}`,
    );
  }
  return res.json();
}

export async function reorderTabs(request: APIRequestContext, ids: string[]) {
  const res = await request.patch(`${API_BASE}/tabs/reorder`, {
    data: { ids },
  });
  if (!res.ok()) {
    throw new Error(
      `PATCH /tabs/reorder failed: ${res.status()} ${await res.text()}`,
    );
  }
  return res.json();
}

export interface SeededDisplay {
  id: string;
  name: string;
  match: { kind: string; key?: string; value: string };
}

export async function fetchDisplays(
  request: APIRequestContext,
): Promise<SeededDisplay[]> {
  const res = await request.get(`${API_BASE}/displays`);
  return res.json();
}

export async function createDisplay(
  request: APIRequestContext,
  body: Record<string, unknown>,
) {
  const res = await request.post(`${API_BASE}/displays`, { data: body });
  if (!res.ok()) {
    throw new Error(
      `POST /displays failed: ${res.status()} ${await res.text()}`,
    );
  }
  return res.json();
}

export async function deleteDisplay(request: APIRequestContext, id: string) {
  const res = await request.delete(`${API_BASE}/displays/${id}`);
  if (!res.ok()) {
    throw new Error(
      `DELETE /displays/${id} failed: ${res.status()} ${await res.text()}`,
    );
  }
}

export interface SeededWindow {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

export async function fetchWindows(
  request: APIRequestContext,
): Promise<SeededWindow[]> {
  const res = await request.get(`${API_BASE}/windows`);
  return res.json();
}

export async function createWindow(
  request: APIRequestContext,
  body: Record<string, unknown>,
) {
  const res = await request.post(`${API_BASE}/windows`, { data: body });
  if (!res.ok()) {
    throw new Error(
      `POST /windows failed: ${res.status()} ${await res.text()}`,
    );
  }
  return res.json();
}

export async function deleteWindow(request: APIRequestContext, id: string) {
  const res = await request.delete(`${API_BASE}/windows/${id}`);
  if (!res.ok()) {
    throw new Error(
      `DELETE /windows/${id} failed: ${res.status()} ${await res.text()}`,
    );
  }
}

export async function postNotification(
  request: APIRequestContext,
  body: Record<string, unknown>,
) {
  const res = await request.post(`${API_BASE}/notifications`, { data: body });
  if (!res.ok()) {
    throw new Error(
      `POST /notifications failed: ${res.status()} ${await res.text()}`,
    );
  }
  return res.json();
}

// maApiToken never round-trips through GET/PUT /config (it has its own write-only
// route), so configuring Music Assistant takes this second call alongside putConfig.
export async function putMaApiToken(request: APIRequestContext, token: string) {
  const res = await request.put(`${API_BASE}/music-assistant/token`, {
    data: { token },
  });
  if (!res.ok()) {
    throw new Error(
      `PUT /music-assistant/token failed: ${res.status()} ${await res.text()}`,
    );
  }
}
