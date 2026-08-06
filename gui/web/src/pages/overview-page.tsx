import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Download,
  Play,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { JobBadge } from "@/components/job-badge";
import { categoryMeta } from "@/lib/labels";
import { useScraper } from "@/lib/scraper-context";
import { cn } from "@/lib/utils";

export function OverviewPage() {
  const {
    config,
    category,
    job,
    progress,
    hasCsv,
    running,
    startJob,
    handleStop,
    setCategory,
  } = useScraper();

  if (!config) return null;

  const enabled = config.search.categories.filter((c) => c.enabled);
  const active = config.search.categories.find((c) => c.slug === category);
  const fieldCount = Object.values(config.fields).filter(Boolean).length;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/12 via-card to-card p-6 md:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-primary/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl space-y-3">
            <p className="text-primary text-xs font-semibold tracking-wider uppercase">
              LeadMap workspace
            </p>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Find local businesses and get their contact info
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed md:text-base">
              Pick a business type, search Google Maps across US cities, then download a clean
              list with emails, phones, and websites.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" disabled={running} onClick={() => void startJob("scrape")}>
              <Play /> Find businesses
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/categories">
                Choose business types <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Current status</CardDescription>
            <CardTitle className="pt-1 text-base">
              <JobBadge job={job} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            {active?.label || "No list selected"}
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Businesses found</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{progress?.placeCount ?? 0}</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            Across {(progress?.completedTiles?.length ?? 0) || "—"} map areas
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Active lists</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{enabled.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            Business types turned on
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Details saved</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{fieldCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            Columns in your download
          </CardContent>
        </Card>
      </div>

      {progress?.pausedForCaptcha && (
        <Alert>
          <AlertTriangle />
          <AlertTitle>Google asked for a quick check</AlertTitle>
          <AlertDescription>
            Open <Link className="font-medium underline" to="/run">Find leads</Link>, turn on
            “Show browser window”, and start again so you can complete the check.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Popular business types</CardTitle>
            <CardDescription>Turn these on to start building lists</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {config.search.categories.slice(0, 6).map((cat) => {
              const meta = categoryMeta(cat.slug);
              const Icon = meta.icon;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-all hover:border-primary/40 hover:shadow-sm",
                    category === cat.slug && "border-primary/50 bg-primary/5",
                  )}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex size-9 items-center justify-center rounded-lg",
                        meta.accent,
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium",
                        cat.enabled
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {cat.enabled ? "On" : "Off"}
                    </span>
                  </div>
                  <p className="font-medium">{cat.label}</p>
                  <p className="text-muted-foreground mt-1 text-xs leading-relaxed">{meta.blurb}</p>
                </button>
              );
            })}
          </CardContent>
          <div className="px-4 pb-4">
            <Button variant="ghost" className="px-0" asChild>
              <Link to="/categories">
                See all business types <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Next steps</CardTitle>
            <CardDescription>A simple path from search to download</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { step: "1", title: "Choose who to find", to: "/categories" },
              { step: "2", title: "Pick contact details", to: "/fields" },
              { step: "3", title: "Search & download", to: "/run" },
            ].map((item) => (
              <Link
                key={item.step}
                to={item.to}
                className="hover:border-primary/40 flex items-center gap-3 rounded-xl border p-3 transition-colors"
              >
                <span className="bg-primary/15 text-primary flex size-8 items-center justify-center rounded-full text-sm font-semibold">
                  {item.step}
                </span>
                <span className="flex-1 text-sm font-medium">{item.title}</span>
                <ArrowRight className="text-muted-foreground size-4" />
              </Link>
            ))}

            <div className="flex flex-wrap gap-2 pt-2">
              <Button disabled={running} onClick={() => void startJob("scrape")}>
                <Play /> Start search
              </Button>
              <Button
                variant="secondary"
                disabled={running}
                onClick={() => void startJob("enrich")}
              >
                <Sparkles /> Find emails
              </Button>
              {running ? (
                <Button variant="destructive" onClick={() => void handleStop()}>
                  Stop
                </Button>
              ) : null}
              {hasCsv && (
                <Button variant="outline" asChild>
                  <a
                    href={`/api/export/download?country=us&category=${encodeURIComponent(category)}`}
                  >
                    <Download /> Download list
                  </a>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
