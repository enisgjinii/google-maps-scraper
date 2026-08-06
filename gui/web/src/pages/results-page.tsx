import { useEffect, useMemo, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchPlaces, prepareExport, type PlaceRecord } from "@/lib/api";
import { FIELD_LABELS } from "@/lib/labels";
import { downloadLeadsPdf } from "@/lib/pdf";
import { useScraper } from "@/lib/scraper-context";

export function ResultsPage() {
  const { config, category, setCategory, fieldOrder, refreshStatus } = useScraper();
  const [places, setPlaces] = useState<PlaceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [withEmail, setWithEmail] = useState(0);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState(false);

  const enabledCols = useMemo(() => {
    if (!config) return fieldOrder;
    return fieldOrder.filter((k) => config.fields[k]);
  }, [config, fieldOrder]);

  const load = async (slug = category, query = q) => {
    if (!slug) return;
    setLoading(true);
    try {
      const data = await fetchPlaces(slug, query, 1000);
      setPlaces(data.places);
      setTotal(data.total);
      setWithEmail(data.withEmail);
      setMsg(null);
      setErr(false);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
      setErr(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  if (!config) return null;

  const active = config.search.categories.find((c) => c.slug === category);

  const handleCsv = async () => {
    try {
      await prepareExport(category);
      await refreshStatus();
      window.location.href = `/api/export/download?country=us&category=${encodeURIComponent(category)}`;
      setMsg("Spreadsheet ready — download started.");
      setErr(false);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
      setErr(true);
    }
  };

  const handlePdf = () => {
    if (!places.length) {
      setMsg("No saved businesses yet. Run a real search (Preview only unchecked).");
      setErr(true);
      return;
    }
    downloadLeadsPdf({
      title: "LeadMap lead list",
      categoryLabel: active?.label || category,
      places: places.map((p) => ({
        name: p.name,
        email: p.email,
        phone: p.phone,
        website: p.website,
        city: p.city,
        state: p.state,
        address: p.address,
        category: p.category,
      })),
      columns: enabledCols,
    });
    setMsg("PDF downloaded.");
    setErr(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Saved businesses</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{total}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>With email</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{withEmail}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Showing in table</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{places.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="gap-4 space-y-0 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Lead table</CardTitle>
            <CardDescription>
              Saved results only — Preview / Quick test runs do not appear here.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              Refresh
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void handleCsv()}>
              <FileSpreadsheet /> CSV
            </Button>
            <Button size="sm" onClick={handlePdf}>
              <FileText /> PDF table
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[220px_1fr_auto]">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Business type" />
              </SelectTrigger>
              <SelectContent>
                {config.search.categories.map((c) => (
                  <SelectItem key={c.slug} value={c.slug}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="relative">
              <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
              <Input
                className="pl-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, email, city…"
                onKeyDown={(e) => {
                  if (e.key === "Enter") void load(category, q);
                }}
              />
            </div>
            <Button variant="outline" onClick={() => void load(category, q)}>
              Search
            </Button>
          </div>

          {msg && (
            <p className={`text-sm ${err ? "text-destructive" : "text-primary"}`}>{msg}</p>
          )}

          <div className="overflow-auto rounded-xl border">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-muted/60 sticky top-0 backdrop-blur">
                <tr>
                  {enabledCols.map((col) => (
                    <th key={col} className="border-b px-3 py-2.5 font-semibold whitespace-nowrap">
                      {FIELD_LABELS[col].title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {places.length === 0 ? (
                  <tr>
                    <td
                      colSpan={Math.max(enabledCols.length, 1)}
                      className="text-muted-foreground px-3 py-10 text-center"
                    >
                      No saved leads yet. Go to Find leads, uncheck Preview only, then start a
                      search.
                    </td>
                  </tr>
                ) : (
                  places.map((p) => (
                    <tr key={p.place_id} className="odd:bg-muted/20 hover:bg-primary/5 border-b">
                      {enabledCols.map((col) => {
                        const raw = (p as unknown as Record<string, unknown>)[col];
                        const text = raw == null || raw === "" ? "—" : String(raw);
                        if (col === "website" && p.website) {
                          return (
                            <td key={col} className="max-w-[220px] truncate px-3 py-2">
                              <a
                                className="text-primary hover:underline"
                                href={p.website}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {p.website.replace(/^https?:\/\//, "")}
                              </a>
                            </td>
                          );
                        }
                        if (col === "email" && p.email) {
                          return (
                            <td key={col} className="px-3 py-2 whitespace-nowrap">
                              <a className="text-primary hover:underline" href={`mailto:${p.email}`}>
                                {p.email}
                              </a>
                            </td>
                          );
                        }
                        return (
                          <td key={col} className="max-w-[240px] truncate px-3 py-2" title={text}>
                            {text}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {hasDownloadHint(total, withEmail)}
        </CardContent>
      </Card>
    </div>
  );
}

function hasDownloadHint(total: number, withEmail: number) {
  if (!total) return null;
  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
      <Download className="size-3.5" />
      Tip: run “Find emails” before PDF/CSV if you want contact emails filled in
      {withEmail ? ` (${withEmail} already have email).` : "."}
    </div>
  );
}
