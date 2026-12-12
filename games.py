import base64
import io
import json
import os
import re
import subprocess
import threading
import time
import urllib.parse
import urllib.request
import winreg
import xml.etree.ElementTree as ET
from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
USER_DATA_DIR = os.path.join(os.environ.get("APPDATA", BASE_DIR), "PulseDeck")
ART_CACHE_DIR = os.path.join(USER_DATA_DIR, "art-cache")

CREATE_NO_WINDOW = 0x08000000

STEAM_IGNORE_IDS = {
    "228980",   # Steamworks Common Redistributables
    "1070560",  # Steam Linux Runtime
    "1391110",  # Steam Linux Runtime - Soldier
    "1628350",  # Steam Linux Runtime - Sniper
    "1493710",  # Proton Experimental
}

RIOT_NAMES = {
    "league_of_legends": ("League of Legends", "#C89B3C"),
    "valorant": ("VALORANT", "#FF4655"),
    "bacon": ("Legends of Runeterra", "#D4A44C"),
    "lion": ("2XKO", "#B7FF00"),
}

KNOWN_LAUNCHERS = [
    {
        "id": "launcher:steam",
        "name": "Steam",
        "color": "#1B9CFC",
        "tag": "STEAM",
        "reg": (winreg.HKEY_CURRENT_USER, r"Software\Valve\Steam", "SteamExe"),
        "paths": [
            r"C:\Program Files (x86)\Steam\steam.exe",
            r"C:\Program Files\Steam\steam.exe",
        ],
        "shortcuts": ["Steam.lnk"],
    },
    {
        "id": "launcher:epic",
        "name": "Epic Games",
        "color": "#E5E7EB",
        "tag": "EPIC",
        "paths": [
            os.path.expandvars(r"%LOCALAPPDATA%\Epic Games\Launcher\EpicGamesLauncher.exe"),
            r"C:\Program Files (x86)\Epic Games\Launcher\Portal\Binaries\Win32\EpicGamesLauncher.exe",
            r"C:\Program Files (x86)\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe",
            r"C:\Program Files\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe",
        ],
        "shortcuts": ["Epic Games Launcher.lnk"],
    },
    {
        "id": "launcher:riot",
        "name": "Riot Client",
        "color": "#EB0029",
        "tag": "RIOT",
        "riot_json": r"C:\ProgramData\Riot Games\RiotClientInstalls.json",
        "paths": [r"C:\Riot Games\Riot Client\RiotClientServices.exe"],
        "shortcuts": ["Riot Client.lnk", "Cliente Riot.lnk"],
    },
    {
        "id": "launcher:xbox",
        "name": "Xbox",
        "color": "#107C10",
        "tag": "XBOX",
        "uri": "xbox:",
        "appx_check": "Microsoft.GamingApp",
    },
    {
        "id": "launcher:ea",
        "name": "EA App",
        "color": "#FF4747",
        "tag": "EA",
        "paths": [r"C:\Program Files\Electronic Arts\EA Desktop\EA Desktop\EADesktop.exe"],
        "shortcuts": ["EA.lnk", "EA app.lnk"],
    },
    {
        "id": "launcher:ubisoft",
        "name": "Ubisoft",
        "color": "#0070FF",
        "tag": "UBI",
        "paths": [r"C:\Program Files (x86)\Ubisoft\Ubisoft Game Launcher\UbisoftConnect.exe"],
        "shortcuts": ["Ubisoft Connect.lnk"],
    },
    {
        "id": "launcher:battlenet",
        "name": "Battle.net",
        "color": "#00AEFF",
        "tag": "BNET",
        "paths": [r"C:\Program Files (x86)\Battle.net\Battle.net Launcher.exe"],
        "shortcuts": ["Battle.net.lnk"],
    },
    {
        "id": "launcher:gog",
        "name": "GOG Galaxy",
        "color": "#9B59B6",
        "tag": "GOG",
        "paths": [r"C:\Program Files (x86)\GOG Galaxy\GalaxyClient.exe"],
        "shortcuts": ["GOG GALAXY.lnk"],
    },
    {
        "id": "launcher:rockstar",
        "name": "Rockstar",
        "color": "#FFAB00",
        "tag": "R*",
        "paths": [r"C:\Program Files\Rockstar Games\Launcher\Launcher.exe"],
        "shortcuts": ["Rockstar Games Launcher.lnk"],
    },
    {
        "id": "launcher:minecraft",
        "name": "Minecraft",
        "color": "#3C8527",
        "tag": "MC",
        "paths": [r"C:\XboxGames\Minecraft Launcher\Content\Minecraft.exe"],
        "shortcuts": ["Minecraft Launcher.lnk"],
    },
    {
        "id": "launcher:playnite",
        "name": "Playnite",
        "color": "#F39C12",
        "tag": "PLAY",
        "paths": [os.path.expandvars(r"%LOCALAPPDATA%\Playnite\Playnite.DesktopApp.exe")],
        "shortcuts": ["Playnite.lnk"],
    },
]


def _img_to_b64(path: str, max_w=260, max_h=140, mode="cover"):
    if not path or not os.path.isfile(path):
        return ""
    try:
        img = Image.open(path)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGBA")
        if mode == "icon":
            img.thumbnail((96, 96), Image.LANCZOS)
            out = io.BytesIO()
            img.save(out, format="PNG")
            return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode("ascii")
        img = img.convert("RGB")
        img.thumbnail((max_w, max_h), Image.LANCZOS)
        out = io.BytesIO()
        img.save(out, format="JPEG", quality=80)
        return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode("ascii")
    except Exception:
        return ""


def _read_reg_str(root, subkey, value_name):
    try:
        with winreg.OpenKey(root, subkey) as k:
            val, _ = winreg.QueryValueEx(k, value_name)
            return str(val)
    except Exception:
        return ""


def _find_shortcut(names):
    roots = [
        r"C:\ProgramData\Microsoft\Windows\Start Menu\Programs",
        os.path.expandvars(r"%APPDATA%\Microsoft\Windows\Start Menu\Programs"),
        r"C:\Users\Public\Desktop",
        os.path.expandvars(r"%USERPROFILE%\Desktop"),
        os.path.expandvars(r"%USERPROFILE%\OneDrive\Desktop"),
        os.path.expandvars(r"%USERPROFILE%\OneDrive\Área de Trabalho"),
    ]
    low_names = {n.lower() for n in names}
    for r in roots:
        if not os.path.isdir(r):
            continue
        for dirpath, dirnames, filenames in os.walk(r):
            depth = dirpath[len(r):].count(os.sep)
            if depth > 2:
                dirnames[:] = []
                continue
            for fn in filenames:
                if fn.lower() in low_names:
                    return os.path.join(dirpath, fn)
    return ""


class GamesMonitor:
    def __init__(self, on_change=None):
        self.on_change = on_change
        self._stop = threading.Event()
        self._lock = threading.Lock()
        self._img_cache = {}
        self._launch_map = {}
        self.latest = {"launchers": [], "games": [], "updatedAt": 0}
        self._has_xbox_app = None

    def _cached_img(self, path, mode="cover"):
        if not path or not os.path.isfile(path):
            return ""
        try:
            mt = os.path.getmtime(path)
            key = (path, mode)
            cached = self._img_cache.get(key)
            if cached and cached[0] == mt:
                return cached[1]
            b64 = _img_to_b64(path, mode=mode)
            self._img_cache[key] = (mt, b64)
            return b64
        except Exception:
            return ""

    def _find_steam_art(self, steam_root, appid):
        cache_dir = os.path.join(steam_root, "appcache", "librarycache")
        app_dir = os.path.join(cache_dir, str(appid))
        candidates = []
        if os.path.isdir(app_dir):
            for dp, _, fns in os.walk(app_dir):
                for fn in fns:
                    low = fn.lower()
                    if not low.endswith((".jpg", ".jpeg", ".png")):
                        continue
                    fp = os.path.join(dp, fn)
                    if "library_header" in low or low == "header.jpg":
                        candidates.insert(0, (0, fp))
                    elif "library_hero.jpg" == low:
                        candidates.append((1, fp))
                    elif "library_capsule" in low:
                        candidates.append((2, fp))
                    elif "blur" not in low and "logo" not in low:
                        candidates.append((3, fp))
        for suffix in ("_header.jpg", "_library_hero.jpg", "_library_600x900.jpg"):
            fp = os.path.join(cache_dir, f"{appid}{suffix}")
            if os.path.isfile(fp):
                candidates.append((0 if "header" in suffix else 2, fp))
        if not candidates:
            return ""
        candidates.sort(key=lambda x: x[0])
        return self._cached_img(candidates[0][1], mode="cover")

    def _scan_steam(self):
        games = []
        steam_root = _read_reg_str(winreg.HKEY_CURRENT_USER, r"Software\Valve\Steam", "SteamPath")
        if not steam_root or not os.path.isdir(steam_root):
            steam_root = r"C:\Program Files (x86)\Steam"
        if not os.path.isdir(steam_root):
            return games

        libs = [steam_root]
        vdf = os.path.join(steam_root, "steamapps", "libraryfolders.vdf")
        if os.path.isfile(vdf):
            try:
                txt = open(vdf, "r", encoding="utf-8", errors="replace").read()
                for m in re.finditer(r'"path"\s+"([^"]+)"', txt):
                    p = m.group(1).replace("\\\\", "\\")
                    if os.path.isdir(p) and p.lower() not in [x.lower() for x in libs]:
                        libs.append(p)
            except Exception:
                pass

        seen = set()
        for lib in libs:
            sa = os.path.join(lib, "steamapps")
            if not os.path.isdir(sa):
                continue
            for fn in os.listdir(sa):
                if not (fn.startswith("appmanifest_") and fn.endswith(".acf")):
                    continue
                fp = os.path.join(sa, fn)
                try:
                    txt = open(fp, "r", encoding="utf-8", errors="replace").read()
                    mid = re.search(r'"appid"\s+"(\d+)"', txt)
                    mnm = re.search(r'"name"\s+"([^"]+)"', txt)
                    if not mid or not mnm:
                        continue
                    appid = mid.group(1)
                    name = mnm.group(1).strip()
                    if appid in STEAM_IGNORE_IDS or appid in seen:
                        continue
                    if any(skip in name.lower() for skip in ("redistributable", "proton ", "steam linux runtime", "dedicated server")):
                        continue
                    seen.add(appid)
                    gid = f"steam:{appid}"
                    art = self._find_steam_art(steam_root, appid)
                    games.append({
                        "id": gid,
                        "name": name,
                        "store": "STEAM",
                        "color": "#1B9CFC",
                        "art": art,
                        "artType": "cover" if art else "none",
                        "_launch": {"kind": "uri", "target": f"steam://rungameid/{appid}"},
                    })
                except Exception:
                    continue
        return games

    def _download_cover_cached(self, cache_key: str, url: str):
        if not url:
            return ""
        try:
            os.makedirs(ART_CACHE_DIR, exist_ok=True)
            safe = re.sub(r"[^a-zA-Z0-9_-]", "_", cache_key)
            fp = os.path.join(ART_CACHE_DIR, f"{safe}.jpg")
            if not os.path.isfile(fp):
                req = urllib.request.Request(url, headers={"User-Agent": "PulseDeck/1.0"})
                with urllib.request.urlopen(req, timeout=6) as r:
                    raw = r.read()
                img = Image.open(io.BytesIO(raw)).convert("RGB")
                img.thumbnail((280, 160), Image.LANCZOS)
                img.save(fp, format="JPEG", quality=82)
            return self._cached_img(fp, mode="cover")
        except Exception:
            return ""

    def _scan_epic(self):
        games = []
        seen_ids = set()

        # 1) Epic Games Launcher v2 (%LOCALAPPDATA%\com.epicgames.eglv2\installations.jsonl)
        eglv2_dir = os.path.expandvars(r"%LOCALAPPDATA%\com.epicgames.eglv2")
        jsonl_path = os.path.join(eglv2_dir, "installations.jsonl")
        if os.path.isfile(jsonl_path):
            catalog_items = {}
            cat_path = os.path.join(eglv2_dir, "cache", "prod", "catalog-cache.json")
            if os.path.isfile(cat_path):
                try:
                    raw_cat = json.load(open(cat_path, "r", encoding="utf-8", errors="replace"))

                    def index_cat(obj):
                        if isinstance(obj, dict):
                            it = obj.get("item")
                            if isinstance(it, dict) and it.get("id") and it.get("title"):
                                catalog_items[str(it["id"])] = it
                            for v in obj.values():
                                if isinstance(v, dict):
                                    index_cat(v)

                    index_cat(raw_cat)
                except Exception:
                    pass

            latest_by_inst = {}
            try:
                with open(jsonl_path, "r", encoding="utf-8", errors="replace") as f:
                    for line in f:
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            rec = json.loads(line)
                        except Exception:
                            continue
                        iid = rec.get("installationId")
                        if not iid:
                            continue
                        if rec.get("removed") or rec.get("deleted") or rec.get("uninstalled"):
                            latest_by_inst.pop(iid, None)
                        else:
                            latest_by_inst[iid] = rec
            except Exception:
                pass

            for iid, rec in latest_by_inst.items():
                if not rec.get("complete"):
                    continue
                gdir = rec.get("dir") or ""
                if gdir and not os.path.isdir(gdir):
                    continue
                ns = rec.get("namespace") or ""
                item_id = rec.get("itemId") or ""
                art_id = rec.get("artifactId") or ""
                if not (ns and item_id and art_id):
                    continue
                cat = catalog_items.get(item_id) or {}
                title = (cat.get("title") or os.path.basename(gdir.rstrip("\\/")) or art_id).strip()
                art = ""
                cover_url = ""
                for ki in (cat.get("keyImages") or []):
                    t = ki.get("type") or ""
                    if t in ("DieselGameBox", "OfferImageWide", "Thumbnail"):
                        cover_url = ki.get("url") or ""
                        if t == "DieselGameBox":
                            break
                if cover_url:
                    art = self._download_cover_cached(f"epic_{item_id}", cover_url)
                gid = f"epic:{item_id}"
                seen_ids.add(gid)
                uri = f"com.epicgames.launcher://apps/{ns}:{item_id}:{art_id}?action=launch"
                games.append({
                    "id": gid,
                    "name": title,
                    "store": "EPIC",
                    "color": "#E5E7EB",
                    "art": art,
                    "artType": "cover" if art else "none",
                    "_launch": {"kind": "uri", "target": uri},
                })

        # 2) Classic Epic Games Launcher v1 (C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests\*.item)
        mdir = r"C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests"
        if os.path.isdir(mdir):
            for fn in os.listdir(mdir):
                if not fn.endswith(".item"):
                    continue
                try:
                    d = json.load(open(os.path.join(mdir, fn), "r", encoding="utf-8", errors="replace"))
                    if d.get("bIsIncompleteInstall"):
                        continue
                    app_name = d.get("AppName") or ""
                    disp = (d.get("DisplayName") or app_name).strip()
                    if not app_name or not disp:
                        continue
                    cat_ns = d.get("CatalogNamespace") or ""
                    cat_id = d.get("CatalogItemId") or ""
                    gid = f"epic:{cat_id or app_name}"
                    if gid in seen_ids:
                        continue
                    seen_ids.add(gid)
                    if cat_ns and cat_id:
                        uri = f"com.epicgames.launcher://apps/{cat_ns}%3A{cat_id}%3A{app_name}?action=launch&silent=true"
                    else:
                        uri = f"com.epicgames.launcher://apps/{urllib.parse.quote(app_name)}?action=launch&silent=true"
                    games.append({
                        "id": gid,
                        "name": disp,
                        "store": "EPIC",
                        "color": "#E5E7EB",
                        "art": "",
                        "artType": "none",
                        "_launch": {"kind": "uri", "target": uri},
                    })
                except Exception:
                    continue
        return games

    def _scan_riot(self):
        games = []
        riot_exe = ""
        rj = r"C:\ProgramData\Riot Games\RiotClientInstalls.json"
        if os.path.isfile(rj):
            try:
                d = json.load(open(rj, "r", encoding="utf-8", errors="replace"))
                riot_exe = d.get("rc_live") or d.get("rc_default") or ""
            except Exception:
                pass
        meta = r"C:\ProgramData\Riot Games\Metadata"
        if not os.path.isdir(meta):
            return games
        for folder in os.listdir(meta):
            if not folder.endswith(".live"):
                continue
            prod = folder[:-5]
            if not prod or prod.lower().startswith("riot"):
                continue
            full = os.path.join(meta, folder)
            if not os.path.isdir(full):
                continue
            if not (os.path.isfile(os.path.join(full, f"{folder}.ok")) or os.path.isfile(os.path.join(full, f"{folder}.manifest"))):
                continue
            name, color = RIOT_NAMES.get(prod.lower(), (prod.replace("_", " ").title(), "#EB0029"))
            ico_path = os.path.join(full, f"{folder}.ico")
            art = self._cached_img(ico_path, mode="icon")
            if riot_exe and os.path.isfile(riot_exe):
                launch = {"kind": "exe", "target": riot_exe, "args": [f"--launch-product={prod}", "--launch-patchline=live"]}
            else:
                sc = _find_shortcut([f"{name}.lnk"])
                if not sc:
                    continue
                launch = {"kind": "file", "target": sc}
            games.append({
                "id": f"riot:{prod}",
                "name": name,
                "store": "RIOT",
                "color": color,
                "art": art,
                "artType": "icon" if art else "none",
                "_launch": launch,
            })
        return games

    def _scan_xbox(self):
        games = []
        for drive in ("C", "D", "E", "F", "G"):
            root = f"{drive}:\\XboxGames"
            if not os.path.isdir(root):
                continue
            for entry in os.listdir(root):
                content = os.path.join(root, entry, "Content")
                cfg_xml = os.path.join(content, "MicrosoftGame.config")
                if not os.path.isfile(cfg_xml):
                    continue
                try:
                    tree = ET.parse(cfg_xml)
                    r = tree.getroot()
                    sv = r.find("ShellVisuals")
                    disp = (sv.attrib.get("DefaultDisplayName") if sv is not None else "") or entry
                    if disp.startswith("ms-resource:"):
                        disp = entry
                    logo = ""
                    if sv is not None:
                        for attr in ("StoreLogo", "Square150x150Logo", "SplashScreenImage", "Square44x44Logo"):
                            rel = sv.attrib.get(attr)
                            if rel:
                                lp = os.path.join(content, rel)
                                if os.path.isfile(lp):
                                    logo = self._cached_img(lp, mode="icon")
                                    break
                    exe_el = r.find(".//Executable")
                    exe_rel = exe_el.attrib.get("Name") if exe_el is not None else ""
                    exe_full = os.path.join(content, exe_rel) if exe_rel else ""
                    if not exe_full or not os.path.isfile(exe_full):
                        continue
                    games.append({
                        "id": f"xbox:{entry.lower()}",
                        "name": disp.strip(),
                        "store": "XBOX",
                        "color": "#107C10",
                        "art": logo,
                        "artType": "icon" if logo else "none",
                        "_launch": {"kind": "file", "target": exe_full},
                    })
                except Exception:
                    continue
        return games

    def _check_xbox_app(self):
        if self._has_xbox_app is not None:
            return self._has_xbox_app
        try:
            out = subprocess.check_output(
                ["powershell.exe", "-NoProfile", "-Command", "(Get-AppxPackage -Name Microsoft.GamingApp).Name"],
                timeout=4,
                creationflags=CREATE_NO_WINDOW,
            ).decode("utf-8", errors="replace").strip()
            self._has_xbox_app = bool(out)
        except Exception:
            self._has_xbox_app = False
        return self._has_xbox_app

    def _scan_launchers(self):
        found = []
        for spec in KNOWN_LAUNCHERS:
            launch = None
            if "uri" in spec and spec.get("appx_check") == "Microsoft.GamingApp":
                if self._check_xbox_app():
                    launch = {"kind": "uri", "target": spec["uri"]}
            if not launch and "riot_json" in spec and os.path.isfile(spec["riot_json"]):
                try:
                    d = json.load(open(spec["riot_json"], "r", encoding="utf-8", errors="replace"))
                    p = d.get("rc_live") or d.get("rc_default") or ""
                    if p and os.path.isfile(p):
                        launch = {"kind": "exe", "target": p, "args": []}
                except Exception:
                    pass
            if not launch and "reg" in spec:
                p = _read_reg_str(*spec["reg"]).replace("/", "\\")
                if p and os.path.isfile(p):
                    launch = {"kind": "file", "target": p}
            if not launch:
                for p in spec.get("paths", []):
                    if p and os.path.isfile(p):
                        launch = {"kind": "file", "target": p}
                        break
            if not launch and spec.get("shortcuts"):
                sc = _find_shortcut(spec["shortcuts"])
                if sc:
                    launch = {"kind": "file", "target": sc}
            if launch:
                found.append({
                    "id": spec["id"],
                    "name": spec["name"],
                    "tag": spec["tag"],
                    "color": spec["color"],
                    "_launch": launch,
                })
        return found

    def rescan(self):
        launchers = self._scan_launchers()
        games = []
        games.extend(self._scan_steam())
        games.extend(self._scan_riot())
        games.extend(self._scan_epic())
        games.extend(self._scan_xbox())
        games.sort(key=lambda g: g["name"].lower())

        launch_map = {}
        pub_launchers = []
        for l in launchers:
            launch_map[l["id"]] = l["_launch"]
            pub_launchers.append({k: v for k, v in l.items() if k != "_launch"})

        pub_games = []
        for g in games:
            launch_map[g["id"]] = g["_launch"]
            pub_games.append({k: v for k, v in g.items() if k != "_launch"})

        snap = {
            "launchers": pub_launchers,
            "games": pub_games,
            "updatedAt": int(time.time() * 1000),
        }
        changed = False
        with self._lock:
            prev_ids = ([x["id"] for x in self.latest["launchers"]], [x["id"] for x in self.latest["games"]])
            new_ids = ([x["id"] for x in pub_launchers], [x["id"] for x in pub_games])
            changed = prev_ids != new_ids
            self._launch_map = launch_map
            self.latest = snap

        if changed and self.on_change:
            self.on_change(snap)
        return snap

    def launch(self, item_id: str):
        with self._lock:
            spec = self._launch_map.get(item_id)
        if not spec:
            return {"ok": False, "error": "Jogo ou launcher não encontrado"}
        try:
            kind = spec["kind"]
            target = spec["target"]
            if kind == "uri":
                os.startfile(target)
            elif kind == "file":
                os.startfile(target)
            elif kind == "exe":
                subprocess.Popen([target] + list(spec.get("args") or []), creationflags=CREATE_NO_WINDOW)
            else:
                return {"ok": False, "error": "Tipo de execução inválido"}
            return {"ok": True}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    def start(self):
        threading.Thread(target=self._loop, daemon=True).start()

    def stop(self):
        self._stop.set()

    def _loop(self):
        while not self._stop.is_set():
            try:
                self.rescan()
            except Exception:
                pass
            self._stop.wait(60)
