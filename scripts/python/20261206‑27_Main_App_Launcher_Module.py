"""
MAIN APP LAUNCHER MODULE
EN: Primary entry point to start the whole AI Autonomous System
TH: จุดเริ่มต้นหลักสำหรับเปิดใช้งานระบบ AI อัตโนมัติทั้งหมด
Filename: 20261206‑27_Main_App_Launcher_Module.py
"""
import os
import sys
import json
from datetime import datetime

APP_CONFIG_PATH = "app_config.json"

def init_app_config():
    if not os.path.exists(APP_CONFIG_PATH):
        default_cfg = {
            "app_name": "Dola AI Autonomous OS",
            "auto_start_orchestrator": True,
            "auto_start_core_engine": True,
            "ui_language": "EN_TH",
            "log_retention_days": 30
        }
        with open(APP_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_cfg, f, indent=2)

def load_app_config():
    with open(APP_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def print_banner(cfg):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print("=" * 70)
    print(f"🚀 {cfg['app_name']}")
    print(f"🕒 Startup Time: {now}")
    print(f"🌐 UI Mode: {cfg['ui_language']}")
    print("EN: Main App Launcher Initialized Successfully")
    print("TH: ตัวเปิดแอปหลักเริ่มทำงานเรียบร้อยแล้ว")
    print("=" * 70)

def main():
    init_app_config()
    app_cfg = load_app_config()
    print_banner(app_cfg)
    print("✅ Ready to call Master Orchestrator & Core Execution Engine!")
    print("ℹ️ Next step: connect import statements to your other modules")
    return 0

if __name__ == "__main__":
    sys.exit(main())
