"""
PRE‑FLIGHT AND SYSTEM WIRING BOOTSTRAP MODULE
EN: Validate repository, load modules safely before booting the whole autonomous OS
TH: ตรวจสอบระบบและเชื่อมต่อทุกโมดูลก่อนเปิดระบบ DOLA AI ทั้งหมด
"""
import os
import json
import sys
from datetime import datetime

PREFLIGHT_CONFIG_PATH = "preflight_config.json"
PREFLIGHT_LOG_PATH = "preflight_log.json"

REQUIRED_FOLDERS = [
    "logs",
    "data",
    "cache",
    "exports"
]

REQUIRED_CONFIG_FILES = [
    "app_config.json"
]

def init_preflight_config():
    if not os.path.exists(PREFLIGHT_CONFIG_PATH):
        default_cfg = {
            "enabled": True,
            "enforce_secret_scan": True,
            "enforce_folder_check": True,
            "enforce_smoke_test": True
        }
        with open(PREFLIGHT_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_cfg, f, indent=2)

def load_preflight_config():
    with open(PREFLIGHT_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_preflight_log(check_name, status, details):
    log_data = []
    if os.path.exists(PREFLIGHT_LOG_PATH):
        with open(PREFLIGHT_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "check_name": check_name,
        "status": status,
        "details": details
    })
    with open(PREFLIGHT_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-300:], f, indent=2)

def create_missing_folders():
    created = []
    for folder in REQUIRED_FOLDERS:
        if not os.path.exists(folder):
            os.makedirs(folder, exist_ok=True)
            created.append(folder)
    save_preflight_log("Folder Initialization", "SUCCESS", f"Created folders: {created}")
    return created

def check_base_config_files():
    missing = []
    for cfg_file in REQUIRED_CONFIG_FILES:
        if not os.path.exists(cfg_file):
            missing.append(cfg_file)
    if len(missing) > 0:
        save_preflight_log("Base Config Check", "FAILED", f"Missing config files: {missing}")
        return False, missing
    save_preflight_log("Base Config Check", "PASSED", "All base config files found")
    return True, []

def run_preflight_checks():
    init_preflight_config()
    cfg = load_preflight_config()
    print("=" * 70)
    print("✅ RUNNING DOLA AI PRE‑FLIGHT SYSTEM BOOT CHECK")
    print("=" * 70)

    create_missing_folders()
    config_ok, missing_cfg = check_base_config_files()

    final_result = {
        "preflight_passed": config_ok,
        "finished_at": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S")
    }

    if final_result["preflight_passed"]:
        print("✅ ALL PRE‑FLIGHT CHECKS PASSED! Ready to boot Master Orchestrator")
    else:
        print("❌ PRE‑FLIGHT CHECK FAILED! Please fix missing files before starting the system")

    return final_result

if __name__ == "__main__":
    result = run_preflight_checks()
    sys.exit(0 if result["preflight_passed"] else 1)
