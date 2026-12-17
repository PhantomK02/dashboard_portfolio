"""Builds the CASE promo video: deterministic 1920x1080 capture + original 120 BPM music -> case-anuncio.mp4.

Usage:
  python montar_case.py                 # full capture + music + mux
  python montar_case.py --reuse-video   # reuse _case_video.mp4 and rebuild music + mux
  python montar_case.py --keyframes     # also save keyframe PNGs in _keyframes/ for visual QA
"""
import subprocess
import sys
import wave
from pathlib import Path

import capturar
import musica_case

HERE = Path(__file__).resolve().parent
FPS = 30
TOTAL_BEATS = 60  # 30.0 s at 120 BPM


def main():
    reuse = "--reuse-video" in sys.argv
    save_kf = "--keyframes" in sys.argv

    video_tmp = HERE / "_case_video.mp4"
    audio_tmp = HERE / "_case_audio.wav"
    out_mp4 = HERE / "case-anuncio.mp4"
    out_mp3 = HERE / "case-musica.mp3"

    if not reuse or not video_tmp.exists():
        print(f"[1/3] Capturing demo/case-demo.html at 1920x1080 @ {FPS} fps...", flush=True)
        kf_dir = HERE / "_keyframes" if save_kf else None
        capturar.capture_video(video_tmp, fps=FPS, keyframes_dir=kf_dir)
    else:
        print(f"[1/3] Reusing existing {video_tmp.name}", flush=True)

    print("[2/3] Rendering 120 BPM original soundtrack...", flush=True)
    mix = musica_case.render(total_beats=TOTAL_BEATS, title_at=27.5)
    with wave.open(str(audio_tmp), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(musica_case.SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())

    print("[3/3] Muxing final video and MP3...", flush=True)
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
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(audio_tmp),
            "-c:a", "libmp3lame", "-b:a", "256k",
            str(out_mp3),
        ],
        check=True,
    )

    audio_tmp.unlink(missing_ok=True)
    print(f"DONE: {out_mp4} ({TOTAL_BEATS * musica_case.BEAT:.1f}s)")


if __name__ == "__main__":
    main()
