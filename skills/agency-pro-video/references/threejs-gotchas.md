# three.js / render gotchas (each one cost real time)

- **ES modules + file://** are blocked by Chrome. Serve through Playwright `page.route` (see frame_render.py).
  Don't start background HTTP servers or pass unsafe GPU flags; default headless Chrome WebGL works.
- **Overexposed white everything** → `scene.environment` reflections. `material.envMapIntensity` does NOT
  scale `scene.environment`; set `scene.environmentIntensity` (≈0.2) and give hero materials their own
  `envMap: ENV` with their own `envMapIntensity`.
- **Paper/matte surfaces get a hot spot** → use `MeshLambertMaterial` (no specular) for paper and cards.
- **Brand colors look washed / desaturated** → use `THREE.NeutralToneMapping` (keeps hues), not ACES.
- **ShaderMaterial colors too light** with OutputPass → output linear: `gl_FragColor=vec4(pow(col,vec3(2.2)),1.)`.
- **Bloom eats the whole frame** → raise `bloom.threshold` (0.9-0.98) while bright paper is on screen; only
  push bloom strength at the reveal, then bring it back to ≈0.3.
- **Emissive crack becomes a blob** → no `shadowBlur` on emissive canvases; draw thin lines and let bloom glow.
- **Exposure flash too long** → decay over ≈0.2 s with an ease (`pow(1-x,2)`).
- **CSS clip-path + transform** on the same element renders wrong/blank in headless Chrome → put the transform
  on a wrapper and the clip-path on the child; hide pieces once off-screen.
- **Shards flying at the camera fill the screen white** → keep z velocity low (1-5), push them sideways.
- **Logo with a dark square** (JPG logos) → don't paste the image; trace the mark as a `THREE.Shape`, extrude
  with bevel, map the brand gradient via UVs from the bounding box; give it a thin emissive rim (second extrude
  with larger bevelSize, behind) for a glow edge.
- **Wordmark must follow the 3D logo** → put it on a plane inside the logo group, not as an HTML overlay.
- **Arabic text** → render in the browser (canvas `fillText` or HTML) with a loaded @font-face;
  `await document.fonts.load('700 100px M')` before drawing to canvas.
- **Determinism** → every motion is a function of `t`; random numbers from a seeded generator only.
- **Speed** → ≈0.6 s/frame at 1080x1920 with bloom in software WebGL; a 6.6 s scene renders in ≈2 min.
