import React, { useState } from "react";
import { useTemplates } from "@/hooks/useTemplates";
import { useToast } from "@/components/ui/use-toast";
import { Search, Download, FileJson, FileText, FileSpreadsheet } from "lucide-react";
import { Spinner, Empty } from "@/components/PageBits";
import { templatesToMarkdown } from "@/lib/markdownExport";
import { downloadFile, slugify } from "@/lib/exportTemplate";
import { backupToDrive } from "@/lib/driveBackup";
import { useAuth } from "@/lib/AuthContext";

export default function TemplateExporter() {
  const { templates, loading } = useTemplates();
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState("");
  const [format, setFormat] = useState("json");
  const { toast } = useToast();
  const { user } = useAuth();

  const filtered = templates.filter(
    (t) => !search || t.name?.toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (id) =>
    setSelected((p) => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const toggleAll = () =>
    setSelected((p) =>
      filtered.length && filtered.every((t) => p.has(t.id))
        ? new Set()
        : new Set(filtered.map((t) => t.id))
    );

  const stripBuiltins = (t) => {
    const { id, created_date, updated_date, created_by_id, ...rest } = t;
    return rest;
  };

  const exportFiles = async () => {
    const chosen = templates.filter((t) => selected.has(t.id));
    if (!chosen.length) return;

    let file;
    if (format === "json") {
      file = {
        name: `${slugify("templates-export")}.json`,
        content: JSON.stringify(chosen.map(stripBuiltins), null, 2),
        mimeType: "application/json",
      };
    } else if (format === "markdown") {
      file = {
        name: `${slugify("templates-export")}.md`,
        content: templatesToMarkdown(chosen),
        mimeType: "text/markdown",
      };
    } else {
      const headers = ["name", "category", "status", "tags", "updated_date"];
      const rows = chosen.map((t) => [t.name || "", t.category || "", t.status || "", (t.tags || []).join(";"), t.updated_date || ""]);
      const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
      file = { name: `${slugify("templates-export")}.csv`, content: csv, mimeType: "text/csv" };
    }

    downloadFile(file.name, file.content, file.mimeType);
    toast({ title: `Exported ${chosen.length} template(s)` });

    if (user?.role !== "admin") return;
    try {
      const res = await backupToDrive(file);
      toast({
        title: "Saved to Google Drive",
        description: `${res.count} file in ${res.folderName}`,
      });
    } catch {
      toast({
        title: "Drive backup failed",
        description: "Your download still completed.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Template Exporter</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Select templates and export their complete data structures.
      </p>

      {/* Google Sheets notice */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 dark:bg-amber-950/30">
        <FileSpreadsheet className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
        <div className="text-sm">
          <p className="font-medium text-amber-800 dark:text-amber-300">Export directly to Google Sheets</p>
          <p className="text-amber-700 dark:text-amber-400/80">
            Connecting a Google Sheets account requires a Builder+ plan. Use the CSV option below to import into Sheets in the meantime.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>
        <div className="flex gap-1 rounded-xl border border-border bg-card p-1">
          {[
            { k: "json", l: "JSON", I: FileJson },
            { k: "markdown", l: "Markdown", I: FileText },
            { k: "csv", l: "CSV", I: FileSpreadsheet },
          ].map(({ k, l, I }) => (
            <button
              key={k}
              onClick={() => setFormat(k)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                format === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <I className="h-4 w-4" /> {l}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Empty text="No templates found" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-5 py-3">
            <input
              type="checkbox"
              checked={filtered.length > 0 && filtered.every((t) => selected.has(t.id))}
              onChange={toggleAll}
              className="h-4 w-4 rounded"
            />
            <span className="text-sm font-medium">
              {filtered.filter((t) => selected.has(t.id)).length} selected
            </span>
            <button
              onClick={exportFiles}
              disabled={!selected.size}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Export
            </button>
          </div>
          <ul className="max-h-[60vh] divide-y divide-border overflow-auto">
            {filtered.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30">
                <input
                  type="checkbox"
                  checked={selected.has(t.id)}
                  onChange={() => toggle(t.id)}
                  className="h-4 w-4 rounded"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.category || "—"} · {t.status}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
