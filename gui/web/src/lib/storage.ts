const SETTINGS_KEY = "leadmap:run-settings";
const LOG_KEY = "leadmap:activity-log";

export interface RunSettings {
  category: string;
  states: string;
  maxPlaces: number;
  headed: boolean;
  dryRun: boolean;
}

export function loadRunSettings(): Partial<RunSettings> {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<RunSettings>;
  } catch {
    return {};
  }
}

export function saveRunSettings(settings: RunSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* quota / private mode */
  }
}

export function loadCachedLog(): string {
  try {
    return localStorage.getItem(LOG_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveCachedLog(text: string): void {
  try {
    const trimmed = text.length > 80_000 ? text.slice(-80_000) : text;
    localStorage.setItem(LOG_KEY, trimmed);
  } catch {
    /* ignore */
  }
}

export function clearCachedLog(): void {
  try {
    localStorage.removeItem(LOG_KEY);
  } catch {
    /* ignore */
  }
}
