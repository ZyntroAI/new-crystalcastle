import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Code2,
  Boxes,
  Layers,
  Server,
  ShieldCheck,
  Download,
  Copy,
} from "lucide-react";

const features = [
  { icon: Layers, title: "Business Analysis", desc: "Capture problem statements, users, stories, and acceptance criteria." },
  { icon: Code2, title: "Frontend & Backend", desc: "Define screens, API contracts, data models, and auth." },
  { icon: Server, title: "Infrastructure", desc: "Environments, CI/CD, secrets, and deployment readiness." },
  { icon: BarChart3, title: "Analytics", desc: "Visualize templates by category and status at a glance." },
  { icon: Download, title: "Export", desc: "Generate JSON, Markdown, or CSV from any template." },
  { icon: Copy, title: "Quick Clones", desc: "Duplicate any template as a starting point." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-16 text-center sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <Boxes className="h-3.5 w-3.5" /> FullStack Blueprint
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
            Plan, document & ship full-stack projects
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
            A central registry for your master templates — business analysis, frontend, backend, infrastructure, and testing — with code export, analytics, and one-click cloning.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/dashboard"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 sm:w-auto"
            >
              Go to Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/templates"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-semibold hover:bg-muted sm:w-auto"
            >
              Browse Library
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-5xl px-6 py-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/40"
            >
              <div className="mb-3 inline-flex rounded-xl bg-primary/10 p-2.5">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-3xl px-6 py-14 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-4 text-2xl font-bold tracking-tight">Ready to blueprint your next project?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Create a master template from scratch or duplicate an existing one.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/create-template"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto"
            >
              New Template
            </Link>
            <Link
              to="/clones"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-semibold hover:bg-muted sm:w-auto"
            >
              Quick Clones
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
