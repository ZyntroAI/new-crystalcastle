import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useTemplates } from "@/hooks/useTemplates";
import { useToast } from "@/components/ui/use-toast";
import { Copy, Loader2 } from "lucide-react";
import { Spinner, Empty } from "@/components/PageBits";
import { logActivity } from "@/lib/activityLog";
import { notifyTemplateCreated } from "@/lib/slackNotify";

export default function Clones() {
  const { templates, loading } = useTemplates();
  const [busyId, setBusyId] = useState(null);
  const active = templates.filter((t) => !t.archived);
  const { toast } = useToast();
  const navigate = useNavigate();

  const duplicate = async (t) => {
    setBusyId(t.id);
    try {
      const { id, created_date, updated_date, created_by_id, ...rest } = t;
      const created = await base44.entities.MasterTemplate.create({ ...rest, name: `${t.name} (copy)`, status: "draft" });
      await logActivity({ action: "create", entity_id: created.id, entity_name: created.name, summary: `Cloned template from "${t.name}"` });
      toast({ title: "Template duplicated" });
      notifyTemplateCreated(created.name);
      navigate(`/templates/${created.id}`);
    } catch {
      toast({ title: "Failed to duplicate", variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Quick Clones</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Duplicate any template as a starting point for a new project.
      </p>

      {loading ? (
        <Spinner />
      ) : active.length === 0 ? (
        <Empty text="No templates to clone" />
      ) : (
        <div className="grid gap-3">
          {active.map((t) => (
            <div key={t.id} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.category || "—"} · {t.status}</p>
              </div>
              <button
                onClick={() => duplicate(t)}
                disabled={busyId === t.id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                {busyId === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />} Duplicate
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
