import os
import json
import requests
from datetime import datetime

CLAUDE_CONFIG_PATH = "claude_integration_config.json"
CLAUDE_LOG_PATH = "claude_integration_log.json"

def init_claude_config():
    if not os.path.exists(CLAUDE_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "api_key": "YOUR_ANTHROPIC_API_KEY",
            "model": "claude‑3‑5‑sonnet‑20241022",
            "max_tokens": 4096,
            "temperature": 0.7
        }
        with open(CLAUDE_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_claude_config():
    with open(CLAUDE_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_claude_log(prompt, success, response_text):
    log_data = []
    if os.path.exists(CLAUDE_LOG_PATH):
        with open(CLAUDE_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "prompt_snippet": prompt[:250],
        "success": success,
        "response_snippet": response_text[:500]
    })
    with open(CLAUDE_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def call_claude(system_prompt, user_prompt):
    cfg = load_claude_config()
    if not cfg["enabled"]:
        return "⚠️ Claude Integration Module is disabled"

    headers = {
        "x‑api‑key": cfg["api_key"],
        "Content‑Type": "application/json",
        "anthropic‑version": "2023‑06‑01"
    }
    payload = {
        "model": cfg["model"],
        "max_tokens": cfg["max_tokens"],
        "temperature": cfg["temperature"],
        "system": system_prompt,
        "messages": [
            {"role": "user", "content": user_prompt}
        ]
    }

    try:
        r = requests.post("https://api.anthropic.com/v1/messages", headers=headers, json=payload, timeout=120)
        r.raise_for_status()
        resp_json = r.json()
        result_text = resp_json["content"][0]["text"]
        save_claude_log(user_prompt, True, result_text)
        return result_text
    except Exception as e:
        error_msg = f"❌ Claude API Error: {str(e)}"
        save_claude_log(user_prompt, False, error_msg)
        return error_msg

def main():
    init_claude_config()
    print("✅ Claude Integration Module Ready!")
    test_result = call_claude(
        system_prompt="You are a helpful AI assistant that replies both English and Thai.",
        user_prompt="Say hello and introduce yourself!"
    )
    print(test_result)

if __name__ == "__main__":
    main()
