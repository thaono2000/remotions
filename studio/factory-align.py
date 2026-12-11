"""Whisper word timings with per-WAV, model-hash cache; no network."""
import hashlib
import json
from pathlib import Path
import sys
import whisper
def sha(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for block in iter(lambda: f.read(1024*1024), b""):
            h.update(block)
    return h.hexdigest()
if len(sys.argv) != 4:
    raise SystemExit("Usage: factory-align.py EPISODE LOCAL_MODEL_FILE OUTPUT")
episode = Path(sys.argv[1]).resolve()
model_file = Path(sys.argv[2]).expanduser().resolve()
if not model_file.is_file():
    raise SystemExit("Local Whisper model not installed; no download attempted")
model_hash = sha(model_file)
groups = json.loads((episode / "script.json").read_text())["groups"]
cache = episode / "factory" / "alignment-cache"
cache.mkdir(exist_ok=True)
model = None
result = {}
for group in groups:
    gid = group["id"]
    if not gid.isascii() or not gid or not gid[0].isalnum() or any(not(c.isalnum() or c in "-_") for c in gid):
        raise SystemExit("Invalid group id")
    wav = episode / "audio" / (gid + ".wav")
    key = hashlib.sha256((sha(wav)+model_hash+str(whisper.__version__)+"english-word-v3").encode()).hexdigest()
    record = cache / (key+".json")
    if record.is_file():
        words = json.loads(record.read_text())
        if isinstance(words,list) and words:
            result[gid] = words
            print("Alignment cache hit "+gid, flush=True)
            continue
    if model is None:
        model = whisper.load_model(str(model_file), device="cpu")
    data = model.transcribe(str(wav), language="en", word_timestamps=True, fp16=False, verbose=False)
    words = [w for segment in data["segments"] for w in segment.get("words", [])]
    if not words:
        raise SystemExit("No actual word timings: " + gid)
    result[gid] = words
    temp = record.with_suffix(".tmp")
    temp.write_text(json.dumps(words))
    temp.replace(record)
    print("Aligned " + gid, flush=True)
out = Path(sys.argv[3])
temp = out.with_suffix(".tmp")
temp.write_text(json.dumps(result, indent=2) + "\n")
temp.replace(out)
