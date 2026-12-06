import React, { useState, useEffect, useCallback } from "react";
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Database,
  Code2,
  Download,
  Activity,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { generateTypeScript, downloadFile, slugify } from "@/lib/exportTemplate";

const probeTemplate = {
  name: "Health Probe",
  category: "Test",
  status: "draft",
  backend: {
    auth: "jwt",
    baseUrl: "/api",
    endpoints: [{ method: "GET", path: "/users", responseSchema: "User" }],
    dataModels: [{ name: "User", fields: [{ name: "id", type: "string", required: true }] }],
  },
};

export default function SystemHealth() {
  const [checks, setChecks] = useState([
    { key: "database", label: "Database connectivity", icon: Database, status: "pending", detail: "" },
    { key: "generator", label: "Template code generator", icon: Code2, status: "pending", detail: "" },
    { key: "export", label: "Export service (JSON / file download)", icon: Download, status: "pending", detail: "" },
    { key: "jwt", label: "JWT client generation", icon: Activity, status: "pending", detail: "" },
  ]);
  const [checking, setChecking] = useState(true);
  const [lastRun, setLastRun] = useState(null);

  const run = useCallback(async () => {
    setChecking(true);
    setChecks((prev) => prev.map((c) => ({ ...c, status: "pending", detail: "" })));
    const results = {};

    // Database
    try {
      const start = performance.now();
      await base44.entities.MasterTemplate.list("-updated_date", 1);
      results.database = { status: "ok", detail: `Responded in ${Math.round(performance.now() - start)}ms` };
    } catch {
      results.database = { status: "fail", detail: "Database unreachable" };
    }

    // Code generator
    try {
      const out = generateTypeScript(probeTemplate);
      const lines = out ? out.split("\n").length : 0;
      results.generator = lines > 0
        ? { status: "ok", detail: `Generated ${lines} lines from probe template` }
        : { status: "fail", detail: "Generator returned empty output" };
    } catch (e) {
      results.generator = { status: "fail", detail: "Generator threw an error" };
    }

    // Export helpers
    const exportOk = typeof downloadFile === "function" && typeof slugify === "function";
    results.export = exportOk
      ? { status: "ok", detail: "downloadFile + slugify helpers available" }
      : { status: "fail", detail: "Export helpers missing" };

    // JWT logic in generated client
    try {
      const out = generateTypeScript(probeTemplate);
      const hasJwt = /Bearer/.test(out) && /refreshAccessToken/.test(out);
      results.jwt = hasJwt
        ? { status: "ok", detail: "Bearer injection + refresh logic present" }
        : { status: "warn", detail: "JWT handling not detected in output" };
    } catch {
      results.jwt = { status: "warn", detail: "Unable to probe generated client" };
    }

    setChecks((prev) => prev.map((c) => ({ ...c, ...(results[c.key] || {}) })));
    setChecking(false);
    setLastRun(new Date());
  }, []);

  useEffect(() => {
    run();
  }, [run]);

  const allOk = checks.every((c) => c.status === "ok");

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">System Health</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Status of background export services and the template generator.
            </p>
          </div>
          <button
            onClick={run}
            disabled={checking}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Refresh
          </button>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-xl border border-border bg-card p-4">
          {checking ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : allOk ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          )}
          <span className="text-sm font-medium">
            {checking ? "Running checks..." : allOk ? "All systems operational" : "Some checks need attention"}
          </span>
          {lastRun && (
            <span className="ml-auto text-xs text-muted-foreground">
              {lastRun.toLocaleTimeString()}
            </span>
          )}
        </div>

        <div className="mt-4 space-y-3">
          {checks.map((c) => (
            <div key={c.key} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <div className="inline-flex shrink-0 rounded-lg bg-primary/10 p-2">
                <c.icon className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{c.label}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {c.detail || (checking ? "Checking..." : "Idle")}
                </p>
              </div>
              <StatusPill status={c.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    ok: ["bg-emerald-100 text-emerald-700", "Operational", CheckCircle2, ""],
    warn: ["bg-amber-100 text-amber-700", "Degraded", AlertTriangle, ""],
    fail: ["bg-red-100 text-red-700", "Down", AlertTriangle, ""],
    pending: ["bg-muted text-muted-foreground", "Pending", Loader2, "animate-spin"],
  };
  const [cls, label, Icon, spin] = map[status] || map.pending;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      <Icon className={`h-3 w-3 ${spin}`} /> {label}
    </span>
  );
}
