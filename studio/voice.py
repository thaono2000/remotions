"""Ryan-only local synthesis. Invoke through studio/cli.mjs voice, after script approval."""
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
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
        fp = digest({"text": group["en"], "instruction": instruction, "config": config, "runtime": manifest["runtime"]})
        dest = output / (gid + ".wav")
        old = prior.get("groups", {}).get(gid, {})
        if old.get("fingerprint") == fp and dest.is_file():
            try:
                if sha_file(dest) == old.get("sha256") and wav_samples(dest) == old.get("samples"):
                    manifest["groups"][gid] = old
                    print(gid + ": verified cache hit", flush=True)
                    continue
            except (ValueError, OSError, wave.Error):
                pass
        if model is None:
            model = load_model(model_path)
            supported = [str(s).lower() for s in model.get_supported_speakers()]
            if "ryan" not in supported:
                raise SystemExit("Ryan unavailable in pinned model; no substitution")
        print(gid + ": generating Ryan (local MLX)", flush=True)
        pieces = list(model.generate_custom_voice(text=group["en"], speaker="ryan", language="english", instruct=instruction, verbose=False))
        if not pieces or any(p.sample_rate != 24000 for p in pieces):
            raise SystemExit("Invalid generation or sample rate: " + gid)
        samples = np.concatenate([np.asarray(p.audio).reshape(-1) for p in pieces]).astype(np.float32)
        if not samples.size or not np.isfinite(samples).all():
            raise SystemExit("Empty/nonfinite audio: " + gid)
        peak = float(np.max(np.abs(samples)))
        if not 0.001 < peak < 1.0:
            raise SystemExit("Silent or clipping-risk audio: " + gid)
        # Preserve the model's natural timing. No pitch shift, time stretch, EQ,
        # compression, sentence trimming, or loudness masking in this stage.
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
        manifest["groups"][gid] = {
            "path": dest.relative_to(root).as_posix(), "sha256": sha_file(dest),
            "fingerprint": fp, "sampleRate": 24000, "samples": count,
            "durationSeconds": count / 24000,
            "peakDbfs": round(20 * float(np.log10(peak)), 2),
            "status": "GENERATED_NOT_LISTENED",
        }
        # Persist each result for safe resume. An incomplete manifest cannot
        # satisfy measuredAudio(), which requires all current groups.
        write_json(manifest_path, manifest)
    write_json(manifest_path, manifest)
    print("Ryan narration ready for actual listening review; no creative PASS claimed.")

if __name__ == "__main__":
    main()
