import os
import shutil
import sys
import threading
import time

from PIL import Image, ImageDraw
import pystray

from adb_bridge import AdbBridge, is_active_windows_session
from games import GamesMonitor
from media import MediaMonitor
from sensors import TelemetryMonitor
from server import DeckHTTPServer
from studio import open_app_window

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CONFIG_PATH = os.path.join(BASE_DIR, "default_config.json")
USER_DATA_DIR = os.path.join(os.environ.get("APPDATA", BASE_DIR), "PulseDeck")
CONFIG_PATH = os.path.join(USER_DATA_DIR, "config.json")
ADB_PATH = os.path.join(BASE_DIR, "platform-tools", "adb.exe")


def ensure_user_config():
    os.makedirs(USER_DATA_DIR, exist_ok=True)
    if not os.path.isfile(CONFIG_PATH):
        shutil.copyfile(DEFAULT_CONFIG_PATH, CONFIG_PATH)


def make_tray_icon():
    img = Image.new("RGBA", (64, 64), (11, 14, 21, 255))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([3, 3, 60, 60], radius=14, fill=(18, 21, 31, 255), outline=(255, 122, 26, 255), width=3)
    d.rounded_rectangle([12, 12, 30, 30], radius=5, fill=(255, 122, 26, 255))
    d.rounded_rectangle([34, 12, 52, 24], radius=4, fill=(10, 132, 255, 255))
    d.rounded_rectangle([34, 28, 52, 52], radius=5, fill=(48, 209, 88, 255))
    d.rounded_rectangle([12, 34, 30, 52], radius=5, fill=(155, 109, 255, 255))
    return img


def main():
    no_tray = "--no-tray" in sys.argv
    auto_open = "--no-open" not in sys.argv
    ensure_user_config()

    try:
        import ctypes
        mutex = ctypes.windll.kernel32.CreateMutexW(None, False, "Local\\PulseDeckSingleInstanceMutex")
        if ctypes.windll.kernel32.GetLastError() == 183:
            return
    except Exception:
        mutex = None

    server_ref = [None]

    def on_telemetry(data):
        if server_ref[0]:
            server_ref[0].broadcast("telemetry", data)

    def on_weather(data):
        if server_ref[0]:
            server_ref[0].broadcast("weather", data)

    def on_media(data):
        if server_ref[0]:
            server_ref[0].broadcast("media", data)

    def on_adb(data):
        if server_ref[0]:
            server_ref[0].broadcast("adb", data)

    def on_games(_data):
        if server_ref[0]:
            server_ref[0].broadcast("games", server_ref[0].filtered_games())

    def get_cfg():
        return server_ref[0].get_config() if server_ref[0] else {}

    telemetry = TelemetryMonitor(
        get_config=get_cfg,
        on_telemetry=on_telemetry,
        on_weather=on_weather,
        has_clients=lambda: bool(is_active_windows_session() and server_ref[0] and server_ref[0].client_count() > 0),
    )
    media = MediaMonitor(on_change=on_media)
    adb = AdbBridge(
        adb_path=ADB_PATH,
        local_port=8766,
        phone_port=8766,
        on_change=on_adb,
        on_session_deactivate=lambda: server_ref[0].disconnect_all_sse() if server_ref[0] else None,
        get_client_count=lambda: server_ref[0].client_count() if server_ref[0] else 0,
        get_browser=lambda: get_cfg().get("phoneBrowser", "chrome"),
        get_auto_open=lambda: bool(auto_open and get_cfg().get("autoOpenOnPhone", True)),
    )
    games = GamesMonitor(on_change=on_games)

    srv = DeckHTTPServer(BASE_DIR, CONFIG_PATH, telemetry, media, adb, games=games)
    server_ref[0] = srv
    adb.local_port = srv.port

    port = srv.start()
    telemetry.start()
    media.start()
    adb.start()
    games.start()

    if no_tray:
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass
        finally:
            telemetry.stop(); media.stop(); adb.stop(); games.stop(); srv.stop()
        return

    def open_phone(_icon, _item):
        adb.open_on_phone(srv.get_config().get("phoneBrowser", "chrome"))

    def open_editor(_icon, _item):
        open_app_window(f"http://127.0.0.1:{port}/editor")

    def open_preview(_icon, _item):
        open_app_window(f"http://127.0.0.1:{port}/")

    def quit_app(icon, _item):
        telemetry.stop()
        media.stop()
        adb.stop()
        games.stop()
        srv.stop()
        icon.stop()

    def status_label(_item):
        t = telemetry.latest
        ct = t.get("cpu", {}).get("temp")
        usb = adb.state.get("model") if adb.state.get("status") == "connected" else "USB aguardando"
        parts = [usb]
        if ct is not None:
            parts.append(f"CPU {round(ct)}°C")
        return " · ".join(parts)

    menu = pystray.Menu(
        pystray.MenuItem(status_label, None, enabled=False),
        pystray.Menu.SEPARATOR,
        pystray.MenuItem("Abrir PulseDeck Studio (Editar)", open_editor, default=True),
        pystray.MenuItem("Abrir no Celular (USB)", open_phone),
        pystray.MenuItem("Pré-visualizar Tela no PC", open_preview),
        pystray.Menu.SEPARATOR,
        pystray.MenuItem("Sair", quit_app),
    )
    icon = pystray.Icon("PulseDeck", make_tray_icon(), f"PulseDeck (127.0.0.1:{port})", menu)
    icon.run()


if __name__ == "__main__":
    main()
