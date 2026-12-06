import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTemplates } from "@/hooks/useTemplates";
import { base44 } from "@/api/base44Client";
import { Search, LayoutGrid, Columns3, CalendarDays } from "lucide-react";
import { Spinner, Empty } from "@/components/PageBits";
import StatusBadge from "@/components/templates/StatusBadge";
import KanbanBoard, { STATUS_COLUMNS } from "@/components/templates/KanbanBoard";
import TemplateCalendar from "@/components/templates/TemplateCalendar";
import CompletenessMeter from "@/components/templates/CompletenessMeter";
import { computeSectionProgress } from "@/lib/templateCompleteness";
import SheetsSyncCard from "@/components/templates/SheetsSyncCard";
import BulkActionBar from "@/components/templates/BulkActionBar";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/lib/AuthContext";
import { logActivity } from "@/lib/activityLog";
import { statusLabel } from "@/lib/templateStatus";
import { notifyTemplateApproved, notifyTemplateDeleted } from "@/lib/slackNotify";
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

export default function TemplateLibrary() {
  const { user } = useAuth();
  const { templates, loading, reload } = useTemplates();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [view, setView] = useState("grid");
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const categories = ["all", ...Array.from(new Set(templates.map((t) => t.category).filter(Boolean)))];

  const filtered = templates.filter((t) => {
    const ms =
      !search ||
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(search.toLowerCase()));
    const mst = status === "all" || t.status === status;
    const mc = category === "all" || t.category === category;
    return !t.archived && ms && mst && mc;
  });

  const boardFiltered = templates.filter((t) => {
    const ms =
      !search ||
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(search.toLowerCase()));
    return !t.archived && ms && (category === "all" || t.category === category);
  });

  const handleStatusChange = async (template, newStatus) => {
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
    try {
      await base44.entities.MasterTemplate.update(template.id, { status: newStatus });
      const label = STATUS_COLUMNS.find((c) => c.id === newStatus)?.label;
      toast({ title: `Moved "${template.name}" to ${label}` });
      if (newStatus === "deployed") notifyTemplateApproved(template.name);
      reload();
    } catch {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected = filtered.length > 0 && filtered.every((t) => selectedIds.has(t.id));

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(filtered.map((t) => t.id)));
  };

  const handleBulkSetStatus = async (newStatus) => {
    if (selectedIds.size === 0) return;
    if (newStatus === "deployed") {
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
      const approvedNames = templates.filter((t) => selectedIds.has(t.id)).map((t) => t.name);
      await base44.entities.MasterTemplate.updateMany(
        { id: { $in: [...selectedIds] } },
        { $set: { status: newStatus } }
      );
      await logActivity({
        action: "bulk_update",
        summary: `Bulk updated ${selectedIds.size} template(s) to ${statusLabel(newStatus)}`,
      });
      toast({ title: `Updated ${selectedIds.size} template(s) to ${statusLabel(newStatus)}` });
      if (newStatus === "deployed") notifyTemplateApproved(approvedNames);
      setSelectedIds(new Set());
      reload();
    } catch {
      toast({ title: "Failed to update status", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleBulkArchive = async () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setBusy(true);
    try {
      await base44.entities.MasterTemplate.updateMany(
        { id: { $in: [...selectedIds] } },
        { $set: { archived: true } }
      );
      await logActivity({
        action: "bulk_update",
        summary: `Archived ${count} template(s)`,
      });
      toast({ title: `Archived ${count} template${count === 1 ? "" : "s"}` });
      setSelectedIds(new Set());
      reload();
    } catch {
      toast({ title: "Failed to archive templates", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    setBusy(true);
    try {
      const deletedNames = templates.filter((t) => selectedIds.has(t.id)).map((t) => t.name);
      await base44.entities.MasterTemplate.deleteMany({ id: { $in: [...selectedIds] } });
      await logActivity({
        action: "bulk_delete",
        summary: `Bulk deleted ${selectedIds.size} template(s)`,
      });
      toast({ title: `Deleted ${selectedIds.size} template(s)` });
      notifyTemplateDeleted(deletedNames);
      setSelectedIds(new Set());
      reload();
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    } finally {
      setBusy(false);
      setBulkDeleteOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Template Library</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Browse, filter, and search the entire repository of master templates.
      </p>

      {user?.role === "admin" && <SheetsSyncCard />}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or tag..."
            className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>
        {view === "grid" && (
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="ready">Review</option>
            <option value="deployed">Approved</option>
          </select>
        )}
        <div className="flex rounded-xl border border-border bg-card p-1 shadow-sm">
          <button
            onClick={() => setView("grid")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            Grid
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
          <button
            onClick={() => setView("calendar")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              view === "calendar" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Calendar
          </button>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
        >
          <option value="all">All categories</option>
          {categories.filter((c) => c !== "all").map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {view === "grid" && (
        <BulkActionBar
          count={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          onSetStatus={handleBulkSetStatus}
          onDelete={() => setBulkDeleteOpen(true)}
          onArchive={handleBulkArchive}
          busy={busy}
        />
      )}

      {loading ? (
        <Spinner />
      ) : view === "board" ? (
        <KanbanBoard templates={boardFiltered} onStatusChange={handleStatusChange} />
      ) : view === "calendar" ? (
        <TemplateCalendar templates={boardFiltered} />
      ) : filtered.length === 0 ? (
        <Empty text="No templates found" />
      ) : (
        <>
          <div className="mb-3 flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                className="h-4 w-4 rounded"
              />
              Select all ({filtered.length})
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
              <div
                key={t.id}
                className={`rounded-2xl border bg-card p-5 shadow-sm transition ${
                  selectedIds.has(t.id)
                    ? "border-primary/60 ring-1 ring-primary/30"
                    : "border-border hover:border-primary/40 hover:shadow-md"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(t.id)}
                    onChange={() => toggleSelect(t.id)}
                    aria-label={`Select ${t.name}`}
                    className="mt-1 h-4 w-4 flex-shrink-0 rounded"
                  />
                  <Link to={`/templates/${t.id}`} className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold leading-tight">{t.name}</h3>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{t.category || "Uncategorized"}</p>
                    {t.tags && t.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {t.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-4">
                      <CompletenessMeter template={t} showMissing />
                    </div>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} template{selectedIds.size === 1 ? "" : "s"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the selected templates. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
