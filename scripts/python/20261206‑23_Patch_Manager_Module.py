import os
import json
import shutil
from datetime import datetime

PATCH_CONFIG_PATH = "patch_manager_config.json"
PATCH_LOG_PATH = "patch_manager_log.json"
PATCH_FOLDER = "patches"

def init_patch_manager():
    os.makedirs(PATCH_FOLDER, exist_ok=True)
    if not os.path.exists(PATCH_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "auto_backup_before_patch": True
        }
        with open(PATCH_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_patch_config():
    with open(PATCH_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_patch_log(patch_id, status, message):
    log_data = []
    if os.path.exists(PATCH_LOG_PATH):
        with open(PATCH_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "patch_id": patch_id,
        "status": status,
        "message": message
    })
    with open(PATCH_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def create_patch_package(patch_id, patch_description, file_list):
    patch_target_dir = os.path.join(PATCH_FOLDER, patch_id)
    os.makedirs(patch_target_dir, exist_ok=True)
    manifest = {
        "patch_id": patch_id,
        "created_at": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "description": patch_description,
        "files": file_list
    }
    for fname in file_list:
        if os.path.exists(fname):
            shutil.copy2(fname, patch_target_dir)
    with open(os.path.join(patch_target_dir, "patch_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    save_patch_log(patch_id, "CREATED", patch_description)
    return f"✅ Patch package {patch_id} created successfully"

def apply_patch(patch_id):
    cfg = load_patch_config()
    if not cfg["enabled"]:
        return "⚠️ Patch Manager Module is disabled"
    patch_manifest_path = os.path.join(PATCH_FOLDER, patch_id, "patch_manifest.json")
    if not os.path.exists(patch_manifest_path):
        return f"❌ Patch {patch_id} not found"
    with open(patch_manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    # IMPORTANT: trigger backup module here before applying patch
    for fname in manifest["files"]:
        src_path = os.path.join(PATCH_FOLDER, patch_id, fname)
        if os.path.exists(src_path):
            shutil.copy2(src_path, fname)
    save_patch_log(patch_id, "APPLIED", manifest["description"])
    return f"✅ Patch {patch_id} has been applied!"

def main():
    init_patch_manager()
    print("✅ Patch Manager Module Ready!")
    print(create_patch_package("patch_001_fix_bug", "Fix minor system bug", ["README.md"]))

if __name__ == "__main__":
    main()
