import React from "react";
import { useTemplates } from "@/hooks/useTemplates";
import { Spinner } from "@/components/PageBits";
import { statusLabel } from "@/lib/templateStatus";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";

const STATUS_COLORS = { draft: "#94a3b8", ready: "#3b82f6", deployed: "#22c55e" };
const PALETTE = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#8b5cf6", "#ef4444", "#14b8a6"];

export default function Analytics() {
  const { templates, loading } = useTemplates();

  if (loading) return <Spinner />;

  const statusData = ["draft", "ready", "deployed"].map((s) => ({
    name: statusLabel(s),
    value: templates.filter((t) => t.status === s).length,
  }));

  const catMap = {};
  templates.forEach((t) => {
    const c = t.category || "Uncategorized";
    catMap[c] = (catMap[c] || 0) + 1;
  });
  const categoryData = Object.entries(catMap).map(([name, value]) => ({ name, value }));

  const total = templates.length;
  const deployed = templates.filter((t) => t.status === "deployed").length;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Distribution of templates by category and status.
      </p>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Templates" value={total} />
        <StatCard label="Deployed" value={deployed} />
        <StatCard label="Categories" value={categoryData.length} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="By Status">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                {statusData.map((e) => (
                  <Cell key={e.name} fill={STATUS_COLORS[e.name] || "#94a3b8"} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="By Category">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {categoryData.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}
