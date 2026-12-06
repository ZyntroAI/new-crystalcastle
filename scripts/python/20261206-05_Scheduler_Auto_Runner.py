import os
import time
import schedule
from datetime import datetime
import json

# Load config
CONFIG_PATH = "scheduler_config.json"
LOG_PATH = "scheduler_job_log.json"

def load_config():
    if not os.path.exists(CONFIG_PATH):
        default_config = {
            "enabled": True,
            "daily_email_digest_time": "08:00",
            "obsidian_notion_sync_time": "09:00",
            "notification_enabled": True
        }
        with open(CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)
        return default_config
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_log(job_name, status, message):
    log_data = []
    if os.path.exists(LOG_PATH):
        with open(LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "job_name": job_name,
        "status": status,
        "message": message
    })
    with open(LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-100:], f, indent=2)

def run_email_digest_job():
    print(f"[{datetime.now()}] Running Email Digest Job")
    try:
        # CALL YOUR EXISTING generate_email_digest() FUNCTION HERE
        result = generate_email_digest()
        save_log("email_digest", "SUCCESS", result)
        print("✅ Email Digest Job Finished")
    except Exception as e:
        save_log("email_digest", "FAILED", str(e))
        print(f"❌ Email Digest Job Failed : {e}")

def run_obsidian_notion_sync_job():
    print(f"[{datetime.now()}] Running Obsidian Notion Sync Job")
    try:
        # CALL YOUR EXISTING sync_obsidian_to_notion() FUNCTION HERE
        result = sync_obsidian_to_notion()
        save_log("obsidian_notion_sync", "SUCCESS", result)
        print("✅ Obsidian Notion Sync Job Finished")
    except Exception as e:
        save_log("obsidian_notion_sync", "FAILED", str(e))
        print(f"❌ Obsidian Notion Sync Job Failed : {e}")

def main():
    config = load_config()
    if not config["enabled"]:
        print("⚠️ Scheduler is disabled inside scheduler_config.json")
        return

    print("🚀 Scheduler Auto Runner Started!")
    print(f"⏰ Email Digest scheduled at {config['daily_email_digest_time']}")
    print(f"⏰ Obsidian Notion Sync scheduled at {config['obsidian_notion_sync_time']}")

    schedule.every().day.at(config["daily_email_digest_time"]).do(run_email_digest_job)
    schedule.every().day.at(config["obsidian_notion_sync_time"]).do(run_obsidian_notion_sync_job)

    while True:
        schedule.run_pending()
        time.sleep(30)

if __name__ == "__main__":
    main()
