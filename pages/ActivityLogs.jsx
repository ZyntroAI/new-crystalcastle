import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Spinner, Empty } from "@/components/PageBits";
import { formatDistanceToNow } from "date-fns";

const ACTION_STYLES = {
  create: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  update: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  delete: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  bulk_update: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  bulk_delete: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
};

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLogs(await base44.entities.ActivityLog.list("-created_date", 200));
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Activity Logs</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Chronological history of template updates and deletions.
      </p>

      {loading ? (
        <Spinner />
      ) : logs.length === 0 ? (
        <Empty text="No activity yet" subtitle="Updates and deletions will appear here." />
      ) : (
        <div className="space-y-3">
          {logs.map((l) => (
            <div key={l.id} className="flex items-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <span className={`mt-0.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${ACTION_STYLES[l.action] || "bg-muted text-muted-foreground"}`}>
                {l.action.replace("_", " ")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{l.summary}</p>
                {l.entity_name && <p className="text-xs text-muted-foreground">{l.entity_name}</p>}
              </div>
              <span className="whitespace-nowrap text-xs text-muted-foreground">
                {l.created_date ? formatDistanceToNow(new Date(l.created_date), { addSuffix: true }) : "—"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
