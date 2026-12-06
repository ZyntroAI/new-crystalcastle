import os
import json
from datetime import datetime

PROJECT_CONFIG_PATH = "project_lifecycle_config.json"
PROJECT_LOG_PATH = "project_lifecycle_log.json"
PROJECTS_ROOT_FOLDER = "projects"

def init_project_config():
    os.makedirs(PROJECTS_ROOT_FOLDER, exist_ok=True)
    if not os.path.exists(PROJECT_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "project_status_list": ["BACKLOG", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]
        }
        with open(PROJECT_CONFIG_PATH, "w", encoding="utf‑8") as f:
            json.dump(default_config, f, indent=2)

def load_project_config():
    with open(PROJECT_CONFIG_PATH, "r", encoding="utf‑8") as f:
        return json.load(f)

def save_project_log(project_id, action, note):
    log_data = []
    if os.path.exists(PROJECT_LOG_PATH):
        with open(PROJECT_LOG_PATH, "r", encoding="utf‑8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "project_id": project_id,
        "action": action,
        "note": note
    })
    with open(PROJECT_LOG_PATH, "w", encoding="utf‑8") as f:
        json.dump(log_data[-300:], f, indent=2)

def create_new_project(project_id, project_title, project_description):
    cfg = load_project_config()
    project_folder = os.path.join(PROJECTS_ROOT_FOLDER, project_id)
    os.makedirs(project_folder, exist_ok=True)
    manifest = {
        "project_id": project_id,
        "title": project_title,
        "description": project_description,
        "created_at": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "status": cfg["project_status_list"][0]
    }
    with open(os.path.join(project_folder, "project_manifest.json"), "w", encoding="utf‑8") as f:
        json.dump(manifest, f, indent=2)
    save_project_log(project_id, "PROJECT_CREATED", project_title)
    return f"✅ New project {project_id} created successfully!"

def main():
    init_project_config()
    print("✅ Project Lifecycle Management Module Ready")
    print(create_new_project("sample_project_001", "Sample DOLA AI Project", "Example project managed by DOLA AI system"))

if __name__ == "__main__":
    main()
