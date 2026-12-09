---
name: video-moi
description: Start a new animated explainer video in the established WWI white-head character style from the user's content, target duration and character styling (same faces; new costumes, expressions, actions, backgrounds). Use when the user invokes /video-moi or asks to make a new video/topic with the existing characters.
---

# /video-moi — new video with the established characters

The user supplies **content**, **duration** and **character styling**. The characters keep their faces. Costume, expression, action and setting change per video. Talk to the user in their language (usually Vietnamese), keep replies short, and offer lettered options when you need a decision.

Input template the user may paste (also in `VIDEOMOI.md` next to this file):

```text
/video-moi
Nội dung: <script or key points>
Thời lượng: <e.g. 3 phút>
Nhân vật:
- <rig id> → vai <role>; trang phục: <...>; biểu cảm: <...>; hành động: <...>
Bối cảnh: <places>
(tuỳ chọn) Chữ trên màn hình: <language>; Âm thanh: <none | voice>
```

If content, duration or at least one character is missing, ask for exactly what is missing in one short message and stop.

## Read first (every run)

1. `asset-library/canonical/STYLE_BIBLE.md`: style law. New identities use family **R**. New poses or expressions of an existing M identity stay **M**. Never mix the families on one identity.
2. `asset-library/asset-registry.json`: use only `locked`, `approved-unused` or explicitly approved assets. Never use `forbidden-style`, `reference-only` or `rejected` assets on screen. `russia_*` = German officer B, never Russia (see `decisions`).
3. `asset-library/characters/README.md` and `packages/example/src/production/rig-data.json`: the rigs that exist, with their expressions and poses. Read them; do not assume.
4. `docs/WWI_VIDEO_MASTER.md` → editing language, character grounding, labels and headline rules.
5. `docs/WWI_RENDER_PERFORMANCE_CONFIG.md`: render order and flags.
6. `docs/REUSABLE_PRODUCTION_SYSTEM_PLAN.md` §6–§7: variant workflow and the consistency QA.

## Project layout (new files only; never edit WWI scenes, `Root.tsx` or LOCKED material)

| What | Where |
|---|---|
| Plan and decisions | `projects/<slug>/PLAN.md` |
| New art from the user/Codex | `assets/projects/<slug>/` (originals, never edited in place) |
| Code | `packages/example/src/projects/<slug>/` with its own `index.tsx` (`registerRoot`) |
| Renders | `renders/<slug>/` |
| QA and reports | `qa/<slug>/`, `reports/<slug>/` |

## Gate 1 — plan (no code, no render). STOP for approval.

Write `projects/<slug>/PLAN.md` and show the user a short summary:

1. **Scene list.** For each scene: id, duration (all scenes add up to the target ±3%), the beat in one line, background, and the cast with rig, pose, expression timeline and action. Also on-screen text, and a **text-free reading**: what a viewer understands with no text at all.
2. **Reuse:** the existing rigs, poses, expressions and backgrounds that already fit, with registry ids.
3. **Missing art**, as a table: kind (head / body / bare head / hat / background / prop / new identity), for whom, family, the reference image paths to start from, and a one-line brief. Rules that drive this table:
   - new expression → one new **head** only
   - new costume with the same hat → one **body** per pose used
   - new hat → one **bare head** per identity (once) plus a **hat** layer
   - new identity → family R, a full pose set for what the plan uses
   - props must be in canonical style (the flat `prop_*` files are not)
4. **Risks:** combinations listed under "Known limitations" in the rigs README, and any action a cutout cannot do. For those, plan a pose asset; never fake them with transforms.

Ask: approve / change. Do not continue without an explicit yes.

## Gate 2 — art. STOP until the art exists and passes QA.

- **Claude Code cannot generate or edit images.** Say so plainly. For each missing item, give a ready-to-use generation brief (for Codex Imagegen or an artist): the exact reference files to attach, what must stay identical (face, outline weight, cel shading, head shape), what changes, transparent background, the same canvas and scale as the reference.
- When art arrives, for each file:
  1. Build a consistency board: candidate | the identity's current head/body | the family reference from `asset-library/canonical/character-references/head_construction_board.png`, all at the same head height. Save it to `qa/<slug>/`.
  2. Judge it against STYLE_BIBLE §6, item by item. A white head alone does not pass.
  3. On FAIL: say what is wrong and write a corrected brief. On PASS: show the board and ask the user to approve.
- After approval: add the files to the rig config in `scripts/build-character-rig.py` (new identity or new heads/bodies), run it, and inspect `qa_matrix.png` and full-resolution join close-ups. Then re-run `scripts/build-asset-library.py`.

## Gate 3 — build and stills. STOP for storyboard approval.

- Build the scenes with `LayeredCharacter`, `expressionAt` and `talkFlap` from `packages/example/src/production/LayeredCharacter.tsx`, plus the editing language of the master doc. Every beat needs internal motion: entrance, settle, pose swap, expression change, prop interaction or a short camera push. Camera movement alone does not count.
- Render one full-resolution still per beat with `remotion still src/projects/<slug>/index.tsx <comp> --public-dir "<repo root>"`. Inspect them, then show the user a contact sheet. Do not animate further before approval.

## Gate 4 — preview and self-QA

- Render beat previews, then the full preview, at 540p with the config doc's flags (`--muted` unless the user asked for audio). Render 1080p **only when the user asks**.
- QA the **actual MP4**, never the source code: ffprobe metadata; dense frame extraction around every expression change, pose swap and cut; a text-free story check; character grounding (boots visible); head/body joins at full size.
- Write `reports/<slug>/<scene>_QA.md` with frame-referenced evidence and a verdict: `SELF-QA PASS — READY FOR USER REVIEW` or `SELF-QA FAIL — NOT READY`.
- On a failure, fix only the failing part and re-render. After two unsuccessful correction rounds, stop and report the blocker with frames, cause and what is needed.
- Never mark anything LOCKED. Only the user does that.
