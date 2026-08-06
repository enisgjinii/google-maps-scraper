import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { categoryMeta, slugify } from "@/lib/labels";
import { useScraper } from "@/lib/scraper-context";
import { cn } from "@/lib/utils";

export function CategoriesPage() {
  const {
    config,
    category,
    setCategory,
    addCategory,
    updateCategory,
    removeCategory,
    persistConfig,
    configMsg,
    configError,
  } = useScraper();

  if (!config) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Who do you want to find?</h2>
          <p className="text-muted-foreground text-sm">
            Turn on lists like websites, Shopify stores, restaurants, and more.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addCategory}>
            <Plus /> Custom list
          </Button>
          <Button onClick={() => void persistConfig()}>Save changes</Button>
        </div>
      </div>

      {configMsg && (
        <p className={`text-sm ${configError ? "text-destructive" : "text-primary"}`}>{configMsg}</p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {config.search.categories.map((cat, index) => {
          const meta = categoryMeta(cat.slug);
          const Icon = meta.icon;
          const selected = category === cat.slug;
          return (
            <Card
              key={`${cat.slug}-${index}`}
              className={cn(
                "overflow-hidden shadow-sm transition-all",
                selected && "ring-primary/40 ring-2",
                cat.enabled && "border-primary/25",
              )}
            >
              <CardHeader className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    className="flex items-center gap-3 text-left"
                    onClick={() => setCategory(cat.slug)}
                  >
                    <span
                      className={cn(
                        "inline-flex size-10 items-center justify-center rounded-xl",
                        meta.accent,
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <CardTitle className="text-base">{cat.label}</CardTitle>
                      <CardDescription className="mt-1">{meta.blurb}</CardDescription>
                    </div>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeCategory(index)}
                    aria-label="Remove list"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Checkbox
                    checked={cat.enabled}
                    onCheckedChange={(v) => updateCategory(index, { enabled: v === true })}
                  />
                  Include in searches
                </label>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <p className="text-muted-foreground text-xs font-medium">Display name</p>
                  <Input
                    value={cat.label}
                    onChange={(e) => {
                      const label = e.target.value;
                      updateCategory(index, {
                        label,
                        slug: slugify(label) || cat.slug,
                      });
                    }}
                    placeholder="e.g. Shopify stores"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-muted-foreground text-xs font-medium">
                    What to search for on Maps
                  </p>
                  <Textarea
                    value={cat.queries.join(", ")}
                    onChange={(e) =>
                      updateCategory(index, {
                        queries: e.target.value
                          .split(/[\n,]+/)
                          .map((q) => q.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="shopify store, shopify expert"
                    className="min-h-20"
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
