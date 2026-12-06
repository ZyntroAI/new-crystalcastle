import os
import shutil
import json
from datetime import datetime

CHORES_CONFIG_PATH = "chores_config.json"
CHORES_LOG_PATH = "chores_log.json"

def init_chores_config():
    if not os.path.exists(CHORES_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "clear_temp_folders": ["__pycache__"],
            "max_log_file_lines": 200,
            "secret_check_file_names": [".env", "*.json"],
            "archive_old_tickets_days": 30
        }
        with open(CHORES_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_chores_config():
    with open(CHORES_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_chores_log(task_name, status, message):
    log_data = []
    if os.path.exists(CHORES_LOG_PATH):
        with open(CHORES_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "task_name": task_name,
        "status": status,
        "message": message
    })
    with open(CHORES_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def run_clean_temp_folders(config):
    deleted = []
    for temp_name in config["clear_temp_folders"]:
        for root, dirs, files in os.walk("."):
            for d in dirs:
                if d == temp_name:
                    full_path = os.path.join(root, d)
                    shutil.rmtree(full_path)
                    deleted.append(full_path)
    save_chores_log("Clean Temp Folders", "SUCCESS", f"Deleted folders: {deleted}")
    return f"✅ Cleaned temp folders: {deleted}"

def run_secret_scan():
    warnings = []
    for root, dirs, files in os.walk("."):
        for fname in files:
            if fname.endswith(".git"):
                continue
            full_path = os.path.join(root, fname)
            if fname == ".env":
                warnings.append(f"⚠️ Check that {full_path} is added into .gitignore, NEVER commit secrets!")
    save_chores_log("Secret Scan", "COMPLETED", str(warnings))
    return "\n".join(warnings)

def run_all_chores():
    init_chores_config()
    cfg = load_chores_config()
    if not cfg["enabled"]:
        return "⚠️ Chores module disabled"
    result1 = run_clean_temp_folders(cfg)
    result2 = run_secret_scan()
    full_report = f"""
# 🧹 PROJECT CHORES MAINTENANCE REPORT
{datetime.now().strftime("%Y‑%m‑%d %H:%M:%S")}

{result1}
{result2}
"""
    save_chores_log("Full Chores Run", "SUCCESS", "All maintenance chores finished")
    return full_report

def main():
    print(run_all_chores())

if __name__ == "__main__":
    main()
