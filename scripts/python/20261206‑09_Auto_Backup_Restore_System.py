import os
import shutil
import json
from datetime import datetime

BACKUP_CONFIG_PATH = "backup_config.json"
BACKUP_LOG_PATH = "backup_log.json"

def init_backup_config():
    if not os.path.exists(BACKUP_CONFIG_PATH):
        default_config = {
            "source_folders": [
                "skills",
                "."
            ],
            "exclude_files": [
                ".git",
                "__pycache__",
                "backups"
            ],
            "backup_root": "backups",
            "max_backup_count": 12
        }
        with open(BACKUP_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_backup_config():
    with open(BACKUP_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_backup_log(backup_folder_name, status, message):
    log_data = []
    if os.path.exists(BACKUP_LOG_PATH):
        with open(BACKUP_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "backup_folder": backup_folder_name,
        "status": status,
        "message": message
    })
    with open(BACKUP_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-100:], f, indent=2)

def run_backup():
    config = load_backup_config()
    backup_time_tag = datetime.now().strftime("%Y%m%d_%H%M%S")
    target_backup_path = os.path.join(config["backup_root"], backup_time_tag)
    os.makedirs(target_backup_path, exist_ok=True)

    for src_folder in config["source_folders"]:
        if not os.path.exists(src_folder):
            continue
        for item_name in os.listdir(src_folder):
            if item_name in config["exclude_files"]:
                continue
            src_item = os.path.join(src_folder, item_name)
            dest_item = os.path.join(target_backup_path, item_name)
            try:
                if os.path.isdir(src_item):
                    shutil.copytree(src_item, dest_item)
                else:
                    shutil.copy2(src_item, dest_item)
            except Exception as e:
                save_backup_log(backup_time_tag, "WARNING", f"Skip {item_name}: {str(e)}")

    all_backups = sorted(os.listdir(config["backup_root"]))
    while len(all_backups) > config["max_backup_count"]:
        old_folder = all_backups.pop(0)
        shutil.rmtree(os.path.join(config["backup_root"], old_folder))

    save_backup_log(backup_time_tag, "SUCCESS", "Backup completed successfully")
    return f"✅ Backup finished! Folder name: {backup_time_tag}"

def restore_backup(backup_folder_name):
    config = load_backup_config()
    restore_source = os.path.join(config["backup_root"], backup_folder_name)
    if not os.path.exists(restore_source):
        return f"❌ Backup folder {backup_folder_name} not found!"
    for item_name in os.listdir(restore_source):
        src_item = os.path.join(restore_source, item_name)
        dest_item = os.path.join(".", item_name)
        if os.path.exists(dest_item):
            if os.path.isdir(dest_item):
                shutil.rmtree(dest_item)
            else:
                os.remove(dest_item)
        if os.path.isdir(src_item):
            shutil.copytree(src_item, dest_item)
        else:
            shutil.copy2(src_item, dest_item)
    save_backup_log(backup_folder_name, "RESTORED", "Restore completed")
    return f"✅ Restore from {backup_folder_name} completed!"

def main():
    init_backup_config()
    print(run_backup())

if __name__ == "__main__":
    main()
