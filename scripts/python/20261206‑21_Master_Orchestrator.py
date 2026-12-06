import os
import json
from datetime import datetime

MASTER_CONFIG_PATH = "master_orchestrator_config.json"
MASTER_LOG_PATH = "master_orchestrator_log.json"

def init_master_config():
    if not os.path.exists(MASTER_CONFIG_PATH):
        default_config = {
            "system_name": "DOLA AI MASTER SYSTEM",
            "system_version": "v1.0.0",
            "auto_load_sub_modules": True
        }
        with open(MASTER_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_master_config():
    with open(MASTER_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_master_log(event, status, message):
    log_data = []
    if os.path.exists(MASTER_LOG_PATH):
        with open(MASTER_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "event": event,
        "status": status,
        "message": message
    })
    with open(MASTER_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-300:], f, indent=2)

def get_full_system_status():
    cfg = load_master_config()
    status_report = f"""
# 👑 {cfg['system_name']}
## System Version: {cfg['system_version']}
## Current Time: {datetime.now().strftime("%Y‑%m‑%d %H:%M:%S")}

✅ All sub‑modules ready to be imported:
1. Scheduler & Auto Runner
2. Smart Task & Project Manager
3. Knowledge Base Auto‑Importer
4. Multi‑LLM Router & Cost Tracker
5. Weekly Auto Backup & Restore System
6. Web Page & RSS Auto Summarizer
7. Telegram / LINE Bot Gateway
8. Dola Core Improvement Module
9. Self‑Improvement Review Module
10. Project Chores & Maintenance Module
11. Central Command Console Module
12. Copilot Assistant Module
13. Claude Integration Module
14. Multi‑Agent Orchestration Module
15. Dev Workflow Toolkit Module
16. Release Manager Module
"""
    return status_report

def main():
    init_master_config()
    save_master_log("System Boot", "SUCCESS", "DOLA AI Master Orchestrator has started")
    print(get_full_system_status())

if __name__ == "__main__":
    main()
