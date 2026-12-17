"""Master 30.0s edit combining Google Flow 3D clips + real readable CASE chat + crisp Spanish overlays + 120 BPM music + Flow SFX.

Output: demo/montaje-case/case-flow-master.mp4 (1920x1080 @ 24 fps, 30.0s exact)
"""
import base64
import json
import os
import shutil
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

import capturar

HERE = Path(__file__).resolve().parent
CLIPS = HERE / "clips-flow"
OUT = HERE / "case-flow-master.mp4"
MUSIC = HERE / "case-musica.mp3"
FPS = 24


def find_clip(prefix: str) -> Path:
    matches = sorted(CLIPS.glob(f"{prefix}*.mp4"))
    if not matches:
        raise FileNotFoundError(f"No clip matching '{prefix}*.mp4' in {CLIPS}")
    return matches[0]


# (clip_path, start_s, duration_s, overlay_tag, overlay_text, theme)
# Total = 3.5 + 3.5 + 2.0 + 4.0 + 4.0 + 4.0 + 4.0 + 5.0 = 30.0s exact
EDL = [
    (find_clip("Gimbal_core"), 0.0, 3.5, "TARS · NÚCLEO CHROMIUM", "Dentro del nuevo núcleo de TARS", "dark"),
    (find_clip("Cursor_clicking"), 0.2, 3.5, "CASE", "Un equipo de 12 agentes para tus proyectos", "light"),
    (find_clip("Pills_gliding"), 2.0, 2.0, "ESPECIALISTAS", "Cada agente con un rol claro", "dark"),
    (HERE / "case-anuncio.mp4", 6.5, 4.0, None, None, None),  # Real crisp Spanish chat + PM cursor
    (find_clip("Architectural_flow"), 0.0, 4.0, "ARQUITECTURA AGÉNTICA", "Investigan, validan, construyen y revisan", "light"),
    (find_clip("Laser_slicing"), 0.0, 4.0, "REFUTADOR", "Busca fallos antes de programar", "dark"),
    (find_clip("Camera_pulling_back_from_tile"), 0.0, 4.0, "CARPETA CASE", "Todo guardado y ordenado en un solo lugar", "light"),
    (find_clip("Kinetic_typography"), 0.0, 5.0, None, None, None),  # ORDEN / CRITERIO / VELOCIDAD / CASE (last frame held 1s + fade)
]


def render_overlays(tmp_dir: Path) -> dict[int, Path]:
    """Renders crisp transparent 1920x1080 PNG lower-third pills using local fonts via Chrome CDP."""
    html_path = tmp_dir / "overlay.html"
    fonts_dir = (HERE.parent / "fonts").as_uri()
    html_path.write_text(f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: "GS"; src: url("{fonts_dir}/general-sans-600.woff2") format("woff2"); font-weight: 600; }}
@font-face {{ font-family: "CG"; src: url("{fonts_dir}/clash-grotesk-600.woff2") format("woff2"); font-weight: 600; }}
html, body {{ margin: 0; width: 1920px; height: 1080px; background: transparent; overflow: hidden; }}
#wrap {{ position: absolute; left: 0; right: 0; bottom: 58px; display: flex; justify-content: center; }}
.bar {{
  display: inline-flex; align-items: center; gap: 18px;
  padding: 16px 32px 16px 18px; border-radius: 999px;
  font: 600 32px/1.1 CG, sans-serif; letter-spacing: -0.01em;
  box-shadow: 0 20px 50px rgba(0,0,0,0.45);
}}
.bar.dark {{
  background: rgba(7, 15, 20, 0.84);
  border: 1.5px solid rgba(255,255,255,0.24);
  color: #f4f9fc;
}}
.bar.light {{
  background: rgba(255, 255, 255, 0.90);
  border: 1.5px solid rgba(9, 19, 23, 0.14);
  color: #091317;
  box-shadow: 0 18px 46px rgba(9,19,23,0.18);
}}
.tag {{
  padding: 10px 18px; border-radius: 999px;
  font: 600 16px/1 GS, sans-serif; letter-spacing: 0.12em; text-transform: uppercase;
  background: #d8ff7a; color: #081412;
}}
.bar.light .tag {{ background: #091317; color: #d8ff7a; }}
</style></head><body><div id="wrap"><div id="bar" class="bar dark"><span id="tag" class="tag"></span><span id="txt"></span></div></div>
<script>
window.setOverlay = (tag, txt, theme) => {{
  const b = document.getElementById("bar");
  b.className = "bar " + theme;
  document.getElementById("tag").textContent = tag;
  document.getElementById("txt").textContent = txt;
}};
</script></body></html>""", encoding="utf-8")

    browser = capturar.find_browser()
    cdp_port = capturar.free_port()
    user_data = tempfile.mkdtemp(prefix="case-ov-")
    proc = subprocess.Popen(
        [
            browser, "--headless=new", "--disable-gpu", "--hide-scrollbars",
            "--no-first-run", "--no-default-browser-check", "--window-size=1920,1080",
            f"--remote-debugging-port={cdp_port}", f"--user-data-dir={user_data}",
            html_path.as_uri(),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    overlays = {}
    ws = None
    try:
        ws_url = None
        for _ in range(50):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{cdp_port}/json/list", timeout=1) as r:
                    targets = json.loads(r.read().decode())
                for tg in targets:
                    if tg.get("type") == "page" and "overlay.html" in tg.get("url", ""):
                        ws_url = tg["webSocketDebuggerUrl"]
                        break
                if ws_url:
                    break
            except Exception:
                time.sleep(0.1)
        ws = capturar.MinimalWS("127.0.0.1", cdp_port, "/" + ws_url.split("/", 3)[3])
        ws.call("Emulation.setDeviceMetricsOverride", {"width": 1920, "height": 1080, "deviceScaleFactor": 1, "mobile": False})
        ws.call("Emulation.setDefaultBackgroundColorOverride", {"color": {"r": 0, "g": 0, "b": 0, "a": 0}})
        for _ in range(30):
            r = ws.call("Runtime.evaluate", {"expression": "document.fonts.status === 'loaded'", "returnByValue": True})
            if r.get("result", {}).get("value"):
                break
            time.sleep(0.1)

        for idx, (_, _, _, tag, txt, theme) in enumerate(EDL):
            if not tag:
                continue
            ws.call("Runtime.evaluate", {"expression": f"window.setOverlay({json.dumps(tag)}, {json.dumps(txt)}, {json.dumps(theme)});"})
            shot = ws.call("Page.captureScreenshot", {"format": "png", "fromSurface": True})
            out_png = tmp_dir / f"ov_{idx}.png"
            out_png.write_bytes(base64.b64decode(shot["data"]))
            overlays[idx] = out_png
    finally:
        if ws:
            ws.close()
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        shutil.rmtree(user_data, ignore_errors=True)
    return overlays


def main():
    tmp_dir = Path(tempfile.mkdtemp(prefix="case-flow-edit-"))
    try:
        print("[1/2] Rendering crisp Spanish lower-third PNG overlays...", flush=True)
        overlays = render_overlays(tmp_dir)

        print("[2/2] Assembling 30.0s master video with Flow SFX + 120 BPM music...", flush=True)
        inputs = []
        v_chains = []
        a_chains = []
        input_count = 0

        # Video + native SFX inputs
        for idx, (clip, ss, dur, tag, txt, theme) in enumerate(EDL):
            inputs += ["-i", str(clip)]
            input_count += 1

        # Overlay PNG inputs
        ov_input_idx = {}
        for idx, png in overlays.items():
            ov_input_idx[idx] = input_count
            inputs += ["-loop", "1", "-t", f"{EDL[idx][2]:.3f}", "-i", str(png)]
            input_count += 1

        # Music input
        music_idx = input_count
        inputs += ["-i", str(MUSIC)]
        input_count += 1

        for idx, (clip, ss, dur, tag, txt, theme) in enumerate(EDL):
            # Video chain
            vf = (
                f"[{idx}:v]trim=start={ss:.3f}:duration={dur:.3f},setpts=PTS-STARTPTS,"
                f"fps={FPS},scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p"
            )
            if idx == len(EDL) - 1:
                # Hold final CASE Chromium lockup frame smoothly for 1.0s and fade out
                vf += f",tpad=stop_mode=clone:stop_duration=1.5,trim=duration={dur:.3f},fade=t=out:st={dur - 0.55:.3f}:d=0.55:color=black"

            if idx in ov_input_idx:
                oi = ov_input_idx[idx]
                fade_out_st = min(dur - 0.35, 2.2) if idx == 0 else dur - 0.35
                vf += f"[base{idx}];[{oi}:v]format=rgba,fade=t=in:st=0.15:d=0.25:alpha=1,fade=t=out:st={fade_out_st:.3f}:d=0.25:alpha=1[ov{idx}];[base{idx}][ov{idx}]overlay=format=auto,format=yuv420p[v{idx}]"
            else:
                vf += f"[v{idx}]"
            v_chains.append(vf)

            # Audio chain (keep tactile Flow SFX cleanly, mute our old music on clip 3)
            if idx == 3:
                a_chains.append(f"anullsrc=r=48000:cl=stereo,atrim=duration={dur:.3f}[a{idx}]")
            else:
                vol = 0.75 if idx == len(EDL) - 1 else 0.45
                af = (
                    f"[{idx}:a]atrim=start={ss:.3f}:duration={dur:.3f},asetpts=PTS-STARTPTS,"
                    f"aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={dur:.3f},"
                    f"afade=t=in:st=0:d=0.08,afade=t=out:st={dur - 0.12:.3f}:d=0.12,volume={vol}[a{idx}]"
                )
                a_chains.append(af)

        v_concat = "".join(f"[v{i}]" for i in range(len(EDL))) + f"concat=n={len(EDL)}:v=1:a=0[vout]"
        a_concat = "".join(f"[a{i}]" for i in range(len(EDL))) + f"concat=n={len(EDL)}:v=0:a=1[sfx]"
        a_mix = (
            f"[{music_idx}:a]atrim=duration=30.0,asetpts=PTS-STARTPTS,volume=0.72[mus];"
            f"[sfx][mus]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]"
        )

        graph = ";".join(v_chains + a_chains + [v_concat, a_concat, a_mix])
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                *inputs,
                "-filter_complex", graph,
                "-map", "[vout]", "-map", "[aout]",
                "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "256k",
                "-movflags", "+faststart",
                str(OUT),
            ],
            check=True,
        )
        print(f"DONE: {OUT} (30.0s)")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
