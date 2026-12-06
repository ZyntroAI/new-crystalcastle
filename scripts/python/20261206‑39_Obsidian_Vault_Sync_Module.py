import os
import json
from datetime import datetime

OBSIDIAN_CONFIG_PATH = "obsidian_vault_sync_config.json"
OBSIDIAN_LOG_PATH = "obsidian_vault_sync_log.json"

def init_obsidian_config():
    if not os.path.exists(OBSIDIAN_CONFIG_PATH):
        default_config = {
            "enabled": True,
            "vault_local_path": r"C:\Users\YOUR_USER\Documents\ObsidianVault",
            "target_import_folder_name": "DOLA_AI_Import",
            "export_to_kb_dropzone": True
        }
        with open(OBSIDIAN_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(default_config, f, indent=2)

def load_obsidian_config():
    with open(OBSIDIAN_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_obsidian_log(file_name, status, message):
    log_data = []
    if os.path.exists(OBSIDIAN_LOG_PATH):
        with open(OBSIDIAN_LOG_PATH, "r", encoding="utf-8") as f:
            log_data = json.load(f)
    log_data.append({
        "timestamp": datetime.now().strftime("%Y‑%m‑%d %H:%M:%S"),
        "file_name": file_name,
        "status": status,
        "message": message
    })
    with open(OBSIDIAN_LOG_PATH, "w", encoding="utf-8") as f:
        json.dump(log_data[-300:], f, indent=2)

def scan_vault_markdown_files():
    cfg = load_obsidian_config()
    vault_path = cfg["vault_local_path"]
    imported_count = 0
    if not os.path.exists(vault_path):
        save_obsidian_log("VAULT_PATH", "ERROR", "Obsidian vault path not found, please edit obsidian_vault_sync_config.json")
        return 0

    for root, dirs, files in os.walk(vault_path):
        for fname in files:
            if fname.lower().endswith(".md"):
                full_file_path = os.path.join(root, fname)
                if cfg["export_to_kb_dropzone"]:
                    dest_path = os.path.join("kb_import_dropzone", fname)
                    with open(full_file_path, "r", encoding="utf‑8") as src_f:
                        content = src_f.read()
                    with open(dest_path, "w", encoding="utf‑8") as dest_f:
                        dest_f.write(content)
                    imported_count += 1
                    save_obsidian_log(fname, "SUCCESS", "Markdown file copied from Obsidian vault into knowledge base dropzone")
    return imported_count

def write_note_into_vault(note_title, note_content):
    cfg = load_obsidian_config()
    target_folder = os.path.join(cfg["vault_local_path"], cfg["target_import_folder_name"])
    os.makedirs(target_folder, exist_ok=True)
    safe_filename = note_title.replace(" ", "_").replace("/", "_") + ".md"
    full_note_path = os.path.join(target_folder, safe_filename)
    with open(full_note_path, "w", encoding="utf‑8") as f:
        f.write(note_content)
    save_obsidian_log(safe_filename, "SUCCESS", "New note written into Obsidian vault")
    return f"✅ Note saved to Obsidian vault: {safe_filename}"

def main():
    init_obsidian_config()
    print("✅ Obsidian Vault Sync Module Ready")
    imported = scan_vault_markdown_files()
    print(f"Total markdown files imported to KB dropzone: {imported}")

if __name__ == "__main__":
    main()
