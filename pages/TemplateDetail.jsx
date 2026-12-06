import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Trash2, Loader2, Download, Lock, Archive, RotateCcw, History } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import StatusBadge from "@/components/templates/StatusBadge";
import SectionTabs, { sections } from "@/components/templates/SectionTabs";
import JsonEditor from "@/components/templates/JsonEditor";
import ExportDialog from "@/components/templates/ExportDialog";
import DraftSectionButton from "@/components/templates/DraftSectionButton";
import SectionComments from "@/components/templates/SectionComments";
import VersionHistoryPanel from "@/components/templates/VersionHistoryPanel";
import { recordVersion } from "@/lib/templateVersions";
import { useAuth } from "@/lib/AuthContext";
import CompletenessPanel from "@/components/templates/CompletenessPanel";
import { computeSectionProgress } from "@/lib/templateCompleteness";
import { logActivity } from "@/lib/activityLog";
import { emptySection } from "@/lib/templateSections";
import { pushRecent } from "@/lib/recentTemplates";
import { notifyTemplateApproved, notifyTemplateDeleted, notifyTemplateCreated } from "@/lib/slackNotify";

export default function TemplateDetail() {
  const { id } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [template, setTemplate] = useState(null);
  const [activeTab, setActiveTab] = useState("business_analysis");
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [baseline, setBaseline] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [commentCounts, setCommentCounts] = useState({});
  const [initialStatus, setInitialStatus] = useState(null);

  const load = useCallback(async () => {
    if (isNew) {
      setTemplate({
        name: "",
        category: "",
        status: "draft",
        archived: false,
        tags: [],
        ...JSON.parse(JSON.stringify(emptySection)),
      });
      return;
    }
    try {
      const data = await base44.entities.MasterTemplate.get(id);
      pushRecent(id);
      setInitialStatus(data.status || "draft");
      setTemplate({
        ...JSON.parse(JSON.stringify(emptySection)),
        ...data,
      });
      setBaseline(JSON.parse(JSON.stringify(data)));
    } catch {
      toast({ title: "Template not found", variant: "destructive" });
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  }, [id, isNew, navigate, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const refreshCommentCounts = useCallback(async () => {
    if (isNew) return;
    try {
      const next = {};
      let cursor;
      do {
        const page = await base44.entities.SectionComment.filter(
          { template_id: id },
          cursor ? { limit: 100, cursor } : { limit: 100 }
        );
        (page.items || []).forEach((c) => {
          next[c.section] = (next[c.section] || 0) + 1;
        });
        cursor = page.has_more ? page.next_cursor : null;
      } while (cursor);
      setCommentCounts(next);
    } catch {
      // counts are optional
    }
  }, [id, isNew]);

  useEffect(() => {
    refreshCommentCounts();
  }, [refreshCommentCounts]);

  const handleSave = async () => {
    if (!template.name.trim()) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }
    if (template.status === "deployed") {
      const { complete, missing } = computeSectionProgress(template);
      if (!complete) {
        toast({
          title: `Finish ${missing.map((s) => s.label).join(", ")} before marking as completed`,
          variant: "destructive",
        });
        return;
      }
    }
    setSaving(true);
    try {
      const payload = { ...template };
      if (isNew) {
        const created = await base44.entities.MasterTemplate.create(payload);
        await recordVersion({ template: created, previous: null, user, note: "Created template" });
        await logActivity({ action: "create", entity_id: created.id, entity_name: created.name, summary: `Created template "${created.name}"` });
        toast({ title: "Template created" });
        notifyTemplateCreated(created.name);
        setInitialStatus(template.status);
        navigate(`/templates/${created.id}`, { replace: true });
      } else {
        await base44.entities.MasterTemplate.update(id, payload);
        await recordVersion({ template: { ...payload, id }, previous: baseline, user });
        setBaseline(JSON.parse(JSON.stringify(payload)));
        await logActivity({ action: "update", entity_id: id, entity_name: template.name, summary: `Updated template "${template.name}"` });
        toast({ title: "Template saved" });
        if (template.status === "deployed" && initialStatus !== "deployed") {
          notifyTemplateApproved(template.name);
        }
        setInitialStatus(template.status);
      }
    } catch (err) {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await base44.entities.MasterTemplate.delete(id);
      await logActivity({ action: "delete", entity_id: id, entity_name: template.name, summary: `Deleted template "${template.name}"` });
      toast({ title: "Template deleted" });
      notifyTemplateDeleted(template.name);
      navigate("/dashboard");
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  const handleArchiveToggle = async () => {
    const next = !template.archived;
    setArchiving(true);
    try {
      await base44.entities.MasterTemplate.update(id, { archived: next });
      setTemplate((prev) => ({ ...prev, archived: next }));
      await logActivity({
        action: "update",
        entity_id: id,
        entity_name: template.name,
        summary: next
          ? `Archived template "${template.name}"`
          : `Restored template "${template.name}" from the archive`,
      });
      toast({ title: next ? "Template archived" : "Template restored" });
    } catch {
      toast({ title: "Failed to update archive state", variant: "destructive" });
    } finally {
      setArchiving(false);
    }
  };

  const updateField = (field, value) => {
    setTemplate((prev) => ({ ...prev, [field]: value }));
  };

  const updateTags = (raw) => {
    const tags = raw.split(",").map((t) => t.trim()).filter(Boolean);
    updateField("tags", tags);
  };

  if (loading || !template) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  const canReadInfrastructure =
    isNew || user?.role === "admin" || (template.created_by_id && template.created_by_id === user?.id);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to table
          </button>
          <div className="flex items-center gap-2">
            {!isNew && (
              <button
                onClick={() => setShowHistory(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                <History className="h-4 w-4" />
                History
              </button>
            )}
            {!isNew && (
              <button
                onClick={() => setShowExport(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                <Download className="h-4 w-4" />
                Export code
              </button>
            )}
            {!isNew && (
              <button
                onClick={handleArchiveToggle}
                disabled={archiving}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
              >
                {template.archived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                {template.archived ? "Restore" : "Archive"}
              </button>
            )}
            {!isNew && (
              <button
                onClick={() => setShowDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-medium text-destructive transition hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving..." : "Save Template"}
            </button>
          </div>
        </div>

        {template.archived && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <Archive className="h-4 w-4 shrink-0" />
            This template is archived and hidden from the active lists. Restore it to bring it back.
          </div>
        )}

        {/* Identity card */}
        <div className="mb-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Template Name
              </label>
              <input
                value={template.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Login + Signup + Profile"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Category
              </label>
              <input
                value={template.category || ""}
                onChange={(e) => updateField("category", e.target.value)}
                placeholder="e.g. Auth, Checkout"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Status
              </label>
              <div className="flex items-center gap-3">
                <select
                  value={template.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
                >
                  <option value="draft">Draft</option>
                  <option value="ready">Review</option>
                  <option value="deployed">Approved</option>
                </select>
                <StatusBadge status={template.status} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Tags (comma-separated)
              </label>
              <input
                value={(template.tags || []).join(", ")}
                onChange={(e) => updateTags(e.target.value)}
                placeholder="auth, web, mobile"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Due date
              </label>
              <input
                type="date"
                value={template.due_date || ""}
                onChange={(e) => updateField("due_date", e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
              <p className="mt-1 text-xs text-muted-foreground">Shown in the library calendar.</p>
            </div>
          </div>
        </div>

        <CompletenessPanel template={template} />

        {/* Section tabs */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <SectionTabs active={activeTab} onChange={setActiveTab} counts={commentCounts} />
          <div className="mt-5">
            {activeTab === "infrastructure" && !canReadInfrastructure ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
                <Lock className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Infrastructure details are restricted</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  This section can hold credentials, so only the template's creator and admins can see it.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    Edit the JSON below to define this section. Changes are saved when you click "Save Template".
                  </p>
                  {activeTab !== "business_analysis" && (
                    <DraftSectionButton
                      sectionKey={activeTab}
                      template={template}
                      onDrafted={(drafted) => updateField(activeTab, drafted)}
                    />
                  )}
                </div>
                <JsonEditor
                  value={template[activeTab] || {}}
                  onChange={(parsed) => updateField(activeTab, parsed)}
                  placeholder={JSON.stringify(emptySection[activeTab] || {}, null, 2)}
                />
              </>
            )}
          </div>
        </div>

        {!isNew && user?.role === "admin" && (
          <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
            <SectionComments
              templateId={id}
              section={activeTab}
              onChanged={refreshCommentCounts}
            />
          </div>
        )}
      </div>

      {/* Version history */}
      {!isNew && (
        <VersionHistoryPanel
          open={showHistory}
          onOpenChange={setShowHistory}
          templateId={id}
          onRestored={(snapshot) => {
            setTemplate((prev) => ({ ...prev, ...snapshot }));
            setBaseline(JSON.parse(JSON.stringify(snapshot)));
          }}
        />
      )}

      {/* Export dialog */}
      <ExportDialog open={showExport} onOpenChange={setShowExport} template={template} />

      {/* Delete dialog */}
      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete template?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{template.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
