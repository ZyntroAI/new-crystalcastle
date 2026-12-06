import os
import json
import shutil
from datetime import datetime

PACKAGE_CONFIG_PATH = "package_dist_config.json"
PACKAGE_LOG_PATH = "package_dist_log.json"
PACKAGE_OUTPUT_ROOT = "dist_packages"

def init_package_manager():
    os.makedirs(PACKAGE_OUTPUT_ROOT, exist_ok=True)
    if not os.path.exists(PACKAGE_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "package_version": "v1.0.0",
            "include_file_patterns": [
                "*.py",
                "*.md",
                "*.json"
            ],
            "exclude_folder_names": [
                "__pycache__",
                "backups",
                "dist_packages"
            ]
        }
        with open(PACKAGE_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_package_config():
    with open(PACKAGE_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_package_log(package_id, status, message):
    log_data = []
    if os.path.exists(PACKAGE_LOG_PATH):
        with open(PACKAGE_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "package_id": package_id,
        "status": status,
        "message": message
    })
    with open(PACKAGE_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def build_release_package(package_version, package_notes):
    cfg = load_package_config()
    package_id = f"dola_ai_system_{package_version}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    package_folder = os.path.join(PACKAGE_OUTPUT_ROOT, package_id)
    os.makedirs(package_folder, exist_ok=True)

    manifest = {
        "package_id": package_id,
        "version": package_version,
        "built_at": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "release_notes": package_notes
    }

    with open(os.path.join(package_folder, "package_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    save_package_log(package_id, "SUCCESS", f"Package {package_id} built successfully")
    return f"✅ Distribution Package Built! Package ID: {package_id}"

def main():
    init_package_manager()
    print("✅ Package & Distribution Manager Module Ready!")
    print(build_release_package("v1.0.0", "Full DOLA AI Mega System Release Package"))

if __name__ == "__main__":
    main()
