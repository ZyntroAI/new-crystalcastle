import React, { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ClipboardPaste,
  Sparkles,
} from "lucide-react";
import { emptySection, sectionKeys, sectionLabels } from "@/lib/templateSections";

const sample = JSON.stringify(
  { name: "Login + Signup + Profile", category: "Auth", status: "draft", tags: ["auth", "web"], ...JSON.parse(JSON.stringify(emptySection)) },
  null,
  2
);

export default function TemplateValidator() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);

  const validate = () => {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      setResult({ status: "syntax", message: e.message });
      return;
    }

    const errors = [];
    const warnings = [];

    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      setResult({ status: "error", errors: ["Top-level JSON must be an object."], warnings });
      return;
    }
    if (!parsed.name || typeof parsed.name !== "string" || !parsed.name.trim()) {
      errors.push('Missing required field: "name" (non-empty string).');
    }
    if (parsed.status && !["draft", "ready", "deployed"].includes(parsed.status)) {
      errors.push('"status" must be one of: draft, ready, deployed.');
    }
    if (parsed.tags && !Array.isArray(parsed.tags)) {
      errors.push('"tags" must be an array of strings.');
    }
    sectionKeys.forEach((k) => {
      if (!(k in parsed)) {
        warnings.push(`Recommended section missing: "${sectionLabels[k]}" (${k}).`);
      } else if (typeof parsed[k] !== "object" || Array.isArray(parsed[k]) || parsed[k] === null) {
        errors.push(`Section "${k}" must be an object.`);
      }
    });

    setResult(errors.length ? { status: "error", errors, warnings } : { status: "ok", warnings });
  };

  const paste = async () => {
    const t = await navigator.clipboard.readText().catch(() => "");
    setText(t);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Template Validator</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Paste your template JSON to check for syntax errors and missing required fields before saving.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => setText(sample)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-sm font-medium hover:bg-muted"
          >
            <Sparkles className="h-4 w-4" /> Load sample
          </button>
          <button
            onClick={() => { setText(""); setResult(null); }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-sm font-medium hover:bg-muted"
          >
            <XCircle className="h-4 w-4" /> Clear
          </button>
          <button
            onClick={paste}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-sm font-medium hover:bg-muted"
          >
            <ClipboardPaste className="h-4 w-4" /> Paste
          </button>
          <button
            onClick={validate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <CheckCircle2 className="h-4 w-4" /> Validate
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='{ "name": "...", "business_analysis": { ... } }'
          spellCheck={false}
          className="mt-4 h-72 w-full rounded-xl border border-border bg-card p-4 font-mono text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
        />

        {result && (
          <div className="mt-4">
            {result.status === "syntax" && (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <div>
                  <p className="font-semibold text-destructive">Invalid JSON</p>
                  <p className="text-muted-foreground">{result.message}</p>
                </div>
              </div>
            )}
            {result.status === "error" && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
                <p className="flex items-center gap-2 font-semibold text-destructive">
                  <AlertTriangle className="h-4 w-4" /> {result.errors.length} error(s) found
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-foreground">
                  {result.errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
                {result.warnings.length > 0 && <Warnings list={result.warnings} />}
              </div>
            )}
            {result.status === "ok" && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
                <p className="flex items-center gap-2 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Template looks good!
                </p>
                {result.warnings.length > 0 && <Warnings list={result.warnings} />}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Warnings({ list }) {
  return (
    <div className="mt-3 border-t border-amber-200 pt-2">
      <p className="text-xs font-semibold text-amber-700">Recommendations</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        {list.map((w, i) => <li key={i}>{w}</li>)}
      </ul>
    </div>
  );
}
