"""Renders the 38.0s Real TARS->CASE Feature Flow promo (1920x1080 @ 30 fps) using the authentic liquid-chrome TARS core, live TARS chat, CASE Kanban, and Inspicado finale -> case-real-flow.mp4."""
import subprocess
import wave
from pathlib import Path

import capturar
import musica_case

HERE = Path(__file__).resolve().parent
FPS = 30
TOTAL_BEATS = 76  # 38.0 s at 120 BPM


def main():
    video_tmp = HERE / "_realflow_video.mp4"
    audio_tmp = HERE / "_realflow_audio.wav"
    out_mp4 = HERE / "case-real-flow.mp4"

    print(f"[1/3] Capturing demo/case-real-flow.html (38.0s @ {FPS} fps)...", flush=True)
    capturar.capture_video(video_tmp, fps=FPS, page_name="case-real-flow.html")

    print("[2/3] Rendering 38.0s upbeat 120 BPM soundtrack...", flush=True)
    mix = musica_case.render(total_beats=TOTAL_BEATS, title_at=35.5)
    with wave.open(str(audio_tmp), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(musica_case.SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())

    print("[3/3] Muxing final case-real-flow.mp4...", flush=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(video_tmp),
            "-i", str(audio_tmp),
            "-c:v", "copy",
            "-c:a", "aac", "-b:a", "256k",
            "-shortest", "-movflags", "+faststart",
            str(out_mp4),
        ],
        check=True,
    )
    audio_tmp.unlink(missing_ok=True)
    video_tmp.unlink(missing_ok=True)
    print(f"DONE: {out_mp4} (38.0s)")


if __name__ == "__main__":
    main()
