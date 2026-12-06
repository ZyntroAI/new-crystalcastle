import React from "react";
import { FileDown } from "lucide-react";
import AgentChat from "@/components/agents/AgentChat";
import AiGate from "@/components/ai/AiGate";

export default function ExportAssistant() {
  return (
    <AiGate>
      <AgentChat
        agentName="code_export_assistant"
        title="Export Assistant"
        subtitle="Turn templates into code and back them up"
        icon={FileDown}
        placeholder="Which template should I export?"
        emptyTitle="Ask for an export"
        emptyText="The assistant reads a template's backend definition, generates TypeScript interfaces, DTOs and an API client, and can save the result to your Google Drive backups folder."
        draftPrompt="Export a template as code. Start by listing my templates."
      />
    </AiGate>
  );
}
