import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Table2, Columns3 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import BulkActionBar from "@/components/templates/BulkActionBar";
import KanbanBoard, { STATUS_COLUMNS } from "@/components/templates/KanbanBoard";
import { logActivity } from "@/lib/activityLog";
import { computeSectionProgress } from "@/lib/templateCompleteness";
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
import TemplateTable from "@/components/templates/TemplateTable";
import RecentTemplates from "@/components/templates/RecentTemplates";
import { statusLabel } from "@/lib/templateStatus";
import { notifyTemplateApproved, notifyTemplateDeleted, notifyTemplateCreated } from "@/lib/slackNotify";

export default function Home() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toDelete, setToDelete] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("table");
  const { toast } = useToast();
  const navigate = useNavigate();

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      if (filtered.length > 0 && filtered.every((t) => prev.has(t.id))) {
        return new Set();
      }
      return new Set(filtered.map((t) => t.id));
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleMoveStatus = async (template, newStatus) => {
    if (newStatus === "deployed") {
      const { complete, missing } = computeSectionProgress(template);
      if (!complete) {
        toast({
          title: `Finish ${missing.map((s) => s.label).join(", ")} before marking completed`,
          variant: "destructive",
        });
        return;
      }
    }
    const label = STATUS_COLUMNS.find((c) => c.id === newStatus)?.label;
    try {
      await base44.entities.MasterTemplate.update(template.id, { status: newStatus });
      setTemplates((prev) => prev.map((t) => (t.id === template.id ? { ...t, status: newStatus } : t)));
      await logActivity({
        action: "update",
        entity_id: template.id,
        entity_name: template.name,
        summary: `Moved "${template.name}" to ${label} (${newStatus})`,
      });
      toast({ title: `Moved "${template.name}" to ${label}` });
      if (newStatus === "deployed") notifyTemplateApproved(template.name);
    } catch {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const handleBulkSetStatus = async (status) => {
    if (selectedIds.size === 0) return;
    if (status === "deployed") {
      const incomplete = templates.filter(
        (t) => selectedIds.has(t.id) && !computeSectionProgress(t).complete
      );
      if (incomplete.length > 0) {
        toast({
          title: `${incomplete.length} template(s) still have empty sections`,
          variant: "destructive",
        });
        return;
      }
    }
    setBusy(true);
    try {
      await base44.entities.MasterTemplate.updateMany(
        { id: { $in: [...selectedIds] } },
        { $set: { status } }
      );
      setTemplates((prev) =>
        prev.map((t) => (selectedIds.has(t.id) ? { ...t, status } : t))
      );
      await logActivity({ action: "bulk_update", summary: `Bulk updated ${selectedIds.size} template(s) to ${status}` });
      toast({ title: `Updated ${selectedIds.size} template(s) to ${status}` });
      if (status === "deployed") {
        notifyTemplateApproved(templates.filter((t) => selectedIds.has(t.id)).map((t) => t.name));
      }
      clearSelection();
    } catch {
      toast({ title: "Failed to update status", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    setBusy(true);
    try {
      const deletedNames = templates.filter((t) => selectedIds.has(t.id)).map((t) => t.name);
      await base44.entities.MasterTemplate.deleteMany({ id: { $in: [...selectedIds] } });
      setTemplates((prev) => prev.filter((t) => !selectedIds.has(t.id)));
      await logActivity({ action: "bulk_delete", summary: `Bulk deleted ${selectedIds.size} template(s)` });
      toast({ title: `Deleted ${selectedIds.size} template(s)` });
      notifyTemplateDeleted(deletedNames);
      clearSelection();
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    } finally {
      setBusy(false);
      setBulkDeleteOpen(false);
    }
  };

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await base44.entities.MasterTemplate.list("-updated_date", 200);
      setTemplates(data);
    } catch (err) {
      toast({ title: "Failed to load templates", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleDuplicate = async (t) => {
    setBusy(true);
    try {
      const { id, created_date, updated_date, created_by_id, ...rest } = t;
      const created = await base44.entities.MasterTemplate.create({
        ...rest,
        name: `${t.name} (copy)`,
        status: "draft",
      });
      setTemplates((prev) => [created, ...prev]);
      await logActivity({
        action: "create",
        entity_id: created.id,
        entity_name: created.name,
        summary: `Cloned template from "${t.name}"`,
      });
      toast({ title: "Template duplicated" });
      notifyTemplateCreated(created.name);
      navigate(`/templates/${created.id}`);
    } catch {
      toast({ title: "Failed to duplicate", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await base44.entities.MasterTemplate.delete(toDelete.id);
      setTemplates((prev) => prev.filter((t) => t.id !== toDelete.id));
      await logActivity({ action: "delete", entity_id: toDelete.id, entity_name: toDelete.name, summary: `Deleted template "${toDelete.name}"` });
      toast({ title: "Template deleted" });
      notifyTemplateDeleted(toDelete.name);
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    } finally {
      setToDelete(null);
    }
  };

  const filtered = templates.filter((t) => {
    const matchesSearch =
      !search ||
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.category?.toLowerCase().includes(search.toLowerCase()) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    return !t.archived && matchesSearch && matchesStatus;
  });

  const boardFiltered = templates.filter((t) => {
    const matchesSearch =
      !search ||
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.category?.toLowerCase().includes(search.toLowerCase()) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(search.toLowerCase()));
    return !t.archived && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Master Template Table</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Full-stack development templates — Business Analysis, Frontend, Backend, Infrastructure & Testing in one place.
            </p>
          </div>
          <button
            onClick={() => navigate("/create-template")}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            New Template
          </button>
        </div>

        {/* Recently viewed */}
        <RecentTemplates />

        {/* Controls */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, category, or tag..."
              className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>
          {view === "table" && (
            <div className="flex gap-1 rounded-xl border border-border bg-card p-1 shadow-sm">
              {["all", "draft", "ready", "deployed"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-medium capitalize transition ${
                    statusFilter === s
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s === "all" ? "All" : statusLabel(s)}
                </button>
              ))}
            </div>
          )}
          <div className="flex rounded-xl border border-border bg-card p-1 shadow-sm">
            <button
              onClick={() => setView("table")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                view === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Table2 className="h-4 w-4" />
              Table
            </button>
            <button
              onClick={() => setView("board")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                view === "board" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Columns3 className="h-4 w-4" />
              Board
            </button>
          </div>
        </div>

        {/* Bulk actions */}
        {view === "table" && (
          <BulkActionBar
            count={selectedIds.size}
            onClear={clearSelection}
            onDelete={() => setBulkDeleteOpen(true)}
            onSetStatus={handleBulkSetStatus}
            busy={busy}
          />
        )}

        {/* Table or Board */}
        {view === "board" ? (
          <KanbanBoard templates={boardFiltered} onStatusChange={handleMoveStatus} />
        ) : (
          <TemplateTable
            templates={filtered}
            onDelete={setToDelete}
            onDuplicate={handleDuplicate}
            loading={loading}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleSelectAll={toggleSelectAll}
            allSelected={filtered.length > 0 && filtered.every((t) => selectedIds.has(t.id))}
          />
        )}

        {/* Delete confirmation */}
        <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete template?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete "{toDelete?.name}". This action cannot be undone.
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

        {/* Bulk delete confirmation */}
        <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {selectedIds.size} template(s)?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the selected templates. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleBulkDelete}
                disabled={busy}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {busy ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
