# Kinetic Love (Remotion + Procedural Audio)

A calm, cinematic, strictly 2D kinetic-typography film (16:9, MP4) built inside the `remotion-pacer` project with synchronized procedural sound design and optional dialogue-driven timing.

## Features
- **Strictly 2D aesthetic**: flat colors, animated gradients, soft breathing glows, tactile 12 fps paper grain, edge-weighted Lissajous color fields, fine drifting graph-paper grid, and subtle corner vignette.
- **9 Data-Driven Scenes**: edit `scenes.json` or `src/kinetic-love/scenes.ts` to adjust wording, timing, accent colors, or motion styles.
- **Font-Swap ("Font Roulette")**: deterministic 10-font sequence on `"something."` (Scene 3) with normalized x-height, shared baseline, reserved fixed-width box, 2-frame cut blur + 4 px micro-shake, color rotation, and smooth landing pulse into Inter Regular.
- **Audio Engine**: pure NumPy 48 kHz stereo sound design (55 Hz evolving drone, airy whooshes, font-swap ticks + landing thud, Scene 6 fifth-shift warmth, Scene 8 dropout + 40 Hz sub hit on black inversion, Scene 9 dissolving reverb tail, silent final 1 s) plus optional ffmpeg dialogue processing (`-16 LUFS`, `-1.5 dBTP`).
- **Automated Self-Check**: verifies `ffprobe` specs, >= 12:1 contrast ratio on sampled frames, <= 3 lines per scene, 12% safe margins, zero text during black↔white fades, audio peak/LUFS, and generates `output/contact_sheet.png`.

## Setup

### 1. Prerequisites
- Node.js 18+ and npm
- Python 3.11+ (`numpy`, `pillow`)
- `ffmpeg` and `ffprobe` on `PATH`

### 2. Install Dependencies
```bash
npm install
pip install -r requirements.txt
```

### 3. Local Fonts (`/fonts` -> `public/fonts/`)
All fonts load locally from `public/fonts/*.ttf` (symlinked at `fonts/`). If any `.ttf` file is missing, the renderer logs a warning and falls back to Inter. Run `python3 scripts/download_fonts.py` to fetch them automatically, or download from Google Fonts:

| Font | Weight / Style | Google Fonts Link |
|---|---|---|
| Inter | Light 300, Regular 400, SemiBold 600 | https://fonts.google.com/specimen/Inter |
| Playfair Display | Italic 400 | https://fonts.google.com/specimen/Playfair+Display |
| Space Mono | Regular 400 | https://fonts.google.com/specimen/Space+Mono |
| Bebas Neue | Regular 400 | https://fonts.google.com/specimen/Bebas+Neue |
| DM Serif Display | Regular 400 | https://fonts.google.com/specimen/DM+Serif+Display |
| Caveat | Regular 400 | https://fonts.google.com/specimen/Caveat |
| Syne | ExtraBold 800 | https://fonts.google.com/specimen/Syne |
| Fraunces | Italic 400 | https://fonts.google.com/specimen/Fraunces |
| Archivo Black | Regular 400 | https://fonts.google.com/specimen/Archivo+Black |
| Cormorant Garamond | Italic 400 | https://fonts.google.com/specimen/Cormorant+Garamond |

## Commands

```bash
# Single frame PNG at time T (seconds)
python3 scripts/render.py --frame 11.4

# 4x3 key-frame contact sheet PNG
python3 scripts/render.py --contact-sheet

# Preview render (960x540, 30 fps, full length, with audio)
python3 scripts/render.py --preview

# Full master render (1920x1080, 60 fps, CRF 15, BT.709, AAC 320 kbps, faststart)
python3 scripts/render.py --full

# Optional: 30 fps full render or motion blur
python3 scripts/render.py --full --fps 30
python3 scripts/render.py --full --motion-blur
```

npm shortcuts are also available: `npm run love:preview`, `npm run love:full`, `npm run love:sheet`.

## Using Your Own Dialogue Clip
1. Cut your spoken clip cleanly to a 48 kHz WAV file and save it as `audio/dialogue.wav`:
   ```bash
   ffmpeg -i source_clip.mp4 -ss 00:00:05.0 -to 00:00:35.0 -ar 48000 -ac 2 audio/dialogue.wav
   ```
2. (Optional) Provide `audio/word_timestamps.json` (`[{"word": "Love", "start": 0.00, "end": 0.35}, ...]`), or install `faster-whisper` (`pip install faster-whisper`) and run:
   ```bash
   python3 scripts/timing.py
   ```
3. Inspect or hand-edit the generated `scenes.json` (the renderer reads `scenes.json` automatically on subsequent runs; pass `--recompute-timing` to regenerate).
4. Re-run `python3 scripts/render.py --full`.

## Troubleshooting
- **Missing fonts**: Run `python3 scripts/download_fonts.py` or verify `.ttf` files exist in `public/fonts/`.
- **Silent mode**: When `audio/dialogue.wav` is absent, the renderer automatically runs the 38.0 s timeline with synthesized sound design only.
- **Editing timing**: Edit `scenes.json` directly and re-run `python3 scripts/render.py --preview` or `--full`.
