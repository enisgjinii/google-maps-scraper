import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useScraper } from "@/lib/scraper-context";

export function LogsPage() {
  const { logText, clearLog, job } = useScraper();
  const logRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logText]);

  return (
    <div className="space-y-4">
      <Card className="shadow-sm">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Activity feed</CardTitle>
            <CardDescription>
              Live updates while LeadMap searches, finds emails, or prepares your list.
              {job?.running ? ` Currently: ${job.kind}.` : ""}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={clearLog}>
            Clear
          </Button>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4">
          <pre
            ref={logRef}
            className="bg-muted/50 h-[min(70vh,640px)] overflow-auto rounded-xl border p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap"
          >
            {logText || "Nothing yet — start a search from Find leads."}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
