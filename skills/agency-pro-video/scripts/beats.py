"""Beat/onset times for a music track. Uses librosa if installed, else a numpy/scipy fallback.
Usage: python3 beats.py music.wav   (WAV input for the fallback; convert with ffmpeg -i in.mp3 -ac 1 -ar 22050 music.wav)
Prints tempo and beat times; snap cuts, text pops and the brand reveal to these times."""
import sys
import numpy as np
path = sys.argv[1]
try:
    import librosa
    y, sr = librosa.load(path, sr=22050, mono=True)
    tempo, frames = librosa.beat.beat_track(y=y, sr=sr)
    times = librosa.frames_to_time(frames, sr=sr)
    print('tempo', float(np.atleast_1d(tempo)[0])); print('beats', [round(float(t), 3) for t in times])
except ImportError:
    from scipy.io import wavfile
    from scipy.signal import find_peaks
    sr, y = wavfile.read(path); y = y.astype(float)
    if y.ndim > 1: y = y.mean(1)
    hop = 512; win = 1024
    frames = np.lib.stride_tricks.sliding_window_view(y, win)[::hop] * np.hanning(win)
    spec = np.abs(np.fft.rfft(frames, axis=1))
    flux = np.maximum(0, np.diff(np.log1p(spec), axis=0)).sum(1)
    flux = (flux - flux.mean()) / (flux.std() + 1e-9)
    ac = np.correlate(flux, flux, 'full')[len(flux) - 1:]
    lo, hi = int(60 / 180 * sr / hop), int(60 / 70 * sr / hop)
    period = lo + int(np.argmax(ac[lo:hi]))
    peaks, _ = find_peaks(flux, distance=max(1, int(period * .7)), height=.5)
    print('tempo', round(60 * sr / hop / period, 1)); print('beats', [round(float(p * hop / sr), 3) for p in peaks])
