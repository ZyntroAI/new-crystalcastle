import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Archive, RotateCcw, Loader2, ChevronRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Spinner, Empty } from "@/components/PageBits";
import StatusBadge from "@/components/templates/StatusBadge";
import { logActivity } from "@/lib/activityLog";

export default function Archived() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const page = await base44.entities.MasterTemplate.filter(
        { archived: true },
        { sort: "-updated_date", limit: 200 }
      );
      setTemplates(page.items || []);
    } catch {
      toast({ title: "Failed to load archived templates", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const restore = async (template) => {
    setBusyId(template.id);
    try {
      await base44.entities.MasterTemplate.update(template.id, { archived: false });
      await logActivity({
        action: "update",
        entity_id: template.id,
        entity_name: template.name,
        summary: `Restored template "${template.name}" from the archive`,
      });
      setTemplates((prev) => prev.filter((t) => t.id !== template.id));
      toast({ title: `Restored "${template.name}"` });
    } catch {
      toast({ title: "Failed to restore template", variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Archived Templates</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Finished templates kept out of the active lists. Restore any of them to bring it back.
      </p>

      {loading ? (
        <Spinner />
      ) : templates.length === 0 ? (
        <Empty
          text="Nothing archived"
          subtitle="Archive a template from its detail page to move it out of the active lists."
        />
      ) : (
        <div className="grid gap-3">
          {templates.map((template) => (
            <div
              key={template.id}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm"
            >
              <Archive className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
              <div className="min-w-0 flex-1">
                <Link
                  to={`/templates/${template.id}`}
                  className="flex items-center gap-1.5 truncate font-medium text-foreground hover:underline"
                >
                  {template.name}
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </Link>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {template.category || "Uncategorized"}
                  {template.updated_date &&
                    ` · archived ${formatDistanceToNow(new Date(template.updated_date), { addSuffix: true })}`}
                </p>
              </div>
              <StatusBadge status={template.status} />
              <button
                onClick={() => restore(template)}
                disabled={busyId === template.id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
              >
                {busyId === template.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
