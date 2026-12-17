"""Original synth track for the TARS promo, written to the edit's 120 BPM beat grid.

render(sections, total_beats, title_at) -> float32 stereo array at SR
sections: beat numbers where the edit cuts (drop, build, impact, break, outro, end)
"""
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
BPM = 120
BEAT = 60 / BPM
rng = np.random.default_rng(11)

# A minor: Am F C G, one chord per bar
CHORDS = [
    ([220.00, 261.63, 329.63], 110.00),
    ([174.61, 220.00, 261.63], 87.31),
    ([261.63, 329.63, 392.00], 130.81),
    ([196.00, 246.94, 293.66], 98.00),
]


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def saw(f, t):
    return 2 * ((t * f) % 1.0) - 1


def supersaw(f, t):
    return sum(saw(f * d, t + o) for d, o in ((1, 0), (1.004, 0.13), (0.996, 0.37))) / 3


def reverb(x, seconds=2.2, seed=3):
    n = int(seconds * SR)
    r = np.random.default_rng(seed)
    t = np.arange(n) / SR
    ir_l = r.standard_normal(n) * np.exp(-t * 3.2)
    ir_r = r.standard_normal(n) * np.exp(-t * 3.2)
    ir_l, ir_r = lp(ir_l, 6000), lp(ir_r, 6000)
    ir_l /= np.sqrt((ir_l ** 2).sum())
    ir_r /= np.sqrt((ir_r ** 2).sum())
    return np.stack([fftconvolve(x, ir_l)[: len(x)], fftconvolve(x, ir_r)[: len(x)]], axis=1)


def kick(strength=1.0):
    t = np.arange(int(0.5 * SR)) / SR
    freq = 46 + 130 * np.exp(-t * 30)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 7.5)
    click = hp(rng.standard_normal(len(t)), 2000) * np.exp(-t * 500) * 0.3
    return (body + click) * strength


def snare(strength=1.0):
    t = np.arange(int(0.35 * SR)) / SR
    noise = bp(rng.standard_normal(len(t)), 1200, 7000) * np.exp(-t * 16)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * 0.6
    return (noise * 0.8 + tone) * strength


def hat(strength=1.0, length=0.05):
    t = np.arange(int(length * SR)) / SR
    return hp(rng.standard_normal(len(t)), 7500) * np.exp(-t * (3 / length)) * 0.35 * strength


def pluck(f, length=0.32):
    t = np.arange(int(length * SR)) / SR
    x = (saw(f, t) + 0.5 * saw(f * 2.002, t)) * np.exp(-t * 11)
    return lp(x, 3800)


def riser(length):
    n = int(length * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    steps = 24  # band-pass noise climbing in steps (cheap sweep)
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps
        lo = 300 * (2 ** (k / steps * 4.5))
        out[a:b] = bp(noise, lo, min(lo * 2.2, 20000))[a:b]
    sweep = np.sin(2 * np.pi * np.cumsum(200 + 1600 * (t / length) ** 2) / SR) * 0.25
    return (out * 0.8 + sweep) * (t / length) ** 2


def impact():
    t = np.arange(int(2.6 * SR)) / SR
    boom = np.sin(2 * np.pi * np.cumsum(32 + 70 * np.exp(-t * 5)) / SR) * np.exp(-t * 1.5)
    crash = lp(rng.standard_normal(len(t)), 5000) * np.exp(-t * 3.5) * 0.35
    return boom + crash


def render(drop, build, hit, brk, outro, end, total_beats, title_at):
    n = int((total_beats * BEAT + 3) * SR)
    t = np.arange(n) / SR
    dry = np.zeros((n, 2))
    wet_send = np.zeros(n)
    duck = np.ones(n)  # sidechain for pad and bass

    def at(b):
        return int(b * BEAT * SR)

    def add(sig, b, gain=1.0, pan=0.0, send=0.0):
        i = at(b)
        j = min(n, i + len(sig))
        if j <= i:
            return
        s = sig[: j - i] * gain
        dry[i:j, 0] += s * (1 - max(0, pan))
        dry[i:j, 1] += s * (1 + min(0, pan))
        wet_send[i:j] += s * send

    def chord_at(b):
        return CHORDS[int(max(0, b - drop) // 4) % 4] if b >= drop else CHORDS[0]

    # ---- pad: supersaw chords, filter opens through each section
    pad = np.zeros(n)
    for bar_start in np.arange(0, total_beats, 4):
        notes, _ = chord_at(bar_start)
        a, b = at(bar_start), min(n, at(bar_start + 4) + int(0.3 * SR))
        tt = t[a:b]
        x = sum(supersaw(f, tt) for f in notes) / 3
        env = np.minimum(1, (tt - tt[0]) / 0.25) * np.minimum(1, (tt[-1] - tt + 1e-9) / 0.3)
        pad[a:b] += x * env
    cutoff = np.where(t < drop * BEAT, 500 + 1500 * (t / (drop * BEAT)), 2200)
    pad = 0.5 * lp(pad, 900) + 0.5 * lp(pad, 2400) * (cutoff / 2200)
    pad_gain = np.clip(t / (drop * BEAT), 0, 1) * 0.32

    # ---- drums, bass, arp per beat
    bass = np.zeros(n)
    for b in range(total_beats):
        notes, root = chord_at(b)
        if drop <= b < build or hit <= b < brk:
            add(kick(0.8), b)
            duck_env = 1 - 0.65 * np.exp(-np.arange(int(BEAT * SR)) / SR * 9)
            i = at(b)
            duck[i:i + len(duck_env)] = np.minimum(duck[i:i + len(duck_env)], duck_env)
            add(hat(0.7), b + 0.5, pan=0.3)
            if b >= hit:
                if b % 2 == 1:
                    add(snare(0.75), b, send=0.25)
                add(hat(0.35), b + 0.25, pan=-0.3)
                add(hat(0.35), b + 0.75, pan=-0.3)
            for half in (0, 0.5):  # bass eighths
                k = np.arange(int(BEAT / 2 * SR)) / SR
                note = (saw(root, k) + 0.6 * np.sign(np.sin(2 * np.pi * root / 2 * k))) * np.exp(-k * 5)
                i = at(b + half)
                bass[i:i + len(note)] += note[: max(0, min(len(note), n - i))]
            for q in range(4):  # arp sixteenths
                f = notes[[0, 1, 2, 1][q]] * 2
                gain = 0.14 if b < build else 0.19
                add(pluck(f), b + q / 4, gain, pan=0.25 * (1 if q % 2 else -1), send=0.35)
        elif outro <= b < end:
            if b % 2 == 0:
                add(kick(0.8), b)
            add(hat(0.4), b + 0.5)
            for q in range(4):
                add(pluck(notes[[0, 1, 2, 1][q]] * 2), b + q / 4, 0.08, send=0.45)
    # build: snare roll accelerating, riser, no kick in the last beat
    for b in range(build, hit):
        step = 0.5 if b < build + (hit - build) / 2 else 0.25
        k = 0.0
        while k < 1 - 1e-6:
            add(snare(0.25 + 0.5 * (b - build) / (hit - build)), b + k, send=0.2)
            k += step
    add(riser((hit - build) * BEAT), build, 0.45, send=0.3)
    add(riser(drop * BEAT), 0, 0.35, send=0.4)
    add(riser(2 * BEAT), outro - 2, 0.2, send=0.3)

    bass = lp(bass, 450) * 0.32
    for hitb in (drop, hit, brk, end):
        add(impact(), hitb, 0.9, send=0.3)
    add(impact(), end * 1.0 + title_at / BEAT, 0.8, send=0.5)

    music = (pad * pad_gain + bass) * duck
    dry[:, 0] += music
    dry[:, 1] += music
    wet = reverb(wet_send + pad * pad_gain * 0.6)
    mix = dry + wet * 0.35

    end_s = total_beats * BEAT
    mix = mix[: int(end_s * SR)]
    fade = int(0.8 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
    mix = np.tanh(mix * 1.3)
    return (mix * (0.89 / np.abs(mix).max())).astype(np.float32)
