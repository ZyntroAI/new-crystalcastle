import os
import json
import time
from datetime import datetime

REDIS_CONFIG_PATH = "redis_queue_config.json"
REDIS_LOG_PATH = "redis_queue_log.json"

def init_redis_config():
    if not os.path.exists(REDIS_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "redis_host": "127.0.0.1",
            "redis_port": 6379,
            "redis_password": "",
            "redis_db": 0,
            "cache_ttl_seconds": 3600
        }
        with open(REDIS_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_redis_config():
    with open(REDIS_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_redis_log(action, status, message):
    log_data = []
    if os.path.exists(REDIS_LOG_PATH):
        with open(REDIS_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "action": action,
        "status": status,
        "message": message
    })
    with open(REDIS_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-300:], f, indent=2)

def get_redis_client():
    # pip install redis
    try:
        import redis
        cfg = load_redis_config()
        client = redis.Redis(
            host=cfg["redis_host"],
            port=cfg["redis_port"],
            password=cfg["redis_password"] or None,
            db=cfg["redis_db"],
            decode_responses=True
        )
        return client
    except ImportError:
        save_redis_log("Redis Client", "WARNING", "redis python library not installed, running in fallback memory mode")
        return None

def set_cache(key, value):
    cfg = load_redis_config()
    r = get_redis_client()
    if r:
        r.setex(key, cfg["cache_ttl_seconds"], json.dumps(value))
        save_redis_log("Set Cache", "SUCCESS", f"Key: {key}")
        return True
    return False

def get_cache(key):
    r = get_redis_client()
    if r:
        raw = r.get(key)
        if raw:
            return json.loads(raw)
    return None

def enqueue_job(queue_name, job_payload):
    r = get_redis_client()
    if r:
        job_data = json.dumps({
            "enqueued_at": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
            "payload": job_payload
        })
        r.rpush(queue_name, job_data)
        save_redis_log("Enqueue Job", "SUCCESS", f"Queue {queue_name}")
        return True
    return False

def dequeue_job(queue_name):
    r = get_redis_client()
    if r:
        raw = r.lpop(queue_name)
        if raw:
            return json.loads(raw)
    return None

def redis_health_check():
    r = get_redis_client()
    if not r:
        return False, "Redis library missing or client failed to create"
    try:
        r.ping()
        return True, "Redis connection OK"
    except Exception as e:
        return False, f"Redis ping failed: {str(e)}"

def main():
    init_redis_config()
    ok, msg = redis_health_check()
    print(f"Redis Health Check: {ok} | {msg}")

if __name__ == "__main__":
    main()
