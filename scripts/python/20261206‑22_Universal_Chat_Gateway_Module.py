import os
import json
from datetime import datetime

CHAT_GATEWAY_CONFIG_PATH = "chat_gateway_config.json"
CHAT_GATEWAY_LOG_PATH = "chat_gateway_log.json"

def init_chat_gateway():
    if not os.path.exists(CHAT_GATEWAY_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "system_prompt": "You are DOLA AI, helpful bilingual EN / TH personal AI operating system assistant",
            "max_chat_history": 80
        }
        with open(CHAT_GATEWAY_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)
    if not os.path.exists("chat_history.json"):
        with open("chat_history.json", "w", encoding="utf-8") as f:
            json.dump({"history": []}, f, indent=2)

def load_chat_config():
    with open(CHAT_GATEWAY_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def load_chat_history():
    with open("chat_history.json", "r", encoding="utf-8") as f:
        return json.load(f)

def save_chat_history(history_data):
    cfg = load_chat_config()
    history_data["history"] = history_data["history"][-cfg["max_chat_history"]:]
    with open("chat_history.json", "w", encoding="utf-8") as f:
        json.dump(history_data, f, indent=2)

def save_chat_log(user_message, bot_response):
    log_data = []
    if os.path.exists(CHAT_GATEWAY_LOG_PATH):
        with open(CHAT_GATEWAY_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "user": user_message,
        "assistant": bot_response
    })
    with open(CHAT_GATEWAY_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def build_full_chat_prompt(user_message):
    cfg = load_chat_config()
    hist = load_chat_history()
    full_prompt = f"""
{cfg["system_prompt"]}

## Chat History
{json.dumps(hist["history"], ensure_ascii=False)}

## New User Message
{user_message}
"""
    return full_prompt

def handle_chat_message(user_message):
    cfg = load_chat_config()
    if not cfg["enabled"]:
        return "⚠️ Chat Gateway Module is disabled"
    full_prompt = build_full_chat_prompt(user_message)
    # Send full_prompt to Multi‑LLM Router / Claude Integration Module to get real AI reply
    bot_reply = f"DOLA AI Received your message: {user_message}"
    hist_data = load_chat_history()
    hist_data["history"].append({"role": "user", "content": user_message})
    hist_data["history"].append({"role": "assistant", "content": bot_reply})
    save_chat_history(hist_data)
    save_chat_log(user_message, bot_reply)
    return bot_reply

def main():
    init_chat_gateway()
    print("✅ Universal Chat Gateway Module Ready!")
    print(handle_chat_message("Hello DOLA AI!"))

if __name__ == "__main__":
    main()
