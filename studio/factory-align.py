"""Actual local Whisper word timings. No download, no paid API."""
import json
from pathlib import Path
import sys
import whisper

if len(sys.argv) != 4:
    raise SystemExit("Usage: factory-align.py EPISODE LOCAL_MODEL_FILE OUTPUT")
episode = Path(sys.argv[1]).resolve()
model_file = Path(sys.argv[2]).expanduser().resolve()
if not model_file.is_file():
    raise SystemExit("Local Whisper model not installed; no download attempted")
model = whisper.load_model(str(model_file), device="cpu")
groups = json.loads((episode / "script.json").read_text())["groups"]
result = {}
for group in groups:
    wav = episode / "audio" / (group["id"] + ".wav")
    data = model.transcribe(str(wav), language="en", word_timestamps=True, fp16=False, verbose=False)
    result[group["id"]] = [w for segment in data["segments"] for w in segment.get("words", [])]
    if not result[group["id"]]:
        raise SystemExit("No actual word timings: " + group["id"])
    print("Aligned " + group["id"], flush=True)
out = Path(sys.argv[3])
temp = out.with_suffix(".tmp")
temp.write_text(json.dumps(result, indent=2) + "\n")
temp.replace(out)
