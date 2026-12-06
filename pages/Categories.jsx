import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { Spinner, Empty } from "@/components/PageBits";

const COLORS = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#8b5cf6", "#ef4444", "#14b8a6"];

export default function Categories() {
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", description: "", color: COLORS[0] });
  const [editingId, setEditingId] = useState(null);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      setCats(await base44.entities.Category.list("-created_date", 200));
    } catch {
      toast({ title: "Failed to load categories", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      if (editingId) {
        await base44.entities.Category.update(editingId, form);
        toast({ title: "Category updated" });
      } else {
        await base44.entities.Category.create(form);
        toast({ title: "Category created" });
      }
      setForm({ name: "", description: "", color: COLORS[0] });
      setEditingId(null);
      load();
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  };

  const edit = (c) => {
    setForm({ name: c.name, description: c.description || "", color: c.color || COLORS[0] });
    setEditingId(c.id);
  };

  const remove = async (c) => {
    try {
      await base44.entities.Category.delete(c.id);
      toast({ title: "Category deleted" });
      load();
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Category Manager</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        Define and edit the categories used to sort your templates.
      </p>

      <form onSubmit={submit} className="mb-8 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Category name"
            className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description (optional)"
            className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setForm({ ...form, color: c })}
              className={`h-7 w-7 rounded-full border-2 ${form.color === c ? "border-foreground" : "border-transparent"}`}
              style={{ background: c }}
            />
          ))}
          <div className="ml-auto flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm({ name: "", description: "", color: COLORS[0] });
                }}
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" /> Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" /> {editingId ? "Update" : "Add"} Category
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <Spinner />
      ) : cats.length === 0 ? (
        <Empty text="No categories yet" subtitle="Create one to start sorting your templates." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {cats.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <span className="h-4 w-4 flex-shrink-0 rounded-full" style={{ background: c.color }} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.name}</p>
                {c.description && <p className="truncate text-xs text-muted-foreground">{c.description}</p>}
              </div>
              <button onClick={() => edit(c)} className="rounded-lg p-2 hover:bg-muted">
                <Pencil className="h-4 w-4" />
              </button>
              <button onClick={() => remove(c)} className="rounded-lg p-2 hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
