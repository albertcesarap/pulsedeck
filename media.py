import asyncio
import base64
import datetime
import io
import threading
import time
from PIL import Image

try:
    from winrt.windows.media.control import (
        GlobalSystemMediaTransportControlsSessionManager as SessionManager,
    )
    from winrt.windows.storage.streams import DataReader
    HAS_WINRT = True
except Exception:
    HAS_WINRT = False


STATUS_MAP = {
    0: "closed",
    1: "opened",
    2: "changing",
    3: "stopped",
    4: "playing",
    5: "paused",
}


class MediaMonitor:
    def __init__(self, on_change=None):
        self.on_change = on_change
        self.latest = {
            "active": False,
            "title": "",
            "artist": "",
            "album": "",
            "app": "",
            "status": "stopped",
            "pos": 0.0,
            "dur": 0.0,
            "canSeek": False,
            "at": 0,
            "cover": "",
        }
        self._last_cover_key = ""
        self._last_cover_b64 = ""
        self._stop = threading.Event()
        self._thread = None
        self._loop_obj = None
        self._chosen_session = None

    def start(self):
        if not HAS_WINRT:
            return
        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()

    def stop(self):
        self._stop.set()

    def seek(self, seconds: float):
        if not HAS_WINRT or not self._loop_obj:
            return {"ok": False, "error": "Controle de mídia indisponível"}
        try:
            sec = max(0.0, float(seconds))
            dur = float(self.latest.get("dur") or 0)
            if dur > 0:
                sec = min(sec, dur)
            fut = asyncio.run_coroutine_threadsafe(self._do_seek(sec), self._loop_obj)
            ok = fut.result(timeout=3.0)
            if ok:
                snap = dict(self.latest)
                snap["pos"] = round(sec, 1)
                snap["at"] = int(time.time() * 1000)
                self.latest = snap
                if self.on_change:
                    self.on_change(snap)
                return {"ok": True, "pos": snap["pos"]}
            return {"ok": False, "error": "Este player não aceitou avançar/voltar"}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def _do_seek(self, seconds: float):
        s = self._chosen_session
        if not s:
            return False
        tl = s.get_timeline_properties()
        start_sec = tl.start_time.total_seconds() if (tl and tl.start_time) else 0.0
        target_ticks = int((start_sec + seconds) * 10_000_000)
        res = await s.try_change_playback_position_async(target_ticks)
        return bool(res)

    def _run_loop(self):
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        self._loop_obj = loop
        try:
            loop.run_until_complete(self._poll())
        except Exception:
            pass
        finally:
            self._loop_obj = None
            loop.close()

    async def _read_cover(self, thumb_ref):
        try:
            stream = await thumb_ref.open_read_async()
            size = stream.size
            if not size or size > 4_000_000:
                return ""
            reader = DataReader(stream)
            await reader.load_async(size)
            buf = bytearray(size)
            reader.read_bytes(buf)
            reader.close()
            stream.close()
            img = Image.open(io.BytesIO(bytes(buf))).convert("RGB")
            w, h = img.size
            side = min(w, h)
            left = (w - side) // 2
            top = (h - side) // 2
            img = img.crop((left, top, left + side, top + side)).resize((160, 160), Image.LANCZOS)
            out = io.BytesIO()
            img.save(out, format="JPEG", quality=82)
            return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode("ascii")
        except Exception:
            return ""

    async def _poll(self):
        mgr = None
        while not self._stop.is_set():
            try:
                if mgr is None:
                    mgr = await SessionManager.request_async()
                sessions = list(mgr.get_sessions()) if mgr else []
                cur = mgr.get_current_session() if mgr else None
                chosen = None
                for s in sessions:
                    pb = s.get_playback_info()
                    if pb and int(pb.playback_status) == 4:
                        chosen = s
                        break
                if chosen is None:
                    chosen = cur or (sessions[0] if sessions else None)
                self._chosen_session = chosen

                now_ms = int(time.time() * 1000)
                if chosen is None:
                    snap = {
                        "active": False, "title": "", "artist": "", "album": "",
                        "app": "", "status": "stopped", "pos": 0.0, "dur": 0.0,
                        "canSeek": False, "at": now_ms, "cover": ""
                    }
                else:
                    props = await chosen.try_get_media_properties_async()
                    pb = chosen.get_playback_info()
                    tl = chosen.get_timeline_properties()
                    title = (props.title or "").strip() if props else ""
                    artist = (props.artist or "").strip() if props else ""
                    album = (props.album_title or "").strip() if props else ""
                    app_id = chosen.source_app_user_model_id or ""
                    status = STATUS_MAP.get(int(pb.playback_status), "stopped") if pb else "stopped"
                    can_seek = bool(pb and pb.controls and pb.controls.is_playback_position_enabled)

                    start_s = tl.start_time.total_seconds() if (tl and tl.start_time) else 0.0
                    end_s = tl.end_time.total_seconds() if (tl and tl.end_time) else 0.0
                    raw_pos = tl.position.total_seconds() if (tl and tl.position) else 0.0
                    dur = max(0.0, end_s - start_s)
                    pos = max(0.0, raw_pos - start_s)

                    if status == "playing" and tl and tl.last_updated_time:
                        try:
                            lu = tl.last_updated_time
                            now_utc = datetime.datetime.now(datetime.timezone.utc)
                            if lu.tzinfo is None:
                                lu = lu.replace(tzinfo=datetime.timezone.utc)
                            elapsed = (now_utc - lu).total_seconds()
                            if 0.0 <= elapsed <= 86400.0:
                                pos += elapsed
                        except Exception:
                            pass
                    if dur > 0:
                        pos = min(pos, dur)

                    cover_key = f"{app_id}|{title}|{artist}"
                    if cover_key != self._last_cover_key:
                        self._last_cover_key = cover_key
                        self._last_cover_b64 = ""
                        if props and props.thumbnail:
                            self._last_cover_b64 = await self._read_cover(props.thumbnail)

                    app_clean = app_id.split("!")[0].split(".")[-1]
                    low_id = app_id.lower()
                    if "music.youtube" in low_id:
                        app_clean = "YouTube Music"
                    elif "chrome" in low_id:
                        app_clean = "Chrome / YouTube"
                    elif "spotify" in low_id:
                        app_clean = "Spotify"
                    elif "edge" in low_id:
                        app_clean = "Edge"

                    snap = {
                        "active": bool(title),
                        "title": title,
                        "artist": artist,
                        "album": album,
                        "app": app_clean,
                        "status": status,
                        "pos": round(pos, 1),
                        "dur": round(dur, 1),
                        "canSeek": can_seek or dur > 0,
                        "at": now_ms,
                        "cover": self._last_cover_b64,
                    }

                changed = (
                    snap["title"] != self.latest["title"]
                    or snap["artist"] != self.latest["artist"]
                    or snap["status"] != self.latest["status"]
                    or snap["cover"] != self.latest["cover"]
                    or abs(snap["dur"] - self.latest["dur"]) >= 1.0
                    or abs(snap["pos"] - self.latest["pos"]) >= 1.0
                )
                self.latest = snap
                if changed and self.on_change:
                    self.on_change(snap)
            except Exception:
                mgr = None
                self._chosen_session = None
            await asyncio.sleep(1.2)
