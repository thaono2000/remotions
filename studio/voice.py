"""Ryan-only local synthesis. Invoke through studio/cli.mjs voice, after script approval."""
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave

# Fail closed: no Hugging Face or transformers network fallback.
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"

def sha_file(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

def write_json(path, value):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)

def wav_samples(path):
    with wave.open(str(path), "rb") as f:
        if (f.getnchannels(), f.getsampwidth(), f.getframerate(), f.getcomptype()) != (1, 2, 24000, "NONE"):
            raise ValueError("Expected mono PCM16 at 24000 Hz")
        samples = f.getnframes()
        if samples <= 0 or len(f.readframes(samples)) != samples * 2:
            raise ValueError("Empty or truncated WAV")
        return samples

def tempo_factor(tempo, text, seconds):
    """Slow parts are sped up more, always between the two limits."""
    wanted = tempo["wordsPerMinute"] / (len(text.split()) / seconds * 60)
    return round(min(tempo["max"], max(tempo["min"], wanted)), 2)

def change_tempo(source, dest, factor):
    # atempo keeps the pitch, so it is still the same voice.
    with tempfile.NamedTemporaryFile(dir=dest.parent, suffix=".wav", delete=False) as f:
        temp = Path(f.name)
    try:
        subprocess.run([shutil.which("ffmpeg") or "ffmpeg", "-v", "error", "-xerror", "-y", "-i", str(source), "-af", f"atempo={factor:.2f}",
                        "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", "-map_metadata", "-1", "-fflags", "+bitexact", str(temp)], check=True)
        count = wav_samples(temp)
        temp.replace(dest)
        return count
    finally:
        temp.unlink(missing_ok=True)

def median_pitch(np, samples, rate=24000):
    """Median pitch in Hz of the voiced parts, or None if there are too few."""
    width, hop, low, high = int(.04 * rate), int(.02 * rate), rate // 300, rate // 60
    level, found = .5 * float(np.sqrt(np.mean(samples ** 2))), []
    for i in range(0, len(samples) - width, hop):
        part = samples[i:i + width]
        if np.sqrt(np.mean(part ** 2)) < level:
            continue
        spectrum = np.abs(np.fft.rfft((part - part.mean()) * np.hanning(width), 2 * width)) ** 2
        same = np.fft.irfft(spectrum)
        lag = low + int(np.argmax(same[low:high]))
        if same[lag] > .45 * same[0]:
            found.append(rate / lag)
    return round(float(np.median(found)), 1) if len(found) >= 10 else None

def finish(root, group, tempo, natural, source, dest, old):
    factor = tempo_factor(tempo, group["en"], natural["samples"] / 24000)
    fingerprint = digest({"natural": natural["sha256"], "tempo": factor})
    if old.get("fingerprint") == fingerprint and intact(dest, old):
        return old
    count = change_tempo(source, dest, factor)
    return {**natural, "path": dest.relative_to(root).as_posix(), "sha256": sha_file(dest), "fingerprint": fingerprint,
            "samples": count, "durationSeconds": count / 24000, "tempo": factor, "natural": natural}

def intact(path, record):
    try:
        return path.is_file() and sha_file(path) == record.get("sha256") and wav_samples(path) == record.get("samples")
    except (ValueError, OSError, wave.Error):
        return False

def main():
    if len(sys.argv) not in (3, 4) or (len(sys.argv) == 4 and sys.argv[3] != "--factory-draft"):
        raise SystemExit("Usage: voice.py EPISODE_DIR INPUT_FINGERPRINT [--factory-draft]")
    draft = len(sys.argv) == 4
    project = Path(sys.argv[1]).resolve()
    root = Path(__file__).resolve().parents[1]
    if not project.is_relative_to(root / "studio" / "projects"):
        raise SystemExit("Episode must be under studio/projects")
    if (project / "LOCK.json").exists():
        raise SystemExit("Episode is LOCKED")
    config = load_json(project / "voice.config.json")
    script = load_json(project / "script.json")
    approval = load_json(project / "approvals.json").get("en", {})
    if draft:
        if not (project / "factory" / "request.json").is_file() or not project.name.startswith("AUTO-"):
            raise SystemExit("Draft synthesis is limited to isolated factory episodes")
    elif not approval.get("evidence") or not approval.get("fingerprint"):
        raise SystemExit("English user approval missing; use the studio CLI")
    if (config["speaker"], config["language"], config["backend"], config["sampleRate"], config["modelRepo"]) != (
        "ryan", "english", "local-mlx", 24000, "mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-bf16"
    ):
        raise SystemExit("Only the selected local Ryan voice is supported")
    tempo = config.get("tempo")
    if tempo and not (0.8 <= tempo["min"] <= tempo["max"] <= 1.5 and 100 <= tempo["wordsPerMinute"] <= 220):
        raise SystemExit("Voice tempo must stay between 0.8 and 1.5")
    pitch = config.get("pitch")
    if pitch and not (60 <= pitch["min"] < pitch["max"] <= 300 and 1 <= pitch["takes"] <= 6):
        raise SystemExit("Invalid voice pitch range")
    # A finished recording does not depend on the tempo or the choice between
    # takes and is kept.
    recording = {k: v for k, v in config.items() if k not in ("tempo", "pitch")}
    revision = config["revision"]
    if len(revision) != 40 or any(x not in "0123456789abcdef" for x in revision):
        raise SystemExit("Pin an exact model revision")
    hub = Path(os.environ.get("HF_HUB_CACHE", str(Path(os.environ.get("HF_HOME", str(Path.home() / ".cache/huggingface"))) / "hub")))
    model_path = Path(os.environ.get("RYAN_MODEL_PATH", str(hub / ("models--" + config["modelRepo"].replace("/", "--")) / "snapshots" / revision))).expanduser()
    if not model_path.is_dir() or model_path.name != revision:
        raise SystemExit("Pinned Ryan checkpoint not found. Install it separately, or set RYAN_MODEL_PATH to the exact snapshot. No network generation attempted.")
    try:
        import numpy as np
        from mlx_audio.tts.utils import load_model
        mlx_audio_version = importlib.metadata.version("mlx-audio")
        mlx_version = importlib.metadata.version("mlx")
    except Exception as exc:
        raise SystemExit(f"Local MLX dependencies unavailable: {exc}") from exc

    output = project / "audio"
    output.mkdir(exist_ok=True)
    manifest_path = output / "manifest.json"
    prior = load_json(manifest_path) if manifest_path.exists() else {}
    # Never replace the source script or an approved original WAV. The manifest
    # binds the latest approved text to the exact generated files.
    manifest = {
        "schemaVersion": 1, "inputFingerprint": sys.argv[2], "config": config,
        "runtime": {"mlxAudio": mlx_audio_version, "mlx": mlx_version, "python": sys.version.split()[0]},
        "groups": {}, "listening": "NOT VERIFIED", "purpose": "FACTORY_DRAFT" if draft else "LEGACY_APPROVED_SCRIPT",
    }
    model = None
    for group in script["groups"]:
        gid = group["id"]
        if not isinstance(gid, str) or not gid or not gid[0].isascii() or not gid[0].isalnum() or len(gid) > 80 or any(not (c.isascii() and (c.isalnum() or c in "_-")) for c in gid):
            raise SystemExit("Invalid group ID")
        if not group.get("en", "").strip() or not group.get("direction", "").strip():
            raise SystemExit("Missing approved English text or direction: " + gid)
        instruction = config["style"] + "\n" + group["direction"]
        relevant = [entry for entry in load_json(project / "pronunciation.json")
                    if entry["term"].casefold() in group["en"].casefold()]
        if relevant:
            instruction += "\nPronunciation guidance (do not read aloud): " + "; ".join(
                entry["term"] + ": " + entry["guide"] for entry in relevant
            )
        fp = digest({"text": group["en"], "instruction": instruction, "config": recording, "runtime": manifest["runtime"]})
        dest = output / (gid + ".wav")
        old = prior.get("groups", {}).get(gid, {})
        final = dest
        if tempo:
            # `audio/natural` holds what Ryan recorded; `audio` what is heard.
            dest = output / "natural" / (gid + ".wav")
            dest.parent.mkdir(exist_ok=True)
        natural = old.get("natural", {}) if tempo else old
        if tempo and not natural and old.get("fingerprint") == fp and intact(final, old):
            shutil.copyfile(final, dest)
            natural = old
        if natural.get("fingerprint") == fp and intact(dest, natural):
            entry = {**natural, "path": dest.relative_to(root).as_posix()}
            if tempo:
                entry = finish(root, group, tempo, entry, dest, final, old)
            manifest["groups"][gid] = entry
            write_json(manifest_path, manifest)
            if draft:
                print("STUDIO_WAV " + gid, flush=True)
            print(gid + ": verified cache hit", flush=True)
            continue
        if model is None:
            model = load_model(model_path)
            supported = [str(s).lower() for s in model.get_supported_speakers()]
            if "ryan" not in supported:
                raise SystemExit("Ryan unavailable in pinned model; no substitution")
        print(gid + ": generating Ryan (local MLX)", flush=True)
        # Ryan sometimes reads a line in a much higher voice. Record it again
        # and keep the take nearest to his usual range.
        best = None
        for take in range(1, (pitch["takes"] if pitch else 1) + 1):
            pieces = list(model.generate_custom_voice(text=group["en"], speaker="ryan", language="english", instruct=instruction, verbose=False))
            if not pieces or any(p.sample_rate != 24000 for p in pieces):
                raise SystemExit("Invalid generation or sample rate: " + gid)
            samples = np.concatenate([np.asarray(p.audio).reshape(-1) for p in pieces]).astype(np.float32)
            if not samples.size or not np.isfinite(samples).all():
                raise SystemExit("Empty/nonfinite audio: " + gid)
            peak = float(np.max(np.abs(samples)))
            if not 0.001 < peak < 1.0:
                raise SystemExit("Silent or clipping-risk audio: " + gid)
            hz = median_pitch(np, samples) if pitch else None
            away = max(0, pitch["min"] - hz, hz - pitch["max"]) if hz else 0
            if best is None or away < best[0]:
                best = (away, samples, peak, hz, take)
            if not away:
                break
            print(f"{gid}: take {take} at {hz:.0f} Hz is outside Ryan's usual range", flush=True)
        _, samples, peak, hz, take = best
        # Preserve the model's natural timing here. The tempo is applied to a
        # copy afterwards. No pitch shift, EQ, compression, sentence trimming, or loudness masking in this stage.
        pcm = np.rint(samples * 32767).astype("<i2")
        with tempfile.NamedTemporaryFile(dir=output, suffix=".wav", delete=False) as f:
            temp = Path(f.name)
        try:
            with wave.open(str(temp), "wb") as f:
                f.setnchannels(1)
                f.setsampwidth(2)
                f.setframerate(24000)
                f.writeframes(pcm.tobytes())
            count = wav_samples(temp)
            temp.replace(dest)
        finally:
            temp.unlink(missing_ok=True)
        entry = {
            "path": dest.relative_to(root).as_posix(), "sha256": sha_file(dest),
            "fingerprint": fp, "sampleRate": 24000, "samples": count,
            "durationSeconds": count / 24000,
            "peakDbfs": round(20 * float(np.log10(peak)), 2),
            "status": "GENERATED_NOT_LISTENED",
            **({"pitchHz": hz, "take": take} if hz else {}),
        }
        manifest["groups"][gid] = finish(root, group, tempo, entry, dest, final, {}) if tempo else entry
        # Persist each result for safe resume. An incomplete manifest cannot
        # satisfy measuredAudio(), which requires all current groups.
        write_json(manifest_path, manifest)
        if draft:
            print("STUDIO_WAV " + gid, flush=True)
    write_json(manifest_path, manifest)
    print("Ryan narration ready for actual listening review; no creative PASS claimed.")

if __name__ == "__main__":
    main()
