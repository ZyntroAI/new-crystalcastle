import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useTemplates } from "@/hooks/useTemplates";
import { Spinner, Empty } from "@/components/PageBits";
import { buildHealth } from "@/lib/healthMetrics";
import HealthSummary from "@/components/health/HealthSummary";
import CompletenessChart from "@/components/health/CompletenessChart";
import MonthActivityChart from "@/components/health/MonthActivityChart";
import AttentionList from "@/components/health/AttentionList";

const DAY = 86400000;

export default function ProjectHealth() {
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

  const health = buildHealth(templates, buckets);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Project Health</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Documentation completeness and activity across the template library.
      </p>

      {health.total === 0 ? (
        <Empty text="No templates yet" subtitle="Create a template to start tracking library health." />
      ) : (
        <div className="space-y-4">
          <HealthSummary health={health} />

          <div className="grid gap-4 lg:grid-cols-2">
            <CompletenessChart distribution={health.distribution} total={health.total} />
            <MonthActivityChart
              days={health.days}
              activityTotal={health.activityTotal}
              activeDays={health.activeDays}
              peak={health.peak}
              loading={activityLoading}
            />
          </div>

          <AttentionList items={health.attention} />
        </div>
      )}
    </div>
  );
}
