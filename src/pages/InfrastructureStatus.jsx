import React from "react";
import { Link } from "react-router-dom";
import { useTemplates } from "@/hooks/useTemplates";
import { Spinner, Empty } from "@/components/PageBits";
import { Check, X, AlertTriangle, Lock } from "lucide-react";

function readiness(t) {
  // The infrastructure section is only readable by its creator and admins.
  const restricted = t.infrastructure == null;
  const inf = t.infrastructure || {};
  const be = t.backend || {};
  const items = [
    { label: "Database configured", ok: !!(inf.database && Object.keys(inf.database).length), hidden: restricted },
    { label: "Environments defined", ok: Array.isArray(inf.environments) && inf.environments.length > 0, hidden: restricted },
    { label: "CI/CD pipeline", ok: !!(inf.ciCd && (inf.ciCd.buildCommand || inf.ciCd.deployCommand || inf.ciCd.testCommand)), hidden: restricted },
    { label: "Secrets management", ok: Array.isArray(inf.secrets) && inf.secrets.length > 0, hidden: restricted },
    { label: "Logging & monitoring", ok: !!inf.loggingMonitoring, hidden: restricted },
    { label: "Backend endpoints", ok: Array.isArray(be.endpoints) && be.endpoints.length > 0 },
    { label: "Auth strategy", ok: !!be.auth && be.auth !== "none" },
  ];
  const visible = items.filter((i) => !i.hidden);
  const passed = visible.filter((i) => i.ok).length;
  return { items, passed, total: visible.length, ready: !restricted && passed === visible.length, restricted };
}

export default function InfrastructureStatus() {
  const { templates, loading } = useTemplates();

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Deployment Pipeline</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Infrastructure and backend deployment readiness for each active template.
      </p>

      {loading ? (
        <Spinner />
      ) : templates.length === 0 ? (
        <Empty text="No templates" />
      ) : (
        <div className="space-y-4">
          {templates.map((t) => {
            const c = readiness(t);
            return (
              <div key={t.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <Link to={`/templates/${t.id}`} className="font-medium hover:underline">
                    {t.name}
                  </Link>
                  {c.restricted ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                      <Lock className="h-3 w-3" />
                      Restricted
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        c.ready
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : c.passed / c.total >= 0.6
                          ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                          : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                      }`}
                    >
                      {c.ready ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                      {c.ready ? "Ready" : `${c.passed}/${c.total}`}
                    </span>
                  )}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {c.items.map((i) => (
                    <div key={i.label} className="flex items-center gap-2 text-sm">
                      {i.hidden ? (
                        <Lock className="h-4 w-4 text-muted-foreground" />
                      ) : i.ok ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <X className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className={i.hidden || !i.ok ? "text-muted-foreground" : ""}>
                        {i.label}
                        {i.hidden ? " (restricted)" : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
