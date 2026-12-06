import React, { useCallback, useEffect, useState } from "react";
import { Coins, CalendarDays, Gauge, Loader2, Save, ShieldCheck } from "lucide-react";
import { formatDistanceToNow, subDays } from "date-fns";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Spinner } from "@/components/PageBits";
import { Switch } from "@/components/ui/switch";
import { FEATURE_LABELS, useAiAccess } from "@/lib/aiAccess";

const sumCredits = (rows) => (rows || []).reduce((total, row) => total + (row.sum_credits || 0), 0);
const sumCalls = (rows) => (rows || []).reduce((total, row) => total + (row.count || 0), 0);

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function Usage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { toast } = useToast();
  const access = useAiAccess();

  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState([]);
  const [month, setMonth] = useState([]);
  const [perUser, setPerUser] = useState([]);
  const [recent, setRecent] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const monthStart = subDays(new Date(), 30);
    try {
      const [todayAgg, monthAgg, userAgg, recentPage, policyPage] = await Promise.all([
        base44.entities.UsageEvent.aggregate({
          query: { created_date: { $gte: dayStart.toISOString() } },
          groupBy: "feature",
          sum: ["credits"],
        }),
        base44.entities.UsageEvent.aggregate({
          query: { created_date: { $gte: monthStart.toISOString() } },
          groupBy: "feature",
          sum: ["credits"],
        }),
        isAdmin
          ? base44.entities.UsageEvent.aggregate({
              query: { created_date: { $gte: monthStart.toISOString() } },
              groupBy: "user_email",
              sum: ["credits"],
            })
          : Promise.resolve({ rows: [] }),
        base44.entities.UsageEvent.filter({}, { sort: "-created_date", limit: 15 }),
        isAdmin
          ? base44.entities.UsagePolicy.filter({}, { limit: 1 })
          : Promise.resolve({ items: [] }),
      ]);
      setToday(todayAgg.rows || []);
      setMonth(monthAgg.rows || []);
      setPerUser(userAgg.rows || []);
      setRecent(recentPage.items || []);
      setPolicy((policyPage.items || [])[0] || {});
    } catch {
      toast({ title: "Could not load usage", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const updatePolicy = (field, value) => setPolicy((prev) => ({ ...prev, [field]: value }));

  const savePolicy = async () => {
    if (!policy) return;
    setSaving(true);
    const payload = {
      ai_enabled: policy.ai_enabled !== false,
      ai_access: policy.ai_access || "admin",
      daily_credit_limit: Number(policy.daily_credit_limit) || 30,
    };
    try {
      if (policy.id) {
        await base44.entities.UsagePolicy.update(policy.id, payload);
      } else {
        await base44.entities.UsagePolicy.create(payload);
      }
      toast({ title: "AI guardrails saved" });
      await load();
    } catch {
      toast({ title: "Could not save guardrails", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  const todayCredits = sumCredits(today);
  const monthCredits = sumCredits(month);
  const monthCalls = sumCalls(month);
  const maxFeature = Math.max(...month.map((r) => r.sum_credits || 0), 1);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Usage & Credits</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Every AI call this app makes costs integration credits. Track the spend here and decide who may
        trigger it.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Coins}
          label="Today"
          value={`${todayCredits} credits`}
          hint={`${sumCalls(today)} AI calls ${isAdmin ? "across the app" : "by you"}`}
        />
        <StatCard
          icon={CalendarDays}
          label="Last 30 days"
          value={`${monthCredits} credits`}
          hint={`${monthCalls} AI calls ${isAdmin ? "across the app" : "by you"}`}
        />
        <StatCard
          icon={Gauge}
          label="Your daily budget"
          value={`${access.remaining} left`}
          hint={`${access.usedToday} of ${access.dailyLimit} credits used today`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-foreground">Spend by feature (30 days)</h2>
          {month.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No AI usage recorded yet.</p>
          ) : (
            <ul className="space-y-4">
              {month.map((row) => (
                <li key={row.feature}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium text-foreground">
                      {FEATURE_LABELS[row.feature] || row.feature}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {row.sum_credits || 0} credits · {row.count || 0} calls
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(((row.sum_credits || 0) / maxFeature) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {isAdmin && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Spend by person (30 days)</h2>
            {perUser.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No AI usage recorded yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 font-semibold">Person</th>
                    <th className="pb-2 text-right font-semibold">Calls</th>
                    <th className="pb-2 text-right font-semibold">Credits</th>
                  </tr>
                </thead>
                <tbody>
                  {perUser.map((row) => (
                    <tr key={row.user_email || "unknown"} className="border-t border-border">
                      <td className="py-2 pr-3 text-foreground">{row.user_email || "Unknown"}</td>
                      <td className="py-2 text-right text-muted-foreground">{row.count || 0}</td>
                      <td className="py-2 text-right font-medium text-foreground">
                        {row.sum_credits || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {isAdmin && policy && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">AI guardrails</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">AI features enabled</p>
                <p className="text-xs text-muted-foreground">Off pauses every credit-spending call.</p>
              </div>
              <Switch
                checked={policy.ai_enabled !== false}
                onCheckedChange={(value) => updatePolicy("ai_enabled", value)}
              />
            </div>
            <div className="rounded-xl border border-border px-4 py-3">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Who can use AI
              </label>
              <select
                value={policy.ai_access || "admin"}
                onChange={(e) => updatePolicy("ai_access", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
              >
                <option value="admin">Admins only</option>
                <option value="all_users">Every signed-in user</option>
              </select>
            </div>
            <div className="rounded-xl border border-border px-4 py-3">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Daily credits per person
              </label>
              <input
                type="number"
                min="1"
                value={policy.daily_credit_limit ?? 30}
                onChange={(e) => updatePolicy("daily_credit_limit", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={savePolicy}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? "Saving..." : "Save guardrails"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-foreground">Recent AI activity</h2>
        {recent.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((event) => (
              <li key={event.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {FEATURE_LABELS[event.feature] || event.feature}
                </span>
                <span className="min-w-0 flex-1 truncate text-foreground">
                  {event.detail || "AI call"}
                </span>
                {isAdmin && (
                  <span className="text-xs text-muted-foreground">{event.user_email || "Unknown"}</span>
                )}
                <span className="text-xs font-medium text-foreground">{event.credits || 1} cr</span>
                <span className="text-xs text-muted-foreground">
                  {event.created_date
                    ? formatDistanceToNow(new Date(event.created_date), { addSuffix: true })
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
