import os
import json
from datetime import datetime

DOLA_CORE_CONFIG_PATH = "dola_core_config.json"
DOLA_MEMORY_PATH = "dola_short_term_memory.json"
DOLA_CORE_LOG_PATH = "dola_core_log.json"

def init_dola_core():
    if not os.path.exists(DOLA_CORE_CONFIG_PATH):
        default_config = {
            "preferred_language": "BILINGUAL_EN_TH",
            "max_memory_entries": 150,
            "auto_retry_on_error": True
        }
        with open(DOLA_CORE_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)
    if not os.path.exists(DOLA_MEMORY_PATH):
        with open(DOLA_MEMORY_PATH, "w", encoding="utf-8") as f:
            json.dump({"memory": []}, f, indent=2)

def load_dola_config():
    with open(DOLA_CORE_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_core_log(action, status, message):
    log_data = []
    if os.path.exists(DOLA_CORE_LOG_PATH):
        with open(DOLA_CORE_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "action": action,
        "status": status,
        "message": message
    })
    with open(DOLA_CORE_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def add_memory_entry(title, content):
    mem_data = json.load(open(DOLA_MEMORY_PATH, "r", encoding="utf-8"))
    mem_data["memory"].append({
        "saved_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "title": title,
        "content": content
    })
    config = load_dola_config()
    mem_data["memory"] = mem_data["memory"][-config["max_memory_entries"]:]
    with open(DOLA_MEMORY_PATH, "w", encoding="utf-8") as f:
        json.dump(mem_data, f, indent=2)

def build_response(user_prompt, system_context):
    config = load_dola_config()
    if config["preferred_language"] == "BILINGUAL_EN_TH":
        final_output = f"""
🤖 DOLA AI CORE RESPONSE

📝 CONTEXT:
{system_context}

💬 USER REQUEST:
{user_prompt}

✅ (Pass this complete prompt into your LLM router to generate beautiful bilingual EN / TH replies!)
"""
    else:
        final_output = f"CONTEXT:\n{system_context}\nUSER REQUEST:\n{user_prompt}"
    add_memory_entry("User Prompt", user_prompt)
    save_core_log("Response Builder", "SUCCESS", "Prompt context built")
    return final_output

def main():
    init_dola_core()
    print("✅ Dola Core Improvement Module Loaded Successfully!")

if __name__ == "__main__":
    main()
