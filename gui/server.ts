/**
 * Local control-panel server for the Google Maps scraper.
 * Serves GUI + spawns scrape/enrich/export as child processes.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import {
  FIELD_ORDER,
  scraperConfigPath,
} from "../src/scraper_config.js";
import { leadsPath, progressPath } from "../src/config.js";
import { exportCsv, loadPlaces } from "../src/store.js";
import type {
  CategoryConfig,
  FieldKey,
  FieldsConfig,
  ProgressState,
  ScraperConfig,
} from "../src/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const PORT = Number(process.env.GUI_PORT || 3847);
const DIST = resolve(__dirname, "web", "dist");

type JobKind = "scrape" | "enrich" | "export";

interface JobState {
  kind: JobKind;
  country: string;
  category: string;
  startedAt: string;
  pid: number | null;
  exitCode: number | null;
  running: boolean;
}

interface LogClient {
  write: (chunk: string) => void;
  end: () => void;
}

const DEFAULT_FIELDS: FieldsConfig = {
  name: true,
  email: true,
  phone: false,
  address: false,
  website: false,
  category: true,
  maps_url: false,
  place_id: false,
  city: false,
  state: false,
  country: false,
};

let child: ChildProcess | null = null;
let job: JobState | null = null;
const logBuffer: string[] = [];
const MAX_LOG_LINES = 2000;
const logClients = new Set<LogClient>();

function pushLog(line: string): void {
  const text = line.endsWith("\n") ? line : `${line}\n`;
  logBuffer.push(text);
  if (logBuffer.length > MAX_LOG_LINES) {
    logBuffer.splice(0, logBuffer.length - MAX_LOG_LINES);
  }
  for (const client of logClients) {
    try {
      client.write(`data: ${JSON.stringify(text)}\n\n`);
    } catch {
      logClients.delete(client);
    }
  }
}

function readConfig(): ScraperConfig {
  const path = scraperConfigPath();
  if (!existsSync(path)) {
    throw new Error(`Missing ${path}`);
  }
  const raw = JSON.parse(readFileSync(path, "utf8")) as Partial<ScraperConfig>;
  const fields: FieldsConfig = { ...DEFAULT_FIELDS, ...(raw.fields ?? {}) };
  const categories = raw.search?.categories ?? [];
  if (!categories.length) {
    throw new Error("config must define search.categories[]");
  }
  return {
    fields,
    search: {
      country: (raw.search?.country ?? "us").toLowerCase(),
      categories,
    },
  };
}

function validateConfig(body: unknown): ScraperConfig {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid config body");
  }
  const raw = body as Partial<ScraperConfig>;
  const fieldsIn = raw.fields ?? {};
  const fields = { ...DEFAULT_FIELDS } as FieldsConfig;
  for (const key of FIELD_ORDER) {
    if (typeof fieldsIn[key] === "boolean") fields[key] = fieldsIn[key];
  }

  const categoriesRaw = raw.search?.categories;
  if (!Array.isArray(categoriesRaw) || !categoriesRaw.length) {
    throw new Error("At least one category is required");
  }

  const categories: CategoryConfig[] = categoriesRaw.map((c, i) => {
    if (!c || typeof c !== "object") throw new Error(`Invalid category at index ${i}`);
    const slug = String(c.slug ?? "").trim();
    const label = String(c.label ?? "").trim() || slug;
    const queries = Array.isArray(c.queries)
      ? c.queries.map((q) => String(q).trim()).filter(Boolean)
      : [];
    if (!slug) throw new Error(`Category ${i} needs a slug`);
    if (!/^[a-z0-9-]+$/.test(slug)) {
      throw new Error(`Invalid slug "${slug}" (use lowercase letters, numbers, hyphens)`);
    }
    if (!queries.length) throw new Error(`Category "${slug}" needs at least one query`);
    return {
      slug,
      enabled: Boolean(c.enabled),
      label,
      queries,
    };
  });

  return {
    fields,
    search: {
      country: String(raw.search?.country ?? "us").toLowerCase() || "us",
      categories,
    },
  };
}

function writeConfig(config: ScraperConfig): void {
  const path = scraperConfigPath();
  writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

function loadProgress(country: string, category: string): ProgressState | null {
  const path = progressPath(country, category);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as ProgressState;
  } catch {
    return null;
  }
}

function clearJobIfDone(): void {
  if (job && !job.running) {
    // keep last job for status until next start
  }
}

function spawnJob(
  kind: JobKind,
  args: string[],
  meta: { country: string; category: string },
): void {
  if (child && job?.running) {
    throw new Error(`A ${job.kind} job is already running (pid ${job.pid})`);
  }

  const bin = resolve(ROOT, "node_modules", ".bin", "tsx");
  pushLog(`\n--- starting ${kind}: ${args.join(" ")} ---\n`);

  const proc = spawn(bin, args, {
    cwd: ROOT,
    env: { ...process.env, FORCE_COLOR: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });

  child = proc;
  job = {
    kind,
    country: meta.country,
    category: meta.category,
    startedAt: new Date().toISOString(),
    pid: proc.pid ?? null,
    exitCode: null,
    running: true,
  };

  const onData = (buf: Buffer) => {
    const text = buf.toString("utf8");
    for (const line of text.split(/(?<=\n)/)) {
      if (line) pushLog(line);
    }
  };
  proc.stdout?.on("data", onData);
  proc.stderr?.on("data", onData);

  proc.on("error", (err) => {
    pushLog(`[gui] failed to start: ${err.message}\n`);
    if (job) {
      job.running = false;
      job.exitCode = 1;
    }
    child = null;
  });

  proc.on("close", (code) => {
    pushLog(`--- ${kind} exited with code ${code ?? "null"} ---\n`);
    if (job) {
      job.running = false;
      job.exitCode = code;
    }
    child = null;
    clearJobIfDone();
  });
}

function stopJob(): boolean {
  if (!child || !job?.running) return false;
  pushLog(`[gui] stopping ${job.kind} (pid ${job.pid})…\n`);
  child.kill("SIGTERM");
  const timer = setTimeout(() => {
    if (child && job?.running) {
      pushLog(`[gui] force-killing ${job.kind}\n`);
      child.kill("SIGKILL");
    }
  }, 5000);
  child.once("close", () => clearTimeout(timer));
  return true;
}

const app = express();
app.use(express.json({ limit: "1mb" }));

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin === "http://localhost:5173" || origin === "http://127.0.0.1:5173") {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
});

app.get("/api/config", (_req, res) => {
  try {
    res.json({
      config: readConfig(),
      fieldOrder: FIELD_ORDER as FieldKey[],
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.put("/api/config", (req, res) => {
  try {
    const config = validateConfig(req.body?.config ?? req.body);
    writeConfig(config);
    res.json({ ok: true, config });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.get("/api/status", (req, res) => {
  const country = String(req.query.country || "us").toLowerCase();
  const category = String(req.query.category || "");
  const progress = category ? loadProgress(country, category) : null;
  const csvPath = category ? leadsPath(country, category) : null;
  const places = category ? loadPlaces(country, category) : [];
  res.json({
    job,
    progress,
    hasCsv: Boolean(csvPath && existsSync(csvPath)),
    placeCount: places.length,
    withEmail: places.filter((p) => Boolean(p.email?.trim())).length,
  });
});

app.get("/api/places", (req, res) => {
  try {
    const country = String(req.query.country || "us").toLowerCase();
    const category = String(req.query.category || "").trim();
    if (!category) throw new Error("category is required");
    const q = String(req.query.q || "").trim().toLowerCase();
    const limit = Math.min(Number(req.query.limit) || 500, 5000);
    let places = loadPlaces(country, category);
    if (q) {
      places = places.filter((p) => {
        const hay = [p.name, p.email, p.phone, p.website, p.city, p.state, p.address]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }
    const total = places.length;
    places = places.slice(0, limit);
    res.json({
      total,
      count: places.length,
      places,
      withEmail: places.filter((p) => Boolean(p.email?.trim())).length,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/export/prepare", (req, res) => {
  try {
    const country = String(req.body?.country || "us").toLowerCase();
    const category = String(req.body?.category || "").trim();
    if (!category) throw new Error("category is required");
    const result = exportCsv(country, category);
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/run/scrape", (req, res) => {
  try {
    const country = String(req.body?.country || "us").toLowerCase();
    const category = String(req.body?.category || "").trim();
    if (!category) throw new Error("category is required");
    const states = String(req.body?.states || "CA,NY").trim() || "CA,NY";
    const maxPlaces = Number(req.body?.maxPlaces || 50000);
    const headed = Boolean(req.body?.headed);
    const dryRun = Boolean(req.body?.dryRun);

    const args = [
      resolve(ROOT, "src/geo_harvest.ts"),
      "--country",
      country,
      "--category",
      category,
      "--states",
      states,
      "--max-places",
      String(Number.isFinite(maxPlaces) && maxPlaces > 0 ? maxPlaces : 50000),
    ];
    if (headed) args.push("--headed");
    if (dryRun) args.push("--dry-run");

    spawnJob("scrape", args, { country, category });
    res.json({ ok: true, job });
  } catch (err) {
    res.status(409).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/run/enrich", (req, res) => {
  try {
    const country = String(req.body?.country || "us").toLowerCase();
    const category = String(req.body?.category || "").trim();
    if (!category) throw new Error("category is required");
    const concurrency = Number(req.body?.concurrency || 4);

    spawnJob(
      "enrich",
      [
        resolve(ROOT, "src/cli.ts"),
        "enrich",
        "--country",
        country,
        "--category",
        category,
        "--concurrency",
        String(Number.isFinite(concurrency) && concurrency > 0 ? concurrency : 4),
      ],
      { country, category },
    );
    res.json({ ok: true, job });
  } catch (err) {
    res.status(409).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/run/export", (req, res) => {
  try {
    const country = String(req.body?.country || "us").toLowerCase();
    const category = String(req.body?.category || "").trim();
    if (!category) throw new Error("category is required");

    spawnJob(
      "export",
      [
        resolve(ROOT, "src/cli.ts"),
        "export",
        "--country",
        country,
        "--category",
        category,
      ],
      { country, category },
    );
    res.json({ ok: true, job });
  } catch (err) {
    res.status(409).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/run/stop", (_req, res) => {
  const stopped = stopJob();
  res.json({ ok: true, stopped });
});

app.get("/api/logs", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  for (const line of logBuffer) {
    res.write(`data: ${JSON.stringify(line)}\n\n`);
  }

  const client: LogClient = {
    write: (chunk) => res.write(chunk),
    end: () => res.end(),
  };
  logClients.add(client);

  req.on("close", () => {
    logClients.delete(client);
  });
});

app.get("/api/export/download", (req, res) => {
  const country = String(req.query.country || "us").toLowerCase();
  const category = String(req.query.category || "").trim();
  if (!category) {
    res.status(400).json({ error: "category is required" });
    return;
  }
  const path = leadsPath(country, category);
  if (!existsSync(path)) {
    res.status(404).json({ error: "leads.csv not found — run export first" });
    return;
  }
  res.download(path, `${category}-leads.csv`);
});

if (existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get("/{*path}", (_req, res) => {
    res.sendFile(resolve(DIST, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`[gui] API http://localhost:${PORT}`);
  if (existsSync(DIST)) {
    console.log(`[gui] UI  http://localhost:${PORT} (built)`);
  } else {
    console.log(`[gui] UI  http://localhost:5173 (vite dev)`);
  }
});
