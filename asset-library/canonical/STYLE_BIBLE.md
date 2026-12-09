# STYLE BIBLE — WWI series character language

Status: **v1.1 (2026-11-26)**. The user's decisions 1A, 2A, 3A and 4C are applied (recorded in `asset-registry.json` → `decisions`).

This bible describes the existing artwork; it does not redesign it. The images are the benchmark. Where this text and the images disagree, the images win.

- Canonical style reference (named by the user): [`assets/scene_p3_06_schlieffen_map_action.png`](../../assets/scene_p3_06_schlieffen_map_action.png), with a read-only copy in [`composition-references/originals/`](composition-references/originals/scene_p3_06_schlieffen_map_action.png)
- Project style lock: [`docs/WWI_VIDEO_MASTER.md` → Visual style lock](../../docs/WWI_VIDEO_MASTER.md)
- Machine-readable classification of every asset: [`../asset-registry.json`](../asset-registry.json)

## 1. Reference boards

| Board | What it shows |
|---|---|
| [head_construction_board.png](character-references/head_construction_board.png) | Heads from the canonical composite, compared with the approved cutouts |
| [full_body_proportions_board.png](character-references/full_body_proportions_board.png) | Head-to-body ratios of approved cutouts |
| [expression_board.png](expression-references/expression_board.png) | Expression range of the composite compared with the cutout pose packs |
| [composition_board.png](composition-references/composition_board.png) | The canonical reference and the composites used in LOCKED scenes |
| [forbidden_drift_board.png](drift-examples/forbidden_drift_board.png) | Realistic faces, chibi/countryball, flat props, oversized heads (reference only) |

Read-only originals of every asset in a LOCKED scene are in `*/originals/`. Their SHA-256 hashes match the runtime files under `assets/`.

## 2. Style families found in the repository

The pixel audit found two approved families of white-head characters. Both appear in LOCKED scenes.

| Family | Where | Head | Face | Status |
|---|---|---|---|---|
| **R — illustrated** | all 51 `scene_p*` composites (including the canonical reference); `sc05_*`, `sc06_*`; Princip assets; `archduke_in_formal_uniform`, both civilian women | ivory/off-white; **visible hair, ears, jaw and chin**; slightly egg-shaped | round eyes with black pupils, heavy brows, strong moustache, mouth that changes shape; sweat drops, hand on chin | Canonical. LOCKED in SC05/SC06 |
| **M — meme cutout** | pose packs for France, Austria-Hungary and Britain; Tommy soldiers | pure white, rounded, **no ears**, hair only at the temples | narrowed, half-lidded "meme" eyes, moustache; expression range is limited | Approved. LOCKED in SC01/SC04 |
| **M-large** | `germany_*` pack, 1122×1402 batch | M face on a much larger round head (about 1:2.7 of height) | as M | Approved: `germany_idle`/`germany_point` are LOCKED in SC01. **Do not enlarge heads beyond this** |

**Decision 1A (user, 2026-11-26) — the family rule:**

- Every **new identity** is drawn in **R**, matching the canonical reference.
- A **new pose of an existing M identity** (for example the French officer) stays in **M**, so that character keeps the same face.
- **Never mix R and M on one identity.**

## 3. Locked traits (every family)

1. **Head:** white or off-white, never skin-toned. Large relative to the body, but with a jaw and a neck. Never a sphere without a neck.
2. **Outline:** thick black ink contour around the silhouette, about 2× the weight of the interior lines. Interior detail uses thinner lines.
3. **Shading:** restrained cel shading on costume, two or three tones per material. No airbrush gradient on faces.
4. **Face:** simple anatomy. Eyebrows carry the emotion; a moustache is the default for adult male officers. No realistic nose or lip modelling.
5. **Costume:** period-accurate, detailed and dimensional: buttons, braid, belts, medals. National identity comes from the uniform, hat and insignia, **never from painting the face with a flag**.
6. **Hands:** white gloves or white cartoon hands with ink outlines.
7. **Ground contact:** full boots visible, with a contact shadow when composited (see `docs/WWI_VIDEO_MASTER.md` → Character grounding).
8. **Environment:** painterly period backgrounds with depth and warm/cool lighting (`bg_*`). Characters touch props and the map (the canonical reference shows hands on the table, pointing at the map, holding hats).

## 4. Forbidden drift (automatic fail)

| Drift | Example files (do not use on screen) |
|---|---|
| Realistic or skin-toned faces | `kaiser_wilhelm_ii_strides_away_with_suitcase`, `ottoman_military_officer_character_illustration`, `prussian_imperial_officer_portrait`, `cartoon_marksman_in_period_attire`, `brooding_revolutionary_with_bread`, `secretive_revolutionary_with_folded_letter`, `wwi_era_youth_aiming_pistol`, `wwi_italian_bersaglieri_officer`, `edwardian_duchess_in_a_carriage_seat` |
| Chibi / countryball / sphere head | `angry_british_officer_pointing_with_cane` (face painted with the flag), `chibi_french_wwi_officer_pointing`, `smug_british_gentleman_with_tea` |
| Flat vector props with no ink outline or shading | all 20 `prop_*.png` |
| Head larger than M-large: **reference only** (decision 3A) | `furious_french_wwi_officer_pointing`, `defiant_serbian_officer_with_flag_and_rifle`, `austro_hungarian_officer_proclaims_war`, `stern_imperial_officer_mobilize_poster`, `uncle_sam_wants_you_for_war`, `pointing_german_wwi_officer_cartoon`, `smug_prussian_officer_cartoon`. These may be used only as costume or pose reference. |

Files whose names mislead:

- `russia_*` (8 files) show a **German** officer: Pickelhaube, Prussian eagle and Iron Cross. Under decision 2A they are registered as identity `germany-officer-b`, referenced by the alias `germany_officer_b_<pose>`. The files are **not renamed**. **Never use them as Russia.** The only correct Russia asset is `stoic_imperial_russian_officer_sprite.png`; any further Russia poses must be drawn new, in M to match that identity.
- `serbian_wwi_officer_countryball.png` is actually M-family, not a countryball.

## 5. What changes between topics, and what never changes

| Never changes | Changes with the topic |
|---|---|
| Head colour and construction, outline weight, cel shading, eye and brow language, proportions, rendering quality, animation language | Costume, hats and hair, accessories, props, vehicles, backgrounds, maps, actions and poses, headlines and content |

Example: a Roman legionary keeps the R head, eyes and ink. Only the helmet, lorica, scutum and the Roman street change.

## 6. Variant acceptance checklist

A new variant passes only if **every** item holds on a side-by-side board against the identity's canonical reference (see the QA protocol in `docs/REUSABLE_PRODUCTION_SYSTEM_PLAN.md` §7):

- [ ] head shape and construction match the family (R or M)
- [ ] face construction matches: eyes, brows, nose, moustache and mouth
- [ ] outline weight and cel shading match at the same display height
- [ ] head-to-body ratio is within the family range
- [ ] the costume change does not bring in a different rendering style
- [ ] for a reused identity, it is recognisably the same person
- [ ] no H, C or F drift
- [ ] clean alpha, full boots, no stray background pixels

A white head alone does **not** pass.
