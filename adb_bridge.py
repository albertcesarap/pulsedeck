import ctypes
import os
import re
import subprocess
import threading
import time

CREATE_NO_WINDOW = 0x08000000
_k32 = ctypes.windll.kernel32


def is_active_windows_session():
    try:
        active_sid = _k32.WTSGetActiveConsoleSessionId()
        my_sid = ctypes.c_uint(0)
        if _k32.ProcessIdToSessionId(os.getpid(), ctypes.byref(my_sid)):
            return int(active_sid) == int(my_sid.value)
    except Exception:
        pass
    return True


class AdbBridge:
    """
    Maps phone localhost:<phone_port> -> PC 127.0.0.1:<local_port> over USB via ADB reverse.
    Automatically hands off the USB tunnel when switching Windows user sessions.
    """
    def __init__(
        self,
        adb_path: str,
        local_port: int,
        phone_port: int = 8766,
        on_change=None,
        on_session_deactivate=None,
        get_client_count=None,
        get_browser=None,
        get_auto_open=None,
    ):
        self.adb_path = adb_path
        self.local_port = local_port
        self.phone_port = phone_port
        self.on_change = on_change
        self.on_session_deactivate = on_session_deactivate
        self.get_client_count = get_client_count or (lambda: 0)
        self.get_browser = get_browser or (lambda: "chrome")
        self.get_auto_open = get_auto_open or (lambda: True)

        self._stop = threading.Event()
        self.state = {
            "status": "searching",
            "serial": "",
            "model": "",
            "battery": None,
            "reverse": False,
        }
        self._tick = 0
        self._was_active_session = False
        self._need_auto_open = True
        self._zero_client_since = 0.0

    def _run(self, args, serial="", timeout=6):
        cmd = [self.adb_path] + (["-s", serial] if serial else []) + args
        try:
            r = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=timeout,
                creationflags=CREATE_NO_WINDOW,
            )
            return r.returncode, r.stdout or "", r.stderr or ""
        except Exception as e:
            return 1, "", str(e)

    def ensure_reverse(self, serial, force=False):
        want_line = f"tcp:{self.phone_port} tcp:{self.local_port}"
        if not force:
            rc, out, _ = self._run(["reverse", "--list"], serial=serial)
            if rc == 0 and want_line in out:
                return True
        self._run(["reverse", "--remove", f"tcp:{self.phone_port}"], serial=serial)
        rc2, _, _ = self._run(["reverse", f"tcp:{self.phone_port}", f"tcp:{self.local_port}"], serial=serial)
        return rc2 == 0

    def open_on_phone(self, browser=None):
        serial = self.state.get("serial")
        if not serial:
            return {"ok": False, "error": "Celular não conectado via USB"}
        browser = browser or self.get_browser()
        self.ensure_reverse(serial, force=True)
        self._run(["shell", "input", "keyevent", "224"], serial=serial)
        url = f"http://localhost:{self.phone_port}/"
        base = [
            "shell", "am", "start",
            "-a", "android.intent.action.VIEW",
            "-d", url,
            "--es", "com.android.browser.application_id", "pulsedeck.app",
        ]
        if browser == "chrome":
            rc, out, _ = self._run(base + ["-p", "com.android.chrome"], serial=serial)
            if rc == 0 and "Error:" not in out:
                return {"ok": True}
        rc, out, err = self._run(base, serial=serial)
        return {"ok": rc == 0 and "Error:" not in out, "error": err or out}

    def start(self):
        threading.Thread(target=self._loop, daemon=True).start()

    def stop(self):
        self._stop.set()

    def _read_info(self, serial, fallback_model):
        rc, out, _ = self._run(["shell", "getprop ro.product.model; dumpsys battery | grep level"], serial=serial)
        lines = [l.strip() for l in out.splitlines() if l.strip()]
        model = lines[0] if lines and not lines[0].lower().startswith("level") else fallback_model
        m = re.search(r"level:\s*(\d+)", out)
        batt = int(m.group(1)) if m else None
        return model.replace("_", " "), batt

    def _loop(self):
        while not self._stop.is_set():
            active_now = is_active_windows_session()
            if not active_now:
                if self._was_active_session:
                    self._was_active_session = False
                    self._need_auto_open = True
                    self._zero_client_since = 0.0
                    if self.on_session_deactivate:
                        try:
                            self.on_session_deactivate()
                        except Exception:
                            pass
                self._stop.wait(1.5)
                continue

            just_activated = not self._was_active_session
            self._was_active_session = True
            if just_activated:
                self._need_auto_open = True
                self._zero_client_since = 0.0

            if os.path.exists(self.adb_path):
                rc, out, _ = self._run(["devices", "-l"])
                found = None
                if rc == 0:
                    for line in out.splitlines():
                        m = re.match(r"^(\S+)\s+(device|unauthorized|offline)\b(.*)$", line.strip())
                        if m:
                            serial, st, rest = m.group(1), m.group(2), m.group(3)
                            mm = re.search(r"model:(\S+)", rest)
                            found = (serial, st, mm.group(1) if mm else "Android")
                            if st == "device":
                                break

                prev = dict(self.state)
                if found and found[1] == "device":
                    serial, _, raw_model = found
                    newly_connected = prev["status"] != "connected" or prev["serial"] != serial
                    rev = self.ensure_reverse(serial, force=(just_activated or newly_connected))
                    if newly_connected or self._tick % 10 == 0:
                        model, batt = self._read_info(serial, raw_model)
                    else:
                        model, batt = prev["model"] or raw_model, prev["battery"]
                    self.state = {
                        "status": "connected",
                        "serial": serial,
                        "model": model,
                        "battery": batt,
                        "reverse": rev,
                    }
                    self._tick += 1

                    if newly_connected:
                        self._need_auto_open = True
                        self._zero_client_since = 0.0

                    if self.get_client_count() > 0:
                        self._need_auto_open = False
                        self._zero_client_since = 0.0
                    elif self._need_auto_open and self.get_auto_open():
                        now = time.time()
                        if self._zero_client_since == 0.0:
                            self._zero_client_since = now
                        elif now - self._zero_client_since >= 4.0:
                            self._need_auto_open = False
                            self.open_on_phone()
                elif found:
                    self.state = {
                        "status": found[1],
                        "serial": found[0],
                        "model": found[2].replace("_", " "),
                        "battery": None,
                        "reverse": False,
                    }
                    self._zero_client_since = 0.0
                else:
                    self.state = {
                        "status": "searching",
                        "serial": "",
                        "model": "",
                        "battery": None,
                        "reverse": False,
                    }
                    self._zero_client_since = 0.0
                if self.state != prev and self.on_change:
                    self.on_change(self.state)
            self._stop.wait(2.0)
