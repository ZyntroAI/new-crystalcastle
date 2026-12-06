import os
import json
from datetime import datetime

SELF_IMPROVE_CONFIG_PATH = "self_improvement_config.json"
SELF_IMPROVE_REPORT_PATH = "self_improvement_report.json"
SELF_IMPROVE_TICKET_FOLDER = "improvement_tickets"

def init_self_improvement():
    os.makedirs(SELF_IMPROVE_TICKET_FOLDER, exist_ok=True)
    if not os.path.exists(SELF_IMPROVE_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "log_folder_list": [
                "."
            ],
            "error_keywords": ["ERROR", "FAILED"],
            "warning_keywords": ["WARNING", "SLOW"],
            "auto_generate_ticket": True
        }
        with open(SELF_IMPROVE_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_self_improve_config():
    with open(SELF_IMPROVE_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def scan_all_logs(config):
    found_errors = []
    found_warnings = []
    for root, dirs, files in os.walk("."):
        for filename in files:
            if filename.endswith("_log.json"):
                full_path = os.path.join(root, filename)
                try:
                    with open(full_path, "r", encoding="utf-8") as f:
                        log_data = json.load(f)
                    for entry in log_data:
                        entry_text = json.dumps(entry).upper()
                        for err_kw in config["error_keywords"]:
                            if err_kw.upper() in entry_text:
                                found_errors.append(entry)
                        for warn_kw in config["warning_keywords"]:
                            if warn_kw.upper() in entry_text:
                                found_warnings.append(entry)
                except Exception:
                    pass
    return found_errors, found_warnings

def generate_improvement_ticket(report_text):
    ticket_filename = os.path.join(SELF_IMPROVE_TICKET_FOLDER, f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_improvement_ticket.md")
    with open(ticket_filename, "w", encoding="utf-8") as f:
        f.write(report_text)
    return ticket_filename

def run_self_improvement_review():
    init_self_improvement()
    config = load_self_improve_config()
    if not config["enabled"]:
        return "⚠️ Self Improvement Module is disabled inside config file"

    found_errors, found_warnings = scan_all_logs(config)

    report = f"""
# 🧠 SELF‑IMPROVEMENT REVIEW REPORT
Generated: {datetime.now().strftime("%Y‑%m‑%d %H:%M:%S")}

## ❌ Total Errors Found: {len(found_errors)}
"""
    for e in found_errors[:20]:
        report += f"- {json.dumps(e)}\n"

    report += f"""
## ⚠️ Total Warnings Found: {len(found_warnings)}
"""
    for w in found_warnings[:20]:
        report += f"- {json.dumps(w)}\n"

    report += """
## 💡 SUGGESTED IMPROVEMENT ACTIONS
1. Fix repeating error jobs first
2. Review API keys and network connectivity for failed web requests
3. Check scheduler run times and backup storage usage
4. Send this report to your notification gateway for manual review
"""

    with open(SELF_IMPROVE_REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump({"last_review": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"), "report": report}, f, indent=2)

    if config["auto_generate_ticket"]:
        ticket_file = generate_improvement_ticket(report)
        return f"✅ Self Improvement Review Complete! Ticket saved: {ticket_file}"
    return "✅ Self Improvement Review Complete!"

def main():
    print(run_self_improvement_review())

if __name__ == "__main__":
    main()
