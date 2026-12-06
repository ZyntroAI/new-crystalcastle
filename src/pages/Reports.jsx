import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useTemplates } from "@/hooks/useTemplates";
import { Spinner } from "@/components/PageBits";
import { buildReport } from "@/lib/reportMetrics";
import ReportHero from "@/components/reports/ReportHero";
import CompletenessCard from "@/components/reports/CompletenessCard";
import ActivityTrendCard from "@/components/reports/ActivityTrendCard";
import SectionCoverage from "@/components/reports/SectionCoverage";
import ActivityFeed from "@/components/reports/ActivityFeed";

export default function Reports() {
  const { templates, loading } = useTemplates();
  const [buckets, setBuckets] = useState([]);
  const [actions, setActions] = useState([]);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [dayAgg, actionAgg, logs] = await Promise.all([
        base44.entities.ActivityLog.aggregate({
          dateBucket: { field: "created_date", unit: "day" },
        }),
        base44.entities.ActivityLog.aggregate({ groupBy: "action" }),
        base44.entities.ActivityLog.list("-created_date", 6),
      ]);
      if (!active) return;
      setBuckets(dayAgg.rows || []);
      setActions(actionAgg.rows || []);
      setRecent(Array.isArray(logs) ? logs : logs.items || []);
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner />;

  const report = buildReport(templates, buckets, actions);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Project Reports</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Progress, documentation completeness, and activity across your template library.
      </p>

      <div className="space-y-4">
        <ReportHero report={report} />

        <div className="grid gap-4 sm:grid-cols-2">
          <CompletenessCard report={report} />
          <ActivityTrendCard report={report} />
        </div>

        <SectionCoverage coverage={report.coverage} total={report.total} />

        <ActivityFeed logs={recent} />
      </div>
    </div>
  );
}
