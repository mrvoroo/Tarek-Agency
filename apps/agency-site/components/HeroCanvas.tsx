"use client";
import { useEffect, useRef } from "react";

// The page's one signature moment: draped-fabric folds in the brand colours. Raw WebGL (about 2 KB) instead of a 3D library.
const FRAG = `precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;uniform vec3 a,b,c;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fold(vec2 p){p+=.35*vec2(n(p*1.3+t*.12),n(p*1.1-t*.1));float w=p.x*1.5+p.y*.75+n(p*.9+t*.06)*2.2;return .5+.5*sin(w*3.4)+.22*sin(w*7.1+1.3);}
void main(){vec2 p=gl_FragCoord.xy/min(r.x,r.y)*1.25+m*.12;float e=.012,f=fold(p);
vec3 N=normalize(vec3(fold(p+vec2(e,0))-f,fold(p+vec2(0,e))-f,e*5.));vec3 L=normalize(vec3(-.5+m.x*.4,.7+m.y*.4,.75));
float d=max(dot(N,L),0.),s=pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),22.);
vec3 col=mix(a,b,smoothstep(.1,.95,d))*(.35+.85*d)+c*s*.38;
col+=(h(gl_FragCoord.xy)-.5)*.035;gl_FragColor=vec4(col,1.);}`;

export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (save || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = cv.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p");
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (k: string) => gl.getUniformLocation(pr, k);
    const css = getComputedStyle(document.documentElement);
    const hex = (k: string) => { const v = css.getPropertyValue(k).trim().replace("#", ""); const f = v.length === 3 ? [...v].map((x) => x + x).join("") : v; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255); };
    gl.uniform3fv(u("a"), hex("--color-deep")); gl.uniform3fv(u("b"), hex("--color-glow")); gl.uniform3fv(u("c"), hex("--color-accent"));
    const ur = u("r"), ut = u("t"), um = u("m");
    const size = () => { const d = Math.min(devicePixelRatio, 1.25); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height); };
    size();
    let raf = 0, on = false, mx = 0, my = 0, x = 0, y = 0;
    const draw = (t: number) => { x += (mx - x) * 0.04; y += (my - y) * 0.04; gl.uniform1f(ut, t / 1000); gl.uniform2f(um, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.opacity = "1"; if (on) raf = requestAnimationFrame(draw); };
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = 0.5 - e.clientY / innerHeight; };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting; if (on) raf = requestAnimationFrame(draw); });
    const ro = new ResizeObserver(size);
    io.observe(cv); ro.observe(cv); addEventListener("pointermove", move, { passive: true });
    return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("pointermove", move); };
  }, []);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full opacity-0 transition-opacity duration-700" />;
}
