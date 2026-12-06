import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Save, Loader2 } from "lucide-react";

const inp = "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40";

export default function Settings() {
  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState("");
  const [apiConfig, setApiConfig] = useState({ apiBaseUrl: "", apiKey: "" });
  const [theme, setTheme] = useState("light");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        setUser(me);
        setFullName(me.full_name || "");
        setApiConfig({ apiBaseUrl: me.api_base_url || "", apiKey: me.api_key || "" });
      } catch {
        // ignore
      }
      const stored = localStorage.getItem("theme") || "light";
      setTheme(stored);
      document.documentElement.classList.toggle("dark", stored === "dark");
    })();
  }, []);

  const changeTheme = (t) => {
    setTheme(t);
    document.documentElement.classList.toggle("dark", t === "dark");
    localStorage.setItem("theme", t);
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      await base44.auth.updateMe({ full_name: fullName });
      toast({ title: "Profile saved" });
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const saveApi = async () => {
    setSaving(true);
    try {
      await base44.auth.updateMe({ api_base_url: apiConfig.apiBaseUrl, api_key: apiConfig.apiKey });
      toast({ title: "API configuration saved" });
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Manage your profile, interface preferences, and API configuration.
      </p>

      <Section title="Profile">
        <Field label="Full Name">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={inp} />
        </Field>
        <Field label="Email">
          <input value={user?.email || ""} disabled className={`${inp} opacity-60`} />
        </Field>
        <button
          onClick={saveProfile}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Profile
        </button>
      </Section>

      <Section title="Interface Preferences">
        <Field label="Theme">
          <div className="flex gap-2">
            {[["light", "Light"], ["dark", "Dark"]].map(([v, l]) => (
              <button
                key={v}
                onClick={() => changeTheme(v)}
                className={`rounded-xl border px-4 py-2 text-sm font-medium ${
                  theme === v ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </Field>
      </Section>

      <Section title="API Configuration">
        <Field label="API Base URL">
          <input
            value={apiConfig.apiBaseUrl}
            onChange={(e) => setApiConfig({ ...apiConfig, apiBaseUrl: e.target.value })}
            placeholder="https://api.example.com"
            className={inp}
          />
        </Field>
        <Field label="API Key">
          <input
            type="password"
            value={apiConfig.apiKey}
            onChange={(e) => setApiConfig({ ...apiConfig, apiKey: e.target.value })}
            placeholder="••••••••"
            className={inp}
          />
        </Field>
        <button
          onClick={saveApi}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Configuration
        </button>
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
