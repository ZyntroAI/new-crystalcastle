import os
import json
import subprocess
from datetime import datetime

DEV_TOOLKIT_CONFIG_PATH = "dev_toolkit_config.json"
DEV_TOOLKIT_LOG_PATH = "dev_toolkit_log.json"

def init_dev_toolkit():
    if not os.path.exists(DEV_TOOLKIT_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "git_remote_name": "origin",
            "main_branch_name": "main",
            "auto_run_lint": True
        }
        with open(DEV_TOOLKIT_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_dev_toolkit_config():
    with open(DEV_TOOLKIT_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_dev_log(action, status, message):
    log_data = []
    if os.path.exists(DEV_TOOLKIT_LOG_PATH):
        with open(DEV_TOOLKIT_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "action": action,
        "status": status,
        "message": message
    })
    with open(DEV_TOOLKIT_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def run_git_command(command_list):
    try:
        result = subprocess.run(command_list, capture_output=True, text=True, check=False)
        return f"STDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
    except Exception as e:
        return f"Git command exception: {str(e)}"

def create_feature_branch(feature_name):
    cfg = load_dev_toolkit_config()
    branch_name = f"feature/{datetime.now().strftime('%Y%m%d')}_{feature_name.replace(' ','_')}"
    output = run_git_command(["git", "checkout", "-b", branch_name])
    save_dev_log("Create Feature Branch", "SUCCESS", f"Branch {branch_name} created. {output}")
    return f"✅ Created new feature branch: {branch_name}\n{output}"

def dev_commit_and_push(commit_message):
    cfg = load_dev_toolkit_config()
    run_git_command(["git", "add", "."])
    run_git_command(["git", "commit", "-m", commit_message])
    output = run_git_command(["git", "push", cfg["git_remote_name"]])
    save_dev_log("Commit & Push", "SUCCESS", output)
    return f"✅ Commit and push finished!\n{output}"

def main():
    init_dev_toolkit()
    print("✅ Dev Workflow Toolkit Module Ready!")
    print(create_feature_branch("new_feature_demo"))

if __name__ == "__main__":
    main()
