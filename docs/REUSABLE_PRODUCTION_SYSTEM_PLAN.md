# Reusable production system: audit and implementation plan

Date: 2026-11-26 · Scope: first deliverable only (audit + plan). Nothing was rendered, and no scene source or original asset was changed.

Built in this pass, alongside the WWI project:

| Path | Content |
|---|---|
| [`scripts/build-asset-library.py`](../scripts/build-asset-library.py) | Regenerates everything below from `assets/` and the scene sources |
| [`asset-library/asset-registry.json`](../asset-library/asset-registry.json) | 210 top-level assets with SHA-256, size, alpha, category, style family, identity, pose, status, scenes and evidence |
| [`asset-library/canonical/STYLE_BIBLE.md`](../asset-library/canonical/STYLE_BIBLE.md) | Style rules tied to the image boards |
| `asset-library/canonical/*/originals/` | 14 read-only byte copies (hash-verified): the canonical reference plus every character or composite asset in a LOCKED scene |
| `asset-library/canonical/*/*_board.png` | 5 visual reference boards |

## 1. Inventory of reusable approved assets

Evidence: a pixel inspection of all 80 character cutouts, 51 composites, 33 backgrounds and 20 props, cross-checked with `docs/SCENE_STATUS.md` and `reports/SC0x_asset_audit.md`.

| Status in registry | Count | Meaning |
|---|---:|---|
| `canonical-reference` | 1 | `scene_p3_06_schlieffen_map_action.png` |
| `locked` | 18 | used by a LOCKED scene (SC01, SC04, SC05, SC06) |
| `in-review` | 15 | used by SC02 (IN REVIEW, decision 4C) or SC07 (IN QA) |
| `approved-unused` | 5 | graded A in an audit report but not in a locked render |
| `unreviewed` | 123 | in style, but nobody has approved it yet; most of the pose packs (including `germany-officer-b`), backgrounds and composites, plus 3 new SC07 V5 plates |
| `reference-only` | 7 | oversized-head batch (decision 3A) |
| `rejected` | 14 | rejected in reports (including 5 realistic faces and the V3/V4 wrong-turn cars) |
| `forbidden-style` | 7 | realistic (H) or chibi/countryball (C) |
| `not-canonical-style` | 20 | flat-vector `prop_*` |

Character assets approved by LOCK: `british_wwi_officer_meme_character`, `skeptical_british_wwi_officer_cartoon`, `germany_idle`, `germany_point`, `french_talk`, Franz Ferdinand, Sophie, driver and escort (baked into `sc06_motorcade_cutout_v2`, `scene_p2_01_franz_arrives_v3`, `scene_p2_02_motorcade_wide`), and the SC05 composites `sc05_v9_reaction_variant`/`sc05_v9_supporters_candidate`.

The richest reusable sources are the **8-pose packs** for France, Austria-Hungary and Germany (idle, point, talk, react, salute, arms crossed, two walk frames) and **9 Britain poses**. Only 1–2 poses per pack have been approved explicitly. The others share the same art, but need a sign-off before they count as approved.

## 2. Canonical visual reference library

Built at `asset-library/canonical/` (see the STYLE_BIBLE). Main findings:

1. **There are two approved white-head families, not one.** R (illustrated: hair, ears, jaw, round pupils) is the family of the canonical reference and of every composite. M (meme cutout: no ears, narrowed eyes) is the family of the pose packs. Both are LOCKED in shipped scenes. → **Decision 1** below.
2. The canonical reference has a much **wider expression range** (panic, sweat drop, chin-hand scheming) than the cutouts, which are mostly stern or smug. See `expression_board.png`.
3. Nine cutouts have realistic skin-tone faces and three are chibi/countryball. Earlier audits had rejected 5 of them; the registry now marks all 12.
4. All 20 `prop_*` are flat vector art with no ink outline. **No prop in the repository matches the canonical style.** Props in the composites are baked in.

## 3. Character identity and pose registry

Identities in `asset-registry.json` (`identity`, `pose`, `styleFamily`):

| Identity | Family | Poses available | Approved |
|---|---|---|---|
| britain-officer | M | idle, skeptical, walk, walk-front, point, startled, tea, explain, rally-fist | idle, skeptical |
| france-officer | M | 8-pose pack + stern | talk (LOCKED), idle (A) |
| austria-hungary-officer | M | 8-pose pack | idle (A) |
| germany-officer | M-large | 8-pose pack | idle, point (LOCKED); angry, present (A) |
| germany-officer-b (files `russia_*`, alias `germany_officer_b_*`; decision 2A) | M-large | idle, point, explain, react, salute, crossed arms, 2 walk frames | idle (A) |
| russia-officer | M | **idle only** (`stoic_imperial_russian_officer_sprite`); more poses must be drawn new | — |
| serbia-officer | M | idle (+ flag-rifle alt, larger head) | — |
| usa-uncle-sam | M | idle (+ poster alt) | — |
| british-tommy | M | walk, run, crouch-rifle, fire-rifle, wounded, skeptical | walk in review (SC02) |
| franz-ferdinand / sophie / driver / escort | R | seated in car only (baked); side-profile and reaction variants in SC07 QA | SC06 car (LOCKED) |
| gavrilo-princip | R | idle, aim, fire, recoil | in QA (SC07) |
| civilians (2 women, mechanic, medic, gas-mask soldier) | R/M | 1 each | — |

The 1122×1402 batch (`furious_french…`, `defiant_serbian…`, `pointing_german…`, `smug_prussian…`, `austro_hungarian_officer_proclaims_war`, `stern_imperial_officer_mobilize_poster`, `uncle_sam_wants_you_for_war`) has heads larger than M-large. Under decision 3A they are `reference-only` (family `M-oversized-head`).

## 4. Proposed reusable animation architecture

The new code lives in **`packages/example/src/production/`**, alongside `episode-01/`. No LOCKED scene file is edited or imported from. Logic is copied out and generalised.

```text
production/
  core/        timing.ts (clamp, fadeWindow, beatWindow), registry.ts (asset id → path, refuses non-approved)
  primitives/  GroundedActor, PoseSwap, AnchoredLabel, ContactShadow, CameraRig, ImagePlate,
               Headline, EditorialTitle, CountryTag, ContinuityBridge, MapWorld, Vehicle
  themes/wwi/  MainLetterRail (M-A-I-N), WWI typography/colour tokens
  schema/      zod schema for project/scene/beat data + validator
  render/      SceneFromData composition, batch-render script, self-QA frame extractor
```

Proven implementations to extract (source → primitive):

| Existing code | Becomes | Notes |
|---|---|---|
| `SC01.tsx` `Actor`, `SC02.tsx` `GroundedCharacter` + `ContactShadow` | `GroundedActor` + `PoseSwap` + `AnchoredLabel` | entrance, settle, crossfade pose swap, label riding the actor (the master-doc label rule) |
| `SC01.tsx` `MapCamera`, `SC05.tsx` `MapWorld` | `CameraRig` | one camera group so that overlays stay anchored |
| `SC02.tsx` `MapWorld` + `sc02-country-masks/` registry | `MapWorld` | mask-based country highlights; masks are data |
| `SC02` `TopText`, `SC04` `Headline`, `SC05` `EditorialTitle`/`CountryIdentity`, `SC03` `Heading` | `Headline`, `EditorialTitle`, `CountryTag` | five near-duplicate title components merge into three |
| `SC05`/`SC06`/`SC07` opening still fade | `ContinuityBridge` | exact previous-scene final frame → new scene |
| `WWI/WWIYoutube30s.tsx` `AnimatedSceneImage` | `ImagePlate` | keyframed scale, pan and impact shake on a composite |
| `SC07WrongTurn.tsx` `wheelMatrix`, `speedAt` | `Vehicle` (wheel spin, speed profile) | **only the maths**: the wrong-turn staging itself is rejected |
| `SC02`/`SC03`/`SC04` `MainHandoff`/`MainRail` | `themes/wwi/MainLetterRail` | WWI-specific |

## 5. Reusable vs scene-specific inventory

| Reusable (extract) | Scene-specific (stays in `episode-01/`) |
|---|---|
| timing helpers (each scene file has its own `clamp`/`asset`) | SC02 alliance phase constants and map story |
| grounded actor, pose swap, labels, shadows | SC04 imperial table and Britain/France beats |
| camera group, map highlight engine | SC05 confrontation world |
| title components | SC06/SC07 Sarajevo motorcade staging, Princip beats |
| continuity bridge, image plate, wheel/speed maths | MAIN letter content |

## 6. Asset variant production workflow

```text
brief (identity, family R|M, costume, pose, props, period refs)
 → pick base: identity's approved pose + family board + canonical reference
 → generate variant (image-edit with reference images; never from text alone)
 → alpha cleanup, trim, ground line, file  <identity>_<pose>_<theme>_vN.png  (originals never overwritten)
 → Character Consistency QA board (§7) → fix or reject
 → user approval → registry entry (status approved, sha256, evidence report)
 → available to the scene data
```

Rules: a variant of an existing identity starts from that identity's approved artwork, not from a new prompt. Only the missing poses and costumes get produced; existing characters are not regenerated. If a pose cannot be faked with a transform, a new pose asset is produced (`docs/WWI_VIDEO_MASTER.md`: a PNG is not a rig).

## 7. Character Consistency QA protocol

1. **Board:** candidate | identity's approved pose | family reference from `head_construction_board`, all at the same head height. Plus a full-body row at the same height. Saved as `qa/variants/<id>_consistency.png`.
2. **Automated triage only:** a skin-tone detector over the head region (to catch H drift), head/body height ratio within the family range, alpha edge check, and a hash so the originals are never edited. Automated results can fail a variant, but they cannot pass one.
3. **Visual verdict** against the STYLE_BIBLE §6 checklist, item by item, with a written reason. A white head alone does not pass.
4. **Record:** `reports/variants/<id>.md` with the board, checklist, verdict and generation provenance (tool, prompt, inputs). Only PASS plus user approval changes the registry status to `approved`.

## 8. Proposed data-driven scene structure

```jsonc
// projects/<topic>/project.json
{
  "topic": "ancient-rome", "theme": "ancient-rome", "fps": 30, "size": [1920, 1080],
  "cast": [{ "role": "consul", "identity": "britain-officer", "costume": "roman-toga", "family": "M" }],
  "scenes": [{
    "id": "SC01", "brief": "briefs/SC01.md", "durationInFrames": 900,
    "background": "bg_roman_forum_v1",
    "beats": [
      { "from": 0, "to": 90, "actors": [{ "role": "consul", "pose": "idle", "enter": "left", "label": "ROME" }],
        "camera": { "push": 1.04 }, "headline": "THE REPUBLIC IN CRISIS" },
      { "from": 90, "to": 180, "actors": [{ "role": "consul", "pose": "point", "swapAt": 96 }] }
    ],
    "acceptance": ["consul pointing reads without headline", "boots visible", "label above head"]
  }]
}
```

The validator rejects unknown ids, assets whose status is not `approved`/`locked`, a family mismatch for a role, and beat overlaps. The renderer never picks or invents assets; it only reads what is mapped explicitly.

## 9. Implementation roadmap

| Phase | Work | Exit gate |
|---|---|---|
| P0 ✅ | Audit, registry, canonical copies, boards, STYLE_BIBLE; decisions 1A/2A/3A/4C applied | ✅ done |
| P1 | Protection: put `assets/`, `asset-library/` and the WWI sources under version control (all currently **untracked**); add a hash-check script against `asset-registry.json` | the check runs clean |
| P2 | Extract primitives into `production/`. **Parity test:** rebuild one LOCKED beat (for example SC04 Britain dockyard) as a separate composition and compare frames with the locked render, without touching SC04 | visually identical at the sampled frames |
| P3 | Schema, validator, `SceneFromData`, batch render using the `docs/WWI_RENDER_PERFORMANCE_CONFIG.md` flags, self-QA extractor (contact sheets, cut-boundary frames) | one WWI test scene renders from data |
| P4 | Pilot theme: 2–3 identities in a new costume through §6/§7, plus 2 backgrounds and props redrawn in canonical style | consistency boards PASS + user approval |
| P5 | First short pilot video from data → full self-QA | user review |

## 10. Missing assets, limitations, open decisions

**Decisions (user, 2026-11-26), now applied to the registry and the STYLE_BIBLE:**

| # | Decision |
|---|---|
| 1A | New identities are drawn in **R**. A new pose of an existing M identity stays in **M**. R and M are never mixed on one identity. |
| 2A | `russia_*` → identity `germany-officer-b`, alias `germany_officer_b_<pose>`. The files are **not renamed**, so the originals stay untouched. Never use them as Russia. Russia = `stoic_imperial_russian_officer_sprite.png` only; further Russia poses must be drawn new. |
| 3A | The 7 oversized-head files are `reference-only` (costume and pose reference). |
| 4C | SC02 is treated as **not LOCKED** until the user confirms otherwise. `docs/SCENE_STATUS.md` is left unchanged. |

Note: old reports `reports/SC02_v2_validation.md` and `reports/SC02_validation.md` list `russia_idle.png` as a "Russia preparation actor". No current scene source uses it.

**Missing assets:**

- Props in canonical style (all current props are flat vector).
- Poses for M identities: sitting, running, shocked/fear, writing, holding a document, back and ¾ views. For R identities, standalone full-body cutouts of Franz Ferdinand and Sophie that match the SC06 car versions (the existing standalone ones are B or realistic).
- Separate head or face layers: expressions are baked into full-body PNGs, so an expression change means a pose swap.
- Characters inside composites are baked in, so they cannot be animated on their own (already recorded in the SC05 reports).

**Technical limitations:**

- **This Claude Code environment has no image-generation or image-edit tool** (only PIL). Earlier variants (`sc05_v8`, `sc06_motorcade_cutout_v2`, `sc07_princip_*`) were made with built-in Imagegen in Codex. The P4 variant production therefore needs Codex Imagegen, another approved generator, or artwork supplied by the user. I can prepare briefs, reference boards and QA, but I cannot draw the variants.
- The SC07 wrong-turn source still references `sc07_motorcade_wrong_turn_v3`/`…driver_reaction_v4`, which the registry marks `rejected` (V4 rejected, V5 waiting on artwork).
- `assets/` (332 MB) and the WWI sources are untracked in git. A "LOCKED" asset is protected only by convention until P1.
- The `ponytail:ponytail` skill from `AGENTS.md` is not available in Claude Code.
- The family and drift classification comes from visual inspection at full and crop resolution. Items marked `unreviewed` have not been judged one by one.
