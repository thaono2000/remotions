# Architecture

The engine is intentionally additive. Legacy WWI sources and upstream Remotion monorepo remain untouched.

- studio/core.mjs: pure schema and semantic guards, approved asset resolution, measured WAV-to-frame plan.
- studio/cli.mjs: episode scaffold, snapshots, asset briefs and variants, stage fingerprints, rendering, technical QA, explicit lock.
- studio/voice.py: offline Ryan-only MLX adapter, exact checkpoint, raw WAV and hash-bound cache.
- packages/example/src/studio-v1/index.tsx: separate Remotion entrypoint, full and scene compositions from validated input props.
- studio/projects/<ID>: independent episode data, generated artifacts, and local approvals.
- asset-library/asset-registry.json and canonical/STYLE_BIBLE.md: existing shared authority, read-only.

No central WWI entrypoint imports Studio. The Studio compositor copies and generalizes the staging principles of the legacy Actor/MapCamera; it does not claim visual parity. The existing LayeredCharacter rig is retained in its original location and is not required for a cutout-based pilot. A PNG does not become a deformable actor by changing a JSON field.

## Input schema

project.json: schemaVersion 1, id, topic, period, fps 30, size [1920,1080], registrySha256.
script.json: groups in spoken order, each with id, vi, en, direction. IDs are unique safe alphanumeric strings plus hyphen/underscore.
storyboard.json: scenes, each with id and groups in script order; group beats require id, at (seconds relative to group, starting at zero), meaning, background asset ID. Optional title, camera {scale,x,y}, actors, overlays, props. Actors require role, asset, x/ground/height normalized to canvas, optional enterFrames, flip, label, pose {asset,atFrame}. Pose change preserves identity/family. Props use asset, x,y,width, atFrame; overlays use asset and opacity, must be a transparent map-overlay linked to that exact map.
See templates/pilot-storyboard.json for a concrete draft. The runtime validator is the executable schema.

Audio groups use actual PCM16 WAV sample counts (24kHz). Each group occupies ceil(samples/800) frames. Beat anchors are checked against group duration and order. A single final render sequences scenes and audio; no concatenation of per-scene AAC tracks. Frame rounding adds at most one frame per group, not arbitrary silence. Visual continuity is a human check.
