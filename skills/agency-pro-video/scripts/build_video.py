"""One command: video.json -> finished MP4 + captions.

  python3 build_video.py video.json --check              key frames of every scene -> sheet.jpg (ALWAYS do this first)
  python3 build_video.py video.json --out final.mp4      full render with sound
  options: --format 9:16|1:1|16:9 (overrides the file)  --three DIR (three.js folder, default ./three)

Paths in video.json are relative to video.json. Format: see references/video-json.md
"""
import argparse, json, mimetypes, os, re, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('config'); ap.add_argument('--out', default='final.mp4'); ap.add_argument('--check', action='store_true')
ap.add_argument('--format'); ap.add_argument('--three', default='three'); ap.add_argument('--chrome', default='/usr/bin/google-chrome')
a = ap.parse_args()
SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(a.config, encoding='utf-8')); ROOT = os.path.dirname(os.path.abspath(a.config))
SIZES = {'9:16': (1080, 1920), '1:1': (1080, 1080), '4:5': (1080, 1350), '16:9': (1920, 1080)}
fmt = a.format or cfg.get('format', '9:16')
if fmt not in SIZES: sys.exit(f'format must be one of {list(SIZES)}')
W, H = SIZES[fmt]; FPS = cfg.get('fps', 30); HOST = 'http://app.local'
brand = dict(cfg['brand'])
if len(brand.get('gradient', [])) < 4: sys.exit('brand.gradient needs 4-5 hex colours, light to dark')
local = lambda p: os.path.join(ROOT, p)
for k in ('logo_svg', 'wordmark'):
    if brand.get(k):
        if not os.path.isfile(local(brand[k])): sys.exit(f'brand.{k} not found: {local(brand[k])}')
        brand[k + '_url'] = '/proj/' + brand[k]
brand.setdefault('logo_svg_url', '/skill/assets/examples/neutral-mark.svg')
scenes = cfg['scenes']
for s in scenes:
    if s['type'] == 'pivot3d': s['dur'] = 6.6
    if s['type'] == 'clip' and not os.path.isfile(local(s['src'])): sys.exit('clip not found: ' + local(s['src']))
    if 'dur' not in s: sys.exit(f"scene '{s['type']}' needs dur (seconds)")
    s['dur'] = round(s['dur'] * FPS) / FPS
if any(s['type'] == 'pivot3d' for s in scenes) and not os.path.isfile(os.path.join(a.three, 'build/three.module.js')):
    sys.exit(f'three.js missing. Run: bash {SKILL}/scripts/setup_three.sh {a.three}')


def serve(route):
    p = route.request.url[len(HOST):].split('?')[0]
    for pre, root in (('/skill/', SKILL), ('/proj/', ROOT), ('/three/', os.path.abspath(a.three))):
        if p.startswith(pre):
            fp = os.path.normpath(os.path.join(root, p[len(pre):]))
            if fp.startswith(root + os.sep) and os.path.isfile(fp):
                ct = 'text/javascript' if fp.endswith('.js') else mimetypes.guess_type(fp)[0] or 'application/octet-stream'
                return route.fulfill(status=200, body=open(fp, 'rb').read(), headers={'Content-Type': ct})
    route.fulfill(status=404, body='not found')


def run(*cmd): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *map(str, cmd)], check=True)


ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', FPS, '-video_track_timescale', 15360]
tmp = tempfile.mkdtemp(prefix='vid_'); parts, events, shots, clips, start = [], [], [], [], 0.0
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': a.chrome} if os.path.exists(a.chrome) else {}))

    def page(html, conf):
        pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route(HOST + '/**', serve)
        pg.add_init_script('window.CFG=' + json.dumps({'brand': brand, 'width': W, 'height': H, **conf}))
        pg.goto(f'{HOST}/skill/templates/{html}')
        for _ in range(600):
            if pg.evaluate('window.READY===true'): return pg
            if errs: sys.exit('PAGE ERROR: ' + errs[0])
            pg.wait_for_timeout(200)
        sys.exit('page did not become ready: ' + html)

    for i, s in enumerate(scenes):
        part = f'{tmp}/{i:02d}.mp4'; n = round(s['dur'] * FPS)
        fit = f'scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,fps={FPS}'
        if s['type'] == 'clip':
            src, ss = local(s['src']), s.get('start', 0)
            if a.check:
                f = f'{tmp}/s{i:02d}.jpg'; run('-ss', ss + s['dur'] / 2, '-i', src, '-frames:v', 1, '-vf', fit, f); shots.append(f)
            else:
                run('-ss', ss, '-i', src, '-t', s['dur'], '-an', '-vf', fit + f",tpad=stop_mode=clone:stop_duration={s['dur']}", '-frames:v', n, *ENC, part)
                has = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip()
                if has and s.get('audio', True): clips.append((src, ss, s['dur'], start))
        else:
            pg = page('pivot3d.html', {'scene': s}) if s['type'] == 'pivot3d' else page('scenes.html', {'scenes': [s]})
            if pg.evaluate('(window.OVERFLOW||[]).length'): print(f"WARNING scene {i + 1} ({s['type']}): text does not fit {fmt}; shorten it or split the scene")
            ev = pg.evaluate('window.EVENTS')
            late = [e for e in ev if e['t'] > s['dur'] - .3]
            if late: print(f"WARNING scene {i + 1} ({s['type']}): elements still appearing at {late[-1]['t']:.1f}s but the scene is {s['dur']}s; lengthen dur")
            events += [{**e, 't': round(e['t'] + start, 3)} for e in ev]
            if a.check:
                for t in ([1.4, 1.8, 3.3, 5.8] if s['type'] == 'pivot3d' else [s['dur'] * .35, s['dur'] - .4]):
                    f = f'{tmp}/s{i:02d}_{t:.2f}.jpg'; pg.evaluate(f'render({t})'); pg.screenshot(path=f, type='jpeg', quality=85); shots.append(f)
            else:
                ff = subprocess.Popen(list(map(str, ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', *ENC, part])), stdin=subprocess.PIPE)
                for k in range(n):
                    pg.evaluate(f'render({k / FPS})'); ff.stdin.write(pg.screenshot(type='jpeg', quality=92))
                ff.stdin.close()
                if ff.wait(): sys.exit('encode failed')
            pg.close()
        parts.append(part); start += s['dur']; print(f"scene {i + 1}/{len(scenes)} {s['type']} ok", flush=True)
    b.close()

if a.check:
    from PIL import Image
    ims = [Image.open(f) for f in shots]; w = 250 if W < H else 420; h = w * H // W; per = min(6 if W <= H else 4, len(ims))
    sheet = Image.new('RGB', (per * w, -(-len(ims) // per) * h))
    for i, im in enumerate(ims): sheet.paste(im.resize((w, h)), (i % per * w, i // per * h))
    sheet.save('sheet.jpg', quality=90); print(f'sheet.jpg: {len(ims)} frames, total {start:.1f}s'); sys.exit()

# ---------- sound: synth/real SFX + voice + clip audio + music that ducks under the voice ----------
json.dump({'duration': start, 'events': events}, open(f'{tmp}/ev.json', 'w'))
subprocess.run([sys.executable, f'{SKILL}/scripts/sfx_synth.py', f'{tmp}/ev.json', f'{tmp}/sfx.wav'], check=True)
open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{x}'\n" for x in parts))
run('-f', 'concat', '-safe', 0, '-i', f'{tmp}/l.txt', '-c', 'copy', f'{tmp}/v.mp4')
au = cfg.get('audio', {}); inp = ['-i', f'{tmp}/v.mp4', '-i', f'{tmp}/sfx.wav']; f = [f"[1:a]aresample=48000,volume={au.get('sfx_volume', .35)}[sfx]"]; mix, voc, n = ['[sfx]'], [], 2
for src, ss, d, at in clips:
    inp += ['-ss', ss, '-t', d, '-i', src]; f.append(f'[{n}:a]aresample=48000,adelay={int(at * 1000)}:all=1[c{n}]'); voc.append(f'[c{n}]'); n += 1
if au.get('voice'):
    inp += ['-i', local(au['voice'])]; f.append(f"[{n}:a]aresample=48000,adelay={int(au.get('voice_start', 0) * 1000)}:all=1[c{n}]"); voc.append(f'[c{n}]'); n += 1
if voc:
    f.append(f"{''.join(voc)}amix=inputs={len(voc)}:normalize=0,apad,atrim=0:{start},asplit=2[v1][v2]"); mix.append('[v1]')
if au.get('music'):
    inp += ['-stream_loop', -1, '-i', local(au['music'])]
    f.append(f"[{n}:a]aresample=48000,atrim=0:{start},volume={au.get('music_volume', .3)},afade=t=out:st={max(0, start - 1.2)}:d=1.2[mu]")
    if voc: f.append('[mu][v2]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[mu2]'); mix.append('[mu2]')
    else: mix.append('[mu]')
elif voc: f.append('[v2]anullsink')
f.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
run(*inp, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', start, '-movflags', '+faststart', a.out)

# ---------- captions from each scene's "vo" line, split evenly (correct timings in CapCut if the voice drifts) ----------
ts = lambda x: f'{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(x * 1000 % 1000):03d}'
srt, t0, k = [], 0.0, 1
for s in scenes:
    w = re.sub(r'\*', '', s.get('vo', '')).split(); ch = [w[i:i + 5] for i in range(0, len(w), 5)]; t = t0
    for c in ch:
        d = s['dur'] * len(c) / len(w); srt.append(f"{k}\n{ts(t)} --> {ts(t + d)}\n{' '.join(c)}\n"); t += d; k += 1
    t0 += s['dur']
if srt: open(os.path.splitext(a.out)[0] + '.srt', 'w', encoding='utf-8').write('\n'.join(srt))
print(f'{a.out}: {start:.1f}s {W}x{H}' + (' + captions .srt' if srt else ''))
