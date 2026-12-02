#!/usr/bin/env python3
"""
Kinetic Love — Render CLI & Automated Self-Check Suite
Modes:
  --preview         960x540, 30 fps, full length, with audio
  --full            1920x1080, 60 fps (or --fps 30), CRF 15, BT.709, faststart, AAC 320k
  --frame T         Render single frame at time T (seconds) to PNG
  --contact-sheet   Render 4x3 key-frame contact sheet PNG
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from audio_engine import render_audio_mix
from timing import print_sync_report, resolve_timeline

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = PROJECT_ROOT / "output"
ENTRY_FILE = "src/kinetic-love/index.tsx"
COMP_ID = "KineticLove"


def run_cmd(cmd: list[str], cwd: Path = PROJECT_ROOT) -> None:
    print(f"[exec] {' '.join(cmd)}")
    subprocess.run(cmd, cwd=str(cwd), check=True)


def write_props_file(timeline: dict[str, Any], motion_blur: bool = False) -> Path:
    tmp = OUTPUT_DIR / "_remotion_props.json"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    tmp.write_text(json.dumps({"timeline": timeline, "motionBlur": motion_blur}), encoding="utf-8")
    return tmp


def render_single_frame(
    t_sec: float,
    out_png: Path,
    timeline: dict[str, Any],
    fps: int = 60,
    scale: float = 1.0,
    props_path: Path | None = None,
) -> Path:
    frame_idx = max(0, min(int(round(t_sec * fps)), int(round(timeline["totalDurationSec"] * fps)) - 1))
    if props_path is None:
        props_path = write_props_file(timeline)
    cmd = [
        "npx",
        "remotion",
        "still",
        ENTRY_FILE,
        COMP_ID,
        str(out_png),
        f"--frame={frame_idx}",
        f"--props={props_path}",
        f"--scale={scale}",
        "--log=error",
    ]
    subprocess.run(cmd, cwd=str(PROJECT_ROOT), check=True)
    return out_png


def get_keyframe_specs(timeline: dict[str, Any]) -> list[tuple[str, float, bool]]:
    """
    Returns list of (label, time_sec, has_text) for contact sheet and self-check.
    """
    scenes = timeline["scenes"]
    total = float(timeline["totalDurationSec"])
    inv_start = float(timeline["inversionStartSec"])
    inv_end = float(timeline["inversionEndSec"])

    specs: list[tuple[str, float, bool]] = [
        ("Intro Fade (2.4s)", 2.4, False),
    ]
    for s in scenes:
        # Pick representative peak-visibility timestamp for each scene
        idx = s["index"]
        if idx == 3:
            sample_t = s["start"] + 1.4  # Mid font-swap
        elif idx == 8:
            sample_t = s["start"] + 0.65  # Full white "None." on black
        elif idx == 9:
            sample_t = s["start"] + 2.35  # Both lines + ellipsis
        else:
            sample_t = (s["start"] + s["end"]) * 0.52
        specs.append((f"Scene {idx} ({sample_t:.1f}s)", round(sample_t, 2), True))

    specs.append(("Empty Pause (24.7s)", 24.7, False))
    specs.append((f"Outro Fade ({total - 2.2:.1f}s)", round(total - 2.2, 2), False))
    void_check = (inv_start, inv_end)
    _ = void_check
    return specs


def build_contact_sheet(timeline: dict[str, Any], out_png: Path | None = None) -> Path:
    if out_png is None:
        out_png = OUTPUT_DIR / "contact_sheet.png"
    out_png.parent.mkdir(parents=True, exist_ok=True)
    props_path = write_props_file(timeline)

    specs = get_keyframe_specs(timeline)
    cols, rows = 4, 3
    thumb_w, thumb_h = 480, 270
    label_h = 28
    pad = 12
    sheet_w = cols * thumb_w + (cols + 1) * pad
    sheet_h = rows * (thumb_h + label_h) + (rows + 1) * pad

    sheet = Image.new("RGB", (sheet_w, sheet_h), (20, 20, 24))
    draw = ImageDraw.Draw(sheet)

    try:
        font = ImageFont.truetype(str(PROJECT_ROOT / "public/fonts/Inter-Regular.ttf"), 16)
    except Exception:
        font = ImageFont.load_default()

    with tempfile.TemporaryDirectory() as tmpdir:
        for i, (label, t_sec, _) in enumerate(specs[: cols * rows]):
            r = i // cols
            c = i % cols
            frame_png = Path(tmpdir) / f"kf_{i:02d}.png"
            render_single_frame(t_sec, frame_png, timeline, fps=60, scale=0.25, props_path=props_path)
            im = Image.open(frame_png).convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
            x = pad + c * (thumb_w + pad)
            y = pad + r * (thumb_h + label_h + pad)
            sheet.paste(im, (x, y))
            draw.rectangle([x, y + thumb_h, x + thumb_w, y + thumb_h + label_h], fill=(32, 32, 38))
            draw.text((x + 10, y + thumb_h + 6), label, fill=(235, 235, 240), font=font)

    sheet.save(out_png)
    print(f"[contact-sheet] Saved {out_png}")
    return out_png


def relative_luminance(rgb: np.ndarray) -> np.ndarray:
    """WCAG 2.1 relative luminance for RGB array in [0, 255]."""
    c = rgb.astype(np.float64) / 255.0
    lin = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]


def run_self_check(
    video_path: Path,
    audio_stats: dict[str, float],
    timeline: dict[str, Any],
    expected_w: int,
    expected_h: int,
    expected_fps: int,
    sync_rows: list[dict[str, Any]],
) -> bool:
    print("\n" + "=" * 62)
    print("  KINETIC LOVE — AUTOMATED SELF-CHECK REPORT")
    print("=" * 62)
    all_passed = True

    # 1. ffprobe verification
    probe_raw = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(video_path),
        ],
        text=True,
    )
    probe = json.loads(probe_raw)
    v_stream = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
    a_stream = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
    dur = float(probe["format"]["duration"])
    expected_dur = float(timeline["totalDurationSec"])

    v_w = int(v_stream["width"]) if v_stream else 0
    v_h = int(v_stream["height"]) if v_stream else 0
    fps_parts = (v_stream["r_frame_rate"] if v_stream else "0/1").split("/")
    v_fps = float(fps_parts[0]) / max(1.0, float(fps_parts[1]))
    v_codec = v_stream.get("codec_name") if v_stream else "none"
    v_pix = v_stream.get("pix_fmt") if v_stream else "none"
    v_cs = v_stream.get("color_space", "unknown") if v_stream else "none"

    a_codec = a_stream.get("codec_name") if a_stream else "none"
    a_sr = int(a_stream.get("sample_rate", 0)) if a_stream else 0
    a_ch = int(a_stream.get("channels", 0)) if a_stream else 0

    probe_ok = (
        v_w == expected_w
        and v_h == expected_h
        and abs(v_fps - expected_fps) < 0.2
        and v_codec == "h264"
        and v_pix == "yuv420p"
        and a_codec == "aac"
        and a_sr == 48000
        and a_ch == 2
        and abs(dur - expected_dur) < 0.3
    )
    all_passed = all_passed and probe_ok
    print(
        f"[1. FFPROBE] {'PASS' if probe_ok else 'FAIL'} | "
        f"{v_w}x{v_h} @ {v_fps:.2f}fps | {v_codec}/{v_pix}/{v_cs} | "
        f"audio={a_codec} {a_sr}Hz {a_ch}ch | dur={dur:.2f}s (expected {expected_dur:.2f}s)"
    )

    # 2. Line count check (never > 3 lines)
    max_lines = max(len(s["lines"]) for s in timeline["scenes"])
    lines_ok = max_lines <= 3
    all_passed = all_passed and lines_ok
    print(f"[2. LINE COUNT] {'PASS' if lines_ok else 'FAIL'} | max lines per scene = {max_lines} (limit <= 3)")

    # 3. Contrast, safe margin & mid-fade checks on sampled frames from the rendered video
    contrast_ok = True
    margin_ok = True
    midfade_ok = True
    min_contrast_seen = 99.0

    with tempfile.TemporaryDirectory() as tmpdir:
        # Check active scenes for >= 12:1 contrast & 12% safe margins
        for s in timeline["scenes"]:
            idx = s["index"]
            sample_t = s["start"] + (0.65 if idx == 8 else 1.4 if idx == 3 else (s["end"] - s["start"]) * 0.5)
            out_img = Path(tmpdir) / f"s{idx}.png"
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-ss",
                    f"{sample_t:.3f}",
                    "-i",
                    str(video_path),
                    "-frames:v",
                    "1",
                    str(out_img),
                ],
                check=True,
            )
            arr = np.array(Image.open(out_img).convert("RGB"))
            h, w, _ = arr.shape
            lum = relative_luminance(arr)

            # Background luminance from outer border (top 6% strip)
            bg_lum = float(np.median(lum[: max(4, int(h * 0.06)), :]))
            is_dark_bg = bg_lum < 0.2

            # Foreground extreme luminance inside center text zone
            y0, y1 = int(h * 0.12), int(h * 0.88)
            x0, x1 = int(w * 0.12), int(w * 0.88)
            center_lum = lum[y0:y1, x0:x1]
            fg_lum = float(np.max(center_lum)) if is_dark_bg else float(np.min(center_lum))

            l_hi, l_lo = max(bg_lum, fg_lum), min(bg_lum, fg_lum)
            ratio = (l_hi + 0.05) / (l_lo + 0.05)
            min_contrast_seen = min(min_contrast_seen, ratio)
            if ratio < 12.0:
                contrast_ok = False
                print(f"    [WARN] Scene {idx} contrast {ratio:.2f}:1 < 12:1")

            # Safe margin check: ensure no sharp foreground text pixels outside 12% margin
            diff = np.abs(lum - bg_lum)
            margin_mask = np.ones((h, w), dtype=bool)
            margin_mask[y0:y1, x0:x1] = False
            # Sharp text has luminance delta > 0.35 from background
            outside_text_pixels = int(np.sum(diff[margin_mask] > 0.35))
            if outside_text_pixels > 0:
                margin_ok = False
                print(f"    [WARN] Scene {idx} has {outside_text_pixels} high-contrast pixels outside 12% safe margin")

        # Check mid-fade times (no text allowed while fading white <-> black)
        total = float(timeline["totalDurationSec"])
        midfade_times = [
            ("intro-midfade", 2.4),
            ("inv-in-midfade", float(timeline["inversionStartSec"]) + 0.2),
            ("inv-out-midfade", float(timeline["inversionHoldEndSec"]) + 0.3),
            ("outro-midfade", total - 2.4),
        ]
        for label, mt in midfade_times:
            out_img = Path(tmpdir) / f"{label}.png"
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-ss",
                    f"{mt:.3f}",
                    "-i",
                    str(video_path),
                    "-frames:v",
                    "1",
                    str(out_img),
                ],
                check=True,
            )
            arr = np.array(Image.open(out_img).convert("RGB"))
            h, w, _ = arr.shape
            lum = relative_luminance(arr)
            bg_lum = float(np.median(lum[: max(4, int(h * 0.06)), :]))
            center = lum[int(h * 0.2) : int(h * 0.8), int(w * 0.2) : int(w * 0.8)]
            max_delta = float(np.max(np.abs(center - bg_lum)))
            if max_delta > 0.20:
                midfade_ok = False
                print(f"    [WARN] Text detected during {label} at t={mt:.2f}s (max_delta={max_delta:.2f})")

    all_passed = all_passed and contrast_ok and margin_ok and midfade_ok
    print(f"[3. CONTRAST >= 12:1] {'PASS' if contrast_ok else 'FAIL'} | minimum sampled ratio = {min_contrast_seen:.1f}:1")
    print(f"[4. SAFE MARGINS 12%] {'PASS' if margin_ok else 'FAIL'} | zero text pixels outside 12% margins")
    print(f"[5. NO TEXT MID-FADE] {'PASS' if midfade_ok else 'FAIL'} | intro, inversion, outro fades clean")

    # 4. Audio stats
    peak_ok = audio_stats["true_peak_dbfs"] <= -0.5
    all_passed = all_passed and peak_ok
    print(
        f"[6. AUDIO MIX] {'PASS' if peak_ok else 'FAIL'} | "
        f"Integrated: {audio_stats['integrated_lufs']:.1f} LUFS | "
        f"True Peak: {audio_stats['true_peak_dbfs']:.1f} dBFS"
    )

    print_sync_report(sync_rows)
    print("=" * 62)
    print(f"  OVERALL SELF-CHECK: {'ALL PASSED' if all_passed else 'ISSUES DETECTED'}")
    print("=" * 62 + "\n")
    return all_passed


def render_video(
    mode: str,
    fps_override: int | None,
    recompute_timing: bool,
    motion_blur: bool,
) -> int:
    t0 = time.time()
    timeline, sync_rows = resolve_timeline(force_recompute=recompute_timing)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    is_preview = mode == "preview"
    width = 960 if is_preview else 1920
    height = 540 if is_preview else 1080
    scale = 0.5 if is_preview else 1.0
    fps = 30 if is_preview else (fps_override or 60)
    final_mp4 = OUTPUT_DIR / ("kinetic_love_preview.mp4" if is_preview else "kinetic_love.mp4")
    video_only_mp4 = OUTPUT_DIR / ("_video_preview.mp4" if is_preview else "_video_full.mp4")
    audio_wav = OUTPUT_DIR / "audio_mix.wav"

    # Step 1: Render audio mix
    print(f"\n[render] Mode={mode.upper()} | {width}x{height} @ {fps}fps | Duration={timeline['totalDurationSec']}s")
    _, audio_stats = render_audio_mix(timeline, audio_wav)

    # Step 2: Render video via Remotion (parallel frame workers, H.264 yuv420p, CRF 15, BT.709)
    props_path = write_props_file(timeline, motion_blur=motion_blur)
    remotion_cmd = [
        "npx",
        "remotion",
        "render",
        ENTRY_FILE,
        COMP_ID,
        str(video_only_mp4),
        f"--props={props_path}",
        f"--scale={scale}",
        "--codec=h264",
        "--pixel-format=yuv420p",
        "--crf=15",
        "--color-space=bt709",
        "--image-format=jpeg",
        "--jpeg-quality=95",
        "--overwrite",
    ]
    if fps != 60:
        # Remotion renders at composition fps (60); we resample cleanly in ffmpeg if preview/30fps
        pass
    run_cmd(remotion_cmd)

    # Step 3: Mux video + audio_mix.wav with BT.709 metadata, AAC 320 kbps 48 kHz stereo, faststart
    if fps == 60:
        mux_cmd = [
            "ffmpeg",
            "-y",
            "-v",
            "warning",
            "-i",
            str(video_only_mp4),
            "-i",
            str(audio_wav),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "320k",
            "-ar",
            "48000",
            "-ac",
            "2",
            "-movflags",
            "+faststart",
            str(final_mp4),
        ]
    else:
        mux_cmd = [
            "ffmpeg",
            "-y",
            "-v",
            "warning",
            "-i",
            str(video_only_mp4),
            "-i",
            str(audio_wav),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-vf",
            f"fps={fps}",
            "-c:v",
            "libx264",
            "-crf",
            "16",
            "-pix_fmt",
            "yuv420p",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-colorspace",
            "bt709",
            "-c:a",
            "aac",
            "-b:a",
            "320k",
            "-ar",
            "48000",
            "-ac",
            "2",
            "-movflags",
            "+faststart",
            str(final_mp4),
        ]
    run_cmd(mux_cmd)
    video_only_mp4.unlink(missing_ok=True)
    print(f"[render] Finished {final_mp4} in {time.time() - t0:.1f}s")

    # Step 4: Contact sheet + Automated Self-Check
    build_contact_sheet(timeline, OUTPUT_DIR / "contact_sheet.png")
    ok = run_self_check(final_mp4, audio_stats, timeline, width, height, fps, sync_rows)
    return 0 if ok else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Kinetic Love — Remotion + Audio Render CLI")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--preview", action="store_true", help="Render 960x540 @ 30fps preview with audio")
    group.add_argument("--full", action="store_true", help="Render 1920x1080 @ 60fps master MP4 with audio")
    group.add_argument("--frame", type=float, metavar="T", help="Render single frame at time T (seconds) to PNG")
    group.add_argument("--contact-sheet", action="store_true", help="Render 4x3 key-frame contact sheet PNG")

    parser.add_argument("--fps", type=int, choices=[30, 60], default=None, help="Override output FPS for --full")
    parser.add_argument("--recompute-timing", action="store_true", help="Ignore existing scenes.json and recompute")
    parser.add_argument("--motion-blur", action="store_true", help="Enable 3-subframe motion blur accumulation")
    args = parser.parse_args()

    if args.frame is not None:
        timeline, _ = resolve_timeline(force_recompute=args.recompute_timing)
        out_png = OUTPUT_DIR / f"frame_{args.frame:.2f}s.png"
        render_single_frame(args.frame, out_png, timeline, fps=60, scale=1.0)
        print(f"[frame] Saved {out_png}")
        return 0

    if args.contact_sheet:
        timeline, _ = resolve_timeline(force_recompute=args.recompute_timing)
        build_contact_sheet(timeline, OUTPUT_DIR / "contact_sheet.png")
        return 0

    if args.preview:
        return render_video("preview", 30, args.recompute_timing, args.motion_blur)

    return render_video("full", args.fps, args.recompute_timing, args.motion_blur)


if __name__ == "__main__":
    raise SystemExit(main())
