import ctypes
import os
import subprocess
import webbrowser

CREATE_NO_WINDOW = 0x08000000
KEYEVENTF_EXTENDEDKEY = 0x0001
KEYEVENTF_KEYUP = 0x0002

user32 = ctypes.windll.user32

VK_MAP = {
    "volup": 0xAF,
    "voldown": 0xAE,
    "mute": 0xAD,
    "next": 0xB0,
    "prev": 0xB1,
    "playpause": 0xB3,
    "stop": 0xB2,
    "win": 0x5B,
    "ctrl": 0x11,
    "alt": 0x12,
    "shift": 0x10,
    "esc": 0x1B,
    "tab": 0x09,
    "enter": 0x0D,
    "space": 0x20,
    "d": 0x44,
    "s": 0x53,
    "l": 0x4C,
    "m": 0x4D,
    "e": 0x45,
}
EXTENDED_VKS = {0xAF, 0xAE, 0xAD, 0xB0, 0xB1, 0xB2, 0xB3, 0x5B}


def _press_vks(vks):
    for vk in vks:
        flags = KEYEVENTF_EXTENDEDKEY if vk in EXTENDED_VKS else 0
        user32.keybd_event(vk, 0, flags, 0)
    for vk in reversed(vks):
        flags = KEYEVENTF_KEYUP | (KEYEVENTF_EXTENDEDKEY if vk in EXTENDED_VKS else 0)
        user32.keybd_event(vk, 0, flags, 0)


def send_media_key(key: str):
    vk = VK_MAP.get(key.lower())
    if not vk:
        return {"ok": False, "error": f"Tecla de mídia inválida: {key}"}
    _press_vks([vk])
    return {"ok": True}


def send_hotkey(keys: str):
    parts = [p.strip().lower() for p in keys.split("+") if p.strip()]
    vks = []
    for p in parts:
        if p in VK_MAP:
            vks.append(VK_MAP[p])
        elif len(p) == 1:
            vks.append(ord(p.upper()))
        elif p.startswith("f") and p[1:].isdigit():
            vks.append(0x6F + int(p[1:]))
    if not vks:
        return {"ok": False, "error": f"Atalho inválido: {keys}"}
    _press_vks(vks)
    return {"ok": True}


def run_action(action: dict):
    if not action or action.get("type") in (None, "none"):
        return {"ok": True}
    atype = action.get("type")

    try:
        if atype == "media":
            return send_media_key(str(action.get("key", "")))

        if atype == "hotkey":
            return send_hotkey(str(action.get("keys", "")))

        if atype == "url":
            url = str(action.get("url", "")).strip()
            if not url:
                return {"ok": False, "error": "URL vazia"}
            webbrowser.open(url)
            return {"ok": True}

        if atype == "app":
            path = str(action.get("path", "")).strip()
            args = str(action.get("args", "")).strip()
            if not path:
                return {"ok": False, "error": "Caminho vazio"}
            if not args:
                os.startfile(path)
            else:
                subprocess.Popen(f'"{path}" {args}', shell=True, creationflags=CREATE_NO_WINDOW)
            return {"ok": True}

        if atype == "command":
            cmd = str(action.get("command", "")).strip()
            if not cmd:
                return {"ok": False, "error": "Comando vazio"}
            subprocess.Popen(["cmd.exe", "/c", cmd], creationflags=CREATE_NO_WINDOW)
            return {"ok": True}

        if atype == "system":
            sc = str(action.get("cmd", "")).lower()
            if sc == "lock":
                user32.LockWorkStation()
                return {"ok": True}
            if sc == "taskmgr":
                subprocess.Popen(["cmd.exe", "/c", "start", "", "taskmgr.exe"], creationflags=CREATE_NO_WINDOW)
                return {"ok": True}
            if sc == "volmixer":
                subprocess.Popen(["cmd.exe", "/c", "start", "", "sndvol.exe"], creationflags=CREATE_NO_WINDOW)
                return {"ok": True}
            if sc == "calc":
                subprocess.Popen(["cmd.exe", "/c", "start", "", "calc.exe"], creationflags=CREATE_NO_WINDOW)
                return {"ok": True}
            if sc == "explorer":
                subprocess.Popen(["explorer.exe"])
                return {"ok": True}
            if sc == "settings":
                os.startfile("ms-settings:")
                return {"ok": True}
            return {"ok": False, "error": f"Comando de sistema desconhecido: {sc}"}

        return {"ok": False, "error": f"Tipo de ação desconhecido: {atype}"}
    except Exception as e:
        return {"ok": False, "error": str(e)}
