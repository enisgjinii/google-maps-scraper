import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Button } from "@/components/ui/button";
import { JobBadge } from "@/components/job-badge";
import { useScraper } from "@/lib/scraper-context";

const titles: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Home",
    description: "Your lead-finding workspace at a glance",
  },
  "/run": {
    title: "Find leads",
    description: "Search Google Maps, grab emails, and download your list",
  },
  "/results": {
    title: "Results",
    description: "Browse, search, and download saved leads as CSV or PDF",
  },
  "/fields": {
    title: "Contact details",
    description: "Choose what to include in your downloaded list",
  },
  "/categories": {
    title: "Business types",
    description: "Pick who you want to find — agencies, shops, clinics, and more",
  },
  "/logs": {
    title: "Activity",
    description: "See what’s happening while LeadMap works",
  },
};

export function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { job } = useScraper();
  const meta = titles[pathname] ?? titles["/"];

  return (
    <div className="bg-background flex min-h-screen">
      <AppSidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border sticky top-0 z-30 flex items-center justify-between gap-3 border-b bg-background/85 px-4 py-3.5 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="md:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </Button>
            <div>
              <h1 className="text-lg font-semibold tracking-tight md:text-xl">{meta.title}</h1>
              <p className="text-muted-foreground max-w-xl text-xs sm:text-sm">{meta.description}</p>
            </div>
          </div>
          <div className="hidden sm:block">
            <JobBadge job={job} />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
