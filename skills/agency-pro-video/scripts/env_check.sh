#!/usr/bin/env bash
# Reports what the video pipeline can use in this environment.
ok(){ printf "  [ok]   %s\n" "$1"; }; no(){ printf "  [miss] %s\n" "$1"; }
echo "Binaries:"
for b in ffmpeg ffprobe google-chrome chromium node git; do command -v $b >/dev/null && ok "$b" || no "$b"; done
echo "Python modules:"
for m in playwright numpy scipy cv2 PIL librosa manim; do python3 -c "import $m" 2>/dev/null && ok "$m" || no "$m"; done
python3 -c "from PIL import features; import sys; sys.exit(0 if features.check('raqm') else 1)" 2>/dev/null && ok "PIL raqm (Arabic shaping)" || no "PIL raqm (render Arabic in the browser instead)"
echo "Network:"
timeout 10 git ls-remote https://github.com/mrdoob/three.js HEAD >/dev/null 2>&1 && ok "GitHub" || no "GitHub"
timeout 10 pip index versions numpy >/dev/null 2>&1 && ok "PyPI (pip installs)" || no "PyPI (pip installs blocked)"
timeout 10 npm view three version >/dev/null 2>&1 && ok "npm registry" || no "npm registry blocked"
echo "Arabic fonts installed:"; fc-list :lang=ar family 2>/dev/null | sort -u | head -5
