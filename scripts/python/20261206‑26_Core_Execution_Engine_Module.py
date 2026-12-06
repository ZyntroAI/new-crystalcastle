import os
import json
import time
from datetime import datetime

ENGINE_CONFIG_PATH = "core_engine_config.json"
ENGINE_LOG_PATH = "core_engine_log.json"

def init_core_engine():
    if not os.path.exists(ENGINE_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "engine_loop_sleep_seconds": 30,
            "max_concurrent_jobs": 5
        }
        with open(ENGINE_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_engine_config():
    with open(ENGINE_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_engine_log(event, status, message):
    log_data = []
    if os.path.exists(ENGINE_LOG_PATH):
        with open(ENGINE_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "event": event,
        "status": status,
        "message": message
    })
    with open(ENGINE_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-300:], f, indent=2)

def engine_heartbeat():
    save_engine_log("Heartbeat", "SUCCESS", "Core Execution Engine is alive and running")
    return "❤️ Engine Heartbeat OK"

def run_engine_main_loop():
    cfg = load_engine_config()
    if not cfg["enabled"]:
        return "⚠️ Core Execution Engine is disabled"
    save_engine_log("Engine Start", "SUCCESS", "DOLA AI Core Execution Engine started successfully")
    print("⚙️ DOLA AI Core Execution Engine Running! Press Ctrl+C to stop")
    try:
        while True:
            engine_heartbeat()
            time.sleep(cfg["engine_loop_sleep_seconds"])
    except KeyboardInterrupt:
        save_engine_log("Engine Stop", "SUCCESS", "Core Execution Engine stopped by user")
    return "✅ Core Execution Engine Shutdown Complete"

def main():
    init_core_engine()
    print(run_engine_main_loop())

if __name__ == "__main__":
    main()
