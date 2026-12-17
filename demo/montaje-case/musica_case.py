"""Upbeat, groovy 120 BPM launch track for the CASE kinetic promo (40.0 s = 80 beats).

Synced directly to demo/case-demo.html v2 cuts:
   0.0s (b  0): TARS core + fast riser into lime wipe
   3.5s (b  7): DROP — 3-row agent marquee
   7.0s (b 14): Multiplayer canvas + prompt
  12.0s (b 24): Bright light-mode carousel
  14.6s (b 29): Refuter coral impact
  17.5s (b 35): Marching workflow ribbon
  24.0s (b 48): Zoom-out to scale (Carpeta CASE)
  31.0s (b 62): Kinetic typography punch (high energy!)
  36.5s (b 73): Signature lockup boom + clean resolve
"""
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
BPM = 120
BEAT = 60.0 / BPM
rng = np.random.default_rng(77)

# Bright modern pop/electronic chords (Em9 -> Cmaj7 -> G6 -> Dadd9)
CHORDS = [
    ([329.63, 392.00, 493.88, 587.33], 82.41),
    ([261.63, 329.63, 392.00, 493.88], 65.41),
    ([392.00, 493.88, 587.33, 659.25], 98.00),
    ([293.66, 369.99, 440.00, 587.33], 73.42),
]


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def saw(f, t):
    return 2.0 * ((t * f) % 1.0) - 1.0


def kick(strength=1.0):
    t = np.arange(int(0.36 * SR)) / SR
    freq = 50 + 160 * np.exp(-t * 36)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 9.5)
    click = hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 520) * 0.32
    return (body + click) * strength


def clap(strength=1.0):
    t = np.arange(int(0.24 * SR)) / SR
    env = (np.exp(-t * 28) + 0.65 * np.exp(-np.maximum(0, t - 0.012) * 24) * (t >= 0.012))
    noise = bp(rng.standard_normal(len(t)), 1100, 6200) * env
    return noise * 0.72 * strength


def hat(strength=1.0, length=0.045):
    t = np.arange(int(length * SR)) / SR
    return hp(rng.standard_normal(len(t)), 8200) * np.exp(-t * (3.5 / length)) * 0.30 * strength


def funk_bass(f, length=0.22):
    t = np.arange(int(length * SR)) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * 9.0)
    sig = (np.sin(2 * np.pi * f * t) * 0.8 + saw(f * 2.0, t) * 0.35) * env
    return lp(sig, 900)


def chord_stab(freqs, length=0.28):
    t = np.arange(int(length * SR)) / SR
    env = np.minimum(1.0, t / 0.01) * np.exp(-t * 8.5)
    sig = sum(saw(f, t) + 0.5 * saw(f * 1.003, t) for f in freqs) / (len(freqs) * 1.5)
    return lp(sig, 4200) * env


def riser(length):
    n = int(length * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    for k in range(18):
        a, b = k * n // 18, (k + 1) * n // 18
        lo = 350 * (2 ** (k / 18 * 4.3))
        out[a:b] = bp(noise, lo, min(lo * 2.1, 19000))[a:b]
    sweep = np.sin(2 * np.pi * np.cumsum(260 + 1700 * (t / length) ** 2) / SR) * 0.25
    return (out * 0.75 + sweep) * (t / length) ** 1.8


def impact():
    t = np.arange(int(1.8 * SR)) / SR
    boom = np.sin(2 * np.pi * np.cumsum(38 + 85 * np.exp(-t * 6.0)) / SR) * np.exp(-t * 2.0)
    crash = lp(rng.standard_normal(len(t)), 5200) * np.exp(-t * 4.2) * 0.30
    return boom + crash


def reverb(x, seconds=1.4, seed=5):
    n = int(seconds * SR)
    r = np.random.default_rng(seed)
    t = np.arange(n) / SR
    ir_l = lp(r.standard_normal(n) * np.exp(-t * 4.2), 5500)
    ir_r = lp(r.standard_normal(n) * np.exp(-t * 4.2), 5500)
    ir_l /= np.sqrt((ir_l ** 2).sum()) + 1e-9
    ir_r /= np.sqrt((ir_r ** 2).sum()) + 1e-9
    return np.stack([fftconvolve(x, ir_l)[: len(x)], fftconvolve(x, ir_r)[: len(x)]], axis=1)


def add(buf, sig, pos_s, gain=1.0):
    i = int(round(pos_s * SR))
    if i >= len(buf):
        return
    n = min(len(sig), len(buf) - i)
    if n > 0:
        buf[i : i + n] += sig[:n] * gain


def render(total_beats=80, title_at=36.5):
    total_s = total_beats * BEAT
    n = int(round(total_s * SR))
    t = np.arange(n) / SR

    drums = np.zeros(n)
    bass = np.zeros(n)
    chords = np.zeros(n)
    fx = np.zeros(n)

    # Syncopated bass & chord stabs from beat 7 (3.5s) to beat 73 (36.5s)
    for b in range(total_beats):
        pos = b * BEAT
        notes, root = CHORDS[(b // 4) % len(CHORDS)]

        if 7 <= b < total_beats - 5:
            # Punchy 4-on-the-floor kick
            add(drums, kick(1.0), pos, 0.80)
            # Crisp clap on 2 & 4
            if b % 2 == 1:
                add(drums, clap(0.95), pos, 0.52)
            # Energetic 16th-note hats
            for d in range(4):
                add(drums, hat(0.65 if d == 2 else 0.35), pos + d * BEAT / 4, 0.42)

            # Funky octave bassline pattern
            if b % 2 == 0:
                add(bass, funk_bass(root, 0.24), pos, 0.72)
                add(bass, funk_bass(root * 2.0, 0.16), pos + 0.75 * BEAT, 0.48)
            else:
                add(bass, funk_bass(root * 1.5, 0.18), pos + 0.5 * BEAT, 0.55)

            # Bouncy chord stabs on beat 1 and offbeat of 2
            if b % 4 == 0:
                add(chords, chord_stab(notes, 0.32), pos, 0.36)
            elif b % 4 == 1:
                add(chords, chord_stab(notes, 0.20), pos + 0.5 * BEAT, 0.28)
            elif b % 4 == 3 and b >= 48:
                add(chords, chord_stab(notes, 0.22), pos + 0.5 * BEAT, 0.30)

    # Risers & punchy impacts right on 30.0s (60 beats) visual transitions
    add(fx, riser(1.2), 0.7, 0.58)      # Zoom-in into CASE reveal
    add(fx, impact(), 1.85, 0.70)       # CASE reveal hit
    add(fx, impact(), 3.5, 0.65)        # DROP: marquee
    add(fx, impact(), 13.5, 0.68)       # Refuter coral impact
    add(fx, riser(0.8), 15.7, 0.40)     # Build into workflow ribbon
    add(fx, impact(), 16.5, 0.55)       # Workflow ribbon hit
    add(fx, riser(0.8), 24.2, 0.48)     # Build into kinetic typography
    add(fx, impact(), 25.0, 0.62)       # Kinetic typography punch
    add(fx, impact(), title_at, 0.75)   # Final CASE signature lockup

    dry = drums * 0.95 + bass * 0.90 + chords * 0.72 + fx * 0.85
    stereo = np.stack([dry, dry], axis=1)
    stereo += reverb(chords * 0.45 + fx * 0.35, seconds=1.4) * 0.38

    fade_in = np.minimum(1.0, t / 0.15)
    fade_out = np.minimum(1.0, (total_s - t) / 0.9)
    stereo *= (fade_in * fade_out)[:, None]

    peak = np.max(np.abs(stereo)) + 1e-9
    stereo = np.tanh(stereo / max(peak, 1.0) * 1.18) * 0.93
    return stereo.astype(np.float32)
