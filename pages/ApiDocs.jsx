import React from "react";
import { KeyRound, RefreshCw, ShieldCheck, Code2 } from "lucide-react";

function CodeBlock({ children }) {
  return (
    <pre className="mt-3 overflow-x-auto rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-foreground">
      <code className="font-mono">{children}</code>
    </pre>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="h-5 w-5 text-primary" /> {title}
      </h2>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </section>
  );
}

export default function ApiDocs() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight">API Documentation</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          How the generated TypeScript client is structured, with focus on JWT token handling and refresh logic.
        </p>

        <Section icon={Code2} title="Generated client structure">
          <p>
            Exporting a template produces a typed API client. Each backend endpoint becomes a typed method,
            and data models become TypeScript interfaces. DTOs separate request and response shapes.
          </p>
          <CodeBlock>{`export class ApiClient {
  constructor(private opts: {
    baseUrl: string;
    getAccessToken: () => string | null;
    onUnauthorized?: () => void;
  }) {}

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    // injects Authorization, parses JSON, throws on non-2xx
  }

  // one method per endpoint
  getUsers(): Promise<User[]> { return this.request("/users", { method: "GET" }); }
}`}</CodeBlock>
        </Section>

        <Section icon={KeyRound} title="JWT bearer token handling">
          <p>
            Every request injects a Bearer token via the{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">getAccessToken</code> callback you provide
            at construction. The client never stores the token itself — your auth layer owns storage and expiry.
          </p>
          <CodeBlock>{`private async request<T>(path: string, init: RequestInit): Promise<T> {
  const token = this.opts.getAccessToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", \`Bearer \${token}\`);
  const res = await fetch(\`\${this.opts.baseUrl}\${path}\`, { ...init, headers });
  if (res.status === 401) {
    this.opts.onUnauthorized?.();
    throw new Error("Unauthorized");
  }
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}`}</CodeBlock>
        </Section>

        <Section icon={RefreshCw} title="Token refresh logic">
          <p>
            On a 401, the client calls{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">onUnauthorized</code> so your app can
            refresh the access token and retry. A wrapper keeps the refresh single-flight so concurrent
            failed requests wait on one refresh instead of firing many.
          </p>
          <CodeBlock>{`let refreshing: Promise<string> | null = null;

async function refreshOnce(): Promise<string> {
  if (refreshing) return refreshing;
  refreshing = doRefresh().finally(() => (refreshing = null));
  return refreshing;
}

// on 401:
const token = await refreshOnce();
opts.getAccessToken = () => token; // update the callback
return request(path, init); // retry the original call`}</CodeBlock>
        </Section>

        <Section icon={ShieldCheck} title="Security notes">
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Store access tokens in memory, not localStorage, to limit XSS exposure.</li>
            <li>Use httpOnly cookies or a secure refresh endpoint for the refresh token.</li>
            <li>Always retry at most once to avoid infinite loops on a permanently invalid token.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}
