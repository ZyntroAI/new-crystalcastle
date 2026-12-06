import React from "react";
import { FileText } from "lucide-react";
import OverviewSection from "@/components/apiSpec/OverviewSection";
import ContractSection from "@/components/apiSpec/ContractSection";
import GovernanceSection from "@/components/apiSpec/GovernanceSection";

export default function ApiSpec() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">API Design Spec</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              The blueprint every endpoint follows: conventions, status codes, request and response
              contracts, data models, security, and the pre-flight checklist.
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-5">
          <OverviewSection />
          <ContractSection />
          <GovernanceSection />
        </div>
      </div>
    </div>
  );
}
