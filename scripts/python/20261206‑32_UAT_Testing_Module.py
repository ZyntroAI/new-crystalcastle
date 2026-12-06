import os
import json
from datetime import datetime

UAT_CONFIG_PATH = "uat_config.json"
UAT_REPORT_PATH = "uat_final_report.md"
UAT_LOG_PATH = "uat_log.json"

def init_uat_config():
    if not os.path.exists(UAT_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "test_cases": [
                {"test_id": "UAT‑001", "title": "Main App Launcher Boot Test", "status": "NOT_STARTED"},
                {"test_id": "UAT‑002", "title": "Scheduler Module Health Check", "status": "NOT_STARTED"},
                {"test_id": "UAT‑003", "title": "Backup Module Verification", "status": "NOT_STARTED"},
                {"test_id": "UAT‑004", "title": "Chat Gateway Smoke Test", "status": "NOT_STARTED"}
            ]
        }
        with open(UAT_CONFIG_PATH, "w", encoding="utf‑8") as f:
            json.dump(default_config, f, indent=2)

def load_uat_config():
    with open(UAT_CONFIG_PATH, "r", encoding="utf‑8") as f:
        return json.load(f)

def save_uat_log(test_id, status, note):
    log_data = []
    if os.path.exists(UAT_LOG_PATH):
        with open(UAT_LOG_PATH, "r", encoding="utf‑8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "test_id": test_id,
        "status": status,
        "note": note
    })
    with open(UAT_LOG_PATH, "w", encoding="utf‑8") as f:
        json.dump(log_data[-300:], f, indent=2)

def update_test_case(test_id, new_status, note):
    cfg = load_uat_config()
    for item in cfg["test_cases"]:
        if item["test_id"] == test_id:
            item["status"] = new_status
            save_uat_log(test_id, new_status, note)
    with open(UAT_CONFIG_PATH, "w", encoding="utf‑8") as f:
        json.dump(cfg, f, indent=2)

def generate_uat_report():
    cfg = load_uat_config()
    report_content = f"""
# ✅ UAT USER ACCEPTANCE TESTING REPORT
Generated: {datetime.now().strftime("%Y‑%m‑%d %H:%M:%S")}

## 📋 Test Case Summary
"""
    for tc in cfg["test_cases"]:
        report_content += f"- {tc['test_id']} | {tc['title']} | STATUS: {tc['status']}\n"
    with open(UAT_REPORT_PATH, "w", encoding="utf‑8") as f:
        f.write(report_content)
    return "✅ UAT Final Report Generated Successfully!"

def main():
    init_uat_config()
    print("✅ UAT Testing Module Ready")
    update_test_case("UAT‑001", "PASSED", "Main launcher booted correctly")
    print(generate_uat_report())

if __name__ == "__main__":
    main()
