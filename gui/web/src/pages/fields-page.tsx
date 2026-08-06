import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FIELD_LABELS } from "@/lib/labels";
import { useScraper } from "@/lib/scraper-context";
import { cn } from "@/lib/utils";

const RECOMMENDED: Array<keyof typeof FIELD_LABELS> = [
  "name",
  "email",
  "phone",
  "website",
  "city",
  "state",
  "category",
];

export function FieldsPage() {
  const { config, fieldOrder, updateField, persistConfig, configMsg, configError } = useScraper();

  if (!config) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>What should your lead list include?</CardTitle>
          <CardDescription>
            These details show up as columns when you download. Emails are collected from each
            business website when Email is turned on.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {fieldOrder.map((key) => {
              const meta = FIELD_LABELS[key];
              const on = Boolean(config.fields[key]);
              const recommended = RECOMMENDED.includes(key);
              return (
                <label
                  key={key}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/40",
                    on && "border-primary/30 bg-primary/5",
                  )}
                >
                  <Checkbox
                    className="mt-0.5"
                    checked={on}
                    onCheckedChange={(v) => updateField(key, v === true)}
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{meta.title}</span>
                      {recommended && (
                        <span className="bg-primary/15 text-primary rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
                          Popular
                        </span>
                      )}
                    </span>
                    <span className="text-muted-foreground mt-1 block text-xs leading-relaxed">
                      {meta.hint}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <Button onClick={() => void persistConfig()}>Save contact details</Button>
          {configMsg && (
            <p className={`text-sm ${configError ? "text-destructive" : "text-primary"}`}>
              {configMsg}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
