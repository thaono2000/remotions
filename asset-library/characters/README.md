# Character rigs (head / body layers)

Built 2026-11-26 by [`scripts/build-character-rig.py`](../../scripts/build-character-rig.py). The script cuts the **original artwork** in `assets/` into two layers per pose. Nothing was redrawn, and the originals are untouched; each rig records the source SHA-256.

- **body** = the full pose with the original head removed
- **head** = face + hat + hair, with a chin anchor

Any head of an identity can sit on any of that identity's bodies, so the expression changes in code while the face art stays exactly the original.

## Rigs

| Rig | Family | Expressions (distinct heads) | Bodies (poses) | Original head only |
|---|---|---|---|---|
| `britain-officer` | M | stern, skeptical, startled, talking | idle, skeptical, startled, explain, point, walk, walk_front, rally, tea | tea (cup touches face) |
| `germany-officer` | M-large | stern, talking, shouting | idle, talk, angry, point, present, step_01, step_02, salute | salute |
| `germany-officer-b` (files `russia_*`) | M-large | smug | idle, explain, react, point, arms_crossed, step_01, step_02, salute | salute |
| `france-officer` | M | stern, surprised | idle, talk, react, point, arms_crossed, step_01, step_02, salute | salute |
| `austria-hungary-officer` | M | stern, wary | idle, react, talk, point, arms_crossed, step_01, step_02, salute | salute |

Only heads that are **really different** are kept. For example, 6 of the 7 French heads were near-identical, so only `stern` and `surprised` remain.

Files per rig: `heads/*.png`, `bodies/*.png`, `rig.json` (anchors, face width, sources), `qa_matrix.png` (every head on every body). All rigs are also exported to `packages/example/src/production/rig-data.json` for Remotion.

## Use in Remotion

```tsx
import {expressionAt, LayeredCharacter, talkFlap} from './production/LayeredCharacter';

const expr = isSpeaking
  ? talkFlap(frame, 'gb', 'talking', 'stern')        // irregular mouth flap
  : expressionAt(frame, [{from: 0, expression: 'stern'}, {from: 100, expression: 'startled'}]);

<LayeredCharacter rig="britain-officer" pose="explain" expression={expr} height={860} headTilt={0} flip={false} />
```

- `expression: null` is required for poses marked "original head only" (salute, tea). The component throws on a wrong rig, pose or expression, instead of silently showing something else.
- `headTilt`: rotation around the chin. It was tested up to ±4°.
- Demo: `packages/example/src/production/RigDemo.tsx`, composition `RIG_DEMO` (separate entry `src/production/index.tsx`; `Root.tsx` and the WWI scenes are not touched). Preview: `renders/rig_demo_preview_540p.mp4`.

## QA done (2026-11-26)

- Every head × body combination was checked at full resolution. Fixed along the way: gap under the chin, cut salute glove, see-through seam, German chin strap split between layers, epaulettes dragged into the head layer, old hat ring showing when tilted.
- Actual MP4 (960×540, 30 fps, 180 frames, no audio): frames 42–53 show the mouth flap, and frames 98–179 show the expression changes at 100/110/140/150. Bodies stay identical.

## Known limitations

1. **Small residual notches (3–6 px at 1080p)** where the new head's silhouette differs from the old one. The art behind the original head was never drawn, so there is nothing to reveal there. Seen on `austria-hungary` point + wary (right of chin) and the lower helmet edge of `germany-officer-b` react. Avoid these combinations in close-ups, or retouch them.
2. **Few expressions exist in the source art** (1–4 per identity). More expressions (sad, happy, laughing, afraid, crying…) need **new head art**. Only the head needs drawing, never the full body.
3. **Mouth flap swaps the whole head**, so the eyes change slightly between `talking` and `stern`. A separate mouth layer would need new art.
4. **The hat is part of the head.** A costume with a different hat (helmet, laurel wreath, crown) needs one **bare-head** version per identity (hat removed, hair drawn). After that, hats become a separate layer.
5. Only M-family pose packs are rigged. Princip and the civilians (family R) have only 1–4 single images, so they have not been rigged yet.

## How new content uses this

| New video needs | Draw | Reuse unchanged |
|---|---|---|
| new expression | 1 head per expression (from the identity's existing head, same family) | all bodies |
| new costume, same hat | 1 body per pose (from the existing body as reference) | all heads |
| new costume + new hat | bare head (once per identity) + hat layer + bodies | face art |

New art still goes through the variant workflow and the consistency QA in `docs/REUSABLE_PRODUCTION_SYSTEM_PLAN.md` §6–§7. Claude Code cannot generate images; use Codex Imagegen or supplied art, then run `scripts/build-character-rig.py` to register the result.
