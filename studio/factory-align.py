"""Whisper word timings with per-WAV, model-hash cache; no network."""
import hashlib
import re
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
stream = sys.argv[4:] == ["--stream"]
if stream:
    import torch
    torch.set_num_threads(min(2, torch.get_num_threads()))
elif len(sys.argv) != 4:
    raise SystemExit("Usage: factory-align.py EPISODE LOCAL_MODEL_FILE OUTPUT [--stream]")
episode = Path(sys.argv[1]).resolve()
model_file = Path(sys.argv[2]).expanduser().resolve()
if not model_file.is_file():
    raise SystemExit("Local Whisper model not installed; no download attempted")
model_hash = sha(model_file)
groups = json.loads((episode / "script.json").read_text())["groups"]
RATE = 16000
def tokens(text):
    return re.findall(r"[^\W_]+", re.sub("[\u2019']", "", text.lower()))
def distance(a, b):
    row = list(range(len(b)+1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j]+1, row[j-1]+1, last+(x != y))
    return row[-1]
def misses(words, script):
    return distance([t for w in words for t in tokens(w["word"])], tokens(script))
def skipped(words, samples):
    """Ranges where someone speaks for 2.5 s or more but no word was written down."""
    found = []
    ends = [0.0]+[w["end"] for w in words]
    for i, end in enumerate(ends):
        start = words[i]["start"] if i < len(words) else len(samples)/RATE
        if start-end < 2.5:
            continue
        part = samples[int(end*RATE):int(start*RATE)]
        frames = part[:len(part)//800*800].reshape(-1, 800)
        if len(frames) and float(((frames**2).mean(axis=1)**.5 > .005).mean()) >= .4:
            found.append((end, start, i))
    return found
def relisten(words, samples, script, listen):
    """Whisper can skip a sentence, usually before a repeated word. Listen to that
    part alone, up to the next pause, and keep it only if it matches better."""
    for end, start, i in reversed(skipped(words, samples)):
        stop, after = len(samples)/RATE, len(words)
        for j in range(i, len(words)):
            if words[j]["start"] >= start+1.5 and words[j]["start"]-words[j-1]["end"] >= .3:
                stop, after = words[j]["start"]-.05, j
                break
        begin = max(0, end-.1)
        extra = [{**w, "start": max(end, w["start"]+begin), "end": min(stop, w["end"]+begin)} for w in listen(samples[int(begin*RATE):int(stop*RATE)])]
        better = words[:i]+[w for w in extra if w["start"] < w["end"]]+words[after:]
        if misses(better, script) < misses(words, script):
            words = better
    return words
cache = episode / "factory" / "alignment-cache"
cache.mkdir(exist_ok=True)
model = None
def listen(audio):
    global model
    if model is None:
        model = whisper.load_model(str(model_file), device="cpu")
    data = model.transcribe(audio, language="en", word_timestamps=True, fp16=False, verbose=False)
    return [w for segment in data["segments"] for w in segment.get("words", [])]
def save(target, words):
    temp = target.with_suffix(".tmp")
    temp.write_text(json.dumps(words))
    temp.replace(target)
result = {}
for group in groups:
    gid = group["id"]
    if not gid.isascii() or not gid or not gid[0].isalnum() or any(not(c.isalnum() or c in "-_") for c in gid):
        raise SystemExit("Invalid group id")
    # A file left over from another run is not a readiness signal.
    if stream and sys.stdin.readline().strip() != gid:
        raise SystemExit("Expected verified Ryan group " + gid)
    wav = episode / "audio" / (gid + ".wav")
    key = hashlib.sha256((sha(wav)+model_hash+str(whisper.__version__)+"english-word-v3").encode()).hexdigest()
    record = cache / (key+".json")
    words = json.loads(record.read_text()) if record.is_file() else None
    if isinstance(words, list) and words:
        print("Alignment cache hit "+gid, flush=True)
    else:
        words = listen(str(wav))
        if not words:
            raise SystemExit("No actual word timings: " + gid)
        save(record, words)
        print("Aligned " + gid, flush=True)
    samples = whisper.load_audio(str(wav))
    if skipped(words, samples):
        again = cache / (key+"-relisten-v1.json")
        if again.is_file():
            words = json.loads(again.read_text())
        else:
            words = relisten(words, samples, group["en"], listen)
            save(again, words)
        print("Listened again to a skipped part of " + gid, flush=True)
    result[gid] = words
    if stream:
        print("STUDIO_ALIGNED " + json.dumps([gid, words]), flush=True)
out = Path(sys.argv[3])
temp = out.with_suffix(".tmp")
temp.write_text(json.dumps(result, indent=2) + "\n")
temp.replace(out)
