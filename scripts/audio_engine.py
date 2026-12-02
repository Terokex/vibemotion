#!/usr/bin/env python3
"""
Audio engine for Kinetic Love:
- Dialogue processing via ffmpeg (DC offset, HPF 80 Hz, afftdn, compressor, -16 LUFS, optional ducking)
- Procedural sound design synthesized in pure NumPy (48 kHz stereo, deterministic seed)
- Mixing to output/audio_mix.wav with peak/LUFS verification
"""
from __future__ import annotations

import math
import re
import subprocess
import wave
from pathlib import Path
from typing import Any

import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = PROJECT_ROOT / "audio"
OUTPUT_DIR = PROJECT_ROOT / "output"

SAMPLE_RATE = 48000
SOUND_DESIGN = True
KEEP_FILM_MUSIC = False
RANDOM_SEED = 421983


def db_to_lin(db: float) -> float:
    return 10.0 ** (db / 20.0)


def one_pole_lowpass(x: np.ndarray, cutoff_hz: float, sr: int = SAMPLE_RATE) -> np.ndarray:
    """Fast vectorized FFT-based lowpass filter (zero-phase, clean, no scipy required)."""
    n = len(x)
    if n == 0:
        return x
    freqs = np.fft.rfftfreq(n, d=1.0 / sr)
    spec = np.fft.rfft(x)
    # Smooth 2nd-order Butterworth-like rolloff
    gain = 1.0 / np.sqrt(1.0 + (freqs / max(cutoff_hz, 1.0)) ** 4)
    return np.fft.irfft(spec * gain, n=n)


def bandpass_fft(x: np.ndarray, low_hz: float, high_hz: float, sr: int = SAMPLE_RATE) -> np.ndarray:
    n = len(x)
    if n == 0:
        return x
    freqs = np.fft.rfftfreq(n, d=1.0 / sr)
    spec = np.fft.rfft(x)
    hp = 1.0 / np.sqrt(1.0 + (low_hz / np.maximum(freqs, 1e-3)) ** 4)
    lp = 1.0 / np.sqrt(1.0 + (freqs / max(high_hz, 1.0)) ** 4)
    return np.fft.irfft(spec * hp * lp, n=n)


def add_stereo_event(
    buf: np.ndarray, start_sec: float, mono_sig: np.ndarray, gain: float = 1.0, pan: float = 0.0
) -> None:
    """Mix a mono event into a stereo buffer [N, 2] with equal-power pan (-1..+1)."""
    idx = int(round(start_sec * SAMPLE_RATE))
    if idx >= len(buf) or len(mono_sig) == 0:
        return
    if idx < 0:
        mono_sig = mono_sig[-idx:]
        idx = 0
    end = min(len(buf), idx + len(mono_sig))
    seg = mono_sig[: end - idx] * gain
    angle = (pan + 1.0) * 0.25 * math.pi
    buf[idx:end, 0] += seg * math.cos(angle)
    buf[idx:end, 1] += seg * math.sin(angle)


def make_whoosh(rng: np.random.Generator, duration_sec: float = 0.22) -> np.ndarray:
    """Soft, short airy whoosh (filtered noise, 150-250 ms, -30 dB)."""
    n = int(duration_sec * SAMPLE_RATE)
    noise = rng.standard_normal(n)
    filtered = bandpass_fft(noise, 450.0, 2200.0)
    t = np.linspace(0.0, 1.0, n)
    env = np.sin(np.pi * t) ** 1.6
    sig = filtered * env
    peak = np.max(np.abs(sig)) + 1e-9
    return (sig / peak) * db_to_lin(-30.0)


def make_dry_tick(rng: np.random.Generator, duration_sec: float = 0.004) -> np.ndarray:
    """Dry mechanical tick (3-5 ms, -34 dB) for font-swap cuts."""
    n = max(16, int(duration_sec * SAMPLE_RATE))
    noise = rng.standard_normal(n)
    filtered = bandpass_fft(noise, 1800.0, 6500.0)
    t = np.linspace(0.0, 1.0, n)
    env = np.exp(-6.0 * t)
    sig = filtered * env
    peak = np.max(np.abs(sig)) + 1e-9
    return (sig / peak) * db_to_lin(-34.0)


def make_soft_thud(duration_sec: float = 0.16) -> np.ndarray:
    """Soft low thud at font-swap landing."""
    n = int(duration_sec * SAMPLE_RATE)
    t = np.arange(n) / SAMPLE_RATE
    freq = 90.0 * np.exp(-12.0 * t) + 52.0
    phase = 2.0 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    env = np.exp(-18.0 * t) * (1.0 - np.exp(-220.0 * t))
    return np.sin(phase) * env * db_to_lin(-24.0)


def make_sub_hit(duration_sec: float = 0.85) -> np.ndarray:
    """Deep sub hit (40 Hz, 0.8 s decay, -18 dB) on Scene 8 background inversion."""
    n = int(duration_sec * SAMPLE_RATE)
    t = np.arange(n) / SAMPLE_RATE
    freq = 44.0 * np.exp(-6.0 * t) + 40.0
    phase = 2.0 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    attack = np.minimum(1.0, t / 0.008)
    decay = np.exp(-t / 0.28)
    sig = (np.sin(phase) + 0.18 * np.sin(2.0 * phase)) * attack * decay
    peak = np.max(np.abs(sig)) + 1e-9
    return (sig / peak) * db_to_lin(-18.0)


def make_reverb_tail(rng: np.random.Generator, duration_sec: float = 2.8) -> np.ndarray:
    """Warm, dark dissolving harmonic reverb tail after Scene 9 'can't'."""
    n = int(duration_sec * SAMPLE_RATE)
    t = np.arange(n) / SAMPLE_RATE
    # Warm A1/E2/B2 shimmer + soft filtered noise tail
    tone = (
        0.55 * np.sin(2.0 * np.pi * 110.0 * t)
        + 0.30 * np.sin(2.0 * np.pi * 164.81 * t)
        + 0.15 * np.sin(2.0 * np.pi * 246.94 * t)
    )
    air = one_pole_lowpass(rng.standard_normal(n), 900.0) * 0.25
    env = (1.0 - np.exp(-t / 0.18)) * np.exp(-t / 1.15)
    sig = (tone + air) * env
    peak = np.max(np.abs(sig)) + 1e-9
    return (sig / peak) * db_to_lin(-28.0)


def synthesize_sound_design(timeline: dict[str, Any]) -> np.ndarray:
    """Synthesize full stereo sound design track for the timeline."""
    total_sec = float(timeline["totalDurationSec"])
    n_samples = int(round(total_sec * SAMPLE_RATE))
    t = np.arange(n_samples, dtype=np.float64) / SAMPLE_RATE
    rng = np.random.default_rng(RANDOM_SEED)

    mix = np.zeros((n_samples, 2), dtype=np.float64)
    if not SOUND_DESIGN:
        return mix

    # --- 1. Continuous evolving drone (55 Hz, rises by a fifth to 82.41 Hz in Scene 6) ---
    s6_start = float(timeline.get("warmPinkStartSec", 20.2))
    s6_end = float(timeline.get("warmPinkEndSec", 24.2))
    inv_start = float(timeline.get("inversionStartSec", 28.0))
    inv_end = float(timeline.get("inversionEndSec", 30.15))
    outro_start = float(timeline.get("outroStartSec", total_sec - 4.0))

    # Smooth fifth-shift envelope for Scene 6
    s6_in = np.clip((t - s6_start) / 1.5, 0.0, 1.0)
    s6_in = 0.5 - 0.5 * np.cos(np.pi * s6_in)
    s6_out = np.clip((t - s6_end) / 1.2, 0.0, 1.0)
    s6_out = 0.5 - 0.5 * np.cos(np.pi * s6_out)
    s6_env = s6_in * (1.0 - s6_out)

    # Frequency glides smoothly 55 Hz -> 82.41 Hz (perfect fifth) during Scene 6
    drone_freq = 55.0 + (82.41 - 55.0) * s6_env
    phase = 2.0 * np.pi * np.cumsum(drone_freq) / SAMPLE_RATE

    # Warmth (2nd & 3rd harmonics open up during Scene 6)
    drone_core = (
        np.sin(phase)
        + (0.14 + 0.24 * s6_env) * np.sin(2.0 * phase)
        + (0.04 + 0.12 * s6_env) * np.sin(3.0 * phase)
    )

    # Drone amplitude envelope:
    # - Swells during intro fade (0.8 -> 4.0 s)
    # - Drops out 0.15 s before Scene 8 ("None."), stays quiet through inversion, returns in Scene 9
    # - Fades to complete silence by total_sec - 1.0 s
    intro_env = np.clip((t - 0.8) / 3.2, 0.0, 1.0)
    intro_env = 0.5 - 0.5 * np.cos(np.pi * intro_env)

    # Dropout around Scene 8
    drop_start = inv_start - 0.15
    drop_down = np.clip((t - drop_start) / 0.15, 0.0, 1.0)
    drop_up = np.clip((t - inv_end) / 1.1, 0.0, 1.0)
    drop_up = 0.5 - 0.5 * np.cos(np.pi * drop_up)
    s8_duck = 1.0 - drop_down * (1.0 - drop_up)

    # Outro fade to complete silence in final 1.0 s
    outro_fade = 1.0 - np.clip((t - outro_start) / max(0.5, (total_sec - 1.0) - outro_start), 0.0, 1.0)
    outro_fade = 0.5 - 0.5 * np.cos(np.pi * outro_fade)
    outro_fade = np.where(t >= total_sec - 1.0, 0.0, outro_fade)

    drone_amp = db_to_lin(-28.0) * intro_env * s8_duck * outro_fade
    # Subtle stereo width via slow L/R micro-detune
    mix[:, 0] += drone_core * drone_amp * 0.98
    mix[:, 1] += (drone_core + 0.06 * np.sin(phase * 1.002 + 0.4)) * drone_amp * 0.98

    # --- 2. Faint filtered-noise "air" layer (room tone) ---
    air_raw = rng.standard_normal(n_samples)
    air_l = bandpass_fft(air_raw, 180.0, 1600.0)
    air_r = bandpass_fft(rng.standard_normal(n_samples), 180.0, 1600.0)
    air_amp = db_to_lin(-44.0) * intro_env * (0.35 + 0.65 * s8_duck) * outro_fade
    mix[:, 0] += air_l * air_amp
    mix[:, 1] += air_r * air_amp

    # --- 3. Scene-triggered events (whooshes, font-swap ticks, sub hit, Scene 9 reverb) ---
    for scene in timeline.get("scenes", []):
        anim = scene.get("animation", "")
        s_start = float(scene["start"])

        # Airy whooshes ONLY on blur-in rises and mask reveals (never on small words)
        if anim in ("blurInRise", "maskReveal"):
            add_stereo_event(mix, max(0.0, s_start - 0.04), make_whoosh(rng, 0.22), gain=1.0, pan=0.0)

        # Font-swap ticks + landing thud
        for line in scene.get("lines", []):
            for word in line.get("words", []):
                fs = word.get("fontSwap")
                if fs:
                    swap_t = s_start + float(fs["startOffsetSec"])
                    intervals = [float(x) for x in fs["intervalsSec"]]
                    cur = swap_t
                    for i, dt_step in enumerate(intervals):
                        pan = -0.18 if i % 2 == 0 else 0.18
                        add_stereo_event(mix, cur, make_dry_tick(rng, 0.004), gain=1.0, pan=pan)
                        cur += dt_step
                    # Soft low thud exactly at landing
                    add_stereo_event(mix, cur, make_soft_thud(0.16), gain=1.0, pan=0.0)

                # Scene 9 "can't" dissolving reverb tail
                if word.get("unresolvedBlurPx"):
                    tail_t = s_start + float(word.get("delaySec", 1.55)) + 0.25
                    add_stereo_event(mix, tail_t, make_reverb_tail(rng, 2.8), gain=1.0, pan=0.0)

    # Scene 8 deep sub hit exactly at background inversion
    add_stereo_event(mix, inv_start, make_sub_hit(0.85), gain=1.0, pan=0.0)

    # Guarantee absolute silence in final 1.0 s
    silence_idx = max(0, n_samples - SAMPLE_RATE)
    ramp_len = min(int(0.05 * SAMPLE_RATE), silence_idx)
    if ramp_len > 0:
        mix[silence_idx - ramp_len : silence_idx] *= np.linspace(1.0, 0.0, ramp_len)[:, None]
    mix[silence_idx:] = 0.0

    return mix


def process_dialogue_ffmpeg(src_wav: Path, dst_wav: Path) -> None:
    """
    Process dialogue clip via ffmpeg:
    - DC offset removal, HPF 80 Hz, gentle de-noise (afftdn), light compressor,
      loudnorm to -16 LUFS (-1.5 dBTP), fade-in 0.15s, fade-out 0.6s.
    """
    dur = float(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                str(src_wav),
            ],
            text=True,
        ).strip()
    )
    fade_out_start = max(0.0, dur - 0.6)
    af = (
        "highpass=f=80,"
        "afftdn=nf=-25,"
        "acompressor=threshold=-18dB:ratio=2.5:attack=10:release=120,"
        "loudnorm=I=-16:TP=-1.5:LRA=11,"
        f"afade=t=in:st=0:d=0.15,afade=t=out:st={fade_out_start:.3f}:d=0.6"
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "warning",
            "-i",
            str(src_wav),
            "-af",
            af,
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "2",
            "-c:a",
            "pcm_s16le",
            str(dst_wav),
        ],
        check=True,
    )


def read_wav_stereo_f64(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        n_ch = wf.getnchannels()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)
    arr = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    if n_ch == 1:
        return np.stack([arr, arr], axis=1)
    return arr.reshape(-1, n_ch)[:, :2]


def write_wav_stereo_16(path: Path, data: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    # Soft safety limiter to prevent any clipping above -1.0 dBFS
    max_peak = float(np.max(np.abs(data)))
    limit = db_to_lin(-1.0)
    if max_peak > limit:
        data = data * (limit / max_peak)
    pcm = np.clip(data * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())


def measure_audio_stats(wav_path: Path) -> dict[str, float]:
    """Measure integrated LUFS and true peak via ffmpeg ebur128."""
    proc = subprocess.run(
        [
            "ffmpeg",
            "-nostats",
            "-i",
            str(wav_path),
            "-filter_complex",
            "ebur128=peak=true",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
    )
    stderr = proc.stderr
    lufs_match = re.findall(r"I:\s+(-?\d+(?:\.\d+)?)\s+LUFS", stderr)
    peak_match = re.findall(r"Peak:\s+(-?\d+(?:\.\d+)?)\s+dBFS", stderr)
    return {
        "integrated_lufs": float(lufs_match[-1]) if lufs_match else -99.0,
        "true_peak_dbfs": float(peak_match[-1]) if peak_match else -99.0,
    }


def render_audio_mix(timeline: dict[str, Any], out_wav: Path | None = None) -> tuple[Path, dict[str, float]]:
    if out_wav is None:
        out_wav = OUTPUT_DIR / "audio_mix.wav"
    out_wav.parent.mkdir(parents=True, exist_ok=True)

    sd = synthesize_sound_design(timeline)
    dialogue_src = AUDIO_DIR / "dialogue.wav"

    if dialogue_src.exists():
        proc_wav = OUTPUT_DIR / "_dialogue_processed.wav"
        process_dialogue_ffmpeg(dialogue_src, proc_wav)
        dlg = read_wav_stereo_f64(proc_wav)

        # Ensure sound design stays at least 14 dB below dialogue RMS
        dlg_rms = float(np.sqrt(np.mean(dlg**2))) + 1e-9
        sd_rms = float(np.sqrt(np.mean(sd**2))) + 1e-9
        max_sd_rms = dlg_rms * db_to_lin(-14.0)
        if sd_rms > max_sd_rms:
            sd *= max_sd_rms / sd_rms

        # Place dialogue at 4.0 s on the timeline
        start_idx = int(4.0 * SAMPLE_RATE)
        end_idx = min(len(sd), start_idx + len(dlg))
        sd[start_idx:end_idx] += dlg[: end_idx - start_idx]
        proc_wav.unlink(missing_ok=True)

    write_wav_stereo_16(out_wav, sd)
    stats = measure_audio_stats(out_wav)
    print(
        f"[audio] Rendered {out_wav} | Integrated: {stats['integrated_lufs']:.1f} LUFS | "
        f"True Peak: {stats['true_peak_dbfs']:.1f} dBFS"
    )
    return out_wav, stats


if __name__ == "__main__":
    from timing import resolve_timeline

    tl, _ = resolve_timeline()
    render_audio_mix(tl)
