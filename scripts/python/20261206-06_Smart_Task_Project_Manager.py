import os
import json
from datetime import datetime

TASK_DB_PATH = "task_database.json"
REPORT_LOG_PATH = "task_report_log.json"

def init_task_database():
    if not os.path.exists(TASK_DB_PATH):
        empty_db = {
            "tasks": [],
            "project_list": []
        }
        with open(TASK_DB_PATH, "w", encoding="utf-8") as f:
            json.dump(empty_db, f, indent=2)

def load_task_db():
    with open(TASK_DB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_task_db(db):
    with open(TASK_DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=2)

def save_report_log(report_content):
    log_data = []
    if os.path.exists(REPORT_LOG_PATH):
        with open(REPORT_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "weekly_report": report_content
    })
    with open(REPORT_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-50:], f, indent=2)

def add_new_task(title, description, due_date, priority="MEDIUM", project_name="General"):
    db = load_task_db()
    new_task = {
        "task_id": str(len(db["tasks"]) + 1),
        "title": title,
        "description": description,
        "due_date": due_date,
        "priority": priority,
        "project_name": project_name,
        "status": "NOT_STARTED",
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    db["tasks"].append(new_task)
    save_task_db(db)
    return f"✅ Task added: {title}"

def update_task_status(task_id, new_status):
    db = load_task_db()
    for task in db["tasks"]:
        if task["task_id"] == task_id:
            task["status"] = new_status
            save_task_db(db)
            return f"✅ Updated task {task_id} to {new_status}"
    return f"⚠️ Could not find task id {task_id}"

def generate_weekly_progress_report():
    db = load_task_db()
    completed = [t for t in db["tasks"] if t["status"] == "COMPLETED"]
    pending = [t for t in db["tasks"] if t["status"] != "COMPLETED"]

    report_text = f"""
# 📊 WEEKLY PROGRESS REPORT
Generated: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}

## ✅ Completed Tasks ({len(completed)})
"""
    for t in completed:
        report_text += f"- [{t['project_name']}] {t['title']}\n"

    report_text += f"""
## ⏳ Pending Tasks ({len(pending)})
"""
    for t in pending:
        report_text += f"- [{t['priority']}] [{t['project_name']}] {t['title']} | Due: {t['due_date']}\n"

    save_report_log(report_text)
    return report_text

def main():
    init_task_database()
    print("✅ Smart Task & Project Manager loaded successfully!")

if __name__ == "__main__":
    main()
