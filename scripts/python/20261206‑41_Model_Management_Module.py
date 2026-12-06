import os
import json
from datetime import datetime

MODEL_CONFIG_PATH = "model_management_config.json"
MODEL_LOG_PATH = "model_management_log.json"
MODEL_REPO_FOLDER = "models"

def init_model_config():
    os.makedirs(MODEL_REPO_FOLDER, exist_ok=True)
    if not os.path.exists(MODEL_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "default_llm_provider": "claude",
            "local_models_enabled": False,
            "model_registry": [
                {"model_id": "claude‑sonnet", "type": "cloud_llm", "active": True},
                {"model_id": "local_embedding_model", "type": "embedding", "active": False}
            ]
        }
        with open(MODEL_CONFIG_PATH, "w", encoding="utf‑8") as f:
            json.dump(default_config, f, indent=2)

def load_model_config():
    with open(MODEL_CONFIG_PATH, "r", encoding="utf‑8") as f:
        return json.load(f)

def save_model_log(model_id, status, note):
    log_data = []
    if os.path.exists(MODEL_LOG_PATH):
        with open(MODEL_LOG_PATH, "r", encoding="utf‑8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "model_id": model_id,
        "status": status,
        "note": note
    })
    with open(MODEL_LOG_PATH, "w", encoding="utf‑8") as f:
        json.dump(log_data[-300:], f, indent=2)

def list_active_models():
    cfg = load_model_config()
    active_list = [item for item in cfg["model_registry"] if item["active"]]
    return active_list

def main():
    init_model_config()
    print("✅ Model Management Module Ready")
    print("Active Models:")
    for m in list_active_models():
        print(f"‑ {m['model_id']} | {m['type']}")

if __name__ == "__main__":
    main()
