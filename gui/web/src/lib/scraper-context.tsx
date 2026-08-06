import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  fetchConfig,
  fetchStatus,
  runEnrich,
  runExport,
  runScrape,
  saveConfig,
  stopJob,
  type CategoryConfig,
  type FieldKey,
  type JobState,
  type ProgressState,
  type ScraperConfig,
} from "@/lib/api";
import {
  clearCachedLog,
  loadCachedLog,
  loadRunSettings,
  saveCachedLog,
  saveRunSettings,
} from "@/lib/storage";

interface ScraperContextValue {
  config: ScraperConfig | null;
  fieldOrder: FieldKey[];
  category: string;
  setCategory: (slug: string) => void;
  states: string;
  setStates: (v: string) => void;
  maxPlaces: number;
  setMaxPlaces: (v: number) => void;
  headed: boolean;
  setHeaded: (v: boolean) => void;
  dryRun: boolean;
  setDryRun: (v: boolean) => void;
  job: JobState | null;
  progress: ProgressState | null;
  hasCsv: boolean;
  placeCount: number;
  withEmail: number;
  running: boolean;
  logText: string;
  clearLog: () => void;
  configMsg: string | null;
  configError: boolean;
  runMsg: string | null;
  runError: boolean;
  loading: boolean;
  setConfig: (config: ScraperConfig) => void;
  persistConfig: (next?: ScraperConfig) => Promise<ScraperConfig | null>;
  updateField: (key: FieldKey, checked: boolean) => void;
  updateCategory: (index: number, patch: Partial<CategoryConfig>) => void;
  removeCategory: (index: number) => void;
  addCategory: () => void;
  startJob: (kind: "scrape" | "enrich" | "export") => Promise<void>;
  handleStop: () => Promise<void>;
  refreshStatus: () => Promise<void>;
}

const ScraperContext = createContext<ScraperContextValue | null>(null);

export function ScraperProvider({ children }: { children: ReactNode }) {
  const saved = loadRunSettings();
  const [config, setConfig] = useState<ScraperConfig | null>(null);
  const [fieldOrder, setFieldOrder] = useState<FieldKey[]>([]);
  const [category, setCategory] = useState(saved.category || "");
  const [states, setStates] = useState(saved.states || "CA,NY");
  const [maxPlaces, setMaxPlaces] = useState(saved.maxPlaces || 50000);
  const [headed, setHeaded] = useState(Boolean(saved.headed));
  const [dryRun, setDryRun] = useState(Boolean(saved.dryRun));
  const [job, setJob] = useState<JobState | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [hasCsv, setHasCsv] = useState(false);
  const [placeCount, setPlaceCount] = useState(0);
  const [withEmail, setWithEmail] = useState(0);
  const [configMsg, setConfigMsg] = useState<string | null>(null);
  const [configError, setConfigError] = useState(false);
  const [runMsg, setRunMsg] = useState<string | null>(null);
  const [runError, setRunError] = useState(false);
  const [logText, setLogText] = useState(() => loadCachedLog());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!category) return;
    saveRunSettings({ category, states, maxPlaces, headed, dryRun });
  }, [category, states, maxPlaces, headed, dryRun]);

  useEffect(() => {
    saveCachedLog(logText);
  }, [logText]);

  const refreshStatus = useCallback(async (slug?: string) => {
    const target = slug || category;
    if (!target) return;
    try {
      const data = await fetchStatus(target);
      setJob(data.job);
      setProgress(data.progress);
      setHasCsv(data.hasCsv);
      setPlaceCount(data.placeCount ?? data.progress?.placeCount ?? 0);
      setWithEmail(data.withEmail ?? 0);
    } catch {
      /* ignore */
    }
  }, [category]);

  useEffect(() => {
    fetchConfig()
      .then((data) => {
        setConfig(data.config);
        setFieldOrder(data.fieldOrder);
        const savedCat = saved.category;
        const exists = data.config.search.categories.some((c) => c.slug === savedCat);
        if (exists && savedCat) {
          setCategory(savedCat);
        } else {
          const enabled = data.config.search.categories.find((c) => c.enabled);
          setCategory(enabled?.slug || data.config.search.categories[0]?.slug || "");
        }
      })
      .catch((err: Error) => {
        setConfigMsg(err.message);
        setConfigError(true);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!category) return;
    void refreshStatus(category);
    const id = setInterval(() => void refreshStatus(category), 2000);
    return () => clearInterval(id);
  }, [category, refreshStatus]);

  useEffect(() => {
    const es = new EventSource("/api/logs");
    es.onmessage = (ev) => {
      let line = "";
      try {
        line = JSON.parse(ev.data) as string;
      } catch {
        line = ev.data;
      }
      setLogText((prev) => prev + line);
    };
    return () => es.close();
  }, []);

  const persistConfig = useCallback(
    async (next?: ScraperConfig) => {
      const payload = next ?? config;
      if (!payload) return null;
      const data = await saveConfig(payload);
      setConfig(data.config);
      setConfigMsg("Saved");
      setConfigError(false);
      if (!data.config.search.categories.some((c) => c.slug === category)) {
        const enabled = data.config.search.categories.find((c) => c.enabled);
        setCategory(enabled?.slug || data.config.search.categories[0]?.slug || "");
      }
      return data.config;
    },
    [config, category],
  );

  const value: ScraperContextValue = {
    config,
    fieldOrder,
    category,
    setCategory,
    states,
    setStates,
    maxPlaces,
    setMaxPlaces,
    headed,
    setHeaded,
    dryRun,
    setDryRun,
    job,
    progress,
    hasCsv,
    placeCount,
    withEmail,
    running: Boolean(job?.running),
    logText,
    clearLog: () => {
      setLogText("");
      clearCachedLog();
    },
    configMsg,
    configError,
    runMsg,
    runError,
    loading,
    setConfig,
    persistConfig,
    updateField: (key, checked) => {
      if (!config) return;
      setConfig({ ...config, fields: { ...config.fields, [key]: checked } });
    },
    updateCategory: (index, patch) => {
      if (!config) return;
      const categories = config.search.categories.map((c, i) =>
        i === index ? { ...c, ...patch } : c,
      );
      setConfig({ ...config, search: { ...config.search, categories } });
    },
    removeCategory: (index) => {
      if (!config || config.search.categories.length <= 1) {
        setConfigMsg("Keep at least one business type");
        setConfigError(true);
        return;
      }
      const categories = config.search.categories.filter((_, i) => i !== index);
      setConfig({ ...config, search: { ...config.search, categories } });
    },
    addCategory: () => {
      if (!config) return;
      setConfig({
        ...config,
        search: {
          ...config.search,
          categories: [
            ...config.search.categories,
            {
              slug: "custom-business-list",
              enabled: true,
              label: "Custom business list",
              queries: ["local business"],
            },
          ],
        },
      });
    },
    startJob: async (kind) => {
      if (!config || !category) return;
      setRunMsg(null);
      try {
        await persistConfig(config);
        if (kind === "scrape") {
          if (dryRun) {
            setRunMsg(
              "Preview mode is on — results will NOT be saved. Uncheck “Preview only” to keep leads.",
            );
            setRunError(true);
          }
          await runScrape({
            category,
            states: states.trim() || "CA,NY",
            maxPlaces: maxPlaces || 50000,
            headed,
            dryRun,
          });
          if (!dryRun) {
            setRunMsg("Searching Google Maps and saving businesses…");
            setRunError(false);
          }
        } else if (kind === "enrich") {
          await runEnrich(category);
          setRunMsg("Looking for emails on business websites…");
          setRunError(false);
        } else {
          await runExport(category);
          setRunMsg("Preparing your downloadable lead list…");
          setRunError(false);
        }
        await refreshStatus(category);
      } catch (err) {
        setRunMsg(err instanceof Error ? err.message : String(err));
        setRunError(true);
      }
    },
    handleStop: async () => {
      try {
        await stopJob();
        setRunMsg("Stopped. You can start again anytime.");
        setRunError(false);
        await refreshStatus(category);
      } catch (err) {
        setRunMsg(err instanceof Error ? err.message : String(err));
        setRunError(true);
      }
    },
    refreshStatus: () => refreshStatus(),
  };

  return <ScraperContext.Provider value={value}>{children}</ScraperContext.Provider>;
}

export function useScraper() {
  const ctx = useContext(ScraperContext);
  if (!ctx) throw new Error("useScraper must be used within ScraperProvider");
  return ctx;
}
