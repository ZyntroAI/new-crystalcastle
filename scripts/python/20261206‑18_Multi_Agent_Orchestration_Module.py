import os
import json
from datetime import datetime

AGENT_ORCHESTRATOR_CONFIG_PATH = "agent_orchestrator_config.json"
AGENT_ORCHESTRATOR_LOG_PATH = "agent_orchestrator_log.json"

def init_agent_orchestrator():
    if not os.path.exists(AGENT_ORCHESTRATOR_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "agent_list": [
                {"agent_id": "planner_agent", "role": "Project Planner Agent", "description": "Break big goals into actionable tasks"},
                {"agent_id": "research_agent", "role": "Research Agent", "description": "Gather information and summarize findings"},
                {"agent_id": "coder_agent", "role": "Coder Agent", "description": "Draft and review source code"},
                {"agent_id": "reviewer_agent", "role": "Quality Review Agent", "description": "Check final output for quality and errors"}
            ]
        }
        with open(AGENT_ORCHESTRATOR_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_agent_orchestrator_config():
    with open(AGENT_ORCHESTRATOR_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_orchestrator_log(agent_id, task, result):
    log_data = []
    if os.path.exists(AGENT_ORCHESTRATOR_LOG_PATH):
        with open(AGENT_ORCHESTRATOR_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "agent_id": agent_id,
        "task": task,
        "result": result
    })
    with open(AGENT_ORCHESTRATOR_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def build_agent_prompt(agent_role, agent_description, main_goal, previous_work):
    prompt = f"""
# 🤖 AGENT ROLE: {agent_role}
## Agent Description
{agent_description}

## Main Project Goal
{main_goal}

## Work Completed By Previous Agents
{previous_work}

## Your Assignment
Produce your best work to move this project forward!
"""
    return prompt

def run_multi_agent_workflow(main_goal):
    cfg = load_agent_orchestrator_config()
    if not cfg["enabled"]:
        return "⚠️ Multi‑Agent Orchestration Module is disabled"
    accumulated_work = ""
    final_output = f"# 🤝 MULTI‑AGENT WORKFLOW\nMain Goal: {main_goal}\n\n"
    for agent in cfg["agent_list"]:
        agent_prompt = build_agent_prompt(agent["role"], agent["description"], main_goal, accumulated_work)
        # Send agent_prompt to your Multi‑LLM Router / Claude Integration Module
        agent_result = f"[{agent['agent_id']}] finished their work for goal: {main_goal}"
        accumulated_work += f"\n## Result from {agent['agent_id']}\n{agent_result}"
        save_orchestrator_log(agent["agent_id"], main_goal, agent_result)
    final_output += accumulated_work
    return final_output

def main():
    init_agent_orchestrator()
    print("✅ Multi‑Agent Orchestration Module Ready!")
    print(run_multi_agent_workflow("Build new feature for my AI agent system"))

if __name__ == "__main__":
    main()
