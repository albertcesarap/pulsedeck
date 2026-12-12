import json
import os
import subprocess
import time
import urllib.request
import webbrowser

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
USER_DATA_DIR = os.path.join(os.environ.get("APPDATA", BASE_DIR), "PulseDeck")
CONFIG_PATH = os.path.join(USER_DATA_DIR, "config.json")
PYTHONW = os.path.join(BASE_DIR, ".venv", "Scripts", "pythonw.exe")
APP_PY = os.path.join(BASE_DIR, "app.py")
CREATE_NO_WINDOW = 0x08000000


def get_port():
    try:
        with open(CONFIG_PATH, "r", encoding="utf-8") as f:
            return int(json.load(f).get("port", 8766))
    except Exception:
        return 8766


def is_alive(port=None):
    p = port or get_port()
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{p}/ping", timeout=1.0) as r:
            return r.status == 200
    except Exception:
        return False


def ensure_server(port=None):
    p = port or get_port()
    if is_alive(p):
        return True
    subprocess.Popen([PYTHONW, APP_PY], cwd=BASE_DIR, creationflags=CREATE_NO_WINDOW)
    for _ in range(25):
        time.sleep(0.25)
        if is_alive(p):
            return True
    return False


def open_app_window(url=None):
    if not url:
        url = f"http://127.0.0.1:{get_port()}/editor"
    browsers = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for exe in browsers:
        if os.path.isfile(exe):
            subprocess.Popen([exe, f"--app={url}", "--window-size=1220,760"])
            return
    webbrowser.open(url)


if __name__ == "__main__":
    p = get_port()
    ensure_server(p)
    open_app_window(f"http://127.0.0.1:{p}/editor")
