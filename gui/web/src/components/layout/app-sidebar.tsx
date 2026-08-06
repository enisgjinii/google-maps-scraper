import {
  Download,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  ScrollText,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { JobBadge } from "@/components/job-badge";
import { useScraper } from "@/lib/scraper-context";
import { cn } from "@/lib/utils";
import { NavLink } from "react-router-dom";

const nav = [
  { to: "/", label: "Home", icon: LayoutDashboard, end: true },
  { to: "/run", label: "Find leads", icon: MapPinned },
  { to: "/results", label: "Results", icon: Table2 },
  { to: "/categories", label: "Business types", icon: Sparkles },
  { to: "/fields", label: "Contact details", icon: ListChecks },
  { to: "/logs", label: "Activity", icon: ScrollText },
];

interface AppSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function AppSidebar({ open, onClose }: AppSidebarProps) {
  const { job, hasCsv, category, placeCount, progress } = useScraper();

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        className={cn(
          "bg-card/95 border-border fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r backdrop-blur transition-transform md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-start justify-between gap-2 p-5">
          <div className="min-w-0">
            <div className="mb-2 flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <MapPinned className="size-4" />
            </div>
            <p className="truncate text-base font-semibold tracking-tight">LeadMap</p>
            <p className="text-muted-foreground text-xs">Find local businesses & contacts</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="px-4 pb-3">
          <div className="rounded-xl border bg-muted/40 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-muted-foreground text-xs font-medium">Status</span>
              <JobBadge job={job} />
            </div>
            <p className="text-2xl font-semibold tabular-nums">
              {placeCount || progress?.placeCount || 0}
            </p>
            <p className="text-muted-foreground text-xs">businesses found so far</p>
          </div>
        </div>

        <Separator />
        <nav className="flex flex-1 flex-col gap-1 p-3">
          <p className="text-muted-foreground px-3 pb-1 text-[11px] font-semibold tracking-wider uppercase">
            Workspace
          </p>
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )
              }
            >
              <item.icon className="size-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-2 border-t p-4">
          {hasCsv && (
            <Button variant="outline" className="w-full justify-start" asChild>
              <a href={`/api/export/download?country=us&category=${encodeURIComponent(category)}`}>
                <Download className="size-4" />
                Download lead list
              </a>
            </Button>
          )}
          <p className="text-muted-foreground text-xs">
            Searching in the <span className="text-foreground font-medium">United States</span>
          </p>
        </div>
      </aside>
    </>
  );
}
