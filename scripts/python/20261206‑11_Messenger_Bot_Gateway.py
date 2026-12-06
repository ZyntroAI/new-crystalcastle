import os
import json
import requests
from datetime import datetime

BOT_GATEWAY_CONFIG_PATH = "bot_gateway_config.json"
BOT_GATEWAY_LOG_PATH = "bot_gateway_log.json"

def init_bot_gateway_config():
    if not os.path.exists(BOT_GATEWAY_CONFIG_PATH):
        default_config = {
            "line": {
                "enabled": False,
                "channel_access_token": "YOUR_LINE_CHANNEL_ACCESS_TOKEN",
                "user_id": "YOUR_LINE_USER_ID"
            },
            "telegram": {
                "enabled": False,
                "bot_token": "YOUR_TELEGRAM_BOT_TOKEN",
                "chat_id": "YOUR_TELEGRAM_CHAT_ID"
            }
        }
        with open(BOT_GATEWAY_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_bot_gateway_config():
    with open(BOT_GATEWAY_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_bot_gateway_log(platform, message, status):
    log_data = []
    if os.path.exists(BOT_GATEWAY_LOG_PATH):
        with open(BOT_GATEWAY_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "platform": platform,
        "message": message,
        "status": status
    })
    with open(BOT_GATEWAY_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def send_line_message(message_text):
    cfg = load_bot_gateway_config()["line"]
    if not cfg["enabled"]:
        save_bot_gateway_log("LINE", message_text, "SKIPPED (Disabled)")
        return "LINE disabled"
    headers = {
        "Authorization": f"Bearer {cfg['channel_access_token']}",
        "Content-Type": "application/json"
    }
    payload = {
        "to": cfg["user_id"],
        "messages": [{"type": "text", "text": message_text}]
    }
    r = requests.post("https://api.line.me/v2/bot/message/push", headers=headers, json=payload, timeout=20)
    if r.status_code == 200:
        save_bot_gateway_log("LINE", message_text, "SUCCESS")
        return "✅ LINE message sent"
    else:
        save_bot_gateway_log("LINE", message_text, f"FAILED {r.status_code} {r.text}")
        return f"❌ LINE failed {r.status_code}"

def send_telegram_message(message_text):
    cfg = load_bot_gateway_config()["telegram"]
    if not cfg["enabled"]:
        save_bot_gateway_log("Telegram", message_text, "SKIPPED (Disabled)")
        return "Telegram disabled"
    url = f"https://api.telegram.org/bot{cfg['bot_token']}/sendMessage"
    payload = {
        "chat_id": cfg["chat_id"],
        "text": message_text
    }
    r = requests.post(url, json=payload, timeout=20)
    if r.status_code == 200:
        save_bot_gateway_log("Telegram", message_text, "SUCCESS")
        return "✅ Telegram message sent"
    else:
        save_bot_gateway_log("Telegram", message_text, f"FAILED {r.status_code} {r.text}")
        return f"❌ Telegram failed {r.status_code}"

def send_broadcast_notification(message_text):
    result_line = send_line_message(message_text)
    result_telegram = send_telegram_message(message_text)
    return f"{result_line}\n{result_telegram}"

def main():
    init_bot_gateway_config()
    test_message = "🤖 AI Agent Bot Gateway is online and working!"
    print(send_broadcast_notification(test_message))

if __name__ == "__main__":
    main()
