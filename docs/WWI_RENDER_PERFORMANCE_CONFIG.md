# WWI Render Performance Config

This is the default render procedure for every WWI scene render request.

The latest user instruction may explicitly override this policy. Otherwise, do not skip or reorder these stages.

## Required order

1. Full-resolution stills for semantic/layout review.
2. 540p beat previews using only the affected frame ranges.
3. Full 540p preview after beat previews pass.
4. One final 1080p render only after the full 540p preview passes.

Do not render a full 1080p scene while still debugging a beat.

## Still gate

Run representative stills first:

```bash
node_modules/.bin/remotion still src/episode-01/index.tsx <composition-id> \
  --frame=<frame> \
  --output=../../renders/preflight/<scene>/still_<frame>.png \
  --public-dir "/Users/thao/Workspace/remotion" \
  --overwrite
```

Use enough stills to cover every semantic beat, transition, and final handoff.

## Beat preview defaults

Use this for a motion-critical range:

```bash
node_modules/.bin/remotion render src/episode-01/index.tsx <composition-id> \
  ../../renders/<scene>_beat.mp4 \
  --frames=<start>-<end> \
  --scale=0.5 \
  --codec=h264 \
  --x264-preset=superfast \
  --crf=28 \
  --concurrency=4 \
  --bundle-cache \
  --muted \
  --public-dir "/Users/thao/Workspace/remotion" \
  --overwrite
```

Render only the affected beat or transition range. Do not use `--every-nth-frame` for an acceptance preview; it is allowed only for a rough diagnostic because it skips frames.

## Full 540p preview defaults

```bash
node_modules/.bin/remotion render src/episode-01/index.tsx <composition-id> \
  ../../renders/<scene>_preview_540p.mp4 \
  --scale=0.5 \
  --codec=h264 \
  --x264-preset=superfast \
  --crf=28 \
  --concurrency=4 \
  --bundle-cache \
  --muted \
  --public-dir "/Users/thao/Workspace/remotion" \
  --overwrite
```

Inspect the full preview end-to-end before starting the final render.

## Final 1080p defaults

```bash
node_modules/.bin/remotion render src/episode-01/index.tsx <composition-id> \
  ../../renders/<scene>_final.mp4 \
  --scale=1 \
  --codec=h264 \
  --x264-preset=fast \
  --crf=18 \
  --concurrency=4 \
  --bundle-cache \
  --muted \
  --public-dir "/Users/thao/Workspace/remotion" \
  --overwrite
```

The final render is visual-only by default for this WWI workflow. If the user explicitly requests production audio, remove `--muted` only after audio timing has been validated.

## Concurrency rule

`--concurrency=4` is the safe baseline. If a machine-specific benchmark has already proven another value faster and stable, use that value consistently for the current session. More workers are not automatically faster because each worker runs Chromium and decodes the scene assets.

## Code-level performance rule

If a scene remains slow after using the pipeline above, inspect the scene source before increasing concurrency. Prefer the smallest targeted refactor:

- mount large images only during the frame ranges where they are visible;
- keep both images mounted only during a short crossfade;
- flatten static gradient/vignette/shadow layers where visual fidelity allows;
- avoid unnecessary per-frame DOM, filter, canvas, or SVG work;
- keep source assets at a practical resolution and avoid needless format conversions.

Do not change the visual design or locked scenes as part of a performance refactor without explicit authorization.

## Acceptance gate

A render task is not complete until the reports record:

- still gate PASS;
- beat preview PASS;
- full 540p preview PASS;
- final technical validation;
- final output path;
- whether audio is intentionally absent or present.

