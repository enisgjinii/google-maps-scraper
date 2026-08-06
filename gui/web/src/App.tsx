import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { ScraperProvider, useScraper } from "@/lib/scraper-context";
import { CategoriesPage } from "@/pages/categories-page";
import { FieldsPage } from "@/pages/fields-page";
import { LogsPage } from "@/pages/logs-page";
import { OverviewPage } from "@/pages/overview-page";
import { ResultsPage } from "@/pages/results-page";
import { RunPage } from "@/pages/run-page";

function AppRoutes() {
  const { loading, config } = useScraper();

  if (loading || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="text-muted-foreground size-6 animate-spin" />
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="run" element={<RunPage />} />
        <Route path="results" element={<ResultsPage />} />
        <Route path="fields" element={<FieldsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="logs" element={<LogsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScraperProvider>
        <AppRoutes />
      </ScraperProvider>
    </BrowserRouter>
  );
}
