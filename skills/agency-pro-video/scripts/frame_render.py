"""Deterministic frame renderer for CUSTOM HTML/three.js scenes (standard videos: use build_video.py).

Contract: the page defines window.render(t) and sets window.READY=true when loaded.
Files are served from --root through Playwright routing (ES modules need http, not file://).

Key frames:  python3 frame_render.py --html v2/scene.html --shots 0.6 1.5 2.4
Full video:  python3 frame_render.py --html v2/scene.html --dur 6.6 --out v.mp4
"""
import argparse, mimetypes, os, subprocess
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--html', required=True, help='path relative to --root')
ap.add_argument('--root', default=os.getcwd())
ap.add_argument('--w', type=int, default=1080)
ap.add_argument('--h', type=int, default=1920)
ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--dur', type=float)
ap.add_argument('--out', default='v.mp4')
ap.add_argument('--shots', type=float, nargs='*')
ap.add_argument('--chrome', default='/usr/bin/google-chrome')
ap.add_argument('--config', help='JSON injected as window.CFG before the page loads')
a = ap.parse_args()
HOST = 'http://app.local'


def serve(route):
    p = route.request.url[len(HOST):].split('?')[0]
    fp = os.path.join(a.root, p.lstrip('/'))
    if not os.path.isfile(fp):
        return route.fulfill(status=404, body='not found')
    ct = 'text/javascript' if fp.endswith(('.js', '.mjs')) else (mimetypes.guess_type(fp)[0] or 'application/octet-stream')
    with open(fp, 'rb') as f:
        route.fulfill(status=200, body=f.read(), headers={'Content-Type': ct})


with sync_playwright() as p:
    kw = {'executable_path': a.chrome} if os.path.exists(a.chrome) else {}
    b = p.chromium.launch(**kw)
    pg = b.new_page(viewport={'width': a.w, 'height': a.h})
    pg.on('pageerror', lambda e: print('PAGE ERROR', e))
    if a.config: pg.add_init_script('window.CFG=' + open(a.config, encoding='utf-8').read())
    pg.route(HOST + '/**', serve)
    pg.goto(f"{HOST}/{a.html.lstrip('/')}")
    pg.wait_for_function('window.READY===true', timeout=120000)
    if a.shots:
        for t in a.shots:
            pg.evaluate(f'render({t})')
            pg.screenshot(path=f'shot_{t}.jpg', type='jpeg', quality=85)
        print('shots done')
    if a.dur:
        tmp = a.out[:-4] + '.part.mp4'
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(a.fps),
                               '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
                               '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
        for i in range(int(round(a.dur * a.fps))):
            pg.evaluate(f'render({i / a.fps})')
            ff.stdin.write(pg.screenshot(type='jpeg', quality=92))
        ff.stdin.close()
        if ff.wait() == 0:
            os.replace(tmp, a.out)
            print('video ->', a.out)
    b.close()
