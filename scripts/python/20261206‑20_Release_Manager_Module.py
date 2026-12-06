import os
import json
import subprocess
from datetime import datetime

RELEASE_CONFIG_PATH = "release_manager_config.json"
RELEASE_LOG_PATH = "release_manager_log.json"
RELEASE_NOTES_PATH = "RELEASE_NOTES.md"

def init_release_config():
    if not os.path.exists(RELEASE_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "release_version": "v1.0.0",
            "git_remote": "origin",
            "main_branch": "main"
        }
        with open(RELEASE_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_release_config():
    with open(RELEASE_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_release_log(release_version, status, message):
    log_data = []
    if os.path.exists(RELEASE_LOG_PATH):
        with open(RELEASE_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "release_version": release_version,
        "status": status,
        "message": message
    })
    with open(RELEASE_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-200:], f, indent=2)

def run_git_command(command_list):
    try:
        result = subprocess.run(command_list, capture_output=True, text=True, check=False)
        return f"STDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
    except Exception as e:
        return f"Command exception: {str(e)}"

def generate_release_notes(version, release_items):
    notes_content = f"""
# 🚀 Release Notes {version}
Release Date: {datetime.now().strftime("%Y‑%m‑%d")}

## ✨ New Features
"""
    for item in release_items:
        notes_content += f"- {item}\n"
    with open(RELEASE_NOTES_PATH, "w", encoding="utf-8") as f:
        f.write(notes_content)
    return notes_content

def create_release(version, release_items):
    cfg = load_release_config()
    generate_release_notes(version, release_items)
    run_git_command(["git", "add", RELEASE_NOTES_PATH])
    run_git_command(["git", "commit", "-m", f"release: {version}"])
    run_git_command(["git", "tag", version])
    run_git_command(["git", "push", cfg["git_remote"], version])
    save_release_log(version, "SUCCESS", f"Release {version} completed")
    return f"✅ Release {version} finished! Release notes saved to RELEASE_NOTES.md"

def main():
    init_release_config()
    print("✅ Release Manager Module Ready!")
    print(create_release("v1.0.0", ["Full AI Agent Mega System Release"]))

if __name__ == "__main__":
    main()
