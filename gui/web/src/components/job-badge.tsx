import { Badge } from "@/components/ui/badge";
import type { JobState } from "@/lib/api";
import { friendlyJobLabel } from "@/lib/labels";
import { Loader2 } from "lucide-react";

export function JobBadge({ job }: { job: JobState | null }) {
  if (!job) return <Badge variant="secondary">Ready</Badge>;
  if (job.running) {
    return (
      <Badge className="gap-1">
        <Loader2 className="size-3 animate-spin" />
        {friendlyJobLabel(job)}
      </Badge>
    );
  }
  if (job.exitCode === 0) {
    return <Badge variant="outline">{friendlyJobLabel(job)}</Badge>;
  }
  return <Badge variant="destructive">{friendlyJobLabel(job)}</Badge>;
}
