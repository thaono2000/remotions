# Brief for an agent building ONE WWI episode scene (SC09 → SC28)

You build exactly **one** scene, end to end, to `READY_FOR_USER_REVIEW`. The user wants the whole remaining episode rendered, one scene after another. Work carefully: every scene's opening is built from the previous scene's actual final frame.

Repository: `/Users/thao/Workspace/remotion`. Scene code: `packages/example/src/episode-01/`. Public dir for every render: the repo root.

## 0. Numbering — read first

Episode **SCn = playbook V4 SC(n+2)** (n ≥ 8). Episode SC07 (LOCKED) already contains playbook SC07–SC09. The map is in `docs/SCENE_STATUS.md` → "Episode ↔ playbook numbering". Name everything with the **episode** number: composition `WWI_EP1_SCnn`, file `scenes/SCnn.tsx`, `reports/SCnn_*.md`, `renders/SCnn_*`, `renders/preflight/SCnn/`, `qa/SCnn/`. Take the content from the playbook section of SC(n+2).

## 1. Read before doing anything

1. `AGENTS.md` → the "WWI render workflow", "WWI scope, video QA, tests and attachments" and "Per-prompt CodeGraph and Ponytail workflow" sections. Ponytail is unavailable in Claude Code; say so in the report and move on.
2. `docs/WWI_VIDEO_MASTER.md`: style lock, editing language, labels, grounding, **pacing rules (every scene ≥ 30 s)**.
3. `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`: sections A–E (global rules) and the section of the playbook scene you are building, including its production prompt.
4. `docs/WWI_RENDER_PERFORMANCE_CONFIG.md`: render order and exact flags.
5. `asset-library/canonical/STYLE_BIBLE.md` and `asset-library/asset-registry.json` (see `decisions`). The registry **overrides the playbook's candidate lists**:
   - never use on screen anything with status `forbidden-style`, `reference-only`, `rejected` or `not-canonical-style` (all flat `prop_*` files);
   - the `russia_*` files show a **German** officer (germany-officer-b). They are **never Russia**. Russia = `stoic_imperial_russian_officer_sprite.png` (one pose) or Russia figures baked into composites;
   - `serbian_wwi_officer_countryball.png` is a normal M-family Serbian officer (the name is misleading); `defiant_serbian_officer_with_flag_and_rifle.png` is reference-only.
6. `asset-library/characters/README.md` and `packages/example/src/production/rig-data.json`: head/body rigs for britain-officer, germany-officer, germany-officer-b, france-officer and austria-hungary-officer. Use them for expression changes (`LayeredCharacter`, `expressionAt`, `talkFlap` in `packages/example/src/production/LayeredCharacter.tsx`). Never invent expressions that don't exist.
7. **Reference implementation:** `packages/example/src/episode-01/scenes/SC08.tsx` and `reports/SC08_*.md`. Reuse its patterns: `Card` (SC07 typography), `Tag`, grounded `Actor` with contact shadow, hard-cut `PoseSwap`, the `Panel` split frame, overlays inside the scaled layer, and the `getInputProps().scNNHideText` text-free switch. Copy them into your own scene file; do not import from SC08.

## 2. Hard rules

- Change only your own scene file, and add exactly one `<Composition>` (plus its import) to `packages/example/src/episode-01/index.tsx`. Never edit another scene, `Root.tsx`, assets in `assets/`, or the rigs.
- Duration: **≥ 30 s**, derived from readability holds (no narration: the episode is **muted**; always pass `--muted`). Aim for 32–45 s and do not pad.
- Respect the playbook scene's visual-world budget, actor budget, allowed text, hard guards and handoff. Do not show content reserved for later scenes.
- Lessons already paid for (automatic FAIL if they appear):
  - **no partial-opacity pose crossfade** and no fade-in "ghost" actors. Pose swaps are hard cuts; actors enter by sliding, by a wipe or reveal, or are already in frame;
  - overlays (bubbles, labels, arrows) never cover faces, and they live inside the same scaled or panned layer as the art they point at;
  - full boots visible, a contact shadow, and no floating;
  - no flat-vector props; no duplicated baked + overlay character;
  - map overlays only on the canonical map with exact masks (playbook D "Maps"); otherwise use no map effect.
- Do not mark anything LOCKED. Final status: `READY_FOR_USER_REVIEW`.

## 3. Pipeline (all gates; report evidence for each)

1. **Continuity lock:** take the previous episode scene's final video (`renders/SC(n-1)_final.mp4`). Extract the last 5 s (contact sheet) and the exact last frame as a PNG into `qa/SCnn/continuity/`. Frame 0 of your scene must equal that last frame: show the PNG at frame 0, then transition. Write `reports/SCnn_continuity_lock.md`.
2. **Asset audit:** look at the actual pixels of every candidate (contact sheets and crops) and write `reports/SCnn_asset_audit.md` (A/B/C) and `reports/SCnn_asset_pick.md`.
3. `reports/SCnn_narrative_lock.md`: question, answer, beats, frame table, total ≥ 30 s.
4. `reports/SCnn_composition_blueprint.md`: per beat, the world, layers, actors with sizes and positions, text, motion, exit and prohibited items.
5. Implement `scenes/SCnn.tsx` and register `WWI_EP1_SCnn`.
6. **Stills:** 8–14 full-resolution stills in `renders/preflight/SCnn/`, plus a contact sheet. Look at them yourself. Fix and re-render only the stills that failed.
7. **Beat previews (540p)** of the motion-critical ranges. Extract dense frames from the MP4 (every 3–10 frames) and look at them, especially pose swaps, entrances, transitions and overlays. Fix and re-render only the failing beat.
8. **Full 540p preview** (`renders/SCnn_preview_540p.mp4`): a contact sheet every 15 frames, and the join with the previous scene (last 3 s of SC(n-1) + first 3 s of yours; frames at the cut must match).
9. **Text-free test:** stills with `--props='{"scNNHideText":true}'`. The story must read without text.
10. **Final 1080p once** (`renders/SCnn_final.mp4`, final flags from the config doc, `--muted`). Run ffprobe (1920×1080, 30 fps, frame count, no audio stream), ffmpeg blackdetect, sha256, and a keyframe contact sheet `qa/SCnn/final_keyframes.png` from the actual file.
11. `reports/SCnn_validation.md` (same structure as `reports/SC08_validation.md`). Then in `docs/SCENE_STATUS.md`, add a table row `| `SCnn` | <title> | `READY_FOR_USER_REVIEW` | `v1` | `<dur>s` | `WWI_EP1_SCnn` / `renders/SCnn_final.mp4` |` after the previous scene's row, and an "SCnn review record" section before "## How to continue".

Correction limit: after two unsuccessful fix rounds on the same problem, stop and report the blocker (frames, cause, what is needed) instead of shipping a broken scene.

Tooling notes: the shell is zsh (`set -- $var` does not split words; write commands explicitly). This ffmpeg has no `drawtext` and uses `-fps_mode passthrough` instead of `-vsync`. Python has PIL but not numpy. Never `rm` with an unguarded variable.

## 4. What to return (your final message)

- the final path, duration, frames, sha256;
- a 5-line beat summary;
- the gates with PASS/FAIL and what you fixed;
- known limitations / anything the user should look at;
- the path of `qa/SCnn/final_keyframes.png` (the orchestrator will inspect it).
