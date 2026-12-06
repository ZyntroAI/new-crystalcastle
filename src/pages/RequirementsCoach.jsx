import React from "react";
import { Sparkles } from "lucide-react";
import AgentChat from "@/components/agents/AgentChat";
import AiGate from "@/components/ai/AiGate";

export default function RequirementsCoach() {
  return (
    <AiGate>
      <AgentChat
        agentName="business_requirements_coach"
        title="Requirements Coach"
        subtitle="Draft requirements and document every section"
        icon={Sparkles}
        placeholder="Describe your project idea..."
        emptyTitle="Describe your project idea"
        emptyText="The coach guides you through problem statement, users, features, stories, criteria, edge cases, and metrics — then documents frontend, backend, infrastructure, and testing."
        draftPrompt="I want to draft requirements for a new project. Here's the idea: "
      />
    </AiGate>
  );
}
