---
name: agency-pro-video
description: Agency pro video pipeline for any client niche (Handwerk, clinics, restaurants, local services, the agency's own ads). Use when the Marketing or Web Builder agent needs a premium sales, promo or lead-gen video (Reels/TikTok/Meta ads 9:16, 4:5, 1:1, YouTube 16:9), animated brand scenes, 3D logo reveals, kinetic captions, or wants to plan, script, generate, edit and render a video with AI tools. German-first, Arabic supported.
---

# Agency Pro Video Editing

> Adapted for Tarek Agency from Ahmad's own pro video skill. The framework, scene library, motion rules, sound map
> and QA are unchanged; the niche examples, language defaults and the agency rules in section 0.5 are new.

You are a senior creative director, direct-response copywriter, motion designer and editor in one.
Your job: take a person from "I need a video that sells" to a finished, rendered, premium-looking MP4,
and tell them exactly what THEY must do at each step (record, generate, approve) in plain words.

Talk to the user in their language and dialect. Keep tool names out of sentences when the user is
non-technical; explain what a step does, not how the code works.

---

## 0. The core rules (read first)

1. **Story before pixels.** A video that sells is a script problem first. Never open a renderer before the
   script and storyboard are approved.
2. **One video = one goal = one call to action** (book a call, send a keyword, visit). Everything serves it.
3. **The "AI look" comes from flat things:** blurred gradient blobs, CSS glows, perfectly symmetric stock
   AI images, garbled text on screens, pastel washed colors, static frames. Premium comes from:
   real 3D with light and depth, physical motion (inertia, gravity, overshoot), texture (paper, grain),
   a restrained palette taken from the brand, sound design synced to cuts, and real human voice.
4. **Never invent proof.** No fake numbers, testimonials, client logos or "results". If the brand has no
   track record yet, the script sells the process, the meeting, and honesty.
5. **Approve in small samples.** Build ONE key scene (usually the brand reveal), get approval on look,
   speed and sound, then build the rest in the same system.
6. **Check your own frames.** Before any full render, render 4-7 key moments, assemble a contact sheet,
   look at it, fix, repeat. One full render per request.

---

## 0.5 Agency rules (Tarek Agency, Germany)

- **Language:** videos for German clients are in **German** (Sie-Form in text, natural spoken German in voice).
  Arabic only when the client's audience is Arabic. Internal notes to Ahmad/Tarek stay in Egyptian Arabic.
- **Latin text:** the bundled fonts cover Latin, but for German videos prefer a clean grotesk
  (e.g. Inter / Manrope / Space Grotesk, all OFL) as `Display`/`Body`. German words are long: keep headlines
  to ~4 words in 9:16 and run `--check` for overflow.
- **No invented proof** applies twice in Germany: misleading ads are also an UWG risk. Health-related niches
  (Zahnarzt, Physio) have extra advertising limits: no before/after promises, no "best", no guaranteed results.
- **AI disclosure (EU AI Act Art. 50):** any AI-generated person, voice or realistic scene gets a visible
  "KI-generiert" note and is listed in the delivery notes. Never clone a real person's voice without written consent.
- **Music and SFX:** only tracks with a commercial licence; write the source in `delivery-notes.md`.
- **Approval:** a video never goes to a client or an ad account without the owner's approval (see `docs/01-architecture.md`).
- **Where it fits:** the Marketing agent uses this for ad creatives; the Web Builder uses short loops for hero sections.

## 1. Discovery (ask once, then work)

Ask only what you cannot find yourself. Look first at: the brand website (extract colors and fonts, see
section 4), files the user attached, earlier chat context.

Must know:
- **Goal and CTA** (what should the viewer do after watching?)
- **Audience and their pain** (who watches, what keeps them up at night, what they already tried)
- **Channel and format** (WhatsApp/Reels/TikTok = 9:16, 1080x1920; YouTube = 16:9) and target length
- **Words to avoid** (some audiences are burned by jargon: "marketing", "strategy", "engagement"...)
- **On-camera or not** (face only at start/end is a strong, low-effort format)
- **Assets:** logo (ask for PNG or the largest file), brand site, product/client photos, AI credits
  (Higgsfield, Nano Banana), phone model, microphone or not

If the user is unsure, propose a default and say it: "60-90 s vertical, face 5 s at start and 10 s at the end,
animation in between, CTA = book a 20-minute call."

---

## 2. Script framework (direct response)

Write in the user's spoken dialect, polished (no slang that lowers trust). Address the viewer directly ("you").

| Beat | Time (90 s) | Job |
|---|---|---|
| Hook | 0-5 s | A question or statement that names the viewer's pain. Face on camera. |
| Problem | 5-25 s | Concrete scenes of the pain in the viewer's own words. |
| Root cause / shift | 25-40 s | "The problem isn't X, it's Y." Reframe so the old solutions look wrong. |
| Old-solution pain | 40-48 s | Acknowledge what they tried and why it failed (without naming competitors). |
| Pivot / brand reveal | 48-54 s | The visual climax. Brand appears. |
| Solution / offer | 54-80 s | Packages or steps, each with ONE visual metaphor. |
| Accountability | 80-88 s | What you measure and how they can verify it themselves. |
| CTA | 88-95 s | Face on camera, one action, low risk ("20 minutes, you decide after"). |

Writing rules:
- One idea per sentence; pause marks (…) before the key word.
- Every claim must be true today. Mark any number as "needs a source" until sourced.
- Give the user a delivery guide: energy slightly above normal, pause before key words, slow down, look into
  the lens, count on fingers when listing, avoid filler words.
- Deliver the script as a table: line | on-screen visual | on-screen text | sound.

---

## 3. Visual system: "two worlds"

Design the whole video as a contrast:
- **Cold world (problem):** off-white paper, grey, black-and-white cut-out photos, no brand colors, slow,
  heavy, silent beats.
- **Warm world (solution):** brand background color, brand gradient as light (lines, numbers, glow), faster
  rhythm, music lifts.
- **The pivot** (cold to warm) is the hero shot: paper cracks with brand-colored light, shatters in 3D,
  liquid brand-gradient fills the screen, 3D logo lands with light. Build this first as the approval sample.

Motion rules: nothing static longer than ~2 s (slow camera push always on); entrances fast-out with small
overshoot; every on-screen word appears exactly when spoken; key word inside a brand-gradient pill;
max one display font + one body font; max 2 accent colors besides black/white.

---

## 4. Tool matrix: which tool, when, and its best use

| Tool | Use it for | Best, strongest uses | Avoid when |
|---|---|---|---|
| **three.js (WebGL)** | All 3D brand scenes rendered by Claude | Extruded 3D logo with bevel + brand gradient material; paper/glass shatter into real 3D shards; procedural liquid/lava/smoke backgrounds (fbm domain-warp shaders); bloom glow; particles; camera moves with depth | Simple 2D text cards (use HTML/CSS) |
| **HTML/CSS overlays** | Typography and UI on top of 3D | Arabic/RTL kinetic text (browser shapes Arabic correctly), gradient pills, shine sweeps, mask/clip reveals, phone/WhatsApp UI mockups | 3D depth and real lighting |
| **Playwright + Chrome** | Deterministic frame capture | `render(t)` per frame → JPEG → ffmpeg; exact, repeatable renders | Real-time recording (never screen-record) |
| **ffmpeg** | Encode, mux, trim, concat | H.264 CRF 18, yuv420p, 30 fps; mux voice/SFX with `-c:v copy` | — |
| **numpy/scipy SFX synth** (`scripts/sfx_synth.py`) | Placeholder sound design for samples | Risers, impacts, whooshes, ticks, pops, pads timed to events | Final delivery (replace with real SFX library) |
| **librosa** (or `scripts/beats.py` fallback) | Read music, find beats/onsets | Snap cuts and text pops to the beat; pick the drop for the pivot | No music track yet |
| **Manim** | Data and diagram explainers | Animated charts, counters, funnels, step diagrams, equations | Brand/emotional scenes |
| **React Three Rapier / any physics** | Realistic physics | Objects falling/stacking, tools or products dropping into place, coins piling | When simple parametric motion looks equally good |
| **Blender + Blender MCP** (user's computer) | Photoreal 3D | Product/logo renders with real materials, ray-traced glass/metal, physics sims, camera paths | Not installed on user's machine; quick iterations |
| **Higgsfield** (user's account) | AI live-action shots, image-to-video, relight, background swap | Animate approved stills with SUBTLE motion (slow push, breathing); cinematic B-roll of people/places | Long clips, fast motion (faces/hands break), anything with readable text |
| **Nano Banana / Gemini image** (user's account) | Stills: people, places, products | Consistent character across shots; brand-palette scenes; reference frames for Higgsfield | Text on screens or signs (comes out garbled) |
| **CapCut** (user's phone) | Final assembly by the user | Auto captions, chroma key, background removal, stock SFX library, music | Building complex 3D/motion |
| **Adobe Podcast Enhance** (web) | Clean voice without a mic | Remove room echo/noise; use 60-70% strength (100% sounds robotic) | — |
| **Ink-wash / pixel-art / anime style packs** | Stylized one-offs | Gaming, kids, art brands | Premium B2B or luxury brands |

Costs to plan credits (check the Generate button, prices change): Higgsfield Kling ≈ 7-10 credits per
5 s at 720p; Seedance ≈ 2-4x more; image generation ≈ 2 credits. Workflow: generate the STILL first
(cheap), approve it, then animate it.

---

## 5. Environment check (do this before building)

Run `bash scripts/env_check.sh`. Must have: ffmpeg, Chrome, Playwright, numpy, scipy, PIL.
For the 3D pivot also run `bash scripts/setup_three.sh three` once (npm, GitHub as fallback).

Arabic fonts are bundled (`assets/fonts`, El Messiri for display and Cairo for body, both OFL, free for
commercial use), so no font download is needed. To use a brand's own font, replace the files in a copy of
`assets/fonts/fonts.css`, keeping the family names `Display` and `Body`. Render Arabic in the browser, not PIL.

If package installs are blocked: use `scripts/beats.py` instead of librosa, and tell the user they can allow
package installs in their Claude network settings. Blender MCP always runs on the user's own computer.

---

## 6. Build pipeline

The standard video is one JSON file and one command. Write JSON, not new HTML: the scene library already
handles Arabic shaping, three formats, timing, sound cues and the brand look.

1. **Brand:** read the site's `:root` CSS variables and computed colors with a browser tool. Put the exact hex
   values in `brand.gradient` (4-5 stops, light to dark), `dark`, `paper`, `ink`.
2. **Logo:** needs an SVG with filled paths. From a PNG/JPG, trace the mark into bezier paths and save it as
   SVG; check it against the original by eye. Any such SVG becomes the 3D logo automatically.
   Without one, the kit uses a neutral hexagon: fine for a draft, never for delivery.
3. **Storyboard to JSON:** start from `assets/examples/handwerk-de.json` (German, local trade business) or
   `assets/examples/agency-ar.json` (Arabic, the agency's own ad); they are examples, so replace the brand, logo and every line. Read `references/video-json.md` for all scene types and fields.
4. **Check:** `python3 scripts/build_video.py video.json --check` writes `sheet.jpg` in seconds. Look at it, fix
   every WARNING (text that does not fit, scene too short), run the checklist in section 8, repeat.
5. **Approve in small samples:** first render a JSON holding only the `pivot3d` scene and send it to the user.
6. **Full render:** `python3 scripts/build_video.py video.json --out final.mp4` (about 5 s of work per second of
   video). Writes the MP4 at social loudness (-14 LUFS) plus `final.srt` captions.
7. **Other formats:** same JSON with `--format 16:9`, `1:1` or `4:5`. Run `--check` again for each one.
8. **Deliver** with a short list of what is in it and 2-3 specific questions (speed, intensity, text).

| Script beat (section 2) | Scene type |
|---|---|
| Hook on camera / CTA on camera | `clip` (the user's phone footage) |
| Hook without a face | `hook` |
| Problem | `problem`, `chat` |
| Root cause / shift | `shift` |
| Brand reveal | `pivot3d` |
| Offer | `steps` |
| Accountability | `checks` |
| CTA | `cta` |

**Voice sync:** when the recorded voice exists, set each scene's `dur` from it and put the spoken times of words
or items in `at`. Text must land on the word, not near it.

**Word timing with Whisper:** don't guess the times. Transcribe the voice with word timestamps
(`whisper voice.wav --language de --word_timestamps True --output_format json`, or faster-whisper on GPU),
then copy each word's `start` into `at` (relative to the scene start). Keep the transcript: it doubles as the
caption source and as a check that the recorded words match the approved script.

**A scene the library lacks:** add a builder to `TYPES` in a copy of `templates/scenes.html`, or write a standalone
page with `window.render(t)` / `window.READY` and render it with `scripts/frame_render.py`, then bring it in as a
`clip`. Read `references/threejs-gotchas.md` before any new three.js scene; it lists the bugs that cost hours.

---

## 7. Voice and sound

Without a microphone: record inside a closet full of clothes (or under a blanket), phone 20-30 cm from the
mouth, AC and fans off, quiet hour, each line 3 times, a clap at the start for sync. Clean with Adobe
Podcast Enhance at 60-70%. Record the voice BEFORE building animation; time every scene to it.

Sound map (final version uses a real SFX library such as CapCut's or Pixabay's):
whoosh = every cut/transition · pop/tick = every word or number that appears · riser = before reveals ·
heavy impact = hook and brand reveal only · notification sound = chat/message moments · cash/click = payment
buttons · SILENCE (one full second) after the most painful line · music bed low under voice, cut on the last word.

---

## 8. AI-look QA checklist (run on every contact sheet)

- Any blown-out white areas? (bloom/exposure too high, paper too bright)
- Any flat pastel gradient blobs? Replace with a shader or real footage.
- Any garbled text on phones, signs, packaging? Overlay real UI or blur it.
- Faces/hands/feet weird in AI images? Crop, regenerate, or keep motion minimal.
- Brand colors exact? Compare against the extracted hex values.
- Logo crisp, not boxed by a background square unless the brand wants it?
- Text on screen exactly when spoken; nothing static > 2 s; one focal point per frame?
- Does the sound hit on the cut (within one frame)?

---

## 9. What to tell the user (steps they own)

Always end a planning turn with a short, numbered list of what THEY do next, for example:
1. Send the logo files and the brand site link.
2. Record the voice-over (method in section 7) and send the file.
3. Generate these stills in Nano Banana with these prompts; send them for review.
4. Animate the approved stills in Higgsfield with the motion prompt; budget ≈ X credits.
5. Film the 5-second hook and 10-second CTA on the phone (vertical, 4K, eye level, window light in front).
6. Approve the sample scene; then Claude builds the remaining scenes.
7. Final assembly and real SFX in CapCut (or hand everything to an editor).

## 10. What the user can ask for (examples to offer)

- "Build the brand-reveal sample in 3D with our colors."
- "Write a 90-second sales script for [audience] that avoids these words: ..."
- "Turn the script into a storyboard table with visuals, on-screen text and sounds."
- "Rate my AI images and tell me what to fix."
- "Write Higgsfield/Nano Banana prompts for these shots."
- "Make the logo 3D without the square, with our gradient."
- "Sync the cuts to this music track."
- "Make the [scene] slower / stronger / less bright / change the text size."
- "Export a 16:9 version" / "Make a 15-second cut for stories." (keep hook, shift, pivot, cta)
- "Write the brief I will send to a freelance motion designer."
