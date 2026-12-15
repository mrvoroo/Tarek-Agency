"""Placeholder sound design from an event list (replace with a real SFX library for delivery).

events.json: {"duration": 6.6, "events": [{"type": "riser", "t": 0.9, "len": 0.7},
  {"type": "impact", "t": 1.6}, {"type": "whoosh", "t": 2.8}, {"type": "shimmer", "t": 2.1},
  {"type": "tick", "t": 3.9}, {"type": "pop", "t": 4.55}, {"type": "pad", "t": 1.7}, {"type": "swipe", "t": 0.33}, {"type": "notify", "t": 5}]}
Usage: python3 sfx_synth.py events.json sfx.wav
"""
import json, sys, wave
import numpy as np
from scipy.signal import lfilter

SR = 44100
cfg = json.load(open(sys.argv[1]))
D = cfg['duration']; N = int(SR * D); out = np.zeros(N); rng = np.random.default_rng(1)

def add(sig, t0, g=1.0):
    i = int(t0 * SR); n = min(len(sig), N - i)
    if n > 0: out[i:i + n] += sig[:n] * g

def lp(x, k):  # one-pole low-pass with scalar k
    return lfilter([k], [1, k - 1], x)

def sweep_lp(x, k0, k1, parts=40):  # time-varying low-pass, piecewise
    y = np.zeros_like(x); ch = np.array_split(np.arange(len(x)), parts)
    for j, idx in enumerate(ch):
        y[idx] = lp(x[idx], k0 + (k1 - k0) * j / parts)
    return y

def T(d): return np.arange(int(d * SR)) / SR

for e in cfg['events']:
    t0, ty = e['t'], e['type']
    if ty == 'swipe':
        n = rng.standard_normal(int(.35 * SR)); env = np.linspace(1, 0, len(n)) ** 2
        add(sweep_lp(n, .05, .5) * env * .25, t0)
    elif ty == 'riser':
        d = e.get('len', .7); t = T(d); n = rng.standard_normal(len(t))
        tone = np.sin(2 * np.pi * (120 * t + 500 * t * t / d)) * .15
        add((sweep_lp(n, .01, .6) * .35 + tone) * np.linspace(0, 1, len(t)) ** 2, t0)
    elif ty == 'impact':
        t = T(1.6); boom = np.sin(2 * np.pi * (55 * t - 20 * t * t)) * np.exp(-t * 3.2)
        crack = lp(rng.standard_normal(len(t)), .7) * np.exp(-t * 18)
        add(np.tanh((boom * 1.1 + crack * .6) * 1.5) * .8, t0)
    elif ty == 'whoosh':
        n = rng.standard_normal(int(.6 * SR)); env = np.sin(np.linspace(0, np.pi, len(n)))
        add(sweep_lp(n, .02, .27) * env * .3, t0)
    elif ty == 'shimmer':
        t = T(1.8); add(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (2 + i)) for i, f in enumerate([1318.5, 1760, 2093, 2637])) * .06, t0)
    elif ty == 'tick':
        t = T(.06); add(np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 90) * .3, t0)
    elif ty == 'pop':
        t = T(.25); add(np.sin(2 * np.pi * (300 + 500 * np.exp(-t * 30)) * t) * np.exp(-t * 14) * .5, t0)
    elif ty == 'notify':
        t = T(.35); add((np.sin(2 * np.pi * 880 * t) * (t < .12) + np.sin(2 * np.pi * 1174.7 * t) * (t >= .12)) * np.exp(-(t % .12) * 12) * np.exp(-t * 5) * .28, t0)
    elif ty == 'pad':
        d = D - t0; t = T(d)
        pad = sum(np.sin(2 * np.pi * f * t + np.sin(t * .7 + i)) * a for i, (f, a) in enumerate([(110, .5), (164.8, .35), (220, .3), (277.2, .18), (329.6, .15)]))
        add(pad * np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / .8) * .12, t0)
out = out / max(1e-9, np.max(np.abs(out))) * .9
w = wave.open(sys.argv[2], 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close(); print('wrote', sys.argv[2])
