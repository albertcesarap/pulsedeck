import hmac
import json
import mimetypes
import os
import queue
import secrets
import subprocess
import threading
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from actions import run_action, send_media_key
from processes import kill_process_or_group, list_grouped_processes

CREATE_NO_WINDOW = 0x08000000

CSP = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; "
    "connect-src 'self'; "
    "font-src 'self'; "
    "object-src 'none'; "
    "base-uri 'none'; "
    "frame-ancestors 'none'"
)


class DeckHTTPServer:
    def __init__(self, base_dir, config_path, telemetry, media, adb, games=None, on_open_phone=None):
        self.base_dir = base_dir
        self.static_dir = os.path.join(base_dir, "static")
        self.config_path = config_path
        self.telemetry = telemetry
        self.media = media
        self.adb = adb
        self.games = games
        self.on_open_phone = on_open_phone

        self.token = secrets.token_hex(32)
        self.boot_id = secrets.token_hex(6)
        self._lock = threading.Lock()
        self.config = self._load_config()
        self.port = int(self.config.get("port", 8766))

        self._sse_clients = set()
        self._sse_lock = threading.Lock()
        self._httpd = None

    def _load_config(self):
        with open(self.config_path, "r", encoding="utf-8") as f:
            cfg = json.load(f)
        if not isinstance(cfg.get("trays"), list) or not cfg["trays"]:
            cfg["trays"] = [{"id": "tray_atalhos", "name": "Atalhos", "buttons": cfg.get("buttons") or []}]
        return cfg

    def get_config(self):
        with self._lock:
            return self.config

    def save_config(self, new_cfg):
        with self._lock:
            merged = dict(self.config)
            for k in ("name", "accent", "trays", "buttons", "quickActions", "weather", "lhmUrl", "phoneBrowser", "autoOpenOnPhone", "hiddenGames"):
                if k in new_cfg:
                    merged[k] = new_cfg[k]
            if not isinstance(merged.get("trays"), list) or not merged["trays"]:
                merged["trays"] = [{"id": "tray_atalhos", "name": "Atalhos", "buttons": merged.get("buttons") or []}]
            merged.pop("buttons", None)
            self.config = merged
            with open(self.config_path, "w", encoding="utf-8") as f:
                json.dump(self.config, f, ensure_ascii=False, indent=2)
        if "weather" in new_cfg and self.telemetry:
            threading.Thread(target=self.telemetry._poll_weather_once, daemon=True).start()
        self.broadcast("config", self.public_config())
        if "hiddenGames" in new_cfg and self.games:
            self.broadcast("games", self.filtered_games())
        return self.public_config()

    def filtered_games(self):
        base = self.games.latest if self.games else {"launchers": [], "games": []}
        hidden = set(self.get_config().get("hiddenGames") or [])
        return {
            "launchers": base.get("launchers", []),
            "games": [g for g in base.get("games", []) if g.get("id") not in hidden],
            "allGames": base.get("games", []),
            "hiddenGames": list(hidden),
            "updatedAt": base.get("updatedAt", 0),
        }

    def public_config(self):
        cfg = self.get_config()
        trays_pub = []
        for tr in cfg.get("trays", []):
            btns_pub = []
            for b in tr.get("buttons", []):
                if not b:
                    btns_pub.append(None)
                else:
                    btns_pub.append({
                        "id": b.get("id"),
                        "label": b.get("label", ""),
                        "color": b.get("color", "#0A84FF"),
                        "icon": b.get("icon"),
                        "confirm": bool(b.get("confirm", False)),
                        "hasLong": bool(b.get("action2") and b["action2"].get("type") not in (None, "none")),
                    })
            trays_pub.append({
                "id": tr.get("id") or "tray",
                "name": tr.get("name") or "Atalhos",
                "buttons": btns_pub,
            })
        return {
            "bootId": self.boot_id,
            "name": cfg.get("name", "PULSEDECK"),
            "accent": cfg.get("accent", "#FF7A1A"),
            "weather": cfg.get("weather", {}),
            "trays": trays_pub,
            "quickActions": [
                {
                    "id": q.get("id"),
                    "label": q.get("label", ""),
                    "icon": q.get("icon", "star"),
                    "color": q.get("color", "#0A84FF"),
                    "confirm": bool(q.get("confirm", False)),
                }
                for q in cfg.get("quickActions", [])
            ],
        }

    def broadcast(self, event_name, payload):
        msg = f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n".encode("utf-8")
        dead = []
        with self._sse_lock:
            for q in self._sse_clients:
                try:
                    q.put_nowait(msg)
                except queue.Full:
                    dead.append(q)
            for q in dead:
                self._sse_clients.discard(q)

    def client_count(self):
        with self._sse_lock:
            return len(self._sse_clients)

    def disconnect_all_sse(self):
        with self._sse_lock:
            for q in list(self._sse_clients):
                try:
                    q.put_nowait(None)
                except Exception:
                    pass

    def start(self):
        srv = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def log_message(self, fmt, *args):
                pass

            def _is_host_allowed(self):
                host = (self.headers.get("Host") or "").strip().lower()
                return host in (f"127.0.0.1:{srv.port}", f"localhost:{srv.port}", "127.0.0.1:8766", "localhost:8766")

            def _is_origin_allowed(self):
                origin = (self.headers.get("Origin") or "").strip().lower()
                if not origin:
                    return True
                return origin in (f"http://127.0.0.1:{srv.port}", f"http://localhost:{srv.port}", "http://127.0.0.1:8766", "http://localhost:8766")

            def _token_ok(self, qs):
                tok = self.headers.get("X-Deck-Token") or (qs.get("t", [""])[0])
                return bool(tok) and hmac.compare_digest(tok, srv.token)

            def _send_bytes(self, code, data: bytes, ctype: str, extra=None):
                self.send_response(code)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Connection", "close")
                self.send_header("Cache-Control", "no-store")
                self.send_header("X-Content-Type-Options", "nosniff")
                self.send_header("X-Frame-Options", "DENY")
                self.send_header("Referrer-Policy", "no-referrer")
                if extra:
                    for k, v in extra.items():
                        self.send_header(k, v)
                self.end_headers()
                self.wfile.write(data)
                self.close_connection = True

            def _send_json(self, code, obj):
                raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
                self._send_bytes(code, raw, "application/json; charset=utf-8")

            def _read_json(self, max_bytes=2_500_000):
                cl = int(self.headers.get("Content-Length") or "0")
                if cl < 0 or cl > max_bytes:
                    raise ValueError("Payload muito grande")
                body = self.rfile.read(cl) if cl > 0 else b"{}"
                return json.loads(body.decode("utf-8"))

            def do_GET(self):
                if not self._is_host_allowed():
                    return self._send_json(403, {"ok": False, "error": "Host inválido"})

                parsed = urlparse(self.path)
                p = parsed.path
                qs = parse_qs(parsed.query)

                if p == "/ping":
                    return self._send_json(200, {"app": "pulsedeck", "bootId": srv.boot_id})

                if p in ("/", "/index.html"):
                    fp = os.path.join(srv.static_dir, "index.html")
                    html = open(fp, "r", encoding="utf-8").read().replace("__DECK_TOKEN__", srv.token)
                    return self._send_bytes(200, html.encode("utf-8"), "text/html; charset=utf-8", {"Content-Security-Policy": CSP})

                if p in ("/editor", "/editor.html"):
                    fp = os.path.join(srv.static_dir, "editor.html")
                    html = open(fp, "r", encoding="utf-8").read().replace("__DECK_TOKEN__", srv.token)
                    return self._send_bytes(200, html.encode("utf-8"), "text/html; charset=utf-8", {"Content-Security-Policy": CSP})

                if p.startswith("/static/"):
                    rel = os.path.normpath(p[len("/static/"):]).lstrip("\\/")
                    fp = os.path.abspath(os.path.join(srv.static_dir, rel))
                    if not fp.startswith(os.path.abspath(srv.static_dir)) or not os.path.isfile(fp):
                        return self._send_json(404, {"ok": False, "error": "Não encontrado"})
                    ctype = mimetypes.guess_type(fp)[0] or "application/octet-stream"
                    if fp.endswith(".js"):
                        ctype = "text/javascript; charset=utf-8"
                    elif fp.endswith(".css"):
                        ctype = "text/css; charset=utf-8"
                    return self._send_bytes(200, open(fp, "rb").read(), ctype)

                if not p.startswith("/api/"):
                    return self._send_json(404, {"ok": False, "error": "Rota não encontrada"})

                if not self._token_ok(qs):
                    return self._send_json(401, {"ok": False, "error": "Token inválido"})

                if p == "/api/state":
                    return self._send_json(200, {
                        "config": srv.public_config(),
                        "telemetry": srv.telemetry.latest,
                        "media": srv.media.latest,
                        "weather": srv.telemetry.weather,
                        "adb": srv.adb.state,
                        "games": srv.filtered_games(),
                    })

                if p == "/api/games":
                    return self._send_json(200, srv.filtered_games())

                if p == "/api/weather/search":
                    q = (qs.get("q", [""])[0]).strip()
                    if len(q) < 2:
                        return self._send_json(200, {"ok": True, "results": []})
                    try:
                        url = "https://geocoding-api.open-meteo.com/v1/search?count=6&language=pt&format=json&name=" + urllib.parse.quote(q)
                        req = urllib.request.Request(url, headers={"User-Agent": "PulseDeck/1.0"})
                        with urllib.request.urlopen(req, timeout=5) as r:
                            j = json.loads(r.read().decode("utf-8", errors="replace"))
                        res = [
                            {
                                "name": ", ".join(x for x in [it.get("name"), it.get("admin1"), it.get("country")] if x),
                                "lat": it.get("latitude"),
                                "lon": it.get("longitude"),
                            }
                            for it in (j.get("results") or [])
                        ]
                        return self._send_json(200, {"ok": True, "results": res})
                    except Exception as e:
                        return self._send_json(200, {"ok": False, "error": str(e), "results": []})

                if p == "/api/config/full":
                    return self._send_json(200, srv.get_config())

                if p == "/api/processes":
                    return self._send_json(200, {"ok": True, "items": list_grouped_processes(18)})

                if p == "/api/events":
                    self.send_response(200)
                    self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                    self.send_header("Cache-Control", "no-store")
                    self.send_header("Connection", "keep-alive")
                    self.send_header("X-Content-Type-Options", "nosniff")
                    self.end_headers()

                    q = queue.Queue(maxsize=40)
                    with srv._sse_lock:
                        srv._sse_clients.add(q)
                    try:
                        hello = f"retry: 1500\n\nevent: hello\ndata: {json.dumps({'bootId': srv.boot_id})}\n\n".encode("utf-8")
                        self.wfile.write(hello)
                        self.wfile.flush()
                        while True:
                            try:
                                chunk = q.get(timeout=12)
                            except queue.Empty:
                                chunk = b": ping\n\n"
                            if chunk is None:
                                break
                            self.wfile.write(chunk)
                            self.wfile.flush()
                    except Exception:
                        pass
                    finally:
                        with srv._sse_lock:
                            srv._sse_clients.discard(q)
                    return

                return self._send_json(404, {"ok": False, "error": "Rota desconhecida"})

            def do_POST(self):
                if not self._is_host_allowed() or not self._is_origin_allowed():
                    return self._send_json(403, {"ok": False, "error": "Origem/Host bloqueado"})

                parsed = urlparse(self.path)
                p = parsed.path
                qs = parse_qs(parsed.query)
                if not self._token_ok(qs):
                    return self._send_json(401, {"ok": False, "error": "Token inválido"})

                try:
                    body = self._read_json()
                except Exception as e:
                    return self._send_json(400, {"ok": False, "error": str(e)})

                if p == "/api/press":
                    bid = str(body.get("id", ""))
                    is_long = bool(body.get("long", False))
                    cfg = srv.get_config()
                    btn = None
                    for tr in cfg.get("trays", []):
                        for b in tr.get("buttons", []):
                            if b and b.get("id") == bid:
                                btn = b
                                break
                        if btn:
                            break
                    if not btn:
                        return self._send_json(404, {"ok": False, "error": "Botão não encontrado"})
                    act = btn.get("action2") if (is_long and btn.get("action2") and btn["action2"].get("type") not in (None, "none")) else btn.get("action")
                    return self._send_json(200, run_action(act))

                if p == "/api/media/seek":
                    pos = float(body.get("pos", 0))
                    return self._send_json(200, srv.media.seek(pos))

                if p == "/api/telemetry/reset-peaks":
                    return self._send_json(200, {"ok": True, "peaks": srv.telemetry.reset_peaks()})

                if p == "/api/quick":
                    qid = str(body.get("id", ""))
                    if qid.startswith("media:"):
                        return self._send_json(200, send_media_key(qid.split(":", 1)[1]))
                    if qid == "sys:taskmgr":
                        return self._send_json(200, run_action({"type": "system", "cmd": "taskmgr"}))
                    if qid == "sys:settings":
                        return self._send_json(200, run_action({"type": "system", "cmd": "settings"}))
                    cfg = srv.get_config()
                    qa = next((q for q in cfg.get("quickActions", []) if q.get("id") == qid), None)
                    if not qa:
                        return self._send_json(404, {"ok": False, "error": "Ação rápida não encontrada"})
                    return self._send_json(200, run_action(qa.get("action")))

                if p == "/api/kill":
                    exe = str(body.get("exe", ""))
                    pid = int(body.get("pid") or 0)
                    return self._send_json(200, kill_process_or_group(exe=exe, pid=pid))

                if p == "/api/games/launch":
                    gid = str(body.get("id", ""))
                    if not srv.games:
                        return self._send_json(503, {"ok": False, "error": "Módulo de jogos indisponível"})
                    return self._send_json(200, srv.games.launch(gid))

                if p == "/api/games/rescan":
                    if not srv.games:
                        return self._send_json(503, {"ok": False, "error": "Módulo de jogos indisponível"})
                    srv.games.rescan()
                    fg = srv.filtered_games()
                    srv.broadcast("games", fg)
                    return self._send_json(200, {"ok": True, "games": fg})

                if p == "/api/open-phone":
                    return self._send_json(200, srv.adb.open_on_phone(srv.get_config().get("phoneBrowser", "chrome")))

                if p == "/api/pick-file":
                    ps = (
                        "Add-Type -AssemblyName System.Windows.Forms, System.Drawing; "
                        "$d = New-Object System.Windows.Forms.OpenFileDialog; "
                        "$d.Filter = 'Apps e Atalhos (*.exe;*.lnk;*.url;*.cmd;*.bat)|*.exe;*.lnk;*.url;*.cmd;*.bat|Todos (*.*)|*.*'; "
                        "$d.Title = 'Escolher aplicativo ou atalho'; "
                        "if ($d.ShowDialog() -eq 'OK') { "
                        "$p = $d.FileName; $b64 = ''; "
                        "try { $ic = [System.Drawing.Icon]::ExtractAssociatedIcon($p); "
                        "if ($ic) { $ms = New-Object System.IO.MemoryStream; $ic.ToBitmap().Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $b64 = 'data:image/png;base64,' + [Convert]::ToBase64String($ms.ToArray()) } } catch {}; "
                        "@{ ok=$true; path=$p; name=[System.IO.Path]::GetFileNameWithoutExtension($p); icon=$b64 } | ConvertTo-Json -Compress "
                        "} else { '{\"ok\":false}' }"
                    )
                    try:
                        out = subprocess.check_output(
                            ["powershell.exe", "-NoProfile", "-STA", "-Command", ps],
                            timeout=120,
                            creationflags=CREATE_NO_WINDOW,
                        ).decode("utf-8", errors="replace").strip()
                        return self._send_json(200, json.loads(out) if out else {"ok": False})
                    except Exception as e:
                        return self._send_json(200, {"ok": False, "error": str(e)})

                if p == "/api/config":
                    saved = srv.save_config(body)
                    return self._send_json(200, {"ok": True, "config": saved})

                if p == "/api/config/reset":
                    def_path = os.path.join(srv.base_dir, "default_config.json")
                    if not os.path.isfile(def_path):
                        return self._send_json(404, {"ok": False, "error": "Arquivo padrão não encontrado"})
                    with open(def_path, "r", encoding="utf-8") as f:
                        def_cfg = json.load(f)
                    saved = srv.save_config(def_cfg)
                    return self._send_json(200, {"ok": True, "config": saved})

                return self._send_json(404, {"ok": False, "error": "Rota POST desconhecida"})

        class ExclusiveServer(ThreadingHTTPServer):
            allow_reuse_address = False

        self._httpd = ExclusiveServer(("127.0.0.1", self.port), Handler)
        self._httpd.daemon_threads = True
        t = threading.Thread(target=self._httpd.serve_forever, daemon=True)
        t.start()
        return self.port

    def stop(self):
        if self._httpd:
            try:
                self._httpd.shutdown()
                self._httpd.server_close()
            except Exception:
                pass
