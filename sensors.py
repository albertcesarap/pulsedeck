import collections
import json
import os
import re
import socket
import subprocess
import threading
import time
import urllib.request
import psutil

CREATE_NO_WINDOW = 0x08000000

NV_ARGS = [
    "nvidia-smi",
    "--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,power.draw,power.limit,clocks.current.graphics,clocks.current.memory,fan.speed",
    "--format=csv,noheader,nounits",
]

LHM_CPU_TEMP_RE = re.compile(
    r"CPU Package|Core \(Tctl/Tdie\)|Tdie|Tctl|CPU Total|Core Average|Core #1\b",
    re.I,
)
LHM_GPU_TEMP_RE = re.compile(r"GPU Core|GPU Temperature|GPU VR|GPU Hot Spot", re.I)
LHM_GPU_LOAD_RE = re.compile(r"GPU Core|D3D 3D", re.I)

WMO_DESC = {
    0: ("Céu limpo", "sun"),
    1: ("Poucas nuvens", "sun"),
    2: ("Parcialmente nublado", "cloud-sun"),
    3: ("Nublado", "cloud"),
    45: ("Neblina", "cloud"),
    48: ("Nevoeiro", "cloud"),
    51: ("Garoa leve", "rain"),
    53: ("Garoa", "rain"),
    55: ("Garoa forte", "rain"),
    61: ("Chuva leve", "rain"),
    63: ("Chuva moderada", "rain"),
    65: ("Chuva forte", "rain"),
    80: ("Pancadas leves", "rain"),
    81: ("Pancadas", "rain"),
    82: ("Chuva intensa", "storm"),
    95: ("Tempestade", "storm"),
    96: ("Tempestade", "storm"),
    99: ("Tempestade forte", "storm"),
}


def _parse_num(s):
    if s is None:
        return None
    s = str(s).strip()
    if not s or "n/a" in s.lower() or "not supported" in s.lower() or "[" in s:
        return None
    m = re.search(r"-?\d+(?:[.,]\d+)?", s)
    if not m:
        return None
    try:
        return float(m.group(0).replace(",", "."))
    except ValueError:
        return None


def _http_json(url, timeout=1.5):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "PulseDeck/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8", errors="replace"))
    except Exception:
        return None


def _walk_lhm(node):
    """Extract CPU temp, GPU temp/load (for AMD/Intel fallback), and Fan RPMs from LibreHardwareMonitor."""
    cpu_temp = None
    gpu_temp = None
    gpu_load = None
    cpu_fan = None
    gpu_fan = None

    def walk(n):
        nonlocal cpu_temp, gpu_temp, gpu_load, cpu_fan, gpu_fan
        if not n:
            return
        text = str(n.get("Text") or "")
        val = str(n.get("Value") or "")
        if cpu_temp is None and "°C" in val and LHM_CPU_TEMP_RE.search(text):
            cpu_temp = _parse_num(val)
        if gpu_temp is None and "°C" in val and LHM_GPU_TEMP_RE.search(text):
            gpu_temp = _parse_num(val)
        if gpu_load is None and "%" in val and LHM_GPU_LOAD_RE.search(text):
            gpu_load = _parse_num(val)
        if "RPM" in val:
            rpm = _parse_num(val)
            if rpm is not None:
                low = text.lower()
                if "gpu" in low and gpu_fan is None:
                    gpu_fan = int(round(rpm))
                elif cpu_fan is None:
                    cpu_fan = int(round(rpm))
                elif gpu_fan is None:
                    gpu_fan = int(round(rpm))
        for c in n.get("Children") or []:
            walk(c)

    walk(node)
    return {"cpuTemp": cpu_temp, "gpuTemp": gpu_temp, "gpuLoad": gpu_load, "cpuFan": cpu_fan, "gpuFan": gpu_fan}


class TelemetryMonitor:
    def __init__(self, get_config, on_telemetry=None, on_weather=None, has_clients=None):
        self.get_config = get_config
        self.on_telemetry = on_telemetry
        self.on_weather = on_weather
        self.has_clients = has_clients or (lambda: True)
        self._stop = threading.Event()
        self._net_prev = psutil.net_io_counters()
        self._net_time = time.time()
        self._gpu = None
        self._nv_missing = False
        self._gpu_tick = 0
        self._lhm = {"cpuTemp": None, "gpuTemp": None, "gpuLoad": None, "cpuFan": None, "gpuFan": None}
        self._lhm_next = 0.0
        self._disk = {"usedGb": 0, "totalGb": 0, "pct": 0}
        self._disk_next = 0.0
        self._ping_ms = None
        self._ping_next = 0.0
        self.peaks = {"cpuTemp": None, "gpuTemp": None, "cpuFan": None, "gpuFan": None, "gpuPower": None}

        self.history = {
            "cpu": collections.deque(maxlen=40),
            "gpu": collections.deque(maxlen=40),
            "cpuTemp": collections.deque(maxlen=40),
            "gpuTemp": collections.deque(maxlen=40),
        }
        self.weather = {
            "name": "São Paulo",
            "temp": None,
            "feels": None,
            "hi": None,
            "lo": None,
            "desc": "Carregando…",
            "icon": "cloud",
            "humidity": None,
            "wind": None,
            "hourly": [],
        }
        self.latest = {}
        psutil.cpu_percent(interval=None)

    def start(self):
        threading.Thread(target=self._loop, daemon=True).start()
        threading.Thread(target=self._weather_loop, daemon=True).start()

    def stop(self):
        self._stop.set()

    def reset_peaks(self):
        self.peaks = {"cpuTemp": None, "gpuTemp": None, "cpuFan": None, "gpuFan": None, "gpuPower": None}
        return self.peaks

    def _poll_ping(self, now):
        if now < self._ping_next:
            return
        self._ping_next = now + 5.0
        try:
            t0 = time.perf_counter()
            s = socket.create_connection(("1.1.1.1", 443), timeout=1.2)
            ms = round((time.perf_counter() - t0) * 1000)
            s.close()
            self._ping_ms = ms
        except Exception:
            self._ping_ms = None

    def _poll_nvidia(self):
        if self._nv_missing:
            return
        try:
            out = subprocess.check_output(NV_ARGS, timeout=3, creationflags=CREATE_NO_WINDOW).decode("utf-8", errors="replace").strip()
            line = next((l for l in out.splitlines() if l.strip()), "")
            if not line:
                return
            p = [x.strip() for x in line.split(",")]
            if len(p) >= 5:
                self._gpu = {
                    "name": p[0].replace("NVIDIA GeForce ", ""),
                    "load": _parse_num(p[1]),
                    "temp": _parse_num(p[2]),
                    "memUsed": _parse_num(p[3]),
                    "memTotal": _parse_num(p[4]),
                    "power": _parse_num(p[5]) if len(p) > 5 else None,
                    "powerLimit": _parse_num(p[6]) if len(p) > 6 else None,
                    "clock": _parse_num(p[7]) if len(p) > 7 else None,
                    "memClock": _parse_num(p[8]) if len(p) > 8 else None,
                    "fanPct": _parse_num(p[9]) if len(p) > 9 else None,
                }
        except FileNotFoundError:
            self._nv_missing = True
        except Exception:
            pass

    def _poll_lhm(self, now):
        if now < self._lhm_next:
            return
        url = (self.get_config().get("lhmUrl") or "http://127.0.0.1:8085/data.json").strip()
        j = _http_json(url, timeout=1.2)
        if j:
            self._lhm = _walk_lhm(j)
            self._lhm_next = now + 2.0
        else:
            self._lhm_next = now + 5.0

    def _poll_disk(self, now):
        if now < self._disk_next:
            return
        try:
            du = psutil.disk_usage("C:\\")
            self._disk = {
                "usedGb": round(du.used / (1024 ** 3), 1),
                "totalGb": round(du.total / (1024 ** 3), 1),
                "pct": round(du.percent, 1),
            }
        except Exception:
            pass
        self._disk_next = now + 30.0

    def _poll_weather_once(self):
        cfg = self.get_config().get("weather") or {}
        lat = cfg.get("lat", -23.55052)
        lon = cfg.get("lon", -46.63331)
        name = cfg.get("name", "São Paulo, Brasil")
        url = (
            f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
            "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m"
            "&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min"
            "&timezone=auto&forecast_days=1"
        )
        j = _http_json(url, timeout=6)
        if not j or "current" not in j:
            return
        cur = j["current"]
        daily = j.get("daily") or {}
        code = int(cur.get("weather_code", 0))
        desc, icon = WMO_DESC.get(code, ("Tempo variável", "cloud"))
        hourly = []
        h_times = (j.get("hourly") or {}).get("time") or []
        h_temps = (j.get("hourly") or {}).get("temperature_2m") or []
        cur_hour = time.localtime().tm_hour
        for idx, ts in enumerate(h_times):
            try:
                hr = int(ts.split("T")[1].split(":")[0])
                if hr >= cur_hour and len(hourly) < 5:
                    hourly.append({"h": f"{hr:02d}h", "t": round(h_temps[idx])})
            except Exception:
                pass
        self.weather = {
            "name": name.split(",")[0].strip(),
            "temp": round(cur.get("temperature_2m", 0), 1),
            "feels": round(cur.get("apparent_temperature", 0), 1),
            "hi": round((daily.get("temperature_2m_max") or [0])[0]),
            "lo": round((daily.get("temperature_2m_min") or [0])[0]),
            "humidity": cur.get("relative_humidity_2m"),
            "wind": round(cur.get("wind_speed_10m", 0)),
            "desc": desc,
            "icon": icon,
            "hourly": hourly,
        }
        if self.on_weather:
            self.on_weather(self.weather)

    def _weather_loop(self):
        while not self._stop.is_set():
            try:
                self._poll_weather_once()
            except Exception:
                pass
            self._stop.wait(900)

    def _loop(self):
        while not self._stop.is_set():
            now = time.time()
            try:
                active = bool(self.has_clients())
            except Exception:
                active = True

            cpu_load = round(psutil.cpu_percent(interval=None), 1)
            freq = psutil.cpu_freq()
            vm = psutil.virtual_memory()
            net = psutil.net_io_counters()
            dt = max(0.2, now - self._net_time)
            down_bps = max(0.0, (net.bytes_recv - self._net_prev.bytes_recv) / dt)
            up_bps = max(0.0, (net.bytes_sent - self._net_prev.bytes_sent) / dt)
            self._net_prev = net
            self._net_time = now

            if active or self._gpu is None:
                if self._gpu_tick % 2 == 0 or self._gpu is None:
                    self._poll_nvidia()
                self._gpu_tick += 1

            self._poll_lhm(now)
            self._poll_disk(now)
            if active:
                self._poll_ping(now)

            cpu_temp = self._lhm.get("cpuTemp")
            cpu_fan = self._lhm.get("cpuFan")
            gpu_fan = self._lhm.get("gpuFan")

            if self._gpu:
                gpu = dict(self._gpu)
            elif self._lhm.get("gpuTemp") is not None or self._lhm.get("gpuLoad") is not None:
                gpu = {
                    "name": "GPU",
                    "load": self._lhm.get("gpuLoad"),
                    "temp": self._lhm.get("gpuTemp"),
                    "memUsed": None,
                    "memTotal": None,
                    "power": None,
                    "powerLimit": None,
                    "clock": None,
                    "memClock": None,
                    "fanPct": None,
                }
            else:
                gpu = None

            if cpu_temp is not None and (self.peaks["cpuTemp"] is None or cpu_temp > self.peaks["cpuTemp"]):
                self.peaks["cpuTemp"] = round(cpu_temp, 1)
            if gpu and gpu.get("temp") is not None and (self.peaks["gpuTemp"] is None or gpu["temp"] > self.peaks["gpuTemp"]):
                self.peaks["gpuTemp"] = round(gpu["temp"], 1)
            if cpu_fan is not None and (self.peaks["cpuFan"] is None or cpu_fan > self.peaks["cpuFan"]):
                self.peaks["cpuFan"] = int(cpu_fan)
            if gpu_fan is not None and (self.peaks["gpuFan"] is None or gpu_fan > self.peaks["gpuFan"]):
                self.peaks["gpuFan"] = int(gpu_fan)
            if gpu and gpu.get("power") is not None and (self.peaks["gpuPower"] is None or gpu["power"] > self.peaks["gpuPower"]):
                self.peaks["gpuPower"] = round(gpu["power"], 1)

            self.history["cpu"].append(cpu_load)
            self.history["gpu"].append(gpu["load"] if gpu and gpu.get("load") is not None else 0)
            self.history["cpuTemp"].append(round(cpu_temp, 1) if cpu_temp is not None else 0)
            self.history["gpuTemp"].append(round(gpu["temp"], 1) if gpu and gpu.get("temp") is not None else 0)

            self.latest = {
                "t": int(now * 1000),
                "host": os.environ.get("COMPUTERNAME", "PC"),
                "uptime": int(now - psutil.boot_time()),
                "cpu": {
                    "load": cpu_load,
                    "temp": round(cpu_temp, 1) if cpu_temp is not None else None,
                    "clock": round(freq.current) if freq else None,
                },
                "ram": {
                    "usedGb": round(vm.used / (1024 ** 3), 1),
                    "totalGb": round(vm.total / (1024 ** 3), 1),
                    "pct": round(vm.percent, 1),
                },
                "gpu": gpu,
                "fans": {
                    "cpuRpm": cpu_fan,
                    "gpuRpm": gpu_fan,
                    "gpuPct": gpu.get("fanPct") if gpu else None,
                    "available": (cpu_fan is not None or gpu_fan is not None or (gpu and gpu.get("fanPct") is not None)),
                },
                "disk": self._disk,
                "net": {
                    "down": round(down_bps),
                    "up": round(up_bps),
                    "ping": self._ping_ms,
                },
                "peaks": dict(self.peaks),
                "history": {k: list(v) for k, v in self.history.items()},
            }
            if active and self.on_telemetry:
                self.on_telemetry(self.latest)
            self._stop.wait(1.0 if active else 4.0)
