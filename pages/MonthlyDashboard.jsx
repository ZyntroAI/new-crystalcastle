import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useTemplates } from "@/hooks/useTemplates";
import { Spinner, Empty } from "@/components/PageBits";
import { buildMonthly } from "@/lib/monthlyMetrics";
import MonthlyStats from "@/components/monthly/MonthlyStats";
import ActivityCompletionChart from "@/components/monthly/ActivityCompletionChart";

const DAY = 86400000;

export default function MonthlyDashboard() {
  const { templates, loading } = useTemplates();
  const [buckets, setBuckets] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const since = new Date(Date.now() - 30 * DAY).toISOString();
        const res = await base44.entities.ActivityLog.aggregate({
          query: { created_date: { $gte: since } },
          dateBucket: { field: "created_date", unit: "day" },
        });
        if (active) setBuckets(res.rows || []);
      } finally {
        if (active) setActivityLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner />;

  const monthly = buildMonthly(templates, buckets);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Monthly Dashboard</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Template activity and documentation completion over the last month.
      </p>

      {monthly.total === 0 ? (
        <Empty
          text="No templates yet"
          subtitle="Create a template to start tracking monthly activity and completion."
        />
      ) : (
        <div className="space-y-4">
          <MonthlyStats
            total={monthly.total}
            activityTotal={monthly.activityTotal}
            completeCount={monthly.completeCount}
            avgPct={monthly.avgPct}
            approvedCount={monthly.approvedCount}
          />
          <ActivityCompletionChart
            weeks={monthly.weeks}
            activityTotal={monthly.activityTotal}
            loading={activityLoading}
          />
        </div>
      )}
    </div>
  );
}
