"""Checks a running page the way a visitor would see it. Works on any site.
  python3 qa.py http://localhost:3000 [--out qa]
Writes full-page screenshots at 360/768/1280/1920 and prints FAIL/ok lines. Look at the screenshots too.
"""
import argparse, os, sys
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('url'); ap.add_argument('--out', default='qa'); ap.add_argument('--chrome', default='/usr/bin/google-chrome')
a = ap.parse_args(); os.makedirs(a.out, exist_ok=True); bad = 0
def say(ok, msg):
    global bad; bad += not ok; print(('ok   ' if ok else 'FAIL ') + msg)
JS = '''() => {const W=document.documentElement.clientWidth,vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
const lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true});const px=s=>{cx.clearRect(0,0,1,1);cx.fillStyle=s;cx.fillRect(0,0,1,1);return [...cx.getImageData(0,0,1,1).data]};
const low=[];for(const e of document.querySelectorAll('h1,h2,h3,p,a,button,li,label,summary,span')){if(!vis(e)||![...e.childNodes].some(n=>n.nodeType==3&&n.data.trim())||e.closest('[aria-hidden=true],[inert]'))continue;
 let b=e,bg=null;while(b){const s=getComputedStyle(b);if(s.backgroundImage!=='none'){bg=null;break}const c=px(s.backgroundColor);if(c[3]>250){bg=c;break}if(['absolute','fixed'].includes(s.position))break;b=b.parentElement}if(!bg)continue;
 const s=getComputedStyle(e),f=px(s.color);const k=f[3]/255,c=[0,1,2].map(i=>f[i]*k+bg[i]*(1-k));const x=lum(c),y=lum(bg),r=(Math.max(x,y)+.05)/(Math.min(x,y)+.05),z=parseFloat(s.fontSize),big=z>=24||(z>=18.66&&+s.fontWeight>=700);if(r<(big?3:4.5))low.push(e.textContent.trim().slice(0,30)+' '+r.toFixed(1))}
return {over:document.documentElement.scrollWidth-W,h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang,dir:document.documentElement.dir,title:document.title,desc:document.querySelector('meta[name=description]')?.content||'',
alt:[...document.images].filter(i=>!i.hasAttribute('alt')).length,unl:[...document.querySelectorAll('input,select,textarea')].filter(i=>i.type!='hidden'&&!i.labels?.length&&!i.ariaLabel&&!i.closest('[aria-hidden=true]')).length,
tap:[...document.querySelectorAll('button,a[class*=btn],input:not([type=checkbox]):not([type=radio]),select')].filter(e=>vis(e)&&!e.closest('[aria-hidden=true]')&&e.getBoundingClientRect().height<44).length,low:[...new Set(low)].slice(0,6)}}'''
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': a.chrome} if os.path.exists(a.chrome) else {}))
    for w, h in ((360, 740), (768, 1024), (1280, 800), (1920, 1080)):
        pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.goto(a.url, wait_until='load'); pg.wait_for_timeout(900)
        pg.screenshot(path=f'{a.out}/{w}-first.jpg', type='jpeg', quality=80)
        H = pg.evaluate('document.documentElement.scrollHeight')
        for y in range(0, H, h // 2): pg.evaluate(f'scrollTo({{top:{y},behavior:"instant"}})'); pg.wait_for_timeout(120)
        pg.wait_for_timeout(800); r = pg.evaluate(JS); pg.evaluate('scrollTo({top:0,behavior:"instant"})'); pg.wait_for_timeout(300)
        pg.screenshot(path=f'{a.out}/{w}.jpg', full_page=True, type='jpeg', quality=75)
        say(r['over'] <= 0, f'{w}px: no sideways scroll' + (f" (overflows by {r['over']}px)" if r['over'] > 0 else '')); say(not errs, f'{w}px: no console errors {errs[:2] or ""}')
        if w == 360:
            say(not r['tap'], f"buttons and fields at least 44px tall ({r['tap']} too small)"); say(not r['low'], f"text contrast {r['low'] or ''}")
            say(r['h1'] == 1, f"one h1 ({r['h1']})"); say(bool(r['title'] and r['desc']), 'title and description'); say(bool(r['lang']), 'html lang')
            say(not r['lang'].startswith(('ar', 'he', 'fa', 'ur')) or r['dir'] == 'rtl', 'dir=rtl for a right-to-left language'); say(not r['alt'], 'every image has alt'); say(not r['unl'], 'every field has a label')
        pg.close()
    c = b.new_context(viewport={'width': 360, 'height': 740}, reduced_motion='reduce'); pg = c.new_page(); pg.goto(a.url); pg.wait_for_timeout(800)
    say(pg.evaluate("![...document.querySelectorAll('h1,h2,h3,p')].some(e=>{for(let x=e;x;x=x.parentElement)if(getComputedStyle(x).opacity==='0')return true})"), 'reduced motion: all text visible without scrolling')
    say(pg.evaluate("document.getAnimations().filter(a=>a.playState==='running').length") == 0, 'reduced motion: nothing animates'); c.close()
    c = b.new_context(java_script_enabled=False); pg = c.new_page(); pg.goto(a.url); say(pg.locator('h1').is_visible(), 'headline visible without JavaScript'); b.close()
print('\nAll checks passed' if not bad else f'\n{bad} checks failed'); sys.exit(bool(bad))
