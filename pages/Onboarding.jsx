import React from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Lightbulb,
  ArrowRight,
  Layers,
  Code2,
  Server,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

const steps = [
  { icon: Layers, title: "1. Define identity", desc: "Set a clear name, category (e.g. Auth, Checkout), status, and tags. This keeps templates searchable and sortable." },
  { icon: BookOpen, title: "2. Business analysis", desc: "Capture the problem statement, target users, core features, user stories, acceptance criteria, edge cases, and success metrics." },
  { icon: Code2, title: "3. Frontend & Backend", desc: "List screens and navigation for the frontend; define API endpoints, data models, auth strategy, and business rules for the backend." },
  { icon: Server, title: "4. Infrastructure", desc: "Specify environments, database, secrets, CI/CD commands, and logging/monitoring so deployment is reproducible." },
  { icon: ShieldCheck, title: "5. Testing", desc: "Define test levels (unit, integration, e2e), a test plan, concrete test cases, and quality gates." },
];

const tips = [
  "Write problem statements as one or two sentences about the user pain, not the solution.",
  "List users as personas with their primary goal — e.g. \"Admin: manage members\".",
  "Express each user story as \"As a <role>, I want <goal> so that <benefit>\".",
  "Make acceptance criteria testable: avoid words like \"fast\" or \"nice\" — use measurable thresholds.",
  "Capture edge cases early: empty states, permission errors, offline, and concurrent edits.",
  "Tie success metrics to the problem statement so you can prove the template delivered value.",
];

export default function Onboarding() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Quick Start Guide</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          How to structure a new full-stack template and write effective business analysis entries.
        </p>

        <div className="mt-6 rounded-2xl border border-border bg-card p-5">
          <div className="space-y-5">
            {steps.map((s) => (
              <div key={s.title} className="flex gap-3">
                <div className="mt-0.5 inline-flex shrink-0 rounded-xl bg-primary/10 p-2">
                  <s.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Lightbulb className="h-5 w-5 text-amber-500" /> Tips for business analysis
          </h2>
          <ul className="mt-3 space-y-2">
            {tips.map((t) => (
              <li key={t} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/create-template"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Create a template <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/template-validator"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted"
          >
            Validate JSON
          </Link>
        </div>
      </div>
    </div>
  );
}
