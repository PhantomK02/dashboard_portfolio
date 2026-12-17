"""Builds the TARS promo: Higgsfield clip + real interface shots, cut on a 120 BPM grid, one grade, original music.

usage: python montar.py <higgsfield.mp4>   ->  tars-anuncio.mp4 next to this script
"""
import subprocess
import sys
import wave
from pathlib import Path

import musica

HERE = Path(__file__).resolve().parent
HF = sys.argv[1]
FPS = 24
BEAT = musica.BEAT

# (source, start in source, beats, flash on the cut). Higgsfield audio is not used.
EDL = [
    ("hf", 0.00, 3, False),               # spark -> core blooms
    ("hf", 1.54, 3, False),               # macro fly-through the rings
    ("h1-hud-pregunta", 0.00, 8, True),   # DROP. full HUD: question typed, TARS delegates
    ("c2-delega", 0.00, 6, False),        # close: personal agents light up
    ("c3-respuesta", 0.20, 6, False),     # close: the answer
    ("hf", 3.50, 6, False),               # BUILD. core reacts, turns amber, network grows
    ("hf", 6.54, 4, True),                # HIT. amber orbit, sparks
    ("h2-hud-codigo", 0.10, 10, False),   # full HUD: coding request, agents at work
    ("c4-codigo", 0.10, 6, False),        # close: plan, code, tests
    ("c5-pr", 0.10, 6, False),            # close: PR opened
    ("hf", 8.85, 3, True),                # BREAK. back to teal, shockwave
    ("h3-producto", 0.10, 6, False),      # pull back over the whole product
    ("hf", 10.35, 13, False),             # core settles -> black -> title (held 2 s longer)
]
END_TITLE_AT = 2.0  # seconds into the last segment when the core fades to black

bounds, acc = [0], 0
beat_starts = []
for _, _, beats, _ in EDL:
    beat_starts.append(acc)
    acc += beats
    bounds.append(round(acc * BEAT * FPS))
TOTAL_BEATS = acc
durs = [(bounds[i + 1] - bounds[i]) / FPS for i in range(len(EDL))]
starts = [b / FPS for b in bounds[:-1]]
TOTAL = bounds[-1] / FPS
last = len(EDL) - 1

# ---------------------------------------------------------------- video
GRADE_HF = ("colorbalance=rs=-0.03:bs=0.04:rm=-0.02,eq=contrast=1.05:saturation=1.08,"
            "vignette=angle=PI/4.2,noise=alls=5:allf=t+u")
inputs, chains, src_index = [], [], {}
for name, *_ in EDL:
    if name not in src_index:
        src_index[name] = len(inputs) // 2
        inputs += ["-i", HF if name == "hf" else str(HERE / "planos" / f"{name}.mp4")]
t_idx = len(inputs) // 2
inputs += ["-loop", "1", "-t", f"{durs[last]:.3f}", "-i", str(HERE / "titulo-tars.png"),
           "-loop", "1", "-t", f"{durs[last]:.3f}", "-i", str(HERE / "titulo-frase.png")]

for i, (name, ss, _, flash) in enumerate(EDL):
    f = (f"[{src_index[name]}:v]trim=start={ss:.4f}:duration={durs[i]:.4f},setpts=PTS-STARTPTS,"
         f"fps={FPS},scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p")
    if i == last:  # the source runs out under the title (already black): hold its last frame
        f += f",tpad=stop_mode=clone:stop_duration=4,trim=duration={durs[i]:.4f}"
    if name == "hf":
        f += "," + GRADE_HF
    if flash:
        f += ",fade=t=in:st=0:d=0.2:color=0xd8fff9"
    if i == last:
        a = END_TITLE_AT
        f += f",fade=t=out:st={a}:d=0.6:color=black[base{i}];"
        f += (f"[{t_idx}:v]format=rgba,fade=t=in:st={a + 0.5}:d=0.6:alpha=1[tt];"
              f"[{t_idx + 1}:v]format=rgba,fade=t=in:st={a + 1.2}:d=0.7:alpha=1[tf];"
              f"[base{i}][tt]overlay=format=auto[o1];[o1][tf]overlay=format=auto,"
              f"fade=t=out:st={durs[i] - 0.6:.3f}:d=0.6:color=black,format=yuv420p")
    chains.append(f + f"[v{i}]")
graph = ";".join(chains + ["".join(f"[v{i}]" for i in range(len(EDL))) + f"concat=n={len(EDL)}:v=1:a=0[v]"])

video_tmp = HERE / "_video.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", graph, "-map", "[v]",
                "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", str(video_tmp)], check=True)

# ---------------------------------------------------------------- music
mix = musica.render(drop=beat_starts[2], build=beat_starts[5], hit=beat_starts[6], brk=beat_starts[10],
                    outro=beat_starts[11], end=beat_starts[12], total_beats=TOTAL_BEATS,
                    title_at=END_TITLE_AT + 0.5)
audio_tmp = HERE / "_audio.wav"
with wave.open(str(audio_tmp), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(musica.SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())

out = HERE / "tars-anuncio.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video_tmp), "-i", str(audio_tmp), "-c:v", "copy",
                "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", str(out)], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(audio_tmp), "-c:a", "libmp3lame", "-b:a", "256k",
                str(HERE / "tars-musica.mp3")], check=True)
video_tmp.unlink()
audio_tmp.unlink()
print(f"{out}  {TOTAL:.2f}s")
for i, (name, ss, beats, _) in enumerate(EDL):
    print(f"  {starts[i]:6.2f}s  {name:16s} {durs[i]:.2f}s")
