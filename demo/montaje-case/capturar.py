"""Deterministic 1920x1080 frame-by-frame capture of demo/case-demo.html?rec using Chrome CDP + FFmpeg.

Uses only Python standard library + local Chrome/Edge + FFmpeg (no external pip dependencies).
Usage: python capturar.py [output.mp4] [--fps 30]
"""
import base64
import http.server
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEMO_DIR = HERE.parent
DEFAULT_OUT = HERE / "_case_video.mp4"


def find_browser():
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    for name in ("chrome", "google-chrome", "chromium", "msedge"):
        found = shutil.which(name)
        if found:
            return found
    raise RuntimeError("No Chromium/Chrome/Edge browser found for headless capture.")


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class MinimalWS:
    """Tiny RFC 6455 text WebSocket client for local Chrome DevTools Protocol."""

    def __init__(self, host, port, path):
        self.sock = socket.create_connection((host, port), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {host}:{port}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        resp = b""
        while b"\r\n\r\n" not in resp:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("WebSocket handshake failed")
            resp += chunk
        if b"101 " not in resp.split(b"\r\n", 1)[0]:
            raise RuntimeError(f"Unexpected WS status: {resp[:120]!r}")
        self._buf = resp.split(b"\r\n\r\n", 1)[1]
        self._id = 0

    def _read_exact(self, n):
        while len(self._buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise RuntimeError("WebSocket closed unexpectedly")
            self._buf += chunk
        out, self._buf = self._buf[:n], self._buf[n:]
        return out

    def send_text(self, text):
        data = text.encode("utf-8")
        mask = os.urandom(4)
        header = bytearray([0x81])
        length = len(data)
        if length < 126:
            header.append(0x80 | length)
        elif length < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", length))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", length))
        header.extend(mask)
        masked = bytes(b ^ mask[i & 3] for i, b in enumerate(data))
        self.sock.sendall(bytes(header) + masked)

    def recv_text(self):
        chunks = []
        while True:
            b1, b2 = self._read_exact(2)
            fin = (b1 & 0x80) != 0
            opcode = b1 & 0x0F
            length = b2 & 0x7F
            if length == 126:
                length = struct.unpack("!H", self._read_exact(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self._read_exact(8))[0]
            payload = self._read_exact(length)
            if opcode == 8:
                raise RuntimeError("WebSocket closed by browser")
            if opcode == 9:  # ping -> pong
                continue
            if opcode in (1, 0):
                chunks.append(payload)
                if fin:
                    return b"".join(chunks).decode("utf-8")

    def call(self, method, params=None):
        self._id += 1
        cid = self._id
        self.send_text(json.dumps({"id": cid, "method": method, "params": params or {}}))
        while True:
            msg = json.loads(self.recv_text())
            if msg.get("id") == cid:
                if "error" in msg:
                    raise RuntimeError(f"CDP error in {method}: {msg['error']}")
                return msg.get("result", {})

    def close(self):
        try:
            self.sock.close()
        except OSError:
            pass


def start_static_server(root: Path):
    port = free_port()

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root), **kwargs)

        def log_message(self, format, *args):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), QuietHandler)
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    return srv, port


def capture_video(out_path: Path = DEFAULT_OUT, fps: int = 30, keyframes_dir: Path | None = None, page_name: str = "case-demo.html"):
    browser = find_browser()
    srv, http_port = start_static_server(DEMO_DIR)
    cdp_port = free_port()
    user_data = tempfile.mkdtemp(prefix="case-cdp-")

    url = f"http://127.0.0.1:{http_port}/{page_name}?rec=1"
    proc = subprocess.Popen(
        [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--no-first-run",
            "--no-default-browser-check",
            "--window-size=1920,1080",
            f"--remote-debugging-port={cdp_port}",
            f"--user-data-dir={user_data}",
            url,
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    ws = None
    ff = None
    try:
        # Wait for CDP target
        ws_url = None
        for _ in range(60):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{cdp_port}/json/list", timeout=1) as r:
                    targets = json.loads(r.read().decode())
                for tg in targets:
                    if tg.get("type") == "page" and page_name in tg.get("url", ""):
                        ws_url = tg["webSocketDebuggerUrl"]
                        break
                if ws_url:
                    break
            except Exception:
                time.sleep(0.15)
        if not ws_url:
            raise RuntimeError("Timed out waiting for Chrome CDP target")

        ws_path = "/" + ws_url.split("/", 3)[3]
        ws = MinimalWS("127.0.0.1", cdp_port, ws_path)
        ws.call("Emulation.setDeviceMetricsOverride", {
            "width": 1920, "height": 1080, "deviceScaleFactor": 1, "mobile": False
        })

        # Wait for fonts & window.render
        for _ in range(60):
            res = ws.call("Runtime.evaluate", {
                "expression": "document.fonts.status === 'loaded' && typeof window.render === 'function' ? window.DURATION : 0",
                "returnByValue": True,
            })
            dur = res.get("result", {}).get("value", 0)
            if dur:
                break
            time.sleep(0.1)
        else:
            dur = 46.0

        total_frames = int(round(dur * fps))
        ff = subprocess.Popen(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(fps), "-i", "-",
                "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
                str(out_path),
            ],
            stdin=subprocess.PIPE,
        )

        # Optional keyframe JPG snapshots for visual inspection
        key_times = {0.8, 2.8, 5.5, 10.2, 13.8, 16.5, 21.0, 27.5, 32.5, 36.2}
        key_frames = {int(round(kt * fps)): kt for kt in key_times}
        if keyframes_dir:
            keyframes_dir.mkdir(parents=True, exist_ok=True)

        for f in range(total_frames):
            t = f / fps
            ws.call("Runtime.evaluate", {"expression": f"window.render({t:.6f});"})
            shot = ws.call("Page.captureScreenshot", {"format": "jpeg", "quality": 94, "fromSurface": True})
            jpg = base64.b64decode(shot["data"])
            ff.stdin.write(jpg)
            if keyframes_dir and f in key_frames:
                (keyframes_dir / f"frame_{key_frames[f]:04.1f}s.jpg").write_bytes(jpg)
            if f % (fps * 5) == 0 or f == total_frames - 1:
                print(f"  captured {f + 1}/{total_frames} frames ({t:.1f}s / {dur:.1f}s)", flush=True)

        ff.stdin.close()
        ff.wait()
        if ff.returncode != 0:
            raise RuntimeError(f"ffmpeg failed with exit code {ff.returncode}")
    finally:
        if ws:
            ws.close()
        if ff and ff.poll() is None:
            ff.kill()
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        srv.shutdown()
        shutil.rmtree(user_data, ignore_errors=True)

    return out_path


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else DEFAULT_OUT
    fps = 30
    if "--fps" in sys.argv:
        fps = int(sys.argv[sys.argv.index("--fps") + 1])
    capture_video(out, fps=fps)
    print(f"OK: {out}")
