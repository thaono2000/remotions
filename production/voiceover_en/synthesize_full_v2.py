import hashlib
import json
import os
import subprocess
import wave
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

import mlx.core as mx
import numpy as np
from mlx_audio.tts.utils import load_model


ROOT = Path(__file__).resolve().parents[2]
NARRATION_PATH = ROOT / "production/voiceover_en/WWI_EN_RYAN_FULL_NARRATION_V2.json"
SEGMENTS_DIR = ROOT / "production/voiceover_en/segments_v2"
FULL_WAV = ROOT / "production/voiceover_en/WWI_EN_RYAN_FULL_V2.wav"
MANIFEST_PATH = ROOT / "production/voiceover_en/WWI_EN_RYAN_FULL_AUDIO_V2_MANIFEST.json"
MODEL_PATH = Path(
    "/Users/thao/.cache/huggingface/hub/"
    "models--mlx-community--Qwen3-TTS-12Hz-1.7B-CustomVoice-bf16/"
    "snapshots/52f4770fd9726457eae3d3b6aa92047a25a10776"
)
SAMPLE_RATE = 24_000
FPS = 30
SAMPLES_PER_FRAME = SAMPLE_RATE // FPS
COMMON_STYLE = (
    "Ryan speaking fluent, natural American English as an energetic YouTube history storyteller. "
    "Use a lively, moderately brisk pace, around 155 to 165 words per minute. Connect thoughts and "
    "keep phrases moving, with only short breath pauses instead of pauses after every sentence. "
    "Articulate clearly without rushing names or drawing out words. Keep jokes nimble and serious "
    "history restrained but flowing. Do not imitate other voices or add pitch effects. "
)


def write_pcm16(path: Path, audio: np.ndarray) -> None:
    pcm = np.rint(np.clip(audio, -1, 1 - 1 / 32768) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(SAMPLE_RATE)
        output.writeframes(pcm.tobytes())


def read_pcm16(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as source:
        assert source.getnchannels() == 1 and source.getframerate() == SAMPLE_RATE
        assert source.getsampwidth() == 2
        return np.frombuffer(source.readframes(source.getnframes()), dtype="<i2").astype(np.float32) / 32768


def save_manifest(manifest: dict) -> None:
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")


narration = json.loads(NARRATION_PATH.read_text())
sections = narration["sections"]
SEGMENTS_DIR.mkdir(parents=True, exist_ok=True)
manifest = json.loads(MANIFEST_PATH.read_text()) if MANIFEST_PATH.exists() else {
    "model_id": narration["voice"]["model_id"],
    "checkpoint_revision": narration["voice"]["checkpoint_revision"],
    "speaker_id": "ryan",
    "language": "english",
    "backend": "local MLX",
    "sample_rate": SAMPLE_RATE,
    "segments": {},
}

model = load_model(MODEL_PATH)
supported = [speaker.lower() for speaker in model.get_supported_speakers()]
assert "ryan" in supported, f"Ryan preset is unavailable in this checkpoint: {supported}"

for section in sections:
    cue_id = section["id"]
    wav_path = ROOT / section["audio_file"]
    instruction = COMMON_STYLE + section["delivery_direction"]
    fingerprint = hashlib.sha256(
        (section["narration_en"] + "\n" + instruction + "\n" + narration["voice"]["checkpoint_revision"] + f"\ntempo={section['tempo_factor']:.4f}").encode()
    ).hexdigest()
    prior = manifest["segments"].get(cue_id)
    if wav_path.exists() and prior and prior.get("fingerprint") == fingerprint:
        print(f"{cue_id}: resume existing {prior['duration_seconds']:.3f}s", flush=True)
        continue

    print(f"{cue_id}: synthesizing with speaker=ryan", flush=True)
    generated = list(
        model.generate_custom_voice(
            text=section["narration_en"],
            speaker="ryan",
            language="english",
            instruct=instruction,
            verbose=False,
        )
    )
    assert generated, f"No audio returned for {cue_id}"
    assert all(item.sample_rate == SAMPLE_RATE for item in generated), f"Unexpected rate for {cue_id}"
    audio = np.concatenate([np.asarray(item.audio).reshape(-1) for item in generated]).astype(np.float32)
    assert audio.size > 0 and np.isfinite(audio).all(), f"Invalid audio for {cue_id}"
    raw_peak = float(np.max(np.abs(audio)))
    assert raw_peak < 1.0, f"Clipping risk in raw {cue_id}: peak={raw_peak}"
    raw_path = wav_path.with_suffix(".raw.wav")
    tempo_factor = float(section["tempo_factor"])
    write_pcm16(raw_path, audio)
    subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(raw_path),
            "-af", f"atempo={tempo_factor:.4f}", "-ar", str(SAMPLE_RATE), "-ac", "1",
            "-c:a", "pcm_s16le", str(wav_path),
        ],
        check=True,
    )
    raw_path.unlink()
    audio = read_pcm16(wav_path)
    peak = float(np.max(np.abs(audio)))
    assert peak < 1.0, f"Clipping risk after tempo adjustment in {cue_id}: peak={peak}"

    slot = section["slot_duration_seconds"]
    duration = audio.size / SAMPLE_RATE
    active = np.flatnonzero(np.abs(audio) > 10 ** (-50 / 20))
    active_end = (active[-1] + 1) / SAMPLE_RATE if active.size else 0
    status = "OVERFLOW" if duration > slot + 0.03 else "GENERATED"
    record = {
        "fingerprint": fingerprint,
        "path": str(wav_path.relative_to(ROOT)),
        "duration_seconds": round(duration, 6),
        "slot_duration_seconds": slot,
        "active_end_seconds_at_minus_50dbfs": round(active_end, 6),
        "trailing_silence_seconds": round(max(0, duration - active_end), 6),
        "sample_rate": SAMPLE_RATE,
        "channels": 1,
        "tempo_factor": tempo_factor,
        "peak_float": round(peak, 7),
        "peak_dbfs": round(20 * np.log10(max(peak, 1e-12)), 2),
        "max_memory_gb": round(max(float(item.peak_memory_usage) for item in generated), 3),
        "status": status,
    }
    manifest["segments"][cue_id] = record
    section["audio_status"] = status
    section["audio_validation"] = {k: v for k, v in record.items() if k not in ("fingerprint", "path")}
    save_manifest(manifest)
    NARRATION_PATH.write_text(json.dumps(narration, ensure_ascii=False, indent=2) + "\n")
    print(f"{cue_id}: {duration:.3f}s / {slot:.3f}s, peak {record['peak_dbfs']:.2f} dBFS, {status}", flush=True)

overflows = [cid for cid, item in manifest["segments"].items() if item.get("status") == "OVERFLOW"]
if overflows:
    raise SystemExit("Rewrite overflowing cues without time-stretching, then rerun: " + ", ".join(overflows))

total_frames = narration["source_master_metadata"]["frame_count"]
mix = np.zeros(total_frames * SAMPLES_PER_FRAME, dtype=np.float32)
placed = []
for section in sections:
    audio = read_pcm16(ROOT / section["audio_file"])
    start = section["start_frame_inclusive"] * SAMPLES_PER_FRAME
    end = start + audio.size
    slot_end = section["end_frame_exclusive"] * SAMPLES_PER_FRAME
    if end > slot_end:
        raise SystemExit(f"{section['id']} exceeds its assigned visual slot by {(end-slot_end)/SAMPLE_RATE:.3f}s")
    if any(start < prev_end and end > prev_start for _, prev_start, prev_end in placed):
        raise SystemExit(f"Audio overlap detected while placing {section['id']}")
    mix[start:end] = audio
    placed.append((section["id"], start, end))

write_pcm16(FULL_WAV, mix)
manifest["full_wav"] = {
    "path": str(FULL_WAV.relative_to(ROOT)),
    "duration_seconds": len(mix) / SAMPLE_RATE,
    "samples": len(mix),
    "sample_rate": SAMPLE_RATE,
    "channels": 1,
    "peak_dbfs": round(20 * np.log10(max(float(np.max(np.abs(mix))), 1e-12)), 2),
    "placed_groups": len(placed),
    "overlap_check": "PASS",
}
save_manifest(manifest)
print(f"Full WAV assembled: {FULL_WAV} ({len(mix)/SAMPLE_RATE:.6f}s)", flush=True)
