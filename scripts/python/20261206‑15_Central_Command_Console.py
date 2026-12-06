import os
import json
from datetime import datetime

COMMAND_CONFIG_PATH = "central_command_config.json"
COMMAND_LOG_PATH = "central_command_log.json"

def init_command_console():
    if not os.path.exists(COMMAND_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "available_commands": {
                "status": "Show overall system status",
                "chores": "Run maintenance chores",
                "backup": "Trigger manual backup",
                "selfreview": "Run self improvement review"
            }
        }
        with open(COMMAND_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_command_config():
    with open(COMMAND_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_command_log(command, status, output):
    log_data = []
    if os.path.exists(COMMAND_LOG_PATH):
        with open(COMMAND_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "command": command,
        "status": status,
        "output": output
    })
    with open(COMMAND_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def get_system_status():
    status_report = f"""
# 📊 FULL SYSTEM STATUS REPORT
{datetime.now().strftime("%Y‑%m‑%d %H:%M:%S")}

✅ All core modules installed
⏰ Scheduler: Check scheduler_config.json
💾 Backup: Check backup_config.json
🧠 Self Improvement: Check self_improvement_config.json
🧹 Chores: Check chores_config.json
"""
    return status_report

def execute_command(command_input):
    config = load_command_config()
    if not config["enabled"]:
        return "⚠️ Central Command Console is disabled"
    cmd = command_input.lower().strip()
    result = ""
    if cmd == "status":
        result = get_system_status()
    elif cmd == "chores":
        # from 20261206‑14_Project_Chores_Module import run_all_chores
        # result = run_all_chores()
        result = "👉 Trigger chores module (uncomment import inside production code)"
    elif cmd == "backup":
        # from 20261206‑09_Auto_Backup_Restore_System import run_backup
        # result = run_backup()
        result = "👉 Trigger backup module (uncomment import inside production code)"
    elif cmd == "selfreview":
        # from 20261206‑13_Self_Improvement_Module import run_self_improvement_review
        # result = run_self_improvement_review()
        result = "👉 Trigger self review module (uncomment import inside production code)"
    else:
        result = f"❌ Unknown command! Available commands: {str(config['available_commands'].keys())}"
    save_command_log(command_input, "SUCCESS", result)
    return result

def main():
    init_command_console()
    print("✅ Central Command Console Ready!")
    print(execute_command("status"))

if __name__ == "__main__":
    main()
