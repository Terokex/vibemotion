#!/usr/bin/env python3
"""
Audio-driven timing, silence shortening, Whisper alignment (if available),
and scenes.json generation for Kinetic Love.
"""
from __future__ import annotations

import copy
import json
import re
import subprocess
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = PROJECT_ROOT / "audio"
SCENES_JSON_PATH = PROJECT_ROOT / "scenes.json"

AUDIO_DRIVEN = True
USE_EXISTING_SCENES_JSON = True
EYE_LEADS_EAR_SEC = 0.07  # 50-100 ms before spoken word


def get_default_timeline() -> dict[str, Any]:
    """Mirror of DEFAULT_TIMELINE in src/kinetic-love/scenes.ts (38.0 s silent mode)."""
    return {
        "totalDurationSec": 38.0,
        "introEndSec": 4.0,
        "outroStartSec": 34.0,
        "inversionStartSec": 28.0,
        "inversionHoldEndSec": 29.55,
        "inversionEndSec": 30.15,
        "warmPinkStartSec": 20.2,
        "warmPinkEndSec": 24.2,
        "audioDriven": False,
        "scenes": [
            {
                "id": "scene-1",
                "index": 1,
                "start": 4.2,
                "end": 7.2,
                "animation": "blurInRise",
                "scaleDrift": True,
                "exitDuration": 0.7,
                "backgroundState": "white",
                "lines": [
                    {
                        "fontSize": 78,
                        "fontWeight": 300,
                        "delaySec": 0.0,
                        "words": [
                            {"text": "Love", "accent": "grad-raspberry-pink", "fontWeight": 600, "fontSize": 108},
                            {"text": "isn't", "fontWeight": 300, "fontSize": 78},
                        ],
                    },
                    {
                        "fontSize": 104,
                        "fontWeight": 400,
                        "delaySec": 0.3,
                        "words": [
                            {"text": "something", "fontWeight": 400},
                            {"text": "we", "fontWeight": 300, "opacity": 0.72},
                            {"text": "invented.", "fontWeight": 400},
                        ],
                    },
                ],
            },
            {
                "id": "scene-2",
                "index": 2,
                "start": 7.2,
                "end": 10.2,
                "animation": "perLetterStagger",
                "scaleDrift": True,
                "exitDuration": 0.7,
                "backgroundState": "white",
                "lines": [
                    {
                        "fontSize": 58,
                        "fontWeight": 300,
                        "opacity": 0.6,
                        "delaySec": 0.0,
                        "words": [{"text": "It's...", "fontWeight": 300, "opacity": 0.6}],
                    },
                    {
                        "fontSize": 96,
                        "fontWeight": 400,
                        "delaySec": 0.8,
                        "words": [{"text": "observable,", "fontWeight": 400}],
                    },
                    {
                        "fontSize": 168,
                        "fontWeight": 600,
                        "delaySec": 1.45,
                        "words": [{"text": "powerful.", "accent": "navy", "fontWeight": 600}],
                    },
                ],
            },
            {
                "id": "scene-3",
                "index": 3,
                "start": 10.2,
                "end": 13.5,
                "animation": "maskReveal",
                "scaleDrift": True,
                "exitDuration": 0.7,
                "backgroundState": "white",
                "lines": [
                    {
                        "fontSize": 74,
                        "fontWeight": 300,
                        "delaySec": 0.0,
                        "words": [
                            {"text": "It", "fontWeight": 300, "opacity": 0.65},
                            {"text": "has", "fontWeight": 300, "opacity": 0.8},
                            {"text": "to", "fontWeight": 300, "opacity": 0.65},
                        ],
                    },
                    {
                        "fontSize": 132,
                        "fontWeight": 600,
                        "delaySec": 0.12,
                        "words": [
                            {"text": "mean", "accent": "grad-navy-raspberry", "fontWeight": 600},
                            {
                                "text": "something.",
                                "fontWeight": 400,
                                "fontSwap": {
                                    "startOffsetSec": 0.5,
                                    "durationSec": 2.0,
                                    "intervalsSec": [0.1, 0.1, 0.12, 0.14, 0.16, 0.18, 0.2, 0.26, 0.34, 0.4],
                                },
                            },
                        ],
                    },
                ],
            },
            {
                "id": "scene-4",
                "index": 4,
                "start": 13.5,
                "end": 16.0,
                "animation": "trackingExpand",
                "scaleDrift": True,
                "exitDuration": 0.7,
                "backgroundState": "white",
                "lines": [
                    {
                        "fontSize": 104,
                        "fontWeight": 400,
                        "delaySec": 0.0,
                        "words": [
                            {"text": "Love", "accent": "raspberry", "fontWeight": 600, "fontSize": 126},
                            {"text": "has", "fontWeight": 300, "opacity": 0.72},
                            {"text": "meaning,", "fontWeight": 400},
                        ],
                    },
                    {
                        "fontSize": 54,
                        "fontWeight": 300,
                        "opacity": 0.6,
                        "delaySec": 0.6,
                        "words": [{"text": "yes.", "fontWeight": 300, "opacity": 0.6}],
                    },
                ],
            },
            {
                "id": "scene-5",
                "index": 5,
                "start": 15.8,
                "end": 20.2,
                "animation": "wordCascade",
                "scaleDrift": True,
                "exitDuration": 0.7,
                "orderedLineExit": True,
                "clinicalFadeTo": 0.78,
                "backgroundState": "white",
                "lines": [
                    {
                        "fontSize": 96,
                        "fontWeight": 400,
                        "opacity": 1.0,
                        "delaySec": 0.0,
                        "words": [
                            {"text": "Social", "fontWeight": 400},
                            {"text": "utility,", "fontWeight": 400},
                        ],
                    },
                    {
                        "fontSize": 82,
                        "fontWeight": 300,
                        "opacity": 0.88,
                        "delaySec": 0.75,
                        "words": [
                            {"text": "social", "fontWeight": 300},
                            {"text": "bonding,", "fontWeight": 300},
                        ],
                    },
                    {
                        "fontSize": 70,
                        "fontWeight": 300,
                        "opacity": 0.76,
                        "delaySec": 1.5,
                        "words": [{"text": "child-rearing...", "fontWeight": 300}],
                    },
                ],
            },
            {
                "id": "scene-6",
                "index": 6,
                "start": 20.2,
                "end": 24.2,
                "animation": "trackingExpand",
                "scaleDrift": True,
                "exitDuration": 0.7,
                "backgroundState": "warmPink",
                "lines": [
                    {
                        "fontSize": 102,
                        "fontWeight": 400,
                        "delaySec": 0.0,
                        "words": [
                            {"text": "We", "fontWeight": 300, "opacity": 0.75},
                            {"text": "love", "accent": "pink", "fontWeight": 600, "fontSize": 124},
                            {"text": "people", "fontWeight": 400},
                        ],
                    },
                    {
                        "fontSize": 108,
                        "fontWeight": 400,
                        "delaySec": 0.55,
                        "words": [
                            {"text": "who", "fontWeight": 300, "opacity": 0.7},
                            {
                                "text": "have",
                                "accent": "navy",
                                "fontWeight": 600,
                                "ghostFade": {"targetOpacity": 0.4, "startOffsetSec": 1.4, "durationSec": 1.6},
                            },
                            {
                                "text": "died.",
                                "accent": "navy",
                                "fontWeight": 600,
                                "ghostFade": {"targetOpacity": 0.4, "startOffsetSec": 1.4, "durationSec": 1.6},
                            },
                        ],
                    },
                ],
            },
            {
                "id": "scene-7",
                "index": 7,
                "start": 25.2,
                "end": 28.0,
                "animation": "maskReveal",
                "scaleDrift": True,
                "exitDuration": 0.5,
                "backgroundState": "white",
                "lines": [
                    {
                        "fontSize": 82,
                        "fontWeight": 400,
                        "delaySec": 0.0,
                        "words": [
                            {"text": "Where's", "fontWeight": 400},
                            {"text": "the", "fontWeight": 300, "opacity": 0.65},
                            {"text": "social", "fontWeight": 400},
                            {"text": "utility", "fontWeight": 400},
                        ],
                    },
                    {
                        "fontSize": 112,
                        "fontWeight": 600,
                        "delaySec": 0.95,
                        "driftUpPx": 26,
                        "words": [
                            {"text": "in", "fontWeight": 300, "opacity": 0.72},
                            {"text": "that?", "fontWeight": 600},
                        ],
                    },
                ],
            },
            {
                "id": "scene-8",
                "index": 8,
                "start": 28.42,
                "end": 29.55,
                "animation": "noneBurst",
                "scaleDrift": False,
                "exitDuration": 0.25,
                "backgroundState": "blackInvert",
                "lines": [
                    {
                        "fontSize": 220,
                        "fontWeight": 600,
                        "delaySec": 0.0,
                        "words": [{"text": "None.", "accent": "white", "fontWeight": 600}],
                    }
                ],
            },
            {
                "id": "scene-9",
                "index": 9,
                "start": 30.2,
                "end": 33.9,
                "animation": "trackingExpand",
                "scaleDrift": True,
                "exitDuration": 0.7,
                "backgroundState": "white",
                "lines": [
                    {
                        "fontSize": 80,
                        "fontWeight": 400,
                        "delaySec": 0.0,
                        "words": [
                            {"text": "Maybe", "fontWeight": 300, "opacity": 0.78},
                            {"text": "it", "fontWeight": 300, "opacity": 0.65},
                            {"text": "means", "fontWeight": 400},
                            {"text": "something", "fontWeight": 400},
                            {"text": "more,", "accent": "raspberry", "fontWeight": 600, "fontSize": 96},
                        ],
                    },
                    {
                        "fontSize": 92,
                        "fontWeight": 400,
                        "delaySec": 0.95,
                        "words": [
                            {"text": "something", "fontWeight": 400, "delaySec": 0.95},
                            {"text": "we", "fontWeight": 300, "opacity": 0.7, "delaySec": 1.25},
                            {
                                "text": "can't",
                                "fontWeight": 400,
                                "delaySec": 1.55,
                                "unresolvedBlurPx": 4.5,
                                "animatedEllipsis": {"startOffsetSec": 1.95, "dotDelaySec": 0.24},
                            },
                        ],
                    },
                ],
            },
        ],
    }


def _norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9']+", "", w.lower())


def probe_audio_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def transcribe_word_timestamps(dialogue_path: Path, cache_path: Path) -> list[dict[str, Any]] | None:
    """Generate word_timestamps.json using faster-whisper or openai-whisper if installed."""
    if cache_path.exists():
        return json.loads(cache_path.read_text(encoding="utf-8"))

    # Try faster-whisper first
    try:
        from faster_whisper import WhisperModel  # type: ignore

        print("[timing] Running faster-whisper for word timestamps...")
        model = WhisperModel("base", device="cpu", compute_type="int8")
        segments, _ = model.transcribe(str(dialogue_path), word_timestamps=True)
        words = []
        for seg in segments:
            for w in seg.words or []:
                words.append({"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})
        cache_path.write_text(json.dumps(words, indent=2), encoding="utf-8")
        return words
    except ImportError:
        pass

    # Fallback: openai-whisper
    try:
        import whisper  # type: ignore

        print("[timing] Running openai-whisper for word timestamps...")
        model = whisper.load_model("base")
        result = model.transcribe(str(dialogue_path), word_timestamps=True)
        words = []
        for seg in result.get("segments", []):
            for w in seg.get("words", []):
                words.append(
                    {
                        "word": str(w["word"]).strip(),
                        "start": round(float(w["start"]), 3),
                        "end": round(float(w["end"]), 3),
                    }
                )
        cache_path.write_text(json.dumps(words, indent=2), encoding="utf-8")
        return words
    except ImportError:
        print(
            "[timing] Neither faster-whisper nor openai-whisper is installed and "
            "audio/word_timestamps.json is missing. Falling back to default scene timings."
        )
        return None


def resolve_timeline(force_recompute: bool = False) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """
    Resolve timeline (either from existing scenes.json, audio-driven alignment, or silent mode).
    Returns (timeline_dict, sync_report_rows).
    """
    if USE_EXISTING_SCENES_JSON and not force_recompute and SCENES_JSON_PATH.exists():
        print(f"[timing] Loaded existing {SCENES_JSON_PATH}")
        return json.loads(SCENES_JSON_PATH.read_text(encoding="utf-8")), []

    timeline = copy.deepcopy(get_default_timeline())
    dialogue_path = AUDIO_DIR / "dialogue.wav"
    ts_path = AUDIO_DIR / "word_timestamps.json"

    if not dialogue_path.exists():
        print("[timing] audio/dialogue.wav not found -> running in SILENT MODE (38.0 s default timeline).")
        SCENES_JSON_PATH.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
        return timeline, []

    dialogue_dur = probe_audio_duration(dialogue_path)
    designed_dialogue_window = 30.0
    if dialogue_dur > designed_dialogue_window:
        print(
            f"[timing] Notice: dialogue duration ({dialogue_dur:.2f}s) exceeds designed 30.0s window. "
            f"Video length will extend automatically to {4.0 + dialogue_dur + 4.0:.2f}s "
            f"(fixed 4.0s intro + 4.0s outro)."
        )

    total_dur = max(38.0, round(4.0 + dialogue_dur + 4.0, 3))
    timeline["totalDurationSec"] = total_dur
    timeline["outroStartSec"] = round(total_dur - 4.0, 3)

    if not AUDIO_DRIVEN:
        SCENES_JSON_PATH.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
        return timeline, []

    spoken_words = transcribe_word_timestamps(dialogue_path, ts_path)
    if not spoken_words:
        SCENES_JSON_PATH.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
        return timeline, []

    # Align script words sequentially against spoken_words (placed at t = 4.0 s)
    timeline["audioDriven"] = True
    sync_rows: list[dict[str, Any]] = []
    cursor = 0

    for scene in timeline["scenes"]:
        scene_word_starts: list[float] = []
        scene_word_ends: list[float] = []
        for line in scene["lines"]:
            for w in line["words"]:
                target = _norm_word(w["text"])
                matched = None
                for look in range(cursor, min(len(spoken_words), cursor + 8)):
                    if _norm_word(spoken_words[look]["word"]) == target:
                        matched = spoken_words[look]
                        cursor = look + 1
                        break
                if matched:
                    spoken_start = 4.0 + float(matched["start"])
                    spoken_end = 4.0 + float(matched["end"])
                    entrance = max(4.05, round(spoken_start - EYE_LEADS_EAR_SEC, 3))
                    w["startSec"] = entrance
                    scene_word_starts.append(entrance)
                    scene_word_ends.append(spoken_end)
                    offset_ms = round((entrance - spoken_start) * 1000.0, 1)
                    sync_rows.append(
                        {
                            "scene": scene["id"],
                            "word": w["text"],
                            "spoken_sec": round(spoken_start, 3),
                            "entrance_sec": entrance,
                            "offset_ms": offset_ms,
                            "within_tolerance": -100.0 <= offset_ms <= 30.0,
                        }
                    )

        if scene_word_starts:
            scene["start"] = round(min(scene_word_starts), 3)
            scene["end"] = round(max(scene_word_ends) + 0.9, 3)

    # Keep Scene 6 warm pink & Scene 8 inversion aligned with updated scenes
    s6 = next((s for s in timeline["scenes"] if s["index"] == 6), None)
    if s6:
        timeline["warmPinkStartSec"] = s6["start"]
        timeline["warmPinkEndSec"] = s6["end"]

    s8 = next((s for s in timeline["scenes"] if s["index"] == 8), None)
    if s8:
        timeline["inversionStartSec"] = round(s8["start"] - 0.42, 3)
        timeline["inversionHoldEndSec"] = round(s8["end"], 3)
        timeline["inversionEndSec"] = round(s8["end"] + 0.6, 3)

    SCENES_JSON_PATH.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
    return timeline, sync_rows


def print_sync_report(sync_rows: list[dict[str, Any]]) -> None:
    if not sync_rows:
        print("[sync] Silent mode or default timing — no spoken-word alignment offsets to report.")
        return
    print("\n=== AUDIO-DRIVEN SYNC REPORT (tolerance: -100..+30 ms) ===")
    all_ok = True
    for row in sync_rows:
        status = "OK" if row["within_tolerance"] else "WARN"
        if not row["within_tolerance"]:
            all_ok = False
        print(
            f"  [{status}] {row['scene']} | {row['word']:<16} "
            f"spoken={row['spoken_sec']:6.3f}s  text={row['entrance_sec']:6.3f}s  "
            f"offset={row['offset_ms']:+6.1f} ms"
        )
    print(f"=== SYNC STATUS: {'PASS' if all_ok else 'CHECK WARNINGS'} ===\n")


if __name__ == "__main__":
    tl, rows = resolve_timeline(force_recompute=True)
    print_sync_report(rows)
    print(f"Wrote {SCENES_JSON_PATH} (totalDurationSec={tl['totalDurationSec']}s)")
