import os
import psutil

PROTECTED_EXES = {
    "system", "system idle process", "registry", "memory compression",
    "smss.exe", "csrss.exe", "wininit.exe", "services.exe", "lsass.exe",
    "winlogon.exe", "fontdrvhost.exe", "dwm.exe", "svchost.exe", "sihost.exe",
    "taskhostw.exe", "explorer.exe", "ctfmon.exe", "runtimebroker.exe",
    "searchhost.exe", "startmenuexperiencehost.exe", "shellexperiencehost.exe",
    "securityhealthservice.exe", "msmpeng.exe", "nissrv.exe",
    "audiodg.exe", "conhost.exe", "dllhost.exe", "wmiprvse.exe",
    "librehardwaremonitor.exe", "adb.exe", "spoolsv.exe",
    "textinputhost.exe", "applicationframehost.exe",
}

FRIENDLY_NAMES = {
    "chrome.exe": "Google Chrome",
    "msedge.exe": "Microsoft Edge",
    "firefox.exe": "Firefox",
    "brave.exe": "Brave",
    "code.exe": "VS Code",
    "discord.exe": "Discord",
    "spotify.exe": "Spotify",
    "steam.exe": "Steam",
    "steamwebhelper.exe": "Steam Web",
    "powershell.exe": "PowerShell",
    "node.exe": "Node.js",
    "obs64.exe": "OBS Studio",
    "msedgewebview2.exe": "WebView2",
    "whatsapp.exe": "WhatsApp",
    "telegram.exe": "Telegram",
    "winword.exe": "Word",
    "excel.exe": "Excel",
}

SELF_PID = os.getpid()


def list_grouped_processes(limit=18):
    groups = {}
    cpu_count = psutil.cpu_count(logical=True) or 1
    for p in psutil.process_iter(["pid", "name", "memory_info", "cpu_percent"]):
        try:
            info = p.info
            pid = info["pid"]
            name = (info["name"] or "").strip()
            if not name or pid == 0 or pid == 4 or pid == SELF_PID:
                continue
            low = name.lower()
            mem = info["memory_info"]
            ram_mb = (mem.rss / (1024 * 1024)) if mem else 0.0
            cpu = (info["cpu_percent"] or 0.0) / cpu_count
            if ram_mb < 8 and cpu < 0.5:
                continue

            g = groups.get(low)
            if not g:
                g = {
                    "key": low,
                    "name": FRIENDLY_NAMES.get(low, name[:-4] if low.endswith(".exe") else name),
                    "exe": name,
                    "ramMb": 0.0,
                    "cpu": 0.0,
                    "count": 0,
                    "pids": [],
                    "protected": low in PROTECTED_EXES,
                }
                groups[low] = g
            g["ramMb"] += ram_mb
            g["cpu"] += cpu
            g["count"] += 1
            g["pids"].append({"pid": pid, "ramMb": round(ram_mb, 1), "cpu": round(cpu, 1)})
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue

    items = list(groups.values())
    items.sort(key=lambda x: (x["protected"], -x["ramMb"]))
    out = []
    for g in items[:limit]:
        g["ramMb"] = round(g["ramMb"], 1)
        g["cpu"] = round(g["cpu"], 1)
        g["pids"].sort(key=lambda x: -x["ramMb"])
        g["pids"] = g["pids"][:10]
        out.append(g)
    return out


def kill_process_or_group(exe: str = "", pid: int = 0):
    if pid:
        if pid == SELF_PID:
            return {"ok": False, "error": "Não é possível encerrar o próprio Deck"}
        try:
            p = psutil.Process(int(pid))
            if (p.name() or "").lower() in PROTECTED_EXES:
                return {"ok": False, "error": "Processo protegido do Windows"}
            p.terminate()
            return {"ok": True, "killed": 1}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    if exe:
        low = exe.strip().lower()
        if low in PROTECTED_EXES:
            return {"ok": False, "error": "Processo protegido do Windows"}
        killed = 0
        for p in psutil.process_iter(["pid", "name"]):
            try:
                if p.info["pid"] == SELF_PID:
                    continue
                if (p.info["name"] or "").lower() == low:
                    p.terminate()
                    killed += 1
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        if killed == 0:
            return {"ok": False, "error": "Nenhum processo encerrado (pode exigir Admin)"}
        return {"ok": True, "killed": killed}

    return {"ok": False, "error": "Informe pid ou exe"}
