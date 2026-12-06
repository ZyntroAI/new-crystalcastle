import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Check, ChevronRight, ChevronLeft, Loader2 } from "lucide-react";
import JsonEditor from "@/components/templates/JsonEditor";
import { logActivity } from "@/lib/activityLog";
import { emptySection } from "@/lib/templateSections";
import { notifyTemplateCreated } from "@/lib/slackNotify";

const inp = "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40";

const steps = [
  { key: "identity", label: "Identity" },
  { key: "business_analysis", label: "Business Analysis" },
  { key: "frontend", label: "Frontend" },
  { key: "backend", label: "Backend / API" },
  { key: "infrastructure", label: "Infrastructure" },
  { key: "review", label: "Review" },
];

export default function CreateTemplate() {
  const [step, setStep] = useState(0);
  const [tpl, setTpl] = useState({
    name: "",
    category: "",
    status: "draft",
    tags: [],
    ...JSON.parse(JSON.stringify(emptySection)),
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const setField = (k, v) => setTpl((p) => ({ ...p, [k]: v }));

  const create = async () => {
    if (!tpl.name.trim()) {
      toast({ title: "Name is required", variant: "destructive" });
      setStep(0);
      return;
    }
    setSaving(true);
    try {
      const created = await base44.entities.MasterTemplate.create(tpl);
      await logActivity({ action: "create", entity_id: created.id, entity_name: created.name, summary: `Created template "${created.name}"` });
      toast({ title: "Template created" });
      notifyTemplateCreated(created.name);
      navigate(`/templates/${created.id}`);
    } catch {
      toast({ title: "Failed to create", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const sectionKeys = ["business_analysis", "frontend", "backend", "infrastructure"];
  const isSectionStep = sectionKeys.includes(steps[step].key);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">New Template</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        A guided, multi-step wizard to define a master template from scratch.
      </p>

      {/* Stepper */}
      <div className="mb-8 flex flex-wrap items-center gap-2">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <button
              onClick={() => setStep(i)}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                i === step
                  ? "bg-primary text-primary-foreground"
                  : i < step
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {i < step ? (
                <Check className="h-4 w-4" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-xs">{i + 1}</span>
              )}
              {s.label}
            </button>
            {i < steps.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        {steps[step].key === "identity" && (
          <div className="grid gap-5 sm:grid-cols-2">
            <L label="Template Name">
              <input value={tpl.name} onChange={(e) => setField("name", e.target.value)} placeholder="e.g. Auth Flow" className={inp} />
            </L>
            <L label="Category">
              <input value={tpl.category} onChange={(e) => setField("category", e.target.value)} placeholder="e.g. Auth" className={inp} />
            </L>
            <L label="Status">
              <select value={tpl.status} onChange={(e) => setField("status", e.target.value)} className={inp}>
                <option value="draft">draft</option>
                <option value="ready">ready</option>
                <option value="deployed">deployed</option>
              </select>
            </L>
            <L label="Tags (comma-separated)">
              <input
                value={(tpl.tags || []).join(", ")}
                onChange={(e) => setField("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))}
                placeholder="auth, web"
                className={inp}
              />
            </L>
          </div>
        )}

        {isSectionStep && (
          <div>
            <p className="mb-3 text-xs text-muted-foreground">Edit the {steps[step].label} section as JSON.</p>
            <JsonEditor
              value={tpl[steps[step].key]}
              onChange={(v) => setField(steps[step].key, v)}
              placeholder={JSON.stringify(emptySection[steps[step].key] || {}, null, 2)}
            />
          </div>
        )}

        {steps[step].key === "review" && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Review your template before creating it.</p>
            <Row k="Name" v={tpl.name || "—"} />
            <Row k="Category" v={tpl.category || "—"} />
            <Row k="Status" v={tpl.status} />
            <Row k="Tags" v={(tpl.tags || []).join(", ") || "—"} />
            <p className="pt-2 text-sm font-medium">
              Sections defined: {sectionKeys.filter((k) => tpl[k] && Object.keys(tpl[k]).length).join(", ") || "none"}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        {step < steps.length - 1 ? (
          <button
            onClick={() => setStep((s) => s + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={create}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Create Template
          </button>
        )}
      </div>
    </div>
  );
}

function L({ label, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between border-b border-border pb-2 text-sm">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}
