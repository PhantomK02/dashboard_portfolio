"""Renders the 30.0s Hybrid Master: 2.5s Google Flow 3D Chromium Core Dive + 27.5s Inspicado-style CASE promo (30 fps) + 120 BPM music + Flow opening SFX -> case-inspicado.mp4."""
import subprocess
import wave
from pathlib import Path

import capturar
import musica_case

HERE = Path(__file__).resolve().parent
CLIPS = HERE / "clips-flow"
FPS = 30
TOTAL_BEATS = 60  # 30.0 s at 120 BPM


def main():
    gimbal_matches = sorted(CLIPS.glob("Gimbal_core*.mp4"))
    if not gimbal_matches:
        raise FileNotFoundError(f"Missing Gimbal_core*.mp4 in {CLIPS}")
    gimbal = gimbal_matches[0]

    body_tmp = HERE / "_inspicado_body.mp4"
    audio_tmp = HERE / "_inspicado_audio.wav"
    out_mp4 = HERE / "case-inspicado.mp4"

    print(f"[1/3] Capturing demo/case-inspicado.html (27.5s @ {FPS} fps)...", flush=True)
    capturar.capture_video(body_tmp, fps=FPS, page_name="case-inspicado.html")

    print("[2/3] Rendering 30.0s upbeat 120 BPM soundtrack...", flush=True)
    mix = musica_case.render(total_beats=TOTAL_BEATS, title_at=27.5)
    with wave.open(str(audio_tmp), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(musica_case.SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())

    print("[3/3] Combining 2.5s Flow 3D Core Dive + 27.5s Inspicado body -> 30.0s master...", flush=True)
    graph = (
        f"[0:v]trim=start=0.5:duration=2.5,setpts=PTS-STARTPTS,fps={FPS},scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p[v0];"
        f"[1:v]trim=duration=27.5,setpts=PTS-STARTPTS,fps={FPS},scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p[v1];"
        f"[v0][v1]concat=n=2:v=1:a=0[vout];"
        f"[0:a]atrim=start=0.5:duration=2.5,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st=2.2:d=0.3,volume=0.55[sfx0];"
        f"anullsrc=r=48000:cl=stereo,atrim=duration=27.5[sfx1];"
        f"[sfx0][sfx1]concat=n=2:v=0:a=1[sfx];"
        f"[2:a]atrim=duration=30.0,asetpts=PTS-STARTPTS,volume=0.82[mus];"
        f"[sfx][mus]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(gimbal),
            "-i", str(body_tmp),
            "-i", str(audio_tmp),
            "-filter_complex", graph,
            "-map", "[vout]", "-map", "[aout]",
            "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "256k",
            "-movflags", "+faststart",
            str(out_mp4),
        ],
        check=True,
    )
    audio_tmp.unlink(missing_ok=True)
    body_tmp.unlink(missing_ok=True)
    print(f"DONE: {out_mp4} (30.0s)")


if __name__ == "__main__":
    main()
