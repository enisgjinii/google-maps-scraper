import { AlertTriangle, Download, Mail, Play, Square, Table2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categoryMeta } from "@/lib/labels";
import { useScraper } from "@/lib/scraper-context";
import { cn } from "@/lib/utils";

export function RunPage() {
  const {
    config,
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
    progress,
    placeCount,
    hasCsv,
    running,
    startJob,
    handleStop,
    runMsg,
    runError,
  } = useScraper();

  if (!config) return null;

  const active = config.search.categories.find((c) => c.slug === category);
  const meta = categoryMeta(category);
  const Icon = meta.icon;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {dryRun && (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>Preview only is on — nothing will be saved</AlertTitle>
          <AlertDescription>
            Your last runs used Quick test / Preview mode. Uncheck it below before searching if you
            want businesses stored and shown in{" "}
            <Link className="underline" to="/results">
              Results
            </Link>
            .
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Search settings</CardTitle>
            <CardDescription>
              Choose a business type and where in the US to look. Settings are remembered on this
              device.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Business type</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Select a list" />
                </SelectTrigger>
                <SelectContent>
                  {config.search.categories.map((c) => (
                    <SelectItem key={c.slug} value={c.slug}>
                      {c.label}
                      {!c.enabled ? " (turned off)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="states">Locations</Label>
                <Input
                  id="states"
                  value={states}
                  onChange={(e) => setStates(e.target.value)}
                  placeholder="CA,NY or all"
                />
                <p className="text-muted-foreground text-xs">
                  State codes like CA, NY — or type <strong>all</strong> for every state.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxPlaces">Maximum businesses</Label>
                <Input
                  id="maxPlaces"
                  type="number"
                  min={1}
                  value={maxPlaces}
                  onChange={(e) => setMaxPlaces(Number(e.target.value) || 1)}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border bg-muted/30 p-3">
              <label className="flex items-start gap-2 text-sm">
                <Checkbox
                  className="mt-0.5"
                  checked={headed}
                  onCheckedChange={(v) => setHeaded(v === true)}
                />
                <span>
                  <span className="font-medium">Show browser window</span>
                  <span className="text-muted-foreground mt-0.5 block text-xs">
                    Useful if Google asks you to prove you’re human.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <Checkbox
                  className="mt-0.5"
                  checked={dryRun}
                  onCheckedChange={(v) => setDryRun(v === true)}
                />
                <span>
                  <span className="font-medium">Preview only (don’t save)</span>
                  <span className="text-muted-foreground mt-0.5 block text-xs">
                    Tries a tiny sample and prints it in Activity — does not add to your Results
                    table.
                  </span>
                </span>
              </label>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "inline-flex size-10 items-center justify-center rounded-xl",
                  meta.accent,
                )}
              >
                <Icon className="size-5" />
              </span>
              <div>
                <CardTitle className="text-base">{active?.label || "Select a list"}</CardTitle>
                <CardDescription>{meta.blurb}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border p-3">
                <p className="text-muted-foreground text-[11px]">Saved</p>
                <p className="text-xl font-semibold tabular-nums">
                  {placeCount || progress?.placeCount || 0}
                </p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-muted-foreground text-[11px]">Areas done</p>
                <p className="text-xl font-semibold tabular-nums">
                  {progress?.completedTiles?.length ?? 0}
                </p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-muted-foreground text-[11px]">Updated</p>
                <p className="truncate text-sm font-medium">
                  {progress?.updatedAt ? new Date(progress.updatedAt).toLocaleTimeString() : "—"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                className="w-full"
                size="lg"
                disabled={running}
                onClick={() => void startJob("scrape")}
              >
                <Play /> {dryRun ? "Run preview" : "Find & save businesses"}
              </Button>
              <Button
                className="w-full"
                variant="secondary"
                disabled={running}
                onClick={() => void startJob("enrich")}
              >
                <Mail /> Find emails on websites
              </Button>
              <Button className="w-full" variant="secondary" asChild>
                <Link to="/results">
                  <Table2 /> Open results table
                </Link>
              </Button>
              <Button
                className="w-full"
                variant="destructive"
                disabled={!running}
                onClick={() => void handleStop()}
              >
                <Square /> Stop
              </Button>
              {hasCsv && (
                <Button className="w-full" variant="outline" asChild>
                  <a
                    href={`/api/export/download?country=us&category=${encodeURIComponent(category)}`}
                  >
                    <Download /> Download CSV
                  </a>
                </Button>
              )}
            </div>

            {runMsg && (
              <p className={`text-sm ${runError ? "text-destructive" : "text-primary"}`}>{runMsg}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
