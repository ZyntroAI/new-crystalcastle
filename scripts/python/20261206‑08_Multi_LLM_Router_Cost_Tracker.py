import os
import json
from datetime import datetime

ROUTER_CONFIG_PATH = "llm_router_config.json"
USAGE_LOG_PATH = "llm_usage_log.json"

def init_router_config():
    if not os.path.exists(ROUTER_CONFIG_PATH):
        default_config = {
            "models": {
                "fast_chat": {
                    "model_name": "llama-3.1-8b-instant",
                    "input_price_per_million": 0.20,
                    "output_price_per_million": 0.20
                },
                "deep_analysis": {
                    "model_name": "llama-3.3-70b-versatile",
                    "input_price_per_million": 0.59,
                    "output_price_per_million": 0.79
                }
            },
            "routing_rules": {
                "chat": "fast_chat",
                "email_digest": "fast_chat",
                "meeting_analysis": "deep_analysis",
                "weekly_report": "deep_analysis"
            },
            "monthly_cost_limit": 5.00
        }
        with open(ROUTER_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_router_config():
    with open(ROUTER_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_usage_log(job_type, model_id, input_tokens, output_tokens):
    config = load_router_config()
    model_info = config["models"][model_id]
    input_cost = (input_tokens / 1_000_000) * model_info["input_price_per_million"]
    output_cost = (output_tokens / 1_000_000) * model_info["output_price_per_million"]
    total_cost = input_cost + output_cost

    log_entry = {
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "job_type": job_type,
        "model_id": model_id,
        "model_name": model_info["model_name"],
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "estimated_cost_usd": round(total_cost, 6)
    }

    logs = []
    if os.path.exists(USAGE_LOG_PATH):
        with open(USAGE_LOG_PATH, "r", encoding="utf-8") as f:
            logs = json.load(f)
    logs.append(log_entry)
    with open(USAGE_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(logs, f, indent=2)

    return log_entry

def get_selected_model(job_type):
    config = load_router_config()
    rule = config["routing_rules"].get(job_type, "fast_chat")
    return config["models"][rule]["model_name"], rule

def get_monthly_total_cost():
    if not os.path.exists(USAGE_LOG_PATH):
        return 0
    logs = json.load(open(USAGE_LOG_PATH, "r", encoding="utf-8"))
    current_month = datetime.now().strftime("%Y-%m")
    total = 0
    for entry in logs:
        if entry["timestamp"].startswith(current_month):
            total += entry["estimated_cost_usd"]
    return round(total, 4)

def check_cost_limit():
    config = load_router_config()
    total_spent = get_monthly_total_cost()
    limit = config["monthly_cost_limit"]
    if total_spent >= limit:
        return False, f"⚠️ Monthly cost limit reached! Spent: ${total_spent} / Limit: ${limit}"
    return True, f"✅ Cost OK! Spent: ${total_spent} / Limit: ${limit}"

def main():
    init_router_config()
    print("✅ Multi‑LLM Router & Cost Tracker Initialized!")
    print(check_cost_limit()[1])

if __name__ == "__main__":
    main()
