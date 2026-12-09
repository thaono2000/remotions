# WWI SCENE STATUS

This file tracks scene state. A scene marked `LOCKED` must not be modified by a later scene task. Reopen a locked scene only through an explicit correction request naming the scene and revision.

## Status values

- `NOT STARTED`: no implementation or approved render yet.
- `IN PROGRESS`: implementation is being built or reviewed.
- `CORRECTION PASS`: a requested refinement is active.
- `LOCKED`: validation passed and the scene is frozen for continuity.

## Current scene map

| Scene  | Subject                | Status        |  Revision | Duration | Composition / output                                          |
| ------ | ---------------------- | ------------- | --------: | -------: | ------------------------------------------------------------- |
| `SC01` | Europe Is Totally Fine | `LOCKED`      |      `v9` |    `35s` | `WWI_EP1_SC01` / `renders/SC01_final.mp4` |
| `SC02` | M — Militarism         | `IN REVIEW`   | `rebuild` |  `58.6s` | `WWI_EP1_SC02` / `renders/SC02_final.mp4` |
| `SC03` | A — Alliances          | `READY_FOR_USER_REVIEW` | `v1` | `36s` | `WWI_EP1_SC03` / `renders/SC03_final.mp4` |
| `SC04` | I — Imperialism        | `LOCKED`      |      `v4` |  `43.5s` | `WWI_EP1_SC04` / `renders/SC04_final.mp4`                     |
| `SC05` | N — Nationalism        | `LOCKED`     |      `v11` |    `26s` | `WWI_EP1_SC05` / `renders/SC05_final.mp4`                      |
| `SC06` | Sarajevo visit         | `LOCKED`      | `final-v3` | `30.33s` | `WWI_EP1_SC06` / `renders/SC06_final.mp4`                     |
| `SC07` | Sarajevo assassination | `LOCKED`      |      `v5` |    `33s` | `WWI_EP1_SC07` / `renders/SC07_final.mp4`                     |
| `SC08` | Breaking news          | `APPROVED`    |      `v1` |    `35s` | `WWI_EP1_SC08` / `renders/SC08_final.mp4`              |
| `SC09` | July Crisis — The Group Chat Explodes | `READY_FOR_USER_REVIEW` | `v1` | `37s` | `WWI_EP1_SC09` / `renders/SC09_final.mp4` |
| `SC10` | Austria Declares War — Russia Mobilizes | `READY_FOR_USER_REVIEW` | `v1` | `38s` | `WWI_EP1_SC10` / `renders/SC10_final.mp4` |
| `SC11` | Germany Declares War on Russia and France | `READY_FOR_USER_REVIEW` | `v1` | `36s` | `WWI_EP1_SC11` / `renders/SC11_final.mp4` |
| `SC12` | The Schlieffen Plan | `READY_FOR_USER_REVIEW` | `v1` | `37s` | `WWI_EP1_SC12` / `renders/SC12_final.mp4` |
| `SC13` | Belgium Is Invaded — Britain Puts Down the Tea | `READY_FOR_USER_REVIEW` | `v1` | `35s` | `WWI_EP1_SC13` / `renders/SC13_final.mp4` |
| `SC14` | The Whole Server Joins | `READY_FOR_USER_REVIEW` | `v1.1` | `40s` | `WWI_EP1_SC14` / `renders/SC14_final.mp4` |
| `SC15` | The Marne — The Quick War Fails | `READY_FOR_USER_REVIEW` | `v1` | `39s` | `WWI_EP1_SC15` / `renders/SC15_final.mp4` |
| `SC16` | A Trench Line Across the West | `READY_FOR_USER_REVIEW` | `v1` | `38s` | `WWI_EP1_SC16` / `renders/SC16_final.mp4` |
| `SC17` | Mud, Rats, and Misery | `READY_FOR_USER_REVIEW` | `v1` | `37s` | `WWI_EP1_SC17` / `renders/SC17_final.mp4` |
| `SC18` | Over the Top — Machine Guns Win | `READY_FOR_USER_REVIEW` | `v1` | `39s` | `WWI_EP1_SC18` / `renders/SC18_final.mp4` |
| `SC19` | Poison Gas | `READY_FOR_USER_REVIEW` | `v1` | `36s` | `WWI_EP1_SC19` / `renders/SC19_final.mp4` |
| `SC20` | The Mark I Tank | `READY_FOR_USER_REVIEW` | `v1` | `34s` | `WWI_EP1_SC20` / `renders/SC20_final.mp4` |
| `SC21` | From Waving to Dogfights | `READY_FOR_USER_REVIEW` | `v1` | `38s` | `WWI_EP1_SC21` / `renders/SC21_final.mp4` |
| `SC22` | Russia Goes AFK | `READY_FOR_USER_REVIEW` | `v1` | `34s` | `WWI_EP1_SC22` / `renders/SC22_final.mp4` |
| `SC23` | Germany's U-Boat Gamble | `READY_FOR_USER_REVIEW` | `v2` | `37.87s` | `WWI_EP1_SC23` / `renders/SC23_final.mp4` |
| `SC24` | The Zimmermann Telegram | `READY_FOR_USER_REVIEW` | `v2` | `37.40s` | `WWI_EP1_SC24` / `renders/SC24_final.mp4` |
| `SC25` | America Enters the War | `READY_FOR_USER_REVIEW` | `v1` | `36s` | `WWI_EP1_SC25` / `renders/SC25_final.mp4` |
| `SC26` | Game Over — Collapse and Armistice | `READY_FOR_USER_REVIEW` | `v1` | `39.13s` | `WWI_EP1_SC26` / `renders/SC26_final.mp4` |
| `SC27` | Versailles — Germany Gets the Bill | `READY_FOR_USER_REVIEW` | `v1` | `53.33s` | `WWI_EP1_SC27` / `renders/SC27_final.mp4` |
| `SC28` | The War to End All Wars? — Seed of Part 2 | `READY_FOR_USER_REVIEW` | `v1` | `35.00s` | `WWI_EP1_SC28` / `renders/SC28_final.mp4` |

## SC01 lock record

- Composition: `WWI_EP1_SC01`
- Revision: `v9`
- Resolution: `1920x1080`
- FPS: `30`
- Frames: `1050`
- Duration: `35.00s`
- Validation: `reports/SC01_v9_validation.md`
- Final render: `renders/SC01_europe_is_totally_fine_v9.mp4`
- Source: `packages/example/src/episode-01/scenes/SC01.tsx`
- Locked decisions: labels above heads, headline top-center, full boots visible, grounded lower frame, anchored map overlays, neutral spark transition.

## SC02 lock record

- Composition: `WWI_EP1_SC02`
- Revision: `v7`
- Resolution: `1920x1080`
- FPS: `30`
- Frames: `1260`
- Duration: `42.00s`
- Validation: `reports/SC02_v7_validation.md`
- Final render: `renders/SC02_militarism_v7.mp4`
- Source: `packages/example/src/episode-01/scenes/SC02.tsx`
- Asset policy: V7 uses only the runtime assets listed in `reports/SC02_v7_validation.md`; no asset is substituted.
- Locked decisions: MAIN definitions remain readable and hold before transition; one M resolves to Militarism with no ghost M. The 15–22s buildup stays on one Berlin environment with one grounded soldier, subtle atmosphere, and a restrained final camera push; no flat props remain. The naval beat retains the single Britain/Germany composite with restrained push and smoke drift. The map uses cool, low-opacity regional glows, three east-to-west Russian rail lines, and a coastal pulse near Britain anchored inside `MapWorld`, with no pictograms, network arcs, alliance links, or gold decoration. The handoff marks M complete without a checkmark and highlights A for a clean cut into SC03. SC01 remains untouched.

### SC02 V13 correction status

- Status: `IN REVIEW` (superseded by the rebuild below)
- Report: `reports/SC02_v13_map_root_cause.md`
- Root cause fixed: the old Austria–Hungary mask was mapped to the wrong territory.
- V13 uses one verified map/mask registry for Britain, France, Germany, Russia and Austria–Hungary after the 42.00s boundary.
- Preview: `renders/SC02_militarism_v13_preview_42_55.mp4`
- Full render: `renders/SC02_militarism_v13.mp4`
- QA: `qa/sc02-v13/`
- SC01 remains `LOCKED` and unchanged.

### SC02 rebuild status

- Status: `IN REVIEW`
- Report: `reports/SC02_rebuild_validation.md`
- Final render: `renders/SC02_militarism_rebuild.mp4`
- QA: `qa/sc02-rebuild-v2/` and `qa/sc02-camera/` (38s, 42s, 44s, 46s, 50s, 52s)
- All production map references use `bg_euro_map_1914_verified.png` and the
  canonical `sc02-country-masks/` registry.

## SC04 lock record

- Status: `LOCKED` — explicitly approved and locked by the user after final 1080p review.
- Subject: `I — Imperialism: The Scramble for Empires`
- Composition: `WWI_EP1_SC04`
- Revision: `v4` (fixed-duration pacing correction)
- Resolution: `1920x1080`
- FPS: `30`
- Frames: `1305`
- Duration: `43.50s`
- Asset mapping: `bg_euro_map_new.png` for Europe continuity; `scene_p1_05_imperialism_colonies.png` for the global/colonial table and France/Germany beats; `bg_london_dockyard.png` plus `british_wwi_officer_meme_character.png` for Britain; `french_talk.png` for France.
- Locked timing: France map bridge starts at 11.5s; Germany pull-back runs 23.2–28s; global hero remains at 30s; Europe returns at 34s; N/MAIN handoff remains at 38s.
- Audio: intentionally absent (`--muted`), per the user's prior instruction.
- Validation: `reports/SC04_validation.md`
- Final render: `renders/SC04_final.mp4`
- QA contact sheet: `qa/SC04_final_v4_1080p/full_contact.png`
- Source: `packages/example/src/episode-01/scenes/SC04.tsx`
- Locked decisions: v4 pacing and 43.5s duration; approved visual concepts, assets, wording, France beat, hero payoff, and N handoff remain frozen. At the time SC04 was locked, SC05 work had not started.

## SC05 lock record

- Status: `LOCKED` — explicitly approved by the user for SC06 continuity.
- Subject: `N — Nationalism: The Balkans Powder Keg`
- Composition: `WWI_EP1_SC05`
- Revision: `v11` (powder keg centered between the two foreground leads)
- Resolution: `1920x1080`
- FPS: `30`
- Frames: `780`
- Duration: `26.00s`
- Audio: intentionally absent; visual-only final.
- Validation: `reports/SC05_v11_validation.md`
- Final render: `renders/SC05_final.mp4`
- SHA-256: `6900433cccb4b9fca8b42d3562b5138b0e3094a320ac8d35f43b7b6bda359f1b`
- QA contact sheets: `qa/SC05_v8_preflight_contact.png`, `qa/SC05_v8_beat_motion_contact.png`, and `qa/SC05_v8_actual_checkpoints.png`.
- Continuity, asset, narrative, and composition records: `reports/SC05_continuity_lock.md`, `reports/SC05_asset_audit.md`, `reports/SC05_asset_pick.md`, `reports/SC05_narrative_lock.md`, and `reports/SC05_composition_blueprint.md`.
- Current confrontation asset review: `reports/SC05_v8_style_check.md`. V8 uses the user-approved corrected V3 composite with its dense white-head human crowd, original-style leads, flags and Balkan town; it retains the unlit barrel payoff, text, duration and Sarajevo handoff.
- Earlier previews are superseded by V11. The final Sarajevo frame is the continuity source for SC06. SC01–SC04 remain unchanged.

## SC06 preview record

- Status: `LOCKED` by the user's explicit instruction on 2026-10-24. V2 was rejected and superseded by accepted V3.
- Subject: Sarajevo, 28 June 1914 — Franz Ferdinand and Sophie arrive, then travel through the city before the attack.
- Composition: `WWI_EP1_SC06`; 1920×1080 source, 30 FPS, 910 frames / 30.33s.
- Current review render: `renders/SC06_final_1080p.mp4` at 1920×1080, visual-only, no audio. The 540p preview remains at `renders/SC06_preview_v3_540p.mp4`. V1/V2 remain archived and are not approved.
- Validation: `reports/SC06_v3_validation.md`; continuity, asset and beat plans are in `reports/SC06_*`.
- SC05's exact locked final frame is the opening source. SC01–SC05 were not changed for this preview.

## SC07 lock record

- Status: `LOCKED` by the user's explicit instruction on 2026-11-26, after the user reviewed the full 540p preview at normal speed and approved the 1080p render.
- Subject: Sarajevo assassination, 28 June 1914 — wrong turn into Franz-Joseph-Straße, Princip's shots at Schiller's delicatessen corner, aftermath, July Crisis handoff.
- Composition: `WWI_EP1_SC07`
- Revision: `v5` (wrong-turn beat rebuilt on the new Franz-Joseph-Straße plate; Princip beat moved onto the same plate)
- Resolution: `1920x1080`
- FPS: `30`
- Frames: `990`
- Duration: `33.00s`
- Audio: intentionally absent; visual-only final.
- Final render: `renders/SC07_final.mp4` (H.264 High, CRF 18, preset fast)
- SHA-256: `403ca81f59be8aa81f4fa5f57903cd27d390f4ed6c20d7016dba6c00b81263cb`
- Validation: `renders/SC07_wrong_turn_v5_QA.md` (beat previews, full 540p preview, MV-01…MV-18, final technical validation); artwork gate: `renders/SC07_turn_v5_artwork_report.md`.
- Previews: `renders/SC07_wrong_turn_test_v5_540p.mp4`, `renders/SC07_princip_beat_v5_540p.mp4`, `renders/SC07_preview_v5_540p.mp4`. Still gate: `renders/preflight/SC07/`.
- QA evidence: `qa/SC07/v5_rebuild/`, `qa/SC07/v5_full/`, `qa/SC07/v5_final/`.
- Source: `packages/example/src/episode-01/scenes/SC07.tsx` and `packages/example/src/episode-01/scenes/SC07WrongTurn.tsx`.
- New assets:
  - `assets/sc07_bg_wrong_turn_franzjoseph_v5.png` (user-generated original)
  - `assets/sc07_bg_wrong_turn_franzjoseph_v5_graded.png` (used in render)
  - `assets/sc07_fg_franzjoseph_v5_occluders.png`
- Frame ranges:
  - f0–209: SC06 opening and street approach (unchanged).
  - f210–419: wrong turn. The car emerges from behind the corner at about f219, the profile→front-¾ pose change is at f276/277, the car stops at f344, the same-axis punch-in starts at f384, and the driver reacts at f396.
  - f420–779: Princip beat on the same plate. The car is held at the stop position; `driver_reaction_v2` is frame-corrected ×1.04 / −36 px.
  - f720–989: map and July Crisis ending (unchanged).
- Locked decisions:
  - Right turn off Appel Quay into Franz-Joseph-Straße toward the camera.
  - Approved SC06 car and occupants only; same scale for profile and front-¾.
  - Car stops at the corner short of the right kerb.
  - Princip fires from the delicatessen sidewalk.
  - Wheel, braking and stop logic as validated.
- Continuity source for the next scene: the final frame of `renders/SC07_final.mp4` (saved as `qa/SC07/v5_final/SC07_final_last_frame.png`, the "NEXT: THE JULY CRISIS" card over the Europe map).
- Known non-blocking items:
  - The turn uses a single 45° pose change because no 25° in-between car view exists.
  - The map frames (f744+) show dark side bands that pre-date V5.
- Superseded: V1–V4 previews and the V4 attempt archived in `qa/SC07/v4_failed_attempt_2026-11-16/` and `qa/SC07/v4_rebuild/`.
- SC01–SC06 were not modified for SC07.

## Episode ↔ playbook numbering (user instruction, 2026-11-26)

SC07 (LOCKED v5) already contains playbook SC07–SC09 (failed bomb, wrong turn, Princip's shots). Episode numbering stays **sequential**: from SC08 on, **episode SCn = playbook V4 SC(n+2)**. When the user says `render SC09`, build the playbook's SC11 spec under episode id `SC09` (`WWI_EP1_SC09`, `reports/SC09_*`, `renders/SC09_*`).

| Episode | Playbook V4 | Title |
|---|---|---|
| SC08 | SC10 | Breaking News — Europe Is Shocked |
| SC09 | SC11 | July Crisis — The Group Chat Explodes |
| SC10 | SC12 | Austria Declares War — Russia Mobilizes |
| SC11 | SC13 | Germany Declares War on Russia and France |
| SC12 | SC14 | The Schlieffen Plan |
| SC13 | SC15 | Belgium Is Invaded — Britain Puts Down the Tea |
| SC14 | SC16 | The Whole Server Joins |
| SC15 | SC17 | The Marne — The Quick War Fails |
| SC16 | SC18 | A Trench Line Across the West |
| SC17 | SC19 | Mud, Rats, and Misery |
| SC18 | SC20 | Over the Top — Machine Guns Win |
| SC19 | SC21 | Poison Gas |
| SC20 | SC22 | The Mark I Tank |
| SC21 | SC23 | From Waving to Dogfights |
| SC22 | SC24 | Russia Goes AFK |
| SC23 | SC25 | Germany's U-Boat Gamble |
| SC24 | SC26 | The Zimmermann Telegram |
| SC25 | SC27 | America Enters the War |
| SC26 | SC28 | Game Over — Collapse and Armistice |
| SC27 | SC29 | Versailles — Germany Gets the Bill |
| SC28 | SC30 | The War to End All Wars? — Seed of Part 2 |

Episode rule (user, 2026-11-26): every scene ≥ 30 s; episode target 15–20 min; one playbook scene = one composition; muted until the user asks for audio.

## SC08 review record

- Status: `APPROVED` by the user on 2026-11-26 ("đã ổn"). Not marked LOCKED: the user has not explicitly asked to lock it. Treat it as frozen continuity for SC09.
- Content: playbook SC10 "Breaking News — Europe Is Shocked". First built as `SC10` and renamed to `SC08`; the rendered content is unchanged.
- Composition `WWI_EP1_SC08`; 1920×1080, 30 fps, 1050 frames / 35.00 s; visual-only (muted).
- Final: `renders/SC08_final.mp4`. Validation: `reports/SC08_validation.md`. Continuity source: the SC07 final frame.

## SC09 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC11 "July Crisis — The Group Chat Explodes". SC08's typing room collapses into a `JULY CRISIS` group chat; Austria-Hungary (rig) tags Serbia with the Sarajevo newspaper, sends the ultimatum (48 hours; three demands as icons + short phrases; 23 July 1914); Serbia replies on 25 July: ✓ ✓ ✗; the other powers pile in and Austria-Hungary is "typing" a sealed telegram (cue only; the declaration is SC10).
- Composition `WWI_EP1_SC09`; 1920×1080, 30 fps, 1110 frames / 37.00 s; visual-only (muted). SHA-256 `9a4b2151317e3e959820c0cbeb3ab32074ef8f765212b9bc5ab28d41d333a899`.
- Final: `renders/SC09_final.mp4`. Validation: `reports/SC09_validation.md`. Continuity source: SC08's last frame (`qa/SC09/continuity/SC08_final_last_frame.png`). QA: `qa/SC09/`.
- Assets: rig `austria-hungary-officer`, `serbian_wwi_officer_countryball.png` (mirrored), `bg_austria_palace.png`, `sc05_v7_balkan_bridge_clean.png`, avatars cropped from `scene_p3_01_group_chat_blowup.png`; `scene_p2_10_europe_shocked.png` only as the inherited opening and the group avatar (registry marks it rejected; flagged in the validation report).
- Continuity source for SC10: the final frame of `renders/SC09_final.mp4` (exploding chat, ✓ ✓ ✗ card, A-H pointing, sealed-telegram bubble).

## SC10 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC12 "Austria Declares War — Russia Mobilizes". SC09's sealed telegram is sent: a crossed-sabres message dated `28 JULY 1914` lands in the `JULY CRISIS` chat; its attachment grows into `scene_p3_02` (the paper handed to Serbia is stamped with crossed sabres); a push into the table map dissolves to the canonical Europe map: Austria-Hungary red with a pulsing exact border, Serbia pin + frontier marker, pull-back, Russia (sprite) walks on, Russia fills east→west with rail lines to the western frontier (`RUSSIA MOBILIZES`), rings widen from Serbia, a German officer walks in at the left edge and watches (handoff; no German declaration).
- Composition `WWI_EP1_SC10`; 1920×1080, 30 fps, 1140 frames / 38.00 s; visual-only (muted). SHA-256 `b21d20fe4a9f56f43a08628a09318fbeb86a82055629f6a447e6c63527bb2126`.
- Final: `renders/SC10_final.mp4`. Validation: `reports/SC10_validation.md`. Continuity source: SC09's last frame (`qa/SC10/continuity/SC09_final_last_frame.png`). QA: `qa/SC10/`.
- Map: `bg_euro_map_1914_verified.png` + `sc02-country-masks/` (austria-hungary, russia, germany), SC02 transform; Serbia has no mask → pin at a pixel-verified point only.
- Assets: `scene_p3_02_austria_tags_serbia.png` (key scene; its Austrian is a different identity from the A-H rig, flagged), `stoic_imperial_russian_officer_sprite.png` (mirrored), rig `germany-officer` (`step_01`/`step_02`/`idle`, `stern`); chat assets inherited from SC09 for frames 0–215.
- Continuity source for SC11: the final frame of `renders/SC10_final.mp4` (Europe map, Germany at the left edge watching, Russia mobilised on the right).

## SC11 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC13 "Germany Declares War on Russia and France". SC10's last frame pushes toward the Germany–Russia frontier and flashes into the war room `scene_p3_04` (same staging: Germany left pointing, Russia right with crossed arms; tags carried over); shot / reverse shot; `1 AUG — WAR WITH RUSSIA`; wipe to a Paris | Berlin split: Germany (rig) shouts east, France (rig) walks in and crosses his arms, Germany turns west and presents his demand, then shakes his fist while France points back; `3 AUG — WAR WITH FRANCE`; wipe to `scene_p3_05` (declaration at the podium) and a push onto its wall map (Germany against every side). No Schlieffen route, no Belgium, no Britain, no Ottoman figure.
- Composition `WWI_EP1_SC11`; 1920×1080, 30 fps, 1080 frames / 36.00 s; visual-only (muted). SHA-256 `5c7b047867ebb9cb0a582a8e5558faf2073c89f175fbf800eef45cbe979fc4a9`.
- Final: `renders/SC11_final.mp4`. Validation: `reports/SC11_validation.md`. Continuity source: SC10's last frame (`qa/SC11/continuity/SC10_final_last_frame.png`). QA: `qa/SC11/`.
- Assets: `scene_p3_04_germany_threatens_russia.png` (hero), `scene_p3_05_germany_declares_war.png` (windows inside source x 190–1500 only: Ottoman and Britain excluded), `bg_paris_1914.png` + `bg_berlin_1914.png` (split), rigs `germany-officer` (`angry`/`present`; `shouting`/`talking`/`stern`) and `france-officer` (`step_01`/`step_02`/`arms_crossed`/`point`; `stern`). No map in SC11.
- Continuity source for SC12: the final frame of `renders/SC11_final.mp4` (pushed in on the `p3_05` wall map, Germany in the centre with arrows to every side; German helmet, face and paper at lower left).

## SC12 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC14 "The Schlieffen Plan". SC11's last frame keeps pushing into the wall map's dark Germany and dissolves into the grey Germany of `scene_p3_06` (match on Germany); pull-back to the German presenter pointing at the route, with the book spines; `SCHLIEFFEN PLAN`; push into the painted Belgium and dissolve to the canonical map: Germany lit, Belgium (exact mask, gold) + `BELGIUM` identified before a dashed route runs Germany → Belgium → Paris (never through the Netherlands); France lit + `FRANCE FIRST.`; pan to both fronts, Russia lit, dashed east arrow + `THEN RUSSIA.`; back to Belgium, which glows; a solid arrow pushes across the German–Belgian border; warm flash (0.85 on the last frame). No Britain reaction, no fighting in Belgium, no neutrality text.
- Composition `WWI_EP1_SC12`; 1920×1080, 30 fps, 1110 frames / 37.00 s; visual-only (muted). SHA-256 `0af6408b8e37024eeebf93585909a1261fb368c514490dd17907bc38a1d5407e`.
- Final: `renders/SC12_final.mp4`. Validation: `reports/SC12_validation.md`. Continuity source: SC11's last frame (`qa/SC12/continuity/SC11_final_last_frame.png`). QA: `qa/SC12/`.
- Map: `bg_euro_map_new.png` + `sc03-country-masks/` (germany, france, russia, belgium), one MapCamera/MapWorld; route and city points verified on gridded crops (`qa/SC12/prep/west_grid.png`, `east_grid.png`). SC10's `bg_euro_map_1914_verified` pair is not used here.
- Assets: `scene_p3_06_schlieffen_map_action.png` (windows x ≥ 455 only: British, French and Belgian onlookers out of frame; file unaltered). No standalone actors, no `prop_*`.
- Continuity source for SC13: the final frame of `renders/SC12_final.mp4` (canonical map at the Belgium close-up, solid red arrow head just inside Belgium, Germany/France lit, Belgium gold, warm flash at 0.85).

## SC13 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC15 "Belgium Is Invaded — Britain Puts Down the Tea". SC12's last frame is pushed into the arrow head while its flash completes to white and clears onto `scene_p3_07` (German column marching into a Belgian town; civilian with sash, `BELGIQUE` sign) + `BELGIUM: NEUTRAL`; whip west to `bg_london_dockyard`: Britain (rig `tea`) sips calmly; smash cut to `scene_p3_08` (top hat matched to the rig's hat): the tea spit, pull-back to `GERMANY INVADES BELGIUM!` and the War Office telegram; back on the dock: startled → point → rally; `4 AUG — BRITAIN ENTERS THE WAR` + `Germany refused Britain's ultimatum over Belgium.` while Britain declares; pull-out over the warship to a clean rally frame. No posters, no other belligerents.
- Composition `WWI_EP1_SC13`; 1920×1080, 30 fps, 1050 frames / 35.00 s; visual-only (muted). SHA-256 `080c3a719907ecc1e46d73a6cce09fee46587a0b472cb9c0a9a84adecd528201`.
- Final: `renders/SC13_final.mp4`. Validation: `reports/SC13_validation.md`. Continuity source: SC12's last frame (`qa/SC13/continuity/SC12_final_last_frame.png`). QA: `qa/SC13/`.
- Assets: `scene_p3_07_belgium_invaded.png`, `scene_p3_08_britain_spits_tea.png`, `bg_london_dockyard.png`, rig `britain-officer` (tea, startled, point, rally, explain; expressions startled, stern, talking). No `prop_*`, no canonical map.
- Continuity source for SC14: the final frame of `renders/SC13_final.mp4` (full London dockyard at scale 1.0, Britain rallying with raised fist at the left third, warship behind, no text).

## SC14 review record

- Status: `READY_FOR_USER_REVIEW` (v1.1: ending corrected after orchestrator review; the v1 procedural smoke was removed). Not LOCKED.
- Content: playbook SC16 "The Whole Server Joins". SC13's last frame (Britain rallying on the dock) stays on screen while recruitment and mobilisation posters slap in around him (British `YOUR COUNTRY NEEDS YOU!` first, then German, French, Russian posters and notices; individual crops of `scene_p3_09`, never the Italian sheets); whip east to the `scene_p3_09` street (newsboy `WAR! EUROPE MOBILIZES`, German troops) + `EUROPE GOES TO WAR`; wipe to the canonical map: France, Russia, Britain, Belgium in the Entente colour, `SERBIA` label only; Germany and Austria-Hungary in the Central colour; `TWO CAMPS. ONE CONTINENT.`; eight mobilisation arrows that stop inside their own frontiers; push to Germany and dissolve into the painted map of `scene_p3_10`; pull-out to the wide (Britain, France, Belgium | Germany), short hold; dissolve back to the two-camp canonical map and a slow push to the France–Belgium–Germany border, held ~2 s with no text. Italy and the Ottoman Empire untinted; no trenches, no Marne.
- Composition `WWI_EP1_SC14`; 1920×1080, 30 fps, 1200 frames / 40.00 s; visual-only (muted). SHA-256 `14042625d4098f836020813ff3c76bbb9954bbce2579b7e7904d1a09d3c0cdd6`.
- Final: `renders/SC14_final.mp4`. Validation: `reports/SC14_validation.md`. Continuity source: SC13's last frame (`qa/SC14/continuity/SC13_final_last_frame.png`). QA: `qa/SC14/`.
- Assets: `scene_p3_09_war_posters_everywhere.png` (7 poster crops + street window), `bg_euro_map_new.png` + `sc03-country-masks/{france,russia,britain,belgium,germany,austria-hungary}.png`, `scene_p3_10_world_war_begins.png` (windows with x ≤ 1230, y ≤ 619). No procedural smoke. No `prop_*`, no standalone actors.
- Continuity source for SC15: the final frame of `renders/SC14_final.mp4` (canonical map at the western border, camera map-local (572, 490) × 2.9: France and Belgium blue, Germany and Austria-Hungary warm, neutrals dimmed; no labels, arrows or text).

## SC15 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC17 “The Marne — The Quick War Fails”. SC14’s exact final frame is inherited at frame 0; the camera pushes toward the western front as Germany advances, France counter-attacks, artillery halts the advance, the front freezes, and the Marne sign lands on `STALEMATE` and the dashed front line.
- Composition `WWI_EP1_SC15`; 1920×1080, 30 fps, 1170 frames / 39.00 s; visual-only, intentionally muted.
- Final: `renders/SC15_final.mp4`. SHA-256 `2f21aaf3f821e5df261e9eec6a917716fb729ffc3a07ce98cfccf3b4778f3e60`.
- Validation: `reports/SC15_validation.md`; continuity: `reports/SC15_continuity_lock.md`; actual final keyframes: `qa/SC15/final_keyframes.png`.
- SC15 awaits user review. The user subsequently authorized independent scene renders followed by a later assembly pass; SC16 inherits SC15's exact final image at frame 0. The SC16→SC17 join is deferred until SC17 exists.

## SC16 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC18 “A Trench Line Across the West”. The actual SC15 final frame dissolves into the canonical map; the Aisne front grows north to the North Sea and south-east to Switzerland, then splits into two trench lines before the camera enters a mature trench system.
- Composition `WWI_EP1_SC16`; 1920×1080, 30 fps, 1,140 frames / 38.00 s; visual-only, intentionally muted.
- Final: `renders/SC16_final.mp4`. SHA-256 `835c1ac37b6892616b0d82185b9eb9b22d9477fb8f097ff20ca62f8d66e8c4ad`.
- Validation: `reports/SC16_validation.md`; continuity: `reports/SC16_continuity_lock.md`; final keyframes from the actual MP4: `qa/SC16/final_keyframes.png`.
- Historical caveat: trench plate and Brodie-helmet Tommy represent the mature trench system of 1915–16 after the 1914 map beat. The SC16→SC17 join was verified against SC17's actual render; see `reports/SC17_validation.md`.

## SC17 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC19 “Mud, Rats, and Misery”. The scene carries SC16's trench exit into mud, rats and exhaustion, then signals the crouched Tommy and cranes up the ladder into a final flash.
- Composition `WWI_EP1_SC17`; 1920×1080, 30 fps, 1,110 frames / 37.00 s; visual-only, intentionally muted. SHA-256 `1f6e9b14f37694dd4cd67317edea1bbb1c6ecf5d4484be6c95d797c5fac34203`.
- Final: `renders/SC17_final.mp4`. Validation: `reports/SC17_validation.md`; actual final keyframes: `qa/SC17/final_keyframes.png`.
- Continuity: SC16→SC17 passed against the actual SC16 final frame. SC17→SC18 is deferred until SC18's independent render is available.
- Historical caveat: Brodie helmets and the mature trench suggest 1915–16; no date is printed. A white pulse and camera jolt stand in for unavailable whistle/officer artwork.

## SC18 review record

- Status: `READY_FOR_USER_REVIEW` (corrected muzzle-flash cadence). Not LOCKED.
- Content: playbook SC20 “Over the Top — Machine Guns Win”. Charge, machine-gun reveal, attrition montage, Verdun, then the muted gas-tease handoff.
- Composition `WWI_EP1_SC18`; 1920×1080, 30 fps, 1,170 frames / 39.00 s; visual-only, intentionally muted. SHA-256 `1121f8a33da62ba1bbab447c3baf456f71df82239bdd63dd8be035f5c657cc3f`.
- Final: `renders/SC18_final.mp4`. Validation: `reports/SC18_validation.md`; full-scene and pulse cadence contacts: `qa/SC18/final_1080_contact.png`, `qa/SC18/final_muzzle_300-420_10fps.png`, `qa/SC18/final_muzzle_450-499_10fps.png`.
- Correction: the MG close-up's off-phase image brightness is reduced to make the existing 5 Hz muzzle pulse visible. The 1080p MP4 was sampled at 0.1-second cadence; the flash-region mean luma alternated about 193.6 / 135.7.
- Continuity: the opening holds SC17's actual final frame for six frames, as recorded in `reports/SC18_continuity_lock.md`. The SC18→SC19 assembly join remains deferred.

## SC19 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC21 “Poison Gas”. The battlefield establishes first; a masked soldier and the “POISON GAS” / “A NEW KIND OF WAR” messages carry the new threat, then the pullback reveals the distant tank cue for SC20.
- Composition `WWI_EP1_SC19`; 1920×1080, 30 fps, 1,080 frames / 36.00 s; visual-only, intentionally muted. SHA-256 `eb3067bde607e1df481e9f368d380e79ffd2a7f93f3eb4cad6409ce7bb1cdd48`.
- Final: `renders/SC19_final.mp4`. Validation: `reports/SC19_validation.md`; actual final keyframes: `qa/SC19/final_keyframes.png`.
- Continuity: SC18 was unavailable during the independent render, so the incoming join remains deferred. SC19→SC20 passed: SC20's frame 0 is pixel-identical to the actual SC19 final frame.
- Visual caveat: the battlefield plate shows smoke but no distinct advancing gas bank; the gas-mask soldier and copy communicate the new weapon. No particles or replacement art were added.

## SC20 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC22 “The Mark I Tank”. The isolated tank advances through the battlefield, stalls at an obstacle, then a small aircraft silhouette prepares the SC21 handoff.
- Composition `WWI_EP1_SC20`; 1920×1080, 30 fps, 1,020 frames / 34.00 s; visual-only, intentionally muted. SHA-256 `7b134960b222325158c7f48dfcf1f474947f7b9f8358c675f2259a14301dda4d`.
- Final: `renders/SC20_final.mp4`. Validation: `reports/SC20_validation.md`; actual final keyframes and last frame: `qa/SC20/final_keyframes.png`, `qa/SC20/final_last_frame.png`.
- Continuity: SC19→SC20 passed against the actual SC19 final frame. Beat 1 was corrected to remove a ghosted soldier before full preview and final render.

## SC21 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC23 “From Waving to Dogfights”. RFC reconnaissance aircraft establish early flight; German aircraft enter only with the later weapons escalation; the scene closes on the 1917 map context.
- Composition `WWI_EP1_SC21`; 1920×1080, 30 fps, 1,140 frames / 38.00 s; visual-only, intentionally muted. SHA-256 `19d531bdfd5700f66699e369850c6250a9d6ae8896b454cd513caa7a69630820`.
- Final: `renders/SC21_final.mp4`. Validation: `reports/SC21_validation.md`; actual final contact sheet: `qa/SC21/final_1080p_contact.png`.
- Continuity: SC20→SC21 passed with an exact frame-0 match and continued rightward flight direction. The inherited aircraft is only a silhouette, so its exact model cannot be confirmed. SC21→SC22 remains deferred to assembly.
- Historical caveat: the generated German aircraft is identified generically because its precise Albatros subtype cannot be confirmed; it enters only in the later-war beat.

## SC22 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC24 “Russia Goes AFK”. The scene separates the 1917 Bolshevik Revolution from the later Brest-Litovsk peace (3 March 1918), then shows Russia leaving the war and Germany turning west.
- Composition `WWI_EP1_SC22`; 1920×1080, 30 fps, 1,020 frames / 34.00 s; visual-only, intentionally muted. SHA-256 `1e8821bcb255308583015e53cf2b2d0be60b8f0406be6f53ee1faf1716dbe771`.
- Final: `renders/SC22_final.mp4`. Validation: `reports/SC22_validation.md`; actual final keyframes: `qa/SC22/final_keyframes.png`.
- Continuity: SC21 and SC23 were unavailable for join review during the independent render; both joins are deferred to assembly. Text-free map-only treaty and exit beats depend on their title cards for precise historical meaning.

## SC23 review record

- Status: `READY_FOR_USER_REVIEW` (v2). Not LOCKED.
- Content: playbook SC25 “Germany's U-Boat Gamble”. The corrected attack beat moves from U-boat lookout to torpedo/wake and merchant-ship impact, then cuts to the open-ocean submarine image under the existing U.S. consequence headline.
- Composition `WWI_EP1_SC23`; 1920×1080, 30 fps, 1,136 frames / 37.87 s; visual-only, intentionally muted. SHA-256 `1e9452018c55bfa8edf65bbd83cdc3ce677aadd235a50e01f6ca7753f99cbc30`.
- Final: `renders/SC23_final.mp4`. Validation: `reports/SC23_validation.md`; actual final contact: `qa/SC23/final_correction_contact.png`.
- Correction scope: frames 535–750 only; all earlier beats and scene duration are unchanged. SC22→SC23 continuity remains valid. SC23→SC24 exact assembly join remains deferred.

## SC24 review record

- Status: `READY_FOR_USER_REVIEW` (v2). Not LOCKED.
- Content: playbook SC26 “The Zimmermann Telegram”. Germany's conditional offer to Mexico is explained, then British interception/decode, delivery to Washington, public reaction, and the neutrality takeaway.
- Composition `WWI_EP1_SC24`; 1920×1080, 30 fps, 1,122 frames / 37.40 s; visual-only, intentionally muted. SHA-256 `c3568e98f8714c5d1445b07dce1f860e88dbabe544203cbf7928022acc677a5f`.
- Final: `renders/SC24_final.mp4`. Validation: `reports/SC24_validation.md`; actual final keyframes: `qa/SC24/final_1080p_keyframes.png`.
- Opening correction: removed the inherited SC23 final-frame banner after confirming its `TELEGRAM` lettering was cropped at the top edge. SC24 begins on its own clean telegram board. Later beat boundaries, substantive content, and total duration remain unchanged.
- SC23 actual ending was inspected; exact SC23→SC24 and SC24→SC25 assembly joins remain deferred. SC23 and neighboring scenes were not modified.

## SC25 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook SC27 “America Enters the War”. Uncle Sam enters at an empty American harbor, Congress declares war on Germany on 6 April 1917, then an integrated troop-arrival illustration carries the manpower and supply story into `THE BALANCE BEGINS TO SHIFT`.
- Composition `WWI_EP1_SC25`; 1920×1080, 30 fps, 1,080 frames / 36.00 s; visual-only, intentionally muted. SHA-256 `b9fdeb0d8903fc0621af3bbeedb1204d02988d7a3c50586f3a3df8dd91296889`.
- Final: `renders/SC25_final.mp4`. Validation: `reports/SC25_validation.md`; actual final keyframes: `qa/SC25/final_keyframes.png`.
- Continuity: SC24→SC25 assembly review remains deferred. SC25→SC26 was inspected using the actual SC25 ending and SC26 opening; the clean cut is an intentional time jump from 1917 harbor arrival to 1918 collapse.
- Camera correction: the arrival image, text, narrative and duration were preserved; only the existing camera keyframes were increased to make the troop-to-supply progression legible.

## SC26 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook V4 SC28 “Game Over — Collapse and Armistice”. Germany’s military collapse and home-front unrest lead to Wilhelm II’s exit, the armistice signed on 11 November 1918, and a subdued quiet ending.
- Composition `WWI_EP1_SC26`; 1920×1080, 30 fps, 1,174 frames / 39.13 s; visual-only, intentionally muted. SHA-256 `a298d9fe3e04d47b682bf08fa75613b931637fbf717331248a1b44874c69af8e`.
- Final: `renders/SC26_final.mp4`. Validation: `reports/SC26_validation.md`; final contact sheet: `qa/SC26/final_contact_sheet.png`.
- Continuity: actual SC25 final five seconds and frame 1079 were inspected. SC25→SC26 uses an intentional hard cut/time jump to the 1918 collapse; the join reads cleanly. SC26→SC27 was subsequently reviewed during SC27 final validation and passes as an intentional time/place change; SC26 itself was not modified.
- No C-rated assets appear. Wilhelm and the signing delegates are integrated into their key-scene images; no duplicate cutouts or celebratory effects were added.

## SC27 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook V4 SC29 “Versailles — Germany Gets the Bill”. The scene presents territorial, colonial, and military terms; explains Article 231 as the legal basis for reparations and its German public memory; and frames resentment within defeat and political crisis rather than one-cause determinism.
- Composition `WWI_EP1_SC27`; 1920×1080, 30 fps, 1,600 frames / 53.33 s; visual-only, intentionally muted. SHA-256 `e2506606477ce26b1a3306ba7a4fce6d68e2c76e4aaca4c7efff034cb1c09549`.
- Final: `renders/SC27_final.mp4`. Validation: `reports/SC27_validation.md`; actual final keyframes: `qa/SC27/final_keyframes.png`.
- SC26's actual final five seconds and final frame were inspected during SC27 final validation. The armistice signing transitions by a clean hard cut/time jump to the Versailles 1919 establishing shot. The later SC27→SC28 join was reviewed from actual final five-second contact sheets and passes as a clear, reasonable place/time change.
- Preflight text overlap was corrected before beat previews. Final MP4 frame 1416 was checked: only the closing headline is fading in; prior card is gone, and the heading is fully readable by frame 1490.

## SC28 review record

- Status: `READY_FOR_USER_REVIEW` (v1). Not LOCKED.
- Content: playbook V4 SC30 “The War to End All Wars? — Seed of Part 2”; a subdued memorial outro ending with a clean Part 2 end screen.
- Composition `WWI_EP1_SC28`; 1920×1080, 30 fps, 1,050 frames / 35.00 s; H.264, visual-only and intentionally muted. SHA-256 `9d970aec827b3969d3ec40a2e5850adc5b0b9fb8794445928f1250653dad1fc6`.
- Final: `renders/SC28_final.mp4`. Validation: `reports/SC28_validation.md`; actual final keyframes: `qa/SC28/final_keyframes.png`.
- Continuity: actual SC27 final five seconds and SC28 opening five seconds were reviewed. The hard cut to the memorial outro is clear and appropriate; no join repair is needed. See `reports/SC28_continuity_lock.md`.
- Endcard: actual final frames show the `NEVER AGAIN?` card fading during the 18-frame background crossfade (frames 792–809); it is gone by frame 809, and the end screen is stable from frame 810. QA: `qa/SC28/endcard_transition/final_exact_frames.png` and `qa/SC28/endcard_transition/beat540_contact.png`.

## How to continue

For the next scene, use this prompt pattern:

```text
This is the WWI Remotion project.

Before rendering a scene:
1. Read `docs/WWI_VIDEO_MASTER.md`, `docs/WWI_RENDER_PERFORMANCE_CONFIG.md`, and the applicable scene playbook.
2. Read `docs/SCENE_STATUS.md` and inspect the real assets under `assets/` and `packages/example/public/assets/`.
3. Do not modify any LOCKED scene. Do not mark a scene LOCKED unless the user explicitly asks.
4. Render scenes independently when requested; do not hold a scene waiting for a neighboring render. If its actual predecessor is unavailable, record the join as deferred and inspect both actual files during later assembly.
5. Follow the required breakdown → stills → affected-beat previews → full 540p QA → one final 1080p render → validation report workflow. Keep renders muted unless the user explicitly requests audio.
```

After a scene passes, add its exact composition metadata, asset mapping, frame ranges, render path, report path and review status here. Use `READY_FOR_USER_REVIEW` until the user approves or explicitly locks it.
