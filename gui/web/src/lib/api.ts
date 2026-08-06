export type FieldKey =
  | "name"
  | "email"
  | "phone"
  | "address"
  | "website"
  | "category"
  | "maps_url"
  | "place_id"
  | "city"
  | "state"
  | "country";

export type FieldsConfig = Record<FieldKey, boolean>;

export interface CategoryConfig {
  slug: string;
  enabled: boolean;
  label: string;
  queries: string[];
}

export interface ScraperConfig {
  fields: FieldsConfig;
  search: {
    country: string;
    categories: CategoryConfig[];
  };
}

export interface ProgressState {
  country: string;
  category?: string;
  completedTiles: string[];
  placeCount: number;
  updatedAt: string;
  lastError: string | null;
  pausedForCaptcha: boolean;
  pausedTileId: string | null;
}

export interface JobState {
  kind: "scrape" | "enrich" | "export";
  country: string;
  category: string;
  startedAt: string;
  pid: number | null;
  exitCode: number | null;
  running: boolean;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export async function fetchConfig() {
  const res = await fetch("/api/config");
  return parseJson<{ config: ScraperConfig; fieldOrder: FieldKey[] }>(res);
}

export async function saveConfig(config: ScraperConfig) {
  const res = await fetch("/api/config", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ config }),
  });
  return parseJson<{ ok: boolean; config: ScraperConfig }>(res);
}

export async function fetchStatus(category: string) {
  const res = await fetch(
    `/api/status?country=us&category=${encodeURIComponent(category)}`,
  );
  return parseJson<{
    job: JobState | null;
    progress: ProgressState | null;
    hasCsv: boolean;
    placeCount?: number;
    withEmail?: number;
  }>(res);
}

export async function runScrape(body: {
  category: string;
  states: string;
  maxPlaces: number;
  headed: boolean;
  dryRun: boolean;
}) {
  const res = await fetch("/api/run/scrape", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ country: "us", ...body }),
  });
  return parseJson<{ ok: boolean; job: JobState }>(res);
}

export async function runEnrich(category: string) {
  const res = await fetch("/api/run/enrich", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ country: "us", category }),
  });
  return parseJson<{ ok: boolean; job: JobState }>(res);
}

export async function runExport(category: string) {
  const res = await fetch("/api/run/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ country: "us", category }),
  });
  return parseJson<{ ok: boolean; job: JobState }>(res);
}

export async function stopJob() {
  const res = await fetch("/api/run/stop", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  return parseJson<{ ok: boolean; stopped: boolean }>(res);
}

export interface PlaceRecord {
  place_id: string;
  name: string;
  website: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string;
  maps_url: string;
  category: string;
  email: string | null;
  emails: string[];
  tile_id: string;
  scraped_at: string;
  enriched_at: string | null;
}

export async function fetchPlaces(category: string, q = "", limit = 500) {
  const params = new URLSearchParams({
    country: "us",
    category,
    limit: String(limit),
  });
  if (q) params.set("q", q);
  const res = await fetch(`/api/places?${params}`);
  return parseJson<{
    total: number;
    count: number;
    places: PlaceRecord[];
    withEmail: number;
  }>(res);
}

export async function prepareExport(category: string) {
  const res = await fetch("/api/export/prepare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ country: "us", category }),
  });
  return parseJson<{ ok: boolean; path: string; count: number; columns: string[] }>(res);
}
