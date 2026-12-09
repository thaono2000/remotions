# WWI EP01 — FULL SCENE RENDER PLAYBOOK V4

> **NUMBERING NOTE (user, 2026-11-26):** the produced SC07 already contains this playbook's SC07–SC09. Episode scene ids are sequential: **episode SCn = playbook SC(n+2) for n ≥ 8** (episode SC08 = playbook SC10 … episode SC28 = playbook SC30). `render SC09` means: build the playbook's **SC11** spec under episode id SC09. Full map: `docs/SCENE_STATUS.md` → "Episode ↔ playbook numbering". Every scene must run ≥ 30 s (see `docs/WWI_VIDEO_MASTER.md` → Pacing rules).
## Adaptive-Pacing + Preflight-Gated Production Version — optimized for SC03 → SC30

> V4 update: bổ sung **Scene Asset Matrix** cho từng scene, quy tắc **hạn chế dùng asset trùng lặp**, và bắt buộc khóa asset plan trước khi render.

> **V4 inherited revision after SC02:** SC02 required ~14 render iterations, so SC03→SC30 must prevent full-render trial-and-error.
> V3 removes fixed scene-duration bands and legacy timestamp-driven beat design. Narration is locked first; timing is derived from natural speech, comprehension holds, and transitions.
> Full 1080p is the last gate, not a debugging format. Local failures must be fixed with stills / beat previews before another full-scene render.

> **Mục đích:** đây là source of truth để agent/Codex có thể nhận một lệnh ngắn như:
>
> `Dùng docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md render SC03`
>
> rồi tự thực hiện **study → asset audit → narrative lock → composition blueprint → still-frame gate → beat preview → full preview → final render**, thay vì render full video ngay rồi sửa 7–8 vòng.

---

# A. WHY V4 EXISTS — LESSONS LOCKED FROM SC01/SC02

SC01 đã chứng minh visual grammar của project. SC02 cho thấy các lỗi tốn nhiều vòng sửa nhất không đến từ Remotion syntax mà từ specification chưa khóa đủ trước khi render. V4 giữ toàn bộ lesson của V3 và bổ sung khóa chọn asset theo scene để giảm reuse và rerender.

Các lesson sau là **GLOBAL LOCKS** cho SC03 trở đi:

1. **Narrative phải khóa trước visual.**
   - Agent phải biết scene trả lời câu hỏi gì.
   - Viewer phải hiểu gì ở cuối scene.
   - Scene tiếp theo nhận handoff gì.
   - Không được tự ý giải thích trước nội dung của scene kế tiếp.

2. **Duration không được chọn theo thói quen 30s.**
   - Timing dựa trên information density + narration sentence.
   - Scene có nhiều concept cần nhiều breathing room.
   - Không cắt TTS giữa natural sentence để ép duration.

3. **Asset filename không đồng nghĩa production quality.**
   - Phải inspect ảnh thật trước khi dùng.
   - Flat vector / pictogram / low-detail prop nằm trên background chi tiết = FAIL.
   - Hero prop không đạt chất lượng thì bỏ, dùng key scene, hoặc báo blocker; không “chữa” bằng scale/glow.

4. **Character là actor, không phải sticker.**
   - Có ground plane, contact shadow, scale/perspective hợp lý.
   - Full boots/lower legs rõ nếu full-body.
   - Không rải 4–6 PNG riêng lẻ chỉ để “cho đông”.

5. **Giảm visual reset.**
   - Chuyển background mỗi 2 giây tạo cảm giác slideshow dù tổng duration dài.
   - Một beat nên build progression trong **cùng một visual world**.
   - Mỗi scene có visual-world budget rõ ràng.

6. **Text hierarchy phải khóa.**
   - Tối đa 1 primary headline + 1 support group tại một thời điểm.
   - Label nhận diện xuất hiện sau subject.
   - Không để 3 hệ headline cạnh tranh nhau.

7. **Map effect phải có semantic meaning.**
   - Country highlight dùng exact region mask của map.
   - Không approximate polygon/blob.
   - Không generic icon/line nếu viewer không hiểu ngay nó biểu đạt gì.
   - Mọi overlay nằm trong MapWorld để không drift.

8. **Không full-render trước khi static composition pass.**
   - Still-frame gate bắt lỗi prop xấu, floating character, text collision, duplicate actor, map mask sai trước khi tốn 10–15 phút render.

---

# B. ONE-LINE EXECUTION SEMANTICS

Khi user nói:

`Dùng playbook V3 render SCXX`

agent phải **tự carry task through all gates** dưới đây. Không chỉ viết kế hoạch.

Nếu một gate FAIL:
- tự sửa source của SCXX,
- rerender gate tương ứng,
- chỉ đi tiếp khi gate PASS.

Chỉ dừng và hỏi user khi có **hard blocker**:
- hero asset bắt buộc không tồn tại,
- source narration mâu thuẫn/thiếu phần thiết yếu,
- không có bất kỳ asset A-quality hoặc key-scene alternative hợp lý nào.

Không được sửa scene `LOCKED` khác.

---

# C. PRE-RENDER QUALITY PIPELINE — MANDATORY

## PHASE 1 — STUDY / SCOPE + VISUAL CONTINUITY LOCK
Trước khi code:
1. Đọc GLOBAL RULES.
2. Đọc SCXX.
3. Đọc previous-scene exit và next-scene handoff.
4. **Bắt buộc inspect CẢNH CUỐI THỰC TẾ của scene trước đã LOCKED** — không được chỉ dựa vào mô tả text trong playbook.
   - Mở final render của `SC(X-1)` và inspect tối thiểu **3–5 giây cuối**, cộng frame cuối cùng ở full resolution.
   - Nếu final render chưa tồn tại nhưng source scene trước tồn tại, inspect source + render continuity stills từ source đó.
   - Ghi lại chính xác exit state: background/visual world, camera scale/position, actor đang hiện, pose, x/y/bottom/scale, map state, text state, palette/lighting, motion direction/speed, audio/narration tail, transition effect và object nào đang tiếp tục qua cut.
   - Không được reset sang background/opening unrelated nếu previous exit đã cung cấp một visual handoff hợp lý.
5. Tạo `reports/SCXX_continuity_lock.md` gồm:
   - previous scene final render/source inspected,
   - exact exit-state screenshot/frame reference,
   - what SCXX must inherit visually/narratively,
   - what may intentionally change,
   - opening-frame blueprint,
   - transition method (match cut / continuous camera / dissolve / hard cut có chủ đích),
   - audio overlap/tail rule nếu có.
6. Inspect current Remotion components liên quan.
7. Nếu CodeGraph/Ponytail có sẵn, dùng chúng để trace component/import/dependency và giới hạn phạm vi sửa; chúng không thay thế visual review.
8. Ghi ngắn:
   - question scene answers,
   - one-sentence answer,
   - exact inherited opening state from previous scene,
   - final handoff,
   - forbidden future-scene content.

### CONTINUITY HARD GATE
SCXX không được sang Asset Audit/implementation nếu agent chưa chứng minh đã inspect actual ending của `SC(X-1)`.
Opening của SCXX phải nối hợp lý với exit của scene trước theo ít nhất các dimension liên quan: visual world/background, camera framing, subject placement, motion direction, palette/lighting, semantic state, và audio cadence. Không bắt buộc giữ tất cả nếu narrative cần đổi cảnh, nhưng mọi discontinuity phải có lý do và transition rõ ràng.

## PHASE 2 — ASSET AUDIT (ACTUAL IMAGE INSPECTION)
Không tin filename. Inspect pixels của tất cả candidate assets và phân loại:

### A — PRODUCTION
- cùng universe 2D/cel-shaded,
- đủ resolution,
- edge/alpha sạch,
- detail level hợp background/characters,
- identity đúng.

### B — SUPPORT ONLY
- dùng được khi nhỏ / background / brief cut,
- không dùng làm hero foreground.

### C — PROHIBITED
- flat PowerPoint/vector icon,
- style drift,
- low-res,
- malformed transparency,
- duplicated/baked actor gây double character,
- wrong historical identity/context.

Tạo `reports/SCXX_asset_audit.md`.

**Rule:** C asset không được xuất hiện trong final render.

## PHASE 3 — NARRATIVE + ADAPTIVE TIMING LOCK
Trước implementation, tạo:
`reports/SCXX_narrative_lock.md`

Gồm:
- scene question,
- scene answer,
- 3–6 narrative beats,
- information density,
- measured narration duration + derived scene duration (no preset band),
- natural-sentence narration alignment,
- content explicitly reserved for next scene.

## PHASE 4 — COMPOSITION BLUEPRINT
Trước code video, lập table cho từng beat:

| Field | Required |
|---|---|
| time | derived start/end after VO lock |
| purpose | one sentence |
| visual world | exact background/key scene |
| foreground actors | exact A-quality asset |
| actor position | x/y or left/right/bottom + scale |
| ground plane | baseline/contact-shadow rule |
| mid/background layers | exact layers |
| text | primary + optional support |
| text order | subject → label → headline |
| motion | entry/action/settle |
| map semantics | if applicable |
| z-order | explicit |
| exit state | what next beat inherits |
| prohibited | what must NOT appear |

Nếu blueprint chưa cụ thể đủ để implement mà không “tự tưởng tượng”, **không code**.

## PHASE 5 — STATIC STILL GATE
Render 6–10 representative full-resolution stills **trước MP4**.

Store:
`renders/preflight/SCXX/still_*.png`

Self-review and FAIL if any:
- character floating / feet unreadable,
- duplicate actor,
- prop B/C used as hero,
- text collision / >2 competing text levels,
- environment perspective mismatch,
- map mask not exact,
- map label/overlay drift risk,
- visual subject too small,
- empty visual reset with no information,
- transition frame does not inherit previous beat.

Fix and rerender stills until PASS.

## PHASE 6 — BEAT PREVIEW GATE
Render only motion-critical beats at 0.5 scale / 540p.
Do not render full scene yet.

Check:
- entrance timing,
- pose swap,
- map zoom anchoring,
- readability hold,
- transitions,
- no jitter/ghosting.

## PHASE 7 — FULL 540P PREVIEW
Only after beat gates pass:
- render full scene at 0.5 scale,
- inspect pacing end-to-end,
- verify no rapid visual reset,
- verify narration alignment.

## RENDER BUDGET — ANTI-RERENDER LOCK
- **1080p full-scene render:** one final render before user review. Never use full 1080p as a debugging loop.
- **540p full-scene preview:** normally one. A second is allowed only after a pacing/structural correction that genuinely affects the whole scene.
- If one local beat fails, rerender **only that beat** at 540p after fixing it. Do not rerender the entire scene.
- If one still fails, rerender only the still(s) affected.
- After user feedback, default to `TARGETED CORRECTION`; rebuild only for a structural narrative/visual-architecture failure.
- Final render must preserve narration/audio. Validate an audio stream exists and A/V duration is sane before marking READY_FOR_USER_REVIEW.

## PHASE 8 — FINAL 1080P
Only after preview PASS:
- render 1920×1080 final once,
- create `reports/SCXX_validation.md`,
- set status `READY_FOR_USER_REVIEW`.
Do **not** auto-LOCK; user locks after review.

---

# D. GLOBAL VISUAL GRAMMAR

## Characters
- canonical identity only,
- white/off-white meme-style head,
- same facial features/uniform/proportions,
- pose swap, not morph,
- max foreground actor count defined per scene,
- contact shadow for full-body cutouts,
- actor enters before identification label.

## Text
- max 1 primary headline + 1 support group,
- no paragraph,
- no fake `STATE XX`,
- country labels visually attached to character/map region,
- primary text gets a readable hold after fully appearing.

## Visual reset
- Do not create a new background only to display the next PNG.
- Do not reset visual worlds on a timer. Reset only when the narrative meaning/location genuinely changes; otherwise build progression inside the same world long enough to understand it.
- Use continuous build inside one world whenever possible.

## Props
- hero prop must be A-quality,
- no flat pictogram over detailed scene,
- map markers are not “props”; use semantic masks/lines/glows instead,
- if a key scene already contains a hero vehicle/weapon and looks good, prefer animating the key scene over overlaying a mismatched standalone prop.

## Maps
```text
MapCamera
└── MapWorld
    ├── MapImage
    ├── ExactCountryMasks
    ├── Labels
    ├── SemanticLines
    ├── LocalHighlights
    └── Arrows
```
- exact country/region masks only,
- all geometry in map-local coordinates,
- no screen-space compensation hack,
- every line/icon must have one obvious meaning,
- if user cannot explain effect in one short phrase, remove it.

### Canonical Europe-1914 map lock from SC02
- For any SC03+ shot that needs the Europe 1914 political map, reuse **`assets/bg_euro_map_new.png`** and the exact MapWorld/mask/registry implementation already proven in SC02.
- Do not use `assets/bg_europe_1914.png`, recreate borders, regenerate masks, approximate polygons, or independently reposition country labels.
- Reuse the same map transform + mask transform. A mask is an alpha stencil over the base map, not a replacement flat-color country image.
- New map semantics may add highlights/lines, but must not mutate canonical geography.
- If a scene needs a different geographic product (Sarajevo route, battlefield, trench front, colonial/world map), use its dedicated asset/component; do not distort the canonical Europe map to fake it.
- Any map state, label, caption, and highlight that represent the same semantic phase must derive from one authoritative state/frame boundary to avoid SC02-style desynchronization.

## Motion
- motion must communicate narrative,


# D3. SCENE-ASSET SELECTION POLICY — ANTI-REUSE LOCK

Mục tiêu của V4 là giảm số vòng render lại bằng cách **khóa asset plan trước khi code**.

## Mandatory asset-plan rule
Trước khi implement bất kỳ SC nào từ SC03 trở đi, agent phải tạo `reports/SCXX_asset_pick.md` gồm:
- selected hero assets
- supporting assets
- banned / not used assets
- reuse justification nếu phải lặp lại asset đã làm hero ở SC trước đó

Không được vào implementation nếu asset plan chưa khóa.

## Anti-reuse rules
1. **Mỗi SC có 1 hero visual chính** (thường là một `scene_pX_YY_*.png` hoặc một canonical map composition) và không được reuse hero visual đó làm hero cho SC khác.
2. **Không dùng cùng một baked scene image làm hero ở 2 scene liên tiếp.** Nếu phải reuse, chỉ được dùng như support / insert rất ngắn.
3. **Country character poses phải xoay vòng.** Nếu SC trước dùng `*_idle`, SC sau ưu tiên `*_talk`, `*_point`, `*_react`, `*_step_*`, hoặc `*_salute`.
4. **Map chỉ dùng khi nội dung thực sự cần logic địa lý.** Không lạm dụng map cho các scene thiên về cảm xúc / sự kiện cục bộ.
5. **Background lớn** (`bg_*`) không được lặp 3 scene liên tiếp trừ khi đó là cùng một continuous set-piece có lý do rõ ràng.
6. **Support assets** như `prop_*` có thể lặp lại, nhưng không được trở thành hero trừ khi scene thật sự xoay quanh prop đó (ví dụ telegram, tank, U-boat, reparations bill).
7. `scene_p1_04_alliance_split_two_blocs.png` **không được dùng như pre-war Triple Alliance explainer** vì baked content lẫn Ottoman.
8. `assets/bg_euro_map_new.png` là **canonical Europe map** cho mọi scene cần map. Nếu file này chưa nằm trong asset pack hiện tại thì phải copy bản đồ verified mới vào `assets/` với đúng tên này trước khi render. `assets/bg_europe_1914.png` chỉ dùng tham chiếu cũ, không dùng cho render mới nếu đã có `bg_euro_map_new.png`.

## Reuse preference ladder
Ưu tiên chọn asset theo thứ tự:
1. scene-specific baked image đúng semantic của SC
2. dedicated background đúng location + character poses phù hợp
3. map / infographic composition tự build
4. generic filler asset

Nếu asset tốt nhất đã dùng làm hero ở SC trước, hãy hạ nó xuống support và nâng phương án số 2 lên làm hero.
- camera movement alone is not a new beat,
- avoid constant floating/bobbing,
- subtle environmental motion is preferred during readable holds.

---

# D2. CROSS-SCENE CONTINUITY — MANDATORY FOR SC03 → SC30

Every new scene must be designed from the **actual ending of the previous LOCKED scene**, not merely from a textual summary.

## Required continuity workflow
1. Inspect the previous scene's final render (minimum final 3–5 seconds + exact final frame).
2. Capture/record its exit state in `reports/SCXX_continuity_lock.md`.
3. Build SCXX Beat 1 from that exit state wherever narratively appropriate.
4. Render an opening continuity still before any MP4 preview.
5. During the 540p full preview, watch `SC(X-1)` ending immediately followed by SCXX opening.
6. If the transition feels like a reset, fix only SCXX opening/transition beat; do not rebuild the full scene.

## Continuity dimensions to compare
- background / visual world
- camera framing, zoom and direction
- dominant subject and screen position
- actor pose / vehicle direction / map state
- palette, lighting and atmospheric density
- text/MAIN state
- motion vector and speed
- narration cadence / ambience / audio tail

## Allowed discontinuity
A hard cut or new environment is allowed only when the narrative intentionally changes location/time/POV. In that case, the transition itself must communicate the change (match cut, flash, map-to-location move, audio bridge, title/location cue, etc.).

---

# E. ADAPTIVE PACING / DURATION POLICY — NO FIXED SCENE LENGTHS

From SC03 onward, **there is no fixed duration band and no default scene duration**.
The old numeric bands/timestamps are planning history only and must not drive implementation.

## Authoritative timing order
1. Lock the scene question, answer, narrative beats, and handoff.
2. Write/synthesize narration as **natural complete sentences**. Never split a sentence merely to hit a timestamp.
3. Measure the actual narration audio.
4. Add the visual comprehension time required for labels, maps, causal diagrams, reaction beats, and transitions.
5. Derive scene duration and exact frame boundaries **after** steps 1–4.

## Pacing target
- Prefer a calm explainer cadence. For English VO, ~135–150 WPM is a useful starting target, not a hard rule.
- If the chosen voice or content feels rushed, **extend the scene**. Do not speed up TTS to preserve an old target.
- Dense historical/map logic gets more breathing room than a simple reaction or action beat.
- A new concept must remain readable long enough for a normal viewer to identify the subject, read the text, and understand what changed.
- Do not stack a new label, highlight, camera move, and narration concept in the same instant unless they are one semantic event.

## Readability holds — guidance, not fixed timestamps
Use these only as minimum-comprehension checks after the narration is measured:
- country/person identification: usually >= ~1.0s after fully visible;
- primary headline/conclusion: usually >= ~1.2–1.5s after fully visible;
- two-group map comparison / causal map payoff: usually >= ~2–3s in the stable state;
- complex visual with several entities: hold longer if a first-time viewer cannot explain it after one normal-speed watch.

## Duration decision rule
The correct duration is the **shortest duration that still feels natural and fully understandable**.
A scene may be 24s, 37s, 51s, or another value if that is what the narration and visuals require.
Never pad a simple scene to reach a round number and never compress a dense scene to fit a legacy band.

## Episode runtime
Rebalance episode runtime only after reviewing a chapter/sequence of scenes. Do not force every individual scene to compensate for total runtime.

## Frame timing
Composition blueprints may contain exact frames only **after** final VO timing is known. Before that, describe beats semantically (`Beat 1`, `Beat 2`, ...), not with guessed timestamps.

# REFERENCE — SC01 / SC02

## SC01 — Europe Is Totally Fine
- **Status:** LOCKED.
- **Duration:** 35s.
- Visual benchmark: pacing, label-above-head where appropriate, character grounding, semantic map effects, limited visual resets.
- Do not modify unless explicitly UNLOCKED.

## SC02 — M: Militarism
- **Status:** LOCKED as visual/process reference.
- **Reviewed duration:** ~55s. This is a reference outcome, NOT a template duration for later scenes.
- Locked lessons for later scenes:
  - introduce framework before letter/topic;
  - fewer visual worlds beats more duration stretching;
  - audit props before use;
  - no flat pictogram props on rich backgrounds;
  - exact country masks on maps;
  - build military/character progression inside one environment;
  - hero composition gets the longest readable hold;
  - final handoff may tease next MAIN letter but must not teach the next scene in full.

---
# SC03 — A — Alliances: Everybody Brings Friends

- **Status:** READY FOR PREFLIGHT
- **Scene type:** MAP + CHARACTER EXPLAINER
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 3 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC03`

## Narrative lock
- **Question / purpose:** Giải thích `A — Alliances`: các cam kết liên minh trước chiến tranh làm một khủng hoảng địa phương có nguy cơ kéo nhiều cường quốc vào.
- **Input from previous scene:** SC02 kết bằng `MAIN` với `M` đã hoàn thành và `A` được highlight; SC03 phải resolve ngay `A → ALLIANCES`, không reset sang một opening unrelated.
- **Viewer must understand by the end:** Viewer hiểu logic liên minh trước WWI: Triple Entente đối diện Triple Alliance (pre-war), và vì sao một local crisis có thể lan rộng. Không dùng `Central Powers` như nhãn cho pre-war alliance system.
- **Next-scene handoff:** SC04: `A` completed → `I` highlighted; zoom outward from European alliance map to imperial/colonial competition.

## Hero composition
Europe map with exact country masks; characters introduced in small groups, never five full-size actors at once. The visual payoff is alliance logic, not a crowded lineup.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p1_04_alliance_split_two_blocs.png`
- `assets/bg_euro_map_new.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/russia_idle.png`
- `assets/germany_idle.png`
- `assets/austria-hungary_idle.png`
- `assets/wwi_italian_bersaglieri_officer.png` *(candidate for Italy; audit before use)*

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Resolve the `A` highlight from SC02 into `A — ALLIANCES`; one supporting sentence only: countries made promises to support one another.
- **Beat 2 — narration-driven:** Triple Entente: Britain → France → Russia. Use exact country-mask highlights first; only 1–2 full-size characters on screen at once. Labels appear after the relevant visual.
- **Beat 3 — narration-driven:** Triple Alliance (pre-war): Germany → Austria-Hungary → Italy. Italy should be visually weaker/dotted or briefly noted as later staying neutral in 1914; do not call this pre-war grouping `Central Powers`.
- **Beat 4 — narration-driven:** Map payoff: two group color families become readable. No giant banners; exact map masks, no approximate polygons.
- **Beat 5 — narration-driven:** Domino logic: a local Serbia/Austria-Hungary conflict node pulses, then alliance obligations/links activate in a controlled sequence. Lines live inside MapWorld and mean `political commitment`, not military movement.
- **Beat 6 — narration-driven:** Return to `MAIN`; `A` reads completed, `I` becomes the next focus. Transition outward toward imperial/colonial imagery for SC04.

## Allowed/preferred on-screen text
- `A — ALLIANCES`
- `TRIPLE ENTENTE`
- `TRIPLE ALLIANCE`
- `ONE CRISIS COULD PULL IN FRIENDS.`

## Scene-specific risks — hard guards
- Do NOT label the pre-war German/Austro-Hungarian/Italian alliance as `CENTRAL POWERS`. Use `TRIPLE ALLIANCE` for the pre-war alliance system; if Italy is shown, visually clarify that Italy did not join Germany/Austria-Hungary in 1914.
- Do not show all five/six full-size country characters at once.
- Country highlights must use exact map-region masks; no approximate blobs.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **3 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC03`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC03 — A — Alliances: Everybody Brings Friends.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC03_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC03_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC03_narrative_lock.md`.
5. Write `reports/SC03_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC03_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích `A — Alliances`: các cam kết liên minh trước chiến tranh làm một khủng hoảng địa phương có nguy cơ kéo nhiều cường quốc vào.

INPUT:
SC02 kết bằng `MAIN` với `M` đã hoàn thành và `A` được highlight; resolve ngay `A → ALLIANCES`.

OUTPUT:
Viewer hiểu logic liên minh trước WWI: Triple Entente đối diện Triple Alliance (pre-war), và vì sao một local crisis có thể lan rộng. Không dùng `Central Powers` như nhãn cho pre-war alliance system.

HANDOFF:
SC04: `A` completed → `I` highlighted; zoom outward from European alliance map to imperial/colonial competition.

HERO COMPOSITION:
Europe map with exact country masks; characters introduced in small groups, never five full-size actors at once. The visual payoff is alliance logic, not a crowded lineup.

WORKING BEATS:
- **Beat 1 — narration-driven:** Resolve the `A` highlight from SC02 into `A — ALLIANCES`; one supporting sentence only: countries made promises to support one another.
- **Beat 2 — narration-driven:** Triple Entente: Britain → France → Russia. Use exact country-mask highlights first; only 1–2 full-size characters on screen at once. Labels appear after the relevant visual.
- **Beat 3 — narration-driven:** Triple Alliance (pre-war): Germany → Austria-Hungary → Italy. Italy should be visually weaker/dotted or briefly noted as later staying neutral in 1914; do not call this pre-war grouping `Central Powers`.
- **Beat 4 — narration-driven:** Map payoff: two group color families become readable. No giant banners; exact map masks, no approximate polygons.
- **Beat 5 — narration-driven:** Domino logic: a local Serbia/Austria-Hungary conflict node pulses, then alliance obligations/links activate in a controlled sequence. Lines live inside MapWorld and mean `political commitment`, not military movement.
- **Beat 6 — narration-driven:** Return to `MAIN`; `A` reads completed, `I` becomes the next focus. Transition outward toward imperial/colonial imagery for SC04.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p1_04_alliance_split_two_blocs.png`
- `assets/bg_euro_map_new.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/russia_idle.png`
- `assets/germany_idle.png`
- `assets/austria-hungary_idle.png`
- `assets/ottoman_military_officer_character_illustration.png`

TEXT OPTIONS:
- `A — ALLIANCES`
- `TRIPLE ENTENTE`
- `TRIPLE ALLIANCE`
- `ONE CRISIS COULD PULL IN FRIENDS.`

HARD GUARDS:
- Do NOT label the pre-war German/Austro-Hungarian/Italian alliance as `CENTRAL POWERS`. Use `TRIPLE ALLIANCE` for the pre-war alliance system; if Italy is shown, visually clarify that Italy did not join Germany/Austria-Hungary in 1914.
- Do not show all five/six full-size country characters at once.
- Country highlights must use exact map-region masks; no approximate blobs.

- Max 3 major visual worlds.
- Max 3 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC03_final.mp4`
`reports/SC03_asset_audit.md`
`reports/SC03_narrative_lock.md`
`reports/SC03_composition_blueprint.md`
`reports/SC03_validation.md`
```

---
# SC04 — I — Imperialism: The Scramble for Empires

- **Status:** READY FOR PREFLIGHT
- **Scene type:** MAP / TERRITORY EXPLAINER
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 3 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC04`

## Narrative lock
- **Question / purpose:** Giải thích `I — Imperialism`: Britain/France đã có nhiều thuộc địa; Germany là latecomer và cạnh tranh ảnh hưởng.
- **Input from previous scene:** Europe already armed and divided into blocs.
- **Viewer must understand by the end:** Viewer hiểu competition không chỉ ở Europe mà còn ở colonies/resources/status.
- **Next-scene handoff:** SC05 thu hẹp trở lại Europe/Balkans: nationalism biến competition thành powder keg.

## Hero composition
Colonial/world visual led by existing key-scene artwork; Britain/France/Germany reactions support the map rather than floating over it.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p1_05_imperialism_colonies.png`
- `assets/bg_euro_map_new.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/germany_present.png`
- `assets/germany_angry.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** World/colonial visual establishes; then `I — IMPERIALISM`.
- **Beat 2 — narration-driven:** Britain appears with large empire cue.
- **Beat 3 — narration-driven:** France appears; existing colonial holdings fill more space.
- **Beat 4 — narration-driven:** Germany appears as latecomer; smaller share → react/angry pose.
- **Beat 5 — narration-driven:** Competition graphic: arrows/resources/colonial zones without dense text.
- **Beat 6 — narration-driven:** World view collapses back toward Europe; transition to nationalism/Balkans.

## Allowed/preferred on-screen text
- `I — IMPERIALISM`
- `EMPIRES WANTED MORE.`
- `GERMANY ARRIVED LATE.`

## Scene-specific risks — hard guards
- Do not invent colonial boundaries with approximate polygons if the source art does not support them.
- Do not let Britain/France/Germany become floating stickers over a world map.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **3 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC04`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC04 — I — Imperialism: The Scramble for Empires.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC04_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC04_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC04_narrative_lock.md`.
5. Write `reports/SC04_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC04_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích `I — Imperialism`: Britain/France đã có nhiều thuộc địa; Germany là latecomer và cạnh tranh ảnh hưởng.

INPUT:
Europe already armed and divided into blocs.

OUTPUT:
Viewer hiểu competition không chỉ ở Europe mà còn ở colonies/resources/status.

HANDOFF:
SC05 thu hẹp trở lại Europe/Balkans: nationalism biến competition thành powder keg.

HERO COMPOSITION:
Colonial/world visual led by existing key-scene artwork; Britain/France/Germany reactions support the map rather than floating over it.

WORKING BEATS:
- **Beat 1 — narration-driven:** World/colonial visual establishes; then `I — IMPERIALISM`.
- **Beat 2 — narration-driven:** Britain appears with large empire cue.
- **Beat 3 — narration-driven:** France appears; existing colonial holdings fill more space.
- **Beat 4 — narration-driven:** Germany appears as latecomer; smaller share → react/angry pose.
- **Beat 5 — narration-driven:** Competition graphic: arrows/resources/colonial zones without dense text.
- **Beat 6 — narration-driven:** World view collapses back toward Europe; transition to nationalism/Balkans.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p1_05_imperialism_colonies.png`
- `assets/bg_euro_map_new.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/germany_present.png`
- `assets/germany_angry.png`

TEXT OPTIONS:
- `I — IMPERIALISM`
- `EMPIRES WANTED MORE.`
- `GERMANY ARRIVED LATE.`

HARD GUARDS:
- Do not invent colonial boundaries with approximate polygons if the source art does not support them.
- Do not let Britain/France/Germany become floating stickers over a world map.

- Max 3 major visual worlds.
- Max 3 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC04_final.mp4`
`reports/SC04_asset_audit.md`
`reports/SC04_narrative_lock.md`
`reports/SC04_composition_blueprint.md`
`reports/SC04_validation.md`
```

---
# SC05 — N — Nationalism & The Balkan Powder Keg

- **Status:** READY FOR PREFLIGHT
- **Scene type:** CHARACTER + MAP TENSION
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 3 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC05`

## Narrative lock
- **Question / purpose:** Giải thích `N — Nationalism` và chốt Part 1 bằng Balkans/powder-keg metaphor dẫn thẳng tới Sarajevo.
- **Input from previous scene:** Militarism + alliances + imperial competition have built pressure.
- **Viewer must understand by the end:** Viewer hiểu nationalism làm Balkan đặc biệt dễ bùng nổ; segue sang Franz Ferdinand/Sarajevo.
- **Next-scene handoff:** SC06 bắt đầu bằng Sarajevo street / motorcade, không reset mood.

## Hero composition
Austria-Hungary vs Serbia/Balkan tension in one character world, then exact Balkan map zoom, then neutral fuse handoff.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p1_06_nationalism_balkan_tension.png`
- `assets/scene_p1_07_balkan_powder_barrel.png`
- `assets/scene_p1_08_map_zoom_balkan.png`
- `assets/scene_p1_10_transition_match_lit.png`
- `assets/bg_balkan_powder_keg.png`
- `assets/defiant_serbian_officer_with_flag_and_rifle.png`
- `assets/austria-hungary_react.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** `N — NATIONALISM`; flags/characters imply identity tension.
- **Beat 2 — narration-driven:** Austria-Hungary vs Serbian/Balkan tension; character interaction, not tiny map stickers.
- **Beat 3 — narration-driven:** Europe map → controlled zoom to Balkans.
- **Beat 4 — narration-driven:** Balkan region pulses/highlights; headline `EUROPE'S POWDER KEG`.
- **Beat 5 — narration-driven:** Powder keg/fuse metaphor; no specific country shown as sole igniter.
- **Beat 6 — narration-driven:** Match/fuse flash → Sarajevo street.

## Allowed/preferred on-screen text
- `N — NATIONALISM`
- `THE BALKANS`
- `EUROPE'S POWDER KEG`
- `ALL IT NEEDED WAS A SPARK.`

## Scene-specific risks — hard guards
- Do not repeat SC01's Balkan infographic density.
- Fuse/spark must remain neutral; no country character is shown as the sole igniter.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **3 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC05`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC05 — N — Nationalism & The Balkan Powder Keg.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC05_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC05_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC05_narrative_lock.md`.
5. Write `reports/SC05_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC05_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích `N — Nationalism` và chốt Part 1 bằng Balkans/powder-keg metaphor dẫn thẳng tới Sarajevo.

INPUT:
Militarism + alliances + imperial competition have built pressure.

OUTPUT:
Viewer hiểu nationalism làm Balkan đặc biệt dễ bùng nổ; segue sang Franz Ferdinand/Sarajevo.

HANDOFF:
SC06 bắt đầu bằng Sarajevo street / motorcade, không reset mood.

HERO COMPOSITION:
Austria-Hungary vs Serbia/Balkan tension in one character world, then exact Balkan map zoom, then neutral fuse handoff.

WORKING BEATS:
- **Beat 1 — narration-driven:** `N — NATIONALISM`; flags/characters imply identity tension.
- **Beat 2 — narration-driven:** Austria-Hungary vs Serbian/Balkan tension; character interaction, not tiny map stickers.
- **Beat 3 — narration-driven:** Europe map → controlled zoom to Balkans.
- **Beat 4 — narration-driven:** Balkan region pulses/highlights; headline `EUROPE'S POWDER KEG`.
- **Beat 5 — narration-driven:** Powder keg/fuse metaphor; no specific country shown as sole igniter.
- **Beat 6 — narration-driven:** Match/fuse flash → Sarajevo street.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p1_06_nationalism_balkan_tension.png`
- `assets/scene_p1_07_balkan_powder_barrel.png`
- `assets/scene_p1_08_map_zoom_balkan.png`
- `assets/scene_p1_10_transition_match_lit.png`
- `assets/bg_balkan_powder_keg.png`
- `assets/defiant_serbian_officer_with_flag_and_rifle.png`
- `assets/austria-hungary_react.png`

TEXT OPTIONS:
- `N — NATIONALISM`
- `THE BALKANS`
- `EUROPE'S POWDER KEG`
- `ALL IT NEEDED WAS A SPARK.`

HARD GUARDS:
- Do not repeat SC01's Balkan infographic density.
- Fuse/spark must remain neutral; no country character is shown as the sole igniter.

- Max 3 major visual worlds.
- Max 3 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC05_final.mp4`
`reports/SC05_asset_audit.md`
`reports/SC05_narrative_lock.md`
`reports/SC05_composition_blueprint.md`
`reports/SC05_validation.md`
```

---
# SC06 — Franz Ferdinand Arrives in Sarajevo

- **Status:** READY FOR PREFLIGHT
- **Scene type:** NARRATIVE MOTORCADE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC06`

## Narrative lock
- **Question / purpose:** Thiết lập ngày 28/6/1914, Franz Ferdinand, Sarajevo/Bosnia và sự hiện diện của âm mưu ám sát.
- **Input from previous scene:** SC05 flash/fuse chuyển thành nắng/ánh sáng trên Sarajevo street.
- **Viewer must understand by the end:** Viewer biết ai là mục tiêu, ở đâu, và danger is already present.
- **Next-scene handoff:** Motorcade tiếp tục → chuẩn bị failed bomb.

## Hero composition
Royal car moving through Sarajevo with Franz/Sophie integrated into the motorcade; danger exists in depth, not as floating assassin stickers.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p2_01_franz_arrives.png`
- `assets/scene_p2_02_motorcade_wide.png`
- `assets/archduke_in_formal_uniform.png`
- `assets/edwardian_duchess_in_a_carriage_seat.png`
- `assets/prop_royal_car.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/brooding_1910s_balkan_young_man.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Flash từ SC05 resolves into Sarajevo street; location/date card ngắn.
- **Beat 2 — narration-driven:** Franz + Sophie / royal car establish; car moves across frame.
- **Beat 3 — narration-driven:** Motorcade wide; crowd parallax; celebratory surface.
- **Beat 4 — narration-driven:** Subtle danger: suspicious figures/cutouts appear in depth, not overt horror.
- **Beat 5 — narration-driven:** Car approaches attack zone; tension rises; cut toward grenade attempt.

## Allowed/preferred on-screen text
- `SARAJEVO — 28 JUNE 1914`
- `FRANZ FERDINAND`

## Scene-specific risks — hard guards
- Do not duplicate Franz/Sophie if they are already baked into the key scene.
- Royal car must be grounded to the road plane.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC06`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC06 — Franz Ferdinand Arrives in Sarajevo.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC06_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC06_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC06_narrative_lock.md`.
5. Write `reports/SC06_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC06_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Thiết lập ngày 28/6/1914, Franz Ferdinand, Sarajevo/Bosnia và sự hiện diện của âm mưu ám sát.

INPUT:
SC05 flash/fuse chuyển thành nắng/ánh sáng trên Sarajevo street.

OUTPUT:
Viewer biết ai là mục tiêu, ở đâu, và danger is already present.

HANDOFF:
Motorcade tiếp tục → chuẩn bị failed bomb.

HERO COMPOSITION:
Royal car moving through Sarajevo with Franz/Sophie integrated into the motorcade; danger exists in depth, not as floating assassin stickers.

WORKING BEATS:
- **Beat 1 — narration-driven:** Flash từ SC05 resolves into Sarajevo street; location/date card ngắn.
- **Beat 2 — narration-driven:** Franz + Sophie / royal car establish; car moves across frame.
- **Beat 3 — narration-driven:** Motorcade wide; crowd parallax; celebratory surface.
- **Beat 4 — narration-driven:** Subtle danger: suspicious figures/cutouts appear in depth, not overt horror.
- **Beat 5 — narration-driven:** Car approaches attack zone; tension rises; cut toward grenade attempt.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p2_01_franz_arrives.png`
- `assets/scene_p2_02_motorcade_wide.png`
- `assets/archduke_in_formal_uniform.png`
- `assets/edwardian_duchess_in_a_carriage_seat.png`
- `assets/prop_royal_car.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/brooding_1910s_balkan_young_man.png`

TEXT OPTIONS:
- `SARAJEVO — 28 JUNE 1914`
- `FRANZ FERDINAND`

HARD GUARDS:
- Do not duplicate Franz/Sophie if they are already baked into the key scene.
- Royal car must be grounded to the road plane.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC06_final.mp4`
`reports/SC06_asset_audit.md`
`reports/SC06_narrative_lock.md`
`reports/SC06_composition_blueprint.md`
`reports/SC06_validation.md`
```

---
# SC07 — The Failed Bomb

- **Status:** READY FOR PREFLIGHT
- **Scene type:** ACTION / FAILED ATTACK
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC07`

## Narrative lock
- **Question / purpose:** Diễn tả lần ám sát đầu bằng grenade thất bại và Franz sống sót.
- **Input from previous scene:** SC06 motorcade đang tiến vào danger zone.
- **Viewer must understand by the end:** Viewer hiểu đã có một assassination attempt nhưng thất bại.
- **Next-scene handoff:** Chaos hạ nhiệt → Franz vẫn tiếp tục itinerary.

## Hero composition
One continuous street action: throw → miss → explosion behind → escape. Preserve directional continuity.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p2_03_failed_bomb.png`
- `assets/prop_grenade.png`
- `assets/prop_royal_car.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/archduke_in_formal_uniform.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Attacker/grenade setup; subject first, text minimal.
- **Beat 2 — narration-driven:** Grenade travels / misses; car continues.
- **Beat 3 — narration-driven:** Explosion/smoke behind; short camera impact, no gore.
- **Beat 4 — narration-driven:** Crowd reaction / motorcade escapes.
- **Beat 5 — narration-driven:** Franz reaction: angry/shaken but alive.
- **Beat 6 — narration-driven:** Calmer settle; transition to official speech/decision to continue.

## Allowed/preferred on-screen text
- `FAILED.`
- `HE SURVIVED.`

## Scene-specific risks — hard guards
- Grenade trajectory must be readable and consistent with car direction.
- No gore; explosion effect must match art style.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC07`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC07 — The Failed Bomb.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC07_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC07_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC07_narrative_lock.md`.
5. Write `reports/SC07_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC07_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Diễn tả lần ám sát đầu bằng grenade thất bại và Franz sống sót.

INPUT:
SC06 motorcade đang tiến vào danger zone.

OUTPUT:
Viewer hiểu đã có một assassination attempt nhưng thất bại.

HANDOFF:
Chaos hạ nhiệt → Franz vẫn tiếp tục itinerary.

HERO COMPOSITION:
One continuous street action: throw → miss → explosion behind → escape. Preserve directional continuity.

WORKING BEATS:
- **Beat 1 — narration-driven:** Attacker/grenade setup; subject first, text minimal.
- **Beat 2 — narration-driven:** Grenade travels / misses; car continues.
- **Beat 3 — narration-driven:** Explosion/smoke behind; short camera impact, no gore.
- **Beat 4 — narration-driven:** Crowd reaction / motorcade escapes.
- **Beat 5 — narration-driven:** Franz reaction: angry/shaken but alive.
- **Beat 6 — narration-driven:** Calmer settle; transition to official speech/decision to continue.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p2_03_failed_bomb.png`
- `assets/prop_grenade.png`
- `assets/prop_royal_car.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/archduke_in_formal_uniform.png`

TEXT OPTIONS:
- `FAILED.`
- `HE SURVIVED.`

HARD GUARDS:
- Grenade trajectory must be readable and consistent with car direction.
- No gore; explosion effect must match art style.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC07_final.mp4`
`reports/SC07_asset_audit.md`
`reports/SC07_narrative_lock.md`
`reports/SC07_composition_blueprint.md`
`reports/SC07_validation.md`
```

---
# SC08 — He Continues — Then the Wrong Turn

- **Status:** READY FOR PREFLIGHT
- **Scene type:** NARRATIVE / ROUTE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC08`

## Narrative lock
- **Question / purpose:** Cho thấy Franz vẫn đi đọc diễn văn/đi thăm người bị thương; quyết định này dẫn tới wrong turn.
- **Input from previous scene:** SC07 kết bằng failed attack nhưng Archduke vẫn sống.
- **Viewer must understand by the end:** Viewer hiểu absurd decision to continue, then route error sets up coincidence.
- **Next-scene handoff:** Car brakes near Princip/cafe.

## Hero composition
Official decision beat then one continuous route/motorcade beat; the wrong-turn arrow is anchored to a map/street graphic.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p2_04_speech_after_attack.png`
- `assets/scene_p2_05_wrong_turn.png`
- `assets/bg_austria_palace.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/prop_royal_car.png`
- `assets/archduke_in_formal_uniform.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Official/speech scene; calm after chaos.
- **Beat 2 — narration-driven:** Franz decides to continue / visit wounded; small route card.
- **Beat 3 — narration-driven:** Car returns to Sarajevo street; route overlay appears.
- **Beat 4 — narration-driven:** Wrong turn: route arrow takes incorrect branch; `WRONG TURN` after visual.
- **Beat 5 — narration-driven:** Car slows/brakes; camera reframes toward cafe corner.

## Allowed/preferred on-screen text
- `HE KEPT GOING.`
- `WRONG TURN.`

## Scene-specific risks — hard guards
- No GPS-app-looking UI.
- Route/arrow must be anchored to the route graphic and must not drift.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC08`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC08 — He Continues — Then the Wrong Turn.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC08_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC08_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC08_narrative_lock.md`.
5. Write `reports/SC08_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC08_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Cho thấy Franz vẫn đi đọc diễn văn/đi thăm người bị thương; quyết định này dẫn tới wrong turn.

INPUT:
SC07 kết bằng failed attack nhưng Archduke vẫn sống.

OUTPUT:
Viewer hiểu absurd decision to continue, then route error sets up coincidence.

HANDOFF:
Car brakes near Princip/cafe.

HERO COMPOSITION:
Official decision beat then one continuous route/motorcade beat; the wrong-turn arrow is anchored to a map/street graphic.

WORKING BEATS:
- **Beat 1 — narration-driven:** Official/speech scene; calm after chaos.
- **Beat 2 — narration-driven:** Franz decides to continue / visit wounded; small route card.
- **Beat 3 — narration-driven:** Car returns to Sarajevo street; route overlay appears.
- **Beat 4 — narration-driven:** Wrong turn: route arrow takes incorrect branch; `WRONG TURN` after visual.
- **Beat 5 — narration-driven:** Car slows/brakes; camera reframes toward cafe corner.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p2_04_speech_after_attack.png`
- `assets/scene_p2_05_wrong_turn.png`
- `assets/bg_austria_palace.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/prop_royal_car.png`
- `assets/archduke_in_formal_uniform.png`

TEXT OPTIONS:
- `HE KEPT GOING.`
- `WRONG TURN.`

HARD GUARDS:
- No GPS-app-looking UI.
- Route/arrow must be anchored to the route graphic and must not drift.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC08_final.mp4`
`reports/SC08_asset_audit.md`
`reports/SC08_narrative_lock.md`
`reports/SC08_composition_blueprint.md`
`reports/SC08_validation.md`
```

---
# SC09 — Princip, Bread, and the Shots

- **Status:** READY FOR PREFLIGHT
- **Scene type:** CHARACTER ACTION
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC09`

## Narrative lock
- **Question / purpose:** Payoff cho coincidence: Princip đang gần cafe, car dừng trước mặt, Princip nhận ra cơ hội và bắn.
- **Input from previous scene:** SC08 car vừa dừng sai chỗ.
- **Viewer must understand by the end:** Viewer hiểu coincidence dẫn trực tiếp tới assassination.
- **Next-scene handoff:** Shot impact transitions to newspaper/Europe shock.

## Hero composition
Princip foreground with bread → target enters eyeline → pose swap to weapon → shot. No duplicate Princip or car.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p2_06_princip_with_bread.png`
- `assets/scene_p2_07_target_appears.png`
- `assets/scene_p2_08_princip_shoots.png`
- `assets/brooding_revolutionary_with_bread.png`
- `assets/wwi_era_youth_aiming_pistol.png`
- `assets/prop_bread.png`
- `assets/prop_pistol.png`
- `assets/bg_sarajevo_cafe_corner.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Princip with bread; comic calm. Establish him first.
- **Beat 2 — narration-driven:** Car/target appears into his eyeline; reaction beat.
- **Beat 3 — narration-driven:** Recognition: Princip lowers bread / shifts to weapon pose.
- **Beat 4 — narration-driven:** Aim / tension; avoid long melodramatic hold.
- **Beat 5 — narration-driven:** Shots: muzzle flash + impact cue, no gore.
- **Beat 6 — narration-driven:** Freeze/shock → newspaper paper edge wipes in.

## Allowed/preferred on-screen text
- `PRINCIP`
- `THE TARGET CAME TO HIM.`

## Scene-specific risks — hard guards
- Do not morph bread pose into gun pose; use clean pose swap.
- No graphic wound imagery.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC09`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC09 — Princip, Bread, and the Shots.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC09_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC09_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC09_narrative_lock.md`.
5. Write `reports/SC09_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC09_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Payoff cho coincidence: Princip đang gần cafe, car dừng trước mặt, Princip nhận ra cơ hội và bắn.

INPUT:
SC08 car vừa dừng sai chỗ.

OUTPUT:
Viewer hiểu coincidence dẫn trực tiếp tới assassination.

HANDOFF:
Shot impact transitions to newspaper/Europe shock.

HERO COMPOSITION:
Princip foreground with bread → target enters eyeline → pose swap to weapon → shot. No duplicate Princip or car.

WORKING BEATS:
- **Beat 1 — narration-driven:** Princip with bread; comic calm. Establish him first.
- **Beat 2 — narration-driven:** Car/target appears into his eyeline; reaction beat.
- **Beat 3 — narration-driven:** Recognition: Princip lowers bread / shifts to weapon pose.
- **Beat 4 — narration-driven:** Aim / tension; avoid long melodramatic hold.
- **Beat 5 — narration-driven:** Shots: muzzle flash + impact cue, no gore.
- **Beat 6 — narration-driven:** Freeze/shock → newspaper paper edge wipes in.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p2_06_princip_with_bread.png`
- `assets/scene_p2_07_target_appears.png`
- `assets/scene_p2_08_princip_shoots.png`
- `assets/brooding_revolutionary_with_bread.png`
- `assets/wwi_era_youth_aiming_pistol.png`
- `assets/prop_bread.png`
- `assets/prop_pistol.png`
- `assets/bg_sarajevo_cafe_corner.png`

TEXT OPTIONS:
- `PRINCIP`
- `THE TARGET CAME TO HIM.`

HARD GUARDS:
- Do not morph bread pose into gun pose; use clean pose swap.
- No graphic wound imagery.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC09_final.mp4`
`reports/SC09_asset_audit.md`
`reports/SC09_narrative_lock.md`
`reports/SC09_composition_blueprint.md`
`reports/SC09_validation.md`
```

---
# SC10 — Breaking News — Europe Is Shocked

- **Status:** READY FOR PREFLIGHT
- **Scene type:** NEWS MONTAGE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 4 major environments
- **Foreground focal-actor budget:** max 3 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC10`

## Narrative lock
- **Question / purpose:** Cho thấy assassination lan thành tin tức toàn châu Âu; chuyển từ cá nhân sang crisis quốc tế.
- **Input from previous scene:** SC09 kết bằng shot/shock.
- **Viewer must understand by the end:** Viewer hiểu đây không còn là local incident; các capitals phản ứng.
- **Next-scene handoff:** Notifications/ultimatum energy mở sang July Crisis.

## Hero composition
Newspaper is the transition device; use 2–3 capital reactions max per composition, not a wall of mini-panels.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p2_09_newspaper_breaking_news.png`
- `assets/scene_p2_10_europe_shocked.png`
- `assets/prop_newspaper.png`
- `assets/bg_vienna_1914.png`
- `assets/bg_berlin_1914.png`
- `assets/bg_paris_1914.png`
- `assets/bg_st_petersburg_1914.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Newspaper slams into frame; breaking headline.
- **Beat 2 — narration-driven:** Paper copies / city-to-city montage; keep readable.
- **Beat 3 — narration-driven:** Vienna reaction.
- **Beat 4 — narration-driven:** Berlin reaction.
- **Beat 5 — narration-driven:** Paris/Russia reaction quick pair.
- **Beat 6 — narration-driven:** Europe-wide reaction composition; notification/chat motif begins.

## Allowed/preferred on-screen text
- `SARAJEVO!`
- `EUROPE REACTS.`

## Scene-specific risks — hard guards
- Do not use four empty city establishing shots in sequence.
- Newspapers must not contain invented detailed claims beyond the script.

## Composition rules
- Stay within **4 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **3 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC10`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC10 — Breaking News — Europe Is Shocked.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC10_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC10_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC10_narrative_lock.md`.
5. Write `reports/SC10_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC10_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Cho thấy assassination lan thành tin tức toàn châu Âu; chuyển từ cá nhân sang crisis quốc tế.

INPUT:
SC09 kết bằng shot/shock.

OUTPUT:
Viewer hiểu đây không còn là local incident; các capitals phản ứng.

HANDOFF:
Notifications/ultimatum energy mở sang July Crisis.

HERO COMPOSITION:
Newspaper is the transition device; use 2–3 capital reactions max per composition, not a wall of mini-panels.

WORKING BEATS:
- **Beat 1 — narration-driven:** Newspaper slams into frame; breaking headline.
- **Beat 2 — narration-driven:** Paper copies / city-to-city montage; keep readable.
- **Beat 3 — narration-driven:** Vienna reaction.
- **Beat 4 — narration-driven:** Berlin reaction.
- **Beat 5 — narration-driven:** Paris/Russia reaction quick pair.
- **Beat 6 — narration-driven:** Europe-wide reaction composition; notification/chat motif begins.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p2_09_newspaper_breaking_news.png`
- `assets/scene_p2_10_europe_shocked.png`
- `assets/prop_newspaper.png`
- `assets/bg_vienna_1914.png`
- `assets/bg_berlin_1914.png`
- `assets/bg_paris_1914.png`
- `assets/bg_st_petersburg_1914.png`

TEXT OPTIONS:
- `SARAJEVO!`
- `EUROPE REACTS.`

HARD GUARDS:
- Do not use four empty city establishing shots in sequence.
- Newspapers must not contain invented detailed claims beyond the script.

- Max 4 major visual worlds.
- Max 3 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC10_final.mp4`
`reports/SC10_asset_audit.md`
`reports/SC10_narrative_lock.md`
`reports/SC10_composition_blueprint.md`
`reports/SC10_validation.md`
```

---
# SC11 — July Crisis — The Group Chat Explodes

- **Status:** READY FOR PREFLIGHT
- **Scene type:** UI METAPHOR + CHARACTER
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC11`

## Narrative lock
- **Question / purpose:** Biến diplomatic escalation thành visual group-chat metaphor; Austria-Hungary confronts Serbia.
- **Input from previous scene:** SC10 Europe reaction turns into notifications.
- **Viewer must understand by the end:** Viewer hiểu Austria-Hungary blames Serbia and issues harsh demands.
- **Next-scene handoff:** Ultimatum rejection leads to declaration of war.

## Hero composition
One clean group-chat UI world with Austria-Hungary/Serbia as actors; UI supports, never replaces character storytelling.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p3_01_group_chat_blowup.png`
- `assets/scene_p3_02_austria_tags_serbia.png`
- `assets/austria-hungary_point.png`
- `assets/defiant_serbian_officer_with_flag_and_rifle.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Europe reaction collapses into group-chat UI.
- **Beat 2 — narration-driven:** Austria-Hungary enters / tags Serbia; label after character.
- **Beat 3 — narration-driven:** Ultimatum card appears; 2–3 concise demand icons, no paragraph.
- **Beat 4 — narration-driven:** Serbia reacts/refuses full terms.
- **Beat 5 — narration-driven:** Chat explodes / declaration cue begins.

## Allowed/preferred on-screen text
- `JULY CRISIS`
- `ULTIMATUM`

## Scene-specific risks — hard guards
- No fake `STATE XX` cards.
- Chat UI must not become the whole scene; characters remain readable.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC11`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC11 — July Crisis — The Group Chat Explodes.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC11_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC11_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC11_narrative_lock.md`.
5. Write `reports/SC11_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC11_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Biến diplomatic escalation thành visual group-chat metaphor; Austria-Hungary confronts Serbia.

INPUT:
SC10 Europe reaction turns into notifications.

OUTPUT:
Viewer hiểu Austria-Hungary blames Serbia and issues harsh demands.

HANDOFF:
Ultimatum rejection leads to declaration of war.

HERO COMPOSITION:
One clean group-chat UI world with Austria-Hungary/Serbia as actors; UI supports, never replaces character storytelling.

WORKING BEATS:
- **Beat 1 — narration-driven:** Europe reaction collapses into group-chat UI.
- **Beat 2 — narration-driven:** Austria-Hungary enters / tags Serbia; label after character.
- **Beat 3 — narration-driven:** Ultimatum card appears; 2–3 concise demand icons, no paragraph.
- **Beat 4 — narration-driven:** Serbia reacts/refuses full terms.
- **Beat 5 — narration-driven:** Chat explodes / declaration cue begins.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p3_01_group_chat_blowup.png`
- `assets/scene_p3_02_austria_tags_serbia.png`
- `assets/austria-hungary_point.png`
- `assets/defiant_serbian_officer_with_flag_and_rifle.png`

TEXT OPTIONS:
- `JULY CRISIS`
- `ULTIMATUM`

HARD GUARDS:
- No fake `STATE XX` cards.
- Chat UI must not become the whole scene; characters remain readable.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC11_final.mp4`
`reports/SC11_asset_audit.md`
`reports/SC11_narrative_lock.md`
`reports/SC11_composition_blueprint.md`
`reports/SC11_validation.md`
```

---
# SC12 — Austria Declares War — Russia Mobilizes

- **Status:** READY FOR PREFLIGHT
- **Scene type:** MAP ESCALATION + CHARACTER
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC12`

## Narrative lock
- **Question / purpose:** Chuyển từ ultimatum sang 28/7 declaration; Russia steps in for Serbia.
- **Input from previous scene:** SC11 ends with failed ultimatum / declaration cue.
- **Viewer must understand by the end:** Viewer hiểu local Austria–Serbia conflict immediately pulls in Russia.
- **Next-scene handoff:** Germany notices Russian mobilization.

## Hero composition
Austria–Serbia conflict expands on one Europe map; Russia enters and mobilization spreads. Geographic escalation is the hero.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p3_02_austria_tags_serbia.png`
- `assets/scene_p3_03_russia_steps_in.png`
- `assets/austro_hungarian_officer_proclaims_war.png`
- `assets/russia_salute.png`
- `assets/russia_point.png`
- `assets/prop_telegram.png`
- `assets/bg_euro_map_new.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** War declaration document/telegram lands.
- **Beat 2 — narration-driven:** Austria-Hungary confronts Serbia; border pulse.
- **Beat 3 — narration-driven:** Russia character enters.
- **Beat 4 — narration-driven:** Russia mobilization: pose/rail/troop cue.
- **Beat 5 — narration-driven:** Map shows pressure widening.
- **Beat 6 — narration-driven:** Germany character/marker enters edge of frame observing Russia.

## Allowed/preferred on-screen text
- `28 JULY 1914`
- `RUSSIA MOBILIZES`

## Scene-specific risks — hard guards
- Do not jump from Austria/Serbia to Russia on unrelated backgrounds; use a continuous geographic escalation.
- Map overlays anchored.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC12`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC12 — Austria Declares War — Russia Mobilizes.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC12_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC12_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC12_narrative_lock.md`.
5. Write `reports/SC12_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC12_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Chuyển từ ultimatum sang 28/7 declaration; Russia steps in for Serbia.

INPUT:
SC11 ends with failed ultimatum / declaration cue.

OUTPUT:
Viewer hiểu local Austria–Serbia conflict immediately pulls in Russia.

HANDOFF:
Germany notices Russian mobilization.

HERO COMPOSITION:
Austria–Serbia conflict expands on one Europe map; Russia enters and mobilization spreads. Geographic escalation is the hero.

WORKING BEATS:
- **Beat 1 — narration-driven:** War declaration document/telegram lands.
- **Beat 2 — narration-driven:** Austria-Hungary confronts Serbia; border pulse.
- **Beat 3 — narration-driven:** Russia character enters.
- **Beat 4 — narration-driven:** Russia mobilization: pose/rail/troop cue.
- **Beat 5 — narration-driven:** Map shows pressure widening.
- **Beat 6 — narration-driven:** Germany character/marker enters edge of frame observing Russia.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p3_02_austria_tags_serbia.png`
- `assets/scene_p3_03_russia_steps_in.png`
- `assets/austro_hungarian_officer_proclaims_war.png`
- `assets/russia_salute.png`
- `assets/russia_point.png`
- `assets/prop_telegram.png`
- `assets/bg_euro_map_new.png`

TEXT OPTIONS:
- `28 JULY 1914`
- `RUSSIA MOBILIZES`

HARD GUARDS:
- Do not jump from Austria/Serbia to Russia on unrelated backgrounds; use a continuous geographic escalation.
- Map overlays anchored.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC12_final.mp4`
`reports/SC12_asset_audit.md`
`reports/SC12_narrative_lock.md`
`reports/SC12_composition_blueprint.md`
`reports/SC12_validation.md`
```

---
# SC13 — Germany Declares War on Russia and France

- **Status:** READY FOR PREFLIGHT
- **Scene type:** DECLARATION MONTAGE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC13`

## Narrative lock
- **Question / purpose:** Diễn tả escalation 1/8 và 3/8; Germany threatens Russia then declarations stack.
- **Input from previous scene:** SC12 ends with Germany reacting to Russian mobilization.
- **Viewer must understand by the end:** Viewer hiểu crisis has become great-power war.
- **Next-scene handoff:** Germany now needs a plan to hit France quickly → Schlieffen.

## Hero composition
Germany vs Russia, then Germany vs France; declarations are the hero, with date cards only after visual pairing is established.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p3_04_germany_threatens_russia.png`
- `assets/scene_p3_05_germany_declares_war.png`
- `assets/germany_idle.png`
- `assets/germany_point.png`
- `assets/germany_angry.png`
- `assets/russia_react.png`
- `assets/french_react.png`
- `assets/prop_telegram.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Germany enters large; Russia opposite.
- **Beat 2 — narration-driven:** Threat/warning telegram; Russia does not stand down.
- **Beat 3 — narration-driven:** `1 AUG` declaration vs Russia.
- **Beat 4 — narration-driven:** France appears; Germany pivots.
- **Beat 5 — narration-driven:** `3 AUG` declaration vs France.
- **Beat 6 — narration-driven:** Map arrows/war-plan papers enter; transition to strategy.

## Allowed/preferred on-screen text
- `1 AUG — WAR WITH RUSSIA`
- `3 AUG — WAR WITH FRANCE`

## Scene-specific risks — hard guards
- Keep dates and targets unambiguous.
- Do not overload with telegram cards.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC13`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC13 — Germany Declares War on Russia and France.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC13_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC13_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC13_narrative_lock.md`.
5. Write `reports/SC13_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC13_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Diễn tả escalation 1/8 và 3/8; Germany threatens Russia then declarations stack.

INPUT:
SC12 ends with Germany reacting to Russian mobilization.

OUTPUT:
Viewer hiểu crisis has become great-power war.

HANDOFF:
Germany now needs a plan to hit France quickly → Schlieffen.

HERO COMPOSITION:
Germany vs Russia, then Germany vs France; declarations are the hero, with date cards only after visual pairing is established.

WORKING BEATS:
- **Beat 1 — narration-driven:** Germany enters large; Russia opposite.
- **Beat 2 — narration-driven:** Threat/warning telegram; Russia does not stand down.
- **Beat 3 — narration-driven:** `1 AUG` declaration vs Russia.
- **Beat 4 — narration-driven:** France appears; Germany pivots.
- **Beat 5 — narration-driven:** `3 AUG` declaration vs France.
- **Beat 6 — narration-driven:** Map arrows/war-plan papers enter; transition to strategy.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p3_04_germany_threatens_russia.png`
- `assets/scene_p3_05_germany_declares_war.png`
- `assets/germany_idle.png`
- `assets/germany_point.png`
- `assets/germany_angry.png`
- `assets/russia_react.png`
- `assets/french_react.png`
- `assets/prop_telegram.png`

TEXT OPTIONS:
- `1 AUG — WAR WITH RUSSIA`
- `3 AUG — WAR WITH FRANCE`

HARD GUARDS:
- Keep dates and targets unambiguous.
- Do not overload with telegram cards.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC13_final.mp4`
`reports/SC13_asset_audit.md`
`reports/SC13_narrative_lock.md`
`reports/SC13_composition_blueprint.md`
`reports/SC13_validation.md`
```

---
# SC14 — The Schlieffen Plan

- **Status:** READY FOR PREFLIGHT
- **Scene type:** MAP STRATEGY
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC14`

## Narrative lock
- **Question / purpose:** Giải thích chiến lược Đức: đánh France nhanh rồi quay sang Russia; route via Belgium.
- **Input from previous scene:** SC13 ends with Germany needing a two-front solution.
- **Viewer must understand by the end:** Viewer hiểu why Germany chooses Belgium route.
- **Next-scene handoff:** Belgium neutrality becomes next moral/political trigger.

## Hero composition
Schlieffen map is the hero. Exact anchored route through Belgium; no floating country characters on the map.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p3_06_schlieffen_map_action.png`
- `assets/bg_euro_map_new.png`
- `assets/germany_present.png`
- `assets/germany_point.png`
- `assets/prop_train.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Germany presents map; `SCHLIEFFEN PLAN` after map appears.
- **Beat 2 — narration-driven:** Arrow sweeps through Belgium toward France.
- **Beat 3 — narration-driven:** Secondary arrow/clock logic: France first.
- **Beat 4 — narration-driven:** Map pans east toward Russia: `THEN TURN EAST` cue.
- **Beat 5 — narration-driven:** Belgium highlighted with neutrality cue.
- **Beat 6 — narration-driven:** German arrow crosses Belgium border; cut to invasion.

## Allowed/preferred on-screen text
- `SCHLIEFFEN PLAN`
- `FRANCE FIRST.`
- `THEN RUSSIA.`

## Scene-specific risks — hard guards
- No drifting route arrows.
- Belgium must be clearly identified before the route crosses it.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC14`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC14 — The Schlieffen Plan.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC14_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC14_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC14_narrative_lock.md`.
5. Write `reports/SC14_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC14_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích chiến lược Đức: đánh France nhanh rồi quay sang Russia; route via Belgium.

INPUT:
SC13 ends with Germany needing a two-front solution.

OUTPUT:
Viewer hiểu why Germany chooses Belgium route.

HANDOFF:
Belgium neutrality becomes next moral/political trigger.

HERO COMPOSITION:
Schlieffen map is the hero. Exact anchored route through Belgium; no floating country characters on the map.

WORKING BEATS:
- **Beat 1 — narration-driven:** Germany presents map; `SCHLIEFFEN PLAN` after map appears.
- **Beat 2 — narration-driven:** Arrow sweeps through Belgium toward France.
- **Beat 3 — narration-driven:** Secondary arrow/clock logic: France first.
- **Beat 4 — narration-driven:** Map pans east toward Russia: `THEN TURN EAST` cue.
- **Beat 5 — narration-driven:** Belgium highlighted with neutrality cue.
- **Beat 6 — narration-driven:** German arrow crosses Belgium border; cut to invasion.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p3_06_schlieffen_map_action.png`
- `assets/bg_euro_map_new.png`
- `assets/germany_present.png`
- `assets/germany_point.png`
- `assets/prop_train.png`

TEXT OPTIONS:
- `SCHLIEFFEN PLAN`
- `FRANCE FIRST.`
- `THEN RUSSIA.`

HARD GUARDS:
- No drifting route arrows.
- Belgium must be clearly identified before the route crosses it.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC14_final.mp4`
`reports/SC14_asset_audit.md`
`reports/SC14_narrative_lock.md`
`reports/SC14_composition_blueprint.md`
`reports/SC14_validation.md`
```

---
# SC15 — Belgium Is Invaded — Britain Puts Down the Tea

- **Status:** READY FOR PREFLIGHT
- **Scene type:** CHARACTER REACTION + MAP
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC15`

## Narrative lock
- **Question / purpose:** Cho thấy Belgium bị xâm phạm trung lập; Britain reacts and enters war on 4/8.
- **Input from previous scene:** SC14 German arrow crosses Belgium.
- **Viewer must understand by the end:** Viewer hiểu violation of Belgian neutrality triggers Britain’s entry.
- **Next-scene handoff:** War is now fully continental; SC16 expands scale.

## Hero composition
Belgium invasion → Britain tea reaction in two coherent worlds; Britain is the hero actor, not the map.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p3_07_belgium_invaded.png`
- `assets/scene_p3_08_britain_spits_tea.png`
- `assets/smug_british_officer_sipping_tea.png`
- `assets/startled_british_officer_in_defensive_pose.png`
- `assets/pointing_british_officer_in_uniform.png`
- `assets/prop_tea_cup.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Belgium invasion visual; neutrality sign/label.
- **Beat 2 — narration-driven:** Britain calm with tea; subject establishes.
- **Beat 3 — narration-driven:** Britain sees invasion → react/spit/tea drop beat.
- **Beat 4 — narration-driven:** Britain shifts react→angry/point pose.
- **Beat 5 — narration-driven:** `4 AUG — BRITAIN ENTERS THE WAR` after action.
- **Beat 6 — narration-driven:** Camera/map pulls out; recruitment/poster noise begins.

## Allowed/preferred on-screen text
- `BELGIUM: NEUTRAL`
- `4 AUG — BRITAIN ENTERS THE WAR`

## Scene-specific risks — hard guards
- Britain tea gag must read before the text explains it.
- No clipped boots / floating Britain.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC15`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC15 — Belgium Is Invaded — Britain Puts Down the Tea.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC15_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC15_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC15_narrative_lock.md`.
5. Write `reports/SC15_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC15_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Cho thấy Belgium bị xâm phạm trung lập; Britain reacts and enters war on 4/8.

INPUT:
SC14 German arrow crosses Belgium.

OUTPUT:
Viewer hiểu violation of Belgian neutrality triggers Britain’s entry.

HANDOFF:
War is now fully continental; SC16 expands scale.

HERO COMPOSITION:
Belgium invasion → Britain tea reaction in two coherent worlds; Britain is the hero actor, not the map.

WORKING BEATS:
- **Beat 1 — narration-driven:** Belgium invasion visual; neutrality sign/label.
- **Beat 2 — narration-driven:** Britain calm with tea; subject establishes.
- **Beat 3 — narration-driven:** Britain sees invasion → react/spit/tea drop beat.
- **Beat 4 — narration-driven:** Britain shifts react→angry/point pose.
- **Beat 5 — narration-driven:** `4 AUG — BRITAIN ENTERS THE WAR` after action.
- **Beat 6 — narration-driven:** Camera/map pulls out; recruitment/poster noise begins.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p3_07_belgium_invaded.png`
- `assets/scene_p3_08_britain_spits_tea.png`
- `assets/smug_british_officer_sipping_tea.png`
- `assets/startled_british_officer_in_defensive_pose.png`
- `assets/pointing_british_officer_in_uniform.png`
- `assets/prop_tea_cup.png`

TEXT OPTIONS:
- `BELGIUM: NEUTRAL`
- `4 AUG — BRITAIN ENTERS THE WAR`

HARD GUARDS:
- Britain tea gag must read before the text explains it.
- No clipped boots / floating Britain.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC15_final.mp4`
`reports/SC15_asset_audit.md`
`reports/SC15_narrative_lock.md`
`reports/SC15_composition_blueprint.md`
`reports/SC15_validation.md`
```

---
# SC16 — The Whole Server Joins

- **Status:** READY FOR PREFLIGHT
- **Scene type:** MOBILIZATION MONTAGE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 3 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC16`

## Narrative lock
- **Question / purpose:** Chốt Part 3: recruitment, blocs, mobilization, conflict now a full-scale European/world war.
- **Input from previous scene:** SC15 Britain has joined.
- **Viewer must understand by the end:** Viewer hiểu two major camps and war officially broadens.
- **Next-scene handoff:** Political explainer transitions into battlefield reality.

## Hero composition
Mobilization scale-up: posters → blocs → trains/troops → wide war composition. Keep only 3 major visual worlds.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p3_09_war_posters_everywhere.png`
- `assets/scene_p3_10_world_war_begins.png`
- `assets/scene_p1_09_prewar_posters.png`
- `assets/stern_imperial_officer_mobilize_poster.png`
- `assets/ottoman_military_officer_character_illustration.png`
- `assets/wwi_italian_bersaglieri_officer.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Recruitment posters multiply; poster wall motion.
- **Beat 2 — narration-driven:** Entente lineup / map side.
- **Beat 3 — narration-driven:** Central Powers lineup / map side.
- **Beat 4 — narration-driven:** Mobilization trains/troops / arrows across Europe.
- **Beat 5 — narration-driven:** Wide `WORLD WAR` composition; scale peaks.
- **Beat 6 — narration-driven:** Map texture dissolves into battlefield mud/smoke.

## Allowed/preferred on-screen text
- `EUROPE GOES TO WAR`
- `TWO CAMPS. ONE CONTINENT.`

## Scene-specific risks — hard guards
- No poster wall held for most of the scene.
- No 10-character lineup.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **3 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC16`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC16 — The Whole Server Joins.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC16_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC16_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC16_narrative_lock.md`.
5. Write `reports/SC16_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC16_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Chốt Part 3: recruitment, blocs, mobilization, conflict now a full-scale European/world war.

INPUT:
SC15 Britain has joined.

OUTPUT:
Viewer hiểu two major camps and war officially broadens.

HANDOFF:
Political explainer transitions into battlefield reality.

HERO COMPOSITION:
Mobilization scale-up: posters → blocs → trains/troops → wide war composition. Keep only 3 major visual worlds.

WORKING BEATS:
- **Beat 1 — narration-driven:** Recruitment posters multiply; poster wall motion.
- **Beat 2 — narration-driven:** Entente lineup / map side.
- **Beat 3 — narration-driven:** Central Powers lineup / map side.
- **Beat 4 — narration-driven:** Mobilization trains/troops / arrows across Europe.
- **Beat 5 — narration-driven:** Wide `WORLD WAR` composition; scale peaks.
- **Beat 6 — narration-driven:** Map texture dissolves into battlefield mud/smoke.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p3_09_war_posters_everywhere.png`
- `assets/scene_p3_10_world_war_begins.png`
- `assets/scene_p1_09_prewar_posters.png`
- `assets/stern_imperial_officer_mobilize_poster.png`
- `assets/ottoman_military_officer_character_illustration.png`
- `assets/wwi_italian_bersaglieri_officer.png`

TEXT OPTIONS:
- `EUROPE GOES TO WAR`
- `TWO CAMPS. ONE CONTINENT.`

HARD GUARDS:
- No poster wall held for most of the scene.
- No 10-character lineup.

- Max 3 major visual worlds.
- Max 3 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC16_final.mp4`
`reports/SC16_asset_audit.md`
`reports/SC16_narrative_lock.md`
`reports/SC16_composition_blueprint.md`
`reports/SC16_validation.md`
```

---
# SC17 — The Marne — The Quick War Fails

- **Status:** READY FOR PREFLIGHT
- **Scene type:** BATTLE + MAP
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC17`

## Narrative lock
- **Question / purpose:** Cho thấy kỳ vọng `home by Christmas` sụp đổ khi German advance bị chặn ở Marne và front freezes.
- **Input from previous scene:** SC16 war begins at continental scale.
- **Viewer must understand by the end:** Viewer hiểu quick victory failed; stalemate begins.
- **Next-scene handoff:** Both sides dig in → SC18 trench system.

## Hero composition
Fast advance → battlefield collision → front freezes. Map/front-line transition must visibly slow down.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p4_04_marne_stalemate.png`
- `assets/bg_marne_battlefield.png`
- `assets/bg_western_front_wide.png`
- `assets/running_wwi_cartoon_soldier.png`
- `assets/prop_artillery.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Optimistic fast-war cue / advancing arrows.
- **Beat 2 — narration-driven:** Marne battlefield; advance slows.
- **Beat 3 — narration-driven:** Opposing forces collide / artillery.
- **Beat 4 — narration-driven:** Map/front line stops moving.
- **Beat 5 — narration-driven:** Headline `STALEMATE`.
- **Beat 6 — narration-driven:** Soldiers begin digging / ground cutaway transition.

## Allowed/preferred on-screen text
- `HOME BY CHRISTMAS?`
- `STALEMATE.`

## Scene-specific risks — hard guards
- Do not imply trenches instantly appear at Marne.
- Front-line motion must visibly stop.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC17`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC17 — The Marne — The Quick War Fails.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC17_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC17_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC17_narrative_lock.md`.
5. Write `reports/SC17_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC17_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Cho thấy kỳ vọng `home by Christmas` sụp đổ khi German advance bị chặn ở Marne và front freezes.

INPUT:
SC16 war begins at continental scale.

OUTPUT:
Viewer hiểu quick victory failed; stalemate begins.

HANDOFF:
Both sides dig in → SC18 trench system.

HERO COMPOSITION:
Fast advance → battlefield collision → front freezes. Map/front-line transition must visibly slow down.

WORKING BEATS:
- **Beat 1 — narration-driven:** Optimistic fast-war cue / advancing arrows.
- **Beat 2 — narration-driven:** Marne battlefield; advance slows.
- **Beat 3 — narration-driven:** Opposing forces collide / artillery.
- **Beat 4 — narration-driven:** Map/front line stops moving.
- **Beat 5 — narration-driven:** Headline `STALEMATE`.
- **Beat 6 — narration-driven:** Soldiers begin digging / ground cutaway transition.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p4_04_marne_stalemate.png`
- `assets/bg_marne_battlefield.png`
- `assets/bg_western_front_wide.png`
- `assets/running_wwi_cartoon_soldier.png`
- `assets/prop_artillery.png`

TEXT OPTIONS:
- `HOME BY CHRISTMAS?`
- `STALEMATE.`

HARD GUARDS:
- Do not imply trenches instantly appear at Marne.
- Front-line motion must visibly stop.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC17_final.mp4`
`reports/SC17_asset_audit.md`
`reports/SC17_narrative_lock.md`
`reports/SC17_composition_blueprint.md`
`reports/SC17_validation.md`
```

---
# SC18 — A Trench Line Across the West

- **Status:** READY FOR PREFLIGHT
- **Scene type:** MAP → ENVIRONMENT
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC18`

## Narrative lock
- **Question / purpose:** Giải thích trench system dài từ Switzerland tới North Sea và vì sao hai bên đào hào.
- **Input from previous scene:** SC17 ends with soldiers digging.
- **Viewer must understand by the end:** Viewer hiểu trench warfare là system, không phải một trench đơn lẻ.
- **Next-scene handoff:** Zoom into daily trench life.

## Hero composition
Western Front scale first, then trench construction, then enter the trench. No slideshow of unrelated trench backgrounds.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/bg_western_front_wide.png`
- `assets/bg_trench_day.png`
- `assets/bg_trench_night.png`
- `assets/prop_barbed_wire.png`
- `assets/prop_sandbags.png`
- `assets/crouching_wwi_soldier_with_rifle.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Wide Western Front map/line.
- **Beat 2 — narration-driven:** Trench line extends across frame/map.
- **Beat 3 — narration-driven:** Cutaway/foreground sandbags + barbed wire build up.
- **Beat 4 — narration-driven:** Day trench view; soldiers settle.
- **Beat 5 — narration-driven:** Camera pushes down into trench; ambient tone becomes miserable.

## Allowed/preferred on-screen text
- `TRENCH WARFARE`
- `FROM SWITZERLAND TO THE NORTH SEA`

## Scene-specific risks — hard guards
- Do not use map overlays in screen space.
- Trench build should feel continuous.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC18`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC18 — A Trench Line Across the West.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC18_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC18_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC18_narrative_lock.md`.
5. Write `reports/SC18_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC18_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích trench system dài từ Switzerland tới North Sea và vì sao hai bên đào hào.

INPUT:
SC17 ends with soldiers digging.

OUTPUT:
Viewer hiểu trench warfare là system, không phải một trench đơn lẻ.

HANDOFF:
Zoom into daily trench life.

HERO COMPOSITION:
Western Front scale first, then trench construction, then enter the trench. No slideshow of unrelated trench backgrounds.

WORKING BEATS:
- **Beat 1 — narration-driven:** Wide Western Front map/line.
- **Beat 2 — narration-driven:** Trench line extends across frame/map.
- **Beat 3 — narration-driven:** Cutaway/foreground sandbags + barbed wire build up.
- **Beat 4 — narration-driven:** Day trench view; soldiers settle.
- **Beat 5 — narration-driven:** Camera pushes down into trench; ambient tone becomes miserable.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/bg_western_front_wide.png`
- `assets/bg_trench_day.png`
- `assets/bg_trench_night.png`
- `assets/prop_barbed_wire.png`
- `assets/prop_sandbags.png`
- `assets/crouching_wwi_soldier_with_rifle.png`

TEXT OPTIONS:
- `TRENCH WARFARE`
- `FROM SWITZERLAND TO THE NORTH SEA`

HARD GUARDS:
- Do not use map overlays in screen space.
- Trench build should feel continuous.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC18_final.mp4`
`reports/SC18_asset_audit.md`
`reports/SC18_narrative_lock.md`
`reports/SC18_composition_blueprint.md`
`reports/SC18_validation.md`
```

---
# SC19 — Mud, Rats, and Misery

- **Status:** READY FOR PREFLIGHT
- **Scene type:** ENVIRONMENT / DAILY LIFE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC19`

## Narrative lock
- **Question / purpose:** Cho viewer trải nghiệm trench life: mud, trench foot, rats, boredom, exhaustion.
- **Input from previous scene:** SC18 zoomed inside trench.
- **Viewer must understand by the end:** Viewer understands suffering even when no attack is happening.
- **Next-scene handoff:** Boredom breaks with command to go over the top.

## Hero composition
One trench environment across day/night progression; mud/rats/exhaustion are environmental micro-actions, not separate slides.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p4_02_trench_life_mud_rats.png`
- `assets/bg_trench_day.png`
- `assets/bg_trench_night.png`
- `assets/weary_wounded_wwi_soldier.png`
- `assets/wwi_field_medic_cartoon_cutout.png`
- `assets/skeptical_wwi_soldier_sprite.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Mud/water at boots; character grounding emphasized.
- **Beat 2 — narration-driven:** Rat/environment gag; subtle movement.
- **Beat 3 — narration-driven:** Exhausted soldier / trench foot implication, no gore.
- **Beat 4 — narration-driven:** Night/boredom/cold beat; slower pacing.
- **Beat 5 — narration-driven:** Officer/whistle/order interrupts calm.
- **Beat 6 — narration-driven:** Soldiers climb ladder → cut to no man's land.

## Allowed/preferred on-screen text
- `THE WORST CAMPING TRIP IN HISTORY`
- `MUD. RATS. BOREDOM.`

## Scene-specific risks — hard guards
- No gore or gross-out close-ups.
- Keep environmental continuity; day/night change should not reset composition.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC19`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC19 — Mud, Rats, and Misery.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC19_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC19_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC19_narrative_lock.md`.
5. Write `reports/SC19_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC19_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Cho viewer trải nghiệm trench life: mud, trench foot, rats, boredom, exhaustion.

INPUT:
SC18 zoomed inside trench.

OUTPUT:
Viewer understands suffering even when no attack is happening.

HANDOFF:
Boredom breaks with command to go over the top.

HERO COMPOSITION:
One trench environment across day/night progression; mud/rats/exhaustion are environmental micro-actions, not separate slides.

WORKING BEATS:
- **Beat 1 — narration-driven:** Mud/water at boots; character grounding emphasized.
- **Beat 2 — narration-driven:** Rat/environment gag; subtle movement.
- **Beat 3 — narration-driven:** Exhausted soldier / trench foot implication, no gore.
- **Beat 4 — narration-driven:** Night/boredom/cold beat; slower pacing.
- **Beat 5 — narration-driven:** Officer/whistle/order interrupts calm.
- **Beat 6 — narration-driven:** Soldiers climb ladder → cut to no man's land.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p4_02_trench_life_mud_rats.png`
- `assets/bg_trench_day.png`
- `assets/bg_trench_night.png`
- `assets/weary_wounded_wwi_soldier.png`
- `assets/wwi_field_medic_cartoon_cutout.png`
- `assets/skeptical_wwi_soldier_sprite.png`

TEXT OPTIONS:
- `THE WORST CAMPING TRIP IN HISTORY`
- `MUD. RATS. BOREDOM.`

HARD GUARDS:
- No gore or gross-out close-ups.
- Keep environmental continuity; day/night change should not reset composition.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC19_final.mp4`
`reports/SC19_asset_audit.md`
`reports/SC19_narrative_lock.md`
`reports/SC19_composition_blueprint.md`
`reports/SC19_validation.md`
```

---
# SC20 — Over the Top — Machine Guns Win

- **Status:** READY FOR PREFLIGHT
- **Scene type:** BATTLE / ATTRITION
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC20`

## Narrative lock
- **Question / purpose:** Giải thích brutal mismatch: 19th-century assault tactics vs machine guns; attrition/Verdun imagery.
- **Input from previous scene:** SC19 soldiers climb out.
- **Viewer must understand by the end:** Viewer understands why frontal attacks repeatedly fail and casualties mount.
- **Next-scene handoff:** Necessity for new technology leads to gas/tanks/planes.

## Hero composition
One no-man’s-land attack world, then attrition/Verdun payoff. Machine gun reveal is the visual turn.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p4_01_over_the_top_charge.png`
- `assets/scene_p4_03_machine_gun_massacre.png`
- `assets/scene_p4_05_verdun_signpost.png`
- `assets/bg_no_mans_land.png`
- `assets/bg_verdun_battlefield.png`
- `assets/prop_machine_gun.png`
- `assets/prop_rifle.png`
- `assets/marching_wwi_tommy_soldier.png`
- `assets/running_wwi_cartoon_soldier.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Charge begins.
- **Beat 2 — narration-driven:** Machine gun reveal.
- **Beat 3 — narration-driven:** Muzzle flash/recoil/smoke; soldiers stop/duck/fall offscreen, no gore.
- **Beat 4 — narration-driven:** Looping attrition montage; same ground gained/lost.
- **Beat 5 — narration-driven:** Verdun signpost / devastated field.
- **Beat 6 — narration-driven:** Headline contrast `OLD TACTICS. MODERN FIREPOWER.` → gas cloud tease.

## Allowed/preferred on-screen text
- `OVER THE TOP`
- `OLD TACTICS. MODERN FIREPOWER.`

## Scene-specific risks — hard guards
- No gore.
- Do not glamorize charging or machine-gun fire.
- Do not add low-quality flat weapon props if key-scene art already contains them.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC20`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC20 — Over the Top — Machine Guns Win.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC20_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC20_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC20_narrative_lock.md`.
5. Write `reports/SC20_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC20_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích brutal mismatch: 19th-century assault tactics vs machine guns; attrition/Verdun imagery.

INPUT:
SC19 soldiers climb out.

OUTPUT:
Viewer understands why frontal attacks repeatedly fail and casualties mount.

HANDOFF:
Necessity for new technology leads to gas/tanks/planes.

HERO COMPOSITION:
One no-man’s-land attack world, then attrition/Verdun payoff. Machine gun reveal is the visual turn.

WORKING BEATS:
- **Beat 1 — narration-driven:** Charge begins.
- **Beat 2 — narration-driven:** Machine gun reveal.
- **Beat 3 — narration-driven:** Muzzle flash/recoil/smoke; soldiers stop/duck/fall offscreen, no gore.
- **Beat 4 — narration-driven:** Looping attrition montage; same ground gained/lost.
- **Beat 5 — narration-driven:** Verdun signpost / devastated field.
- **Beat 6 — narration-driven:** Headline contrast `OLD TACTICS. MODERN FIREPOWER.` → gas cloud tease.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p4_01_over_the_top_charge.png`
- `assets/scene_p4_03_machine_gun_massacre.png`
- `assets/scene_p4_05_verdun_signpost.png`
- `assets/bg_no_mans_land.png`
- `assets/bg_verdun_battlefield.png`
- `assets/prop_machine_gun.png`
- `assets/prop_rifle.png`
- `assets/marching_wwi_tommy_soldier.png`
- `assets/running_wwi_cartoon_soldier.png`

TEXT OPTIONS:
- `OVER THE TOP`
- `OLD TACTICS. MODERN FIREPOWER.`

HARD GUARDS:
- No gore.
- Do not glamorize charging or machine-gun fire.
- Do not add low-quality flat weapon props if key-scene art already contains them.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC20_final.mp4`
`reports/SC20_asset_audit.md`
`reports/SC20_narrative_lock.md`
`reports/SC20_composition_blueprint.md`
`reports/SC20_validation.md`
```

---
# SC21 — Poison Gas

- **Status:** READY FOR PREFLIGHT
- **Scene type:** ATMOSPHERIC BATTLE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC21`

## Narrative lock
- **Question / purpose:** Giới thiệu chemical warfare / gas masks như một attempt to break stalemate.
- **Input from previous scene:** SC20 ends with gas cloud tease.
- **Viewer must understand by the end:** Viewer understands gas adds new horror but does not magically end stalemate.
- **Next-scene handoff:** Tank silhouette enters through smoke.

## Hero composition
Gas cloud is the hero effect; silhouettes/masks emerge from it. Avoid neon-green game look.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p6_01_gas_mask_horror.png`
- `assets/bg_gas_attack_field.png`
- `assets/wwi_gas_mask_soldier_with_bayonet.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Gas cloud rolls in; subject not yet fully visible.
- **Beat 2 — narration-driven:** Soldiers react / masks come into view.
- **Beat 3 — narration-driven:** Gas-mask soldier foreground; eerie slow push.
- **Beat 4 — narration-driven:** Gas spreads across battlefield; visibility drops.
- **Beat 5 — narration-driven:** Headline `POISON GAS`.
- **Beat 6 — narration-driven:** Dark armored silhouette emerges through haze.

## Allowed/preferred on-screen text
- `POISON GAS`
- `A NEW KIND OF WAR.`

## Scene-specific risks — hard guards
- Gas must be visually clear without neon green.
- Do not use dense particle effects that slow render without storytelling value.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC21`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC21 — Poison Gas.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC21_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC21_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC21_narrative_lock.md`.
5. Write `reports/SC21_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC21_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giới thiệu chemical warfare / gas masks như một attempt to break stalemate.

INPUT:
SC20 ends with gas cloud tease.

OUTPUT:
Viewer understands gas adds new horror but does not magically end stalemate.

HANDOFF:
Tank silhouette enters through smoke.

HERO COMPOSITION:
Gas cloud is the hero effect; silhouettes/masks emerge from it. Avoid neon-green game look.

WORKING BEATS:
- **Beat 1 — narration-driven:** Gas cloud rolls in; subject not yet fully visible.
- **Beat 2 — narration-driven:** Soldiers react / masks come into view.
- **Beat 3 — narration-driven:** Gas-mask soldier foreground; eerie slow push.
- **Beat 4 — narration-driven:** Gas spreads across battlefield; visibility drops.
- **Beat 5 — narration-driven:** Headline `POISON GAS`.
- **Beat 6 — narration-driven:** Dark armored silhouette emerges through haze.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p6_01_gas_mask_horror.png`
- `assets/bg_gas_attack_field.png`
- `assets/wwi_gas_mask_soldier_with_bayonet.png`

TEXT OPTIONS:
- `POISON GAS`
- `A NEW KIND OF WAR.`

HARD GUARDS:
- Gas must be visually clear without neon green.
- Do not use dense particle effects that slow render without storytelling value.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC21_final.mp4`
`reports/SC21_asset_audit.md`
`reports/SC21_narrative_lock.md`
`reports/SC21_composition_blueprint.md`
`reports/SC21_validation.md`
```

---
# SC22 — The Mark I Tank

- **Status:** READY FOR PREFLIGHT
- **Scene type:** HERO VEHICLE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC22`

## Narrative lock
- **Question / purpose:** Giới thiệu British tank như attempt phá trench deadlock; intimidating but early reliability limited.
- **Input from previous scene:** SC21 smoke hides emerging armored silhouette.
- **Viewer must understand by the end:** Viewer understands why tank is novel and slow/awkward.
- **Next-scene handoff:** Camera tilts skyward / propeller sound cue for aircraft.

## Hero composition
Mark I tank is the hero prop. Use only a production-quality illustrated tank; if current prop is flat/icon-like, do not render final.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p6_02_mark_i_rollout.png`
- `assets/bg_tank_battlefield.png`
- `assets/prop_mark_i_tank.png`
- `assets/prop_barbed_wire.png`
- `assets/prop_machine_gun.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Tank emerges from gas/smoke.
- **Beat 2 — narration-driven:** Full Mark I reveal; moves slowly across terrain.
- **Beat 3 — narration-driven:** Tank crosses wire/trench obstacle.
- **Beat 4 — narration-driven:** Enemy reaction / machine gun ineffective visual cue.
- **Beat 5 — narration-driven:** Comedic slow-speed beat / mechanical stumble.
- **Beat 6 — narration-driven:** Camera/visual lifts to sky; aircraft silhouette crosses.

## Allowed/preferred on-screen text
- `MARK I`
- `ARMORED. SLOW. TERRIFYING.`

## Scene-specific risks — hard guards
- Hero tank asset must pass A-quality audit; reject flat vector tank.
- Tank movement slow/heavy, not fast/cartoonish.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC22`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC22 — The Mark I Tank.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC22_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC22_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC22_narrative_lock.md`.
5. Write `reports/SC22_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC22_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giới thiệu British tank như attempt phá trench deadlock; intimidating but early reliability limited.

INPUT:
SC21 smoke hides emerging armored silhouette.

OUTPUT:
Viewer understands why tank is novel and slow/awkward.

HANDOFF:
Camera tilts skyward / propeller sound cue for aircraft.

HERO COMPOSITION:
Mark I tank is the hero prop. Use only a production-quality illustrated tank; if current prop is flat/icon-like, do not render final.

WORKING BEATS:
- **Beat 1 — narration-driven:** Tank emerges from gas/smoke.
- **Beat 2 — narration-driven:** Full Mark I reveal; moves slowly across terrain.
- **Beat 3 — narration-driven:** Tank crosses wire/trench obstacle.
- **Beat 4 — narration-driven:** Enemy reaction / machine gun ineffective visual cue.
- **Beat 5 — narration-driven:** Comedic slow-speed beat / mechanical stumble.
- **Beat 6 — narration-driven:** Camera/visual lifts to sky; aircraft silhouette crosses.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p6_02_mark_i_rollout.png`
- `assets/bg_tank_battlefield.png`
- `assets/prop_mark_i_tank.png`
- `assets/prop_barbed_wire.png`
- `assets/prop_machine_gun.png`

TEXT OPTIONS:
- `MARK I`
- `ARMORED. SLOW. TERRIFYING.`

HARD GUARDS:
- Hero tank asset must pass A-quality audit; reject flat vector tank.
- Tank movement slow/heavy, not fast/cartoonish.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC22_final.mp4`
`reports/SC22_asset_audit.md`
`reports/SC22_narrative_lock.md`
`reports/SC22_composition_blueprint.md`
`reports/SC22_validation.md`
```

---
# SC23 — From Waving to Dogfights

- **Status:** READY FOR PREFLIGHT
- **Scene type:** AIR ACTION + MONTAGE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC23`

## Narrative lock
- **Question / purpose:** Giới thiệu aircraft evolution và chốt chapter bằng `modern weapons, old tactics, front barely moves`; tease USA.
- **Input from previous scene:** SC22 ends with aircraft silhouette overhead.
- **Viewer must understand by the end:** Viewer understands air war evolution and 3-year deadlock; asks who can break balance.
- **Next-scene handoff:** Camera/pan crosses Atlantic toward America / harbor.

## Hero composition
Sky world for aircraft evolution, then short technology montage, then map/front-line payoff. Avoid random plane paths.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p6_03_biplane_dogfight.png`
- `assets/scene_p6_04_modern_weapons_vs_old_tactics.png`
- `assets/bg_air_combat_sky.png`
- `assets/prop_biplane.png`
- `assets/prop_artillery.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Two biplanes enter; initially non-hostile pass.
- **Beat 2 — narration-driven:** Comedic wave / primitive conflict cue.
- **Beat 3 — narration-driven:** Weapons appear; dogfight begins.
- **Beat 4 — narration-driven:** Dogfight / muzzle flashes; clean readable arcs.
- **Beat 5 — narration-driven:** Montage: gas + tank + plane vs static front line.
- **Beat 6 — narration-driven:** Map shows front still barely moved; pan/line toward Atlantic / `UNTIL 1917...`.

## Allowed/preferred on-screen text
- `WAR TAKES TO THE SKY`
- `NEW WEAPONS. SAME DEADLOCK.`
- `UNTIL 1917...`

## Scene-specific risks — hard guards
- Aircraft paths must be coherent arcs.
- Avoid too many simultaneous planes.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC23`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC23 — From Waving to Dogfights.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC23_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC23_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC23_narrative_lock.md`.
5. Write `reports/SC23_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC23_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giới thiệu aircraft evolution và chốt chapter bằng `modern weapons, old tactics, front barely moves`; tease USA.

INPUT:
SC22 ends with aircraft silhouette overhead.

OUTPUT:
Viewer understands air war evolution and 3-year deadlock; asks who can break balance.

HANDOFF:
Camera/pan crosses Atlantic toward America / harbor.

HERO COMPOSITION:
Sky world for aircraft evolution, then short technology montage, then map/front-line payoff. Avoid random plane paths.

WORKING BEATS:
- **Beat 1 — narration-driven:** Two biplanes enter; initially non-hostile pass.
- **Beat 2 — narration-driven:** Comedic wave / primitive conflict cue.
- **Beat 3 — narration-driven:** Weapons appear; dogfight begins.
- **Beat 4 — narration-driven:** Dogfight / muzzle flashes; clean readable arcs.
- **Beat 5 — narration-driven:** Montage: gas + tank + plane vs static front line.
- **Beat 6 — narration-driven:** Map shows front still barely moved; pan/line toward Atlantic / `UNTIL 1917...`.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p6_03_biplane_dogfight.png`
- `assets/scene_p6_04_modern_weapons_vs_old_tactics.png`
- `assets/bg_air_combat_sky.png`
- `assets/prop_biplane.png`
- `assets/prop_artillery.png`

TEXT OPTIONS:
- `WAR TAKES TO THE SKY`
- `NEW WEAPONS. SAME DEADLOCK.`
- `UNTIL 1917...`

HARD GUARDS:
- Aircraft paths must be coherent arcs.
- Avoid too many simultaneous planes.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC23_final.mp4`
`reports/SC23_asset_audit.md`
`reports/SC23_narrative_lock.md`
`reports/SC23_composition_blueprint.md`
`reports/SC23_validation.md`
```

---
# SC24 — Russia Goes AFK

- **Status:** READY FOR PREFLIGHT
- **Scene type:** CHARACTER / POLITICAL COLLAPSE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC24`

## Narrative lock
- **Question / purpose:** Giải thích Russian Revolution/internal collapse và Russia leaves the war.
- **Input from previous scene:** SC23 teases 1917 as balance-changing year.
- **Viewer must understand by the end:** Viewer understands one major ally exits and Germany is freed from two-front pressure.
- **Next-scene handoff:** Germany celebrates and shifts attention west.

## Hero composition
Russia exhaustion/revolution/exit as one narrative arc; Germany relief is only the exit beat.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p4_06_russia_revolution_exit.png`
- `assets/bg_eastern_front_winter.png`
- `assets/russia_react.png`
- `assets/russia_crossed_arms.png`
- `assets/secretive_revolutionary_with_folded_letter.png`
- `assets/brooding_revolutionary_with_bread.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** 1917 / Russia map cue.
- **Beat 2 — narration-driven:** Russia exhausted/reaction.
- **Beat 3 — narration-driven:** Revolution/crowd/internal crisis imagery.
- **Beat 4 — narration-driven:** Russia character turns/leaves composition.
- **Beat 5 — narration-driven:** Eastern front line fades / exit marker.
- **Beat 6 — narration-driven:** Germany reacts with relief; westward arrow begins.

## Allowed/preferred on-screen text
- `1917`
- `RUSSIA LEAVES THE WAR`

## Scene-specific risks — hard guards
- Avoid anachronistic Soviet iconography unless supported by script/asset.
- Russia exit must be narratively clear.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC24`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC24 — Russia Goes AFK.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC24_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC24_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC24_narrative_lock.md`.
5. Write `reports/SC24_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC24_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích Russian Revolution/internal collapse và Russia leaves the war.

INPUT:
SC23 teases 1917 as balance-changing year.

OUTPUT:
Viewer understands one major ally exits and Germany is freed from two-front pressure.

HANDOFF:
Germany celebrates and shifts attention west.

HERO COMPOSITION:
Russia exhaustion/revolution/exit as one narrative arc; Germany relief is only the exit beat.

WORKING BEATS:
- **Beat 1 — narration-driven:** 1917 / Russia map cue.
- **Beat 2 — narration-driven:** Russia exhausted/reaction.
- **Beat 3 — narration-driven:** Revolution/crowd/internal crisis imagery.
- **Beat 4 — narration-driven:** Russia character turns/leaves composition.
- **Beat 5 — narration-driven:** Eastern front line fades / exit marker.
- **Beat 6 — narration-driven:** Germany reacts with relief; westward arrow begins.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p4_06_russia_revolution_exit.png`
- `assets/bg_eastern_front_winter.png`
- `assets/russia_react.png`
- `assets/russia_crossed_arms.png`
- `assets/secretive_revolutionary_with_folded_letter.png`
- `assets/brooding_revolutionary_with_bread.png`

TEXT OPTIONS:
- `1917`
- `RUSSIA LEAVES THE WAR`

HARD GUARDS:
- Avoid anachronistic Soviet iconography unless supported by script/asset.
- Russia exit must be narratively clear.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC24_final.mp4`
`reports/SC24_asset_audit.md`
`reports/SC24_narrative_lock.md`
`reports/SC24_composition_blueprint.md`
`reports/SC24_validation.md`
```

---
# SC25 — Germany's U-Boat Gamble

- **Status:** READY FOR PREFLIGHT
- **Scene type:** NAVAL ACTION
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC25`

## Narrative lock
- **Question / purpose:** Cho thấy Germany now hopes to focus west, but unrestricted submarine warfare antagonizes America.
- **Input from previous scene:** SC24 Germany freed from east.
- **Viewer must understand by the end:** Viewer understands Germany's naval strategy hits civilian/supply shipping and increases US anger.
- **Next-scene handoff:** Secret diplomatic gamble follows: Zimmermann Telegram.

## Hero composition
Dark ocean / U-boat world with one attack; telegram enters only at the end as handoff.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p5_01_u_boat_attack.png`
- `assets/bg_u_boat_ocean.png`
- `assets/bg_naval_battlefield.png`
- `assets/prop_u_boat.png`
- `assets/prop_dreadnought.png`
- `assets/prop_newspaper.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Germany relief / westward strategic cue.
- **Beat 2 — narration-driven:** Ocean transition; U-boat submerged silhouette.
- **Beat 3 — narration-driven:** Merchant/supply ship target.
- **Beat 4 — narration-driven:** Torpedo/impact implied with smoke/splash, no graphic casualties.
- **Beat 5 — narration-driven:** US-neutrality/anger cue via newspaper/flag motif.
- **Beat 6 — narration-driven:** Encrypted telegram paper enters frame.

## Allowed/preferred on-screen text
- `UNRESTRICTED SUBMARINE WARFARE`
- `AMERICA WAS WATCHING.`

## Scene-specific risks — hard guards
- No graphic civilian casualties.
- U-boat/ship assets must pass quality audit.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC25`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC25 — Germany's U-Boat Gamble.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC25_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC25_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC25_narrative_lock.md`.
5. Write `reports/SC25_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC25_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Cho thấy Germany now hopes to focus west, but unrestricted submarine warfare antagonizes America.

INPUT:
SC24 Germany freed from east.

OUTPUT:
Viewer understands Germany's naval strategy hits civilian/supply shipping and increases US anger.

HANDOFF:
Secret diplomatic gamble follows: Zimmermann Telegram.

HERO COMPOSITION:
Dark ocean / U-boat world with one attack; telegram enters only at the end as handoff.

WORKING BEATS:
- **Beat 1 — narration-driven:** Germany relief / westward strategic cue.
- **Beat 2 — narration-driven:** Ocean transition; U-boat submerged silhouette.
- **Beat 3 — narration-driven:** Merchant/supply ship target.
- **Beat 4 — narration-driven:** Torpedo/impact implied with smoke/splash, no graphic casualties.
- **Beat 5 — narration-driven:** US-neutrality/anger cue via newspaper/flag motif.
- **Beat 6 — narration-driven:** Encrypted telegram paper enters frame.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p5_01_u_boat_attack.png`
- `assets/bg_u_boat_ocean.png`
- `assets/bg_naval_battlefield.png`
- `assets/prop_u_boat.png`
- `assets/prop_dreadnought.png`
- `assets/prop_newspaper.png`

TEXT OPTIONS:
- `UNRESTRICTED SUBMARINE WARFARE`
- `AMERICA WAS WATCHING.`

HARD GUARDS:
- No graphic civilian casualties.
- U-boat/ship assets must pass quality audit.

- Max 2 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC25_final.mp4`
`reports/SC25_asset_audit.md`
`reports/SC25_narrative_lock.md`
`reports/SC25_composition_blueprint.md`
`reports/SC25_validation.md`
```

---
# SC26 — The Zimmermann Telegram

- **Status:** READY FOR PREFLIGHT
- **Scene type:** DOCUMENT / INTERCEPTION
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC26`

## Narrative lock
- **Question / purpose:** Giải thích Germany's secret message to Mexico, British interception/decryption, and US reaction.
- **Input from previous scene:** SC25 ends with encrypted telegram entering.
- **Viewer must understand by the end:** Viewer understands the diplomatic blunder that pushes US opinion toward war.
- **Next-scene handoff:** Uncle Sam receives document and prepares to enter.

## Hero composition
Telegram itself is the hero: route → interception → decode → delivery to USA. Avoid long fake-document text.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p5_02_zimmermann_message.png`
- `assets/prop_zimmermann_telegram.png`
- `assets/prop_telegram.png`
- `assets/secretive_revolutionary_with_folded_letter.png`
- `assets/stern_uncle_sam_cartoon_character.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Telegram close-up / Germany→Mexico route graphic.
- **Beat 2 — narration-driven:** Message implication with 2–3 icon beats; no giant paragraph.
- **Beat 3 — narration-driven:** British interception/decode visual.
- **Beat 4 — narration-driven:** Decoded paper travels to USA/Uncle Sam.
- **Beat 5 — narration-driven:** Uncle Sam reads / reaction.
- **Beat 6 — narration-driven:** Character posture changes to decisive; US entry headline prepares.

## Allowed/preferred on-screen text
- `ZIMMERMANN TELEGRAM`
- `BRITAIN INTERCEPTS IT.`

## Scene-specific risks — hard guards
- Do not quote a long fabricated telegram.
- Route lines must be anchored and semantically clear.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC26`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC26 — The Zimmermann Telegram.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC26_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC26_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC26_narrative_lock.md`.
5. Write `reports/SC26_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC26_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích Germany's secret message to Mexico, British interception/decryption, and US reaction.

INPUT:
SC25 ends with encrypted telegram entering.

OUTPUT:
Viewer understands the diplomatic blunder that pushes US opinion toward war.

HANDOFF:
Uncle Sam receives document and prepares to enter.

HERO COMPOSITION:
Telegram itself is the hero: route → interception → decode → delivery to USA. Avoid long fake-document text.

WORKING BEATS:
- **Beat 1 — narration-driven:** Telegram close-up / Germany→Mexico route graphic.
- **Beat 2 — narration-driven:** Message implication with 2–3 icon beats; no giant paragraph.
- **Beat 3 — narration-driven:** British interception/decode visual.
- **Beat 4 — narration-driven:** Decoded paper travels to USA/Uncle Sam.
- **Beat 5 — narration-driven:** Uncle Sam reads / reaction.
- **Beat 6 — narration-driven:** Character posture changes to decisive; US entry headline prepares.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p5_02_zimmermann_message.png`
- `assets/prop_zimmermann_telegram.png`
- `assets/prop_telegram.png`
- `assets/secretive_revolutionary_with_folded_letter.png`
- `assets/stern_uncle_sam_cartoon_character.png`

TEXT OPTIONS:
- `ZIMMERMANN TELEGRAM`
- `BRITAIN INTERCEPTS IT.`

HARD GUARDS:
- Do not quote a long fabricated telegram.
- Route lines must be anchored and semantically clear.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC26_final.mp4`
`reports/SC26_asset_audit.md`
`reports/SC26_narrative_lock.md`
`reports/SC26_composition_blueprint.md`
`reports/SC26_validation.md`
```

---
# SC27 — America Enters the War

- **Status:** READY FOR PREFLIGHT
- **Scene type:** ARRIVAL / MOBILIZATION
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC27`

## Narrative lock
- **Question / purpose:** Cho thấy April 1917 US entry and arrival of fresh troops/material in Europe.
- **Input from previous scene:** SC26 Uncle Sam just reacted to telegram.
- **Viewer must understand by the end:** Viewer understands US manpower/resources materially change balance and Germany sees trouble.
- **Next-scene handoff:** Fresh Allied momentum transitions to Central Powers collapse.

## Hero composition
Uncle Sam entry → harbor arrival → troop logistics. Forward motion is the hero; avoid poster slideshow.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p5_03_uncle_sam_joins.png`
- `assets/scene_p5_04_american_troops_arrive.png`
- `assets/stern_uncle_sam_cartoon_character.png`
- `assets/uncle_sam_wants_you_for_war.png`
- `assets/bg_american_arrival_port.png`
- `assets/prop_train.png`
- `assets/marching_wwi_tommy_soldier.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Uncle Sam steps into frame decisively.
- **Beat 2 — narration-driven:** `APRIL 1917 — USA ENTERS` after character settles.
- **Beat 3 — narration-driven:** Harbor arrival / ships / troops.
- **Beat 4 — narration-driven:** Troop columns / train logistics.
- **Beat 5 — narration-driven:** Allied side morale/strength visual rises.
- **Beat 6 — narration-driven:** Germany reaction / health-pressure cue; transition to 1918 collapse.

## Allowed/preferred on-screen text
- `APRIL 1917`
- `THE UNITED STATES ENTERS THE WAR`

## Scene-specific risks — hard guards
- Avoid over-patriotic visual excess.
- No floating marching cutouts; use ground plane/contact shadow.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC27`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC27 — America Enters the War.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC27_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC27_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC27_narrative_lock.md`.
5. Write `reports/SC27_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC27_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Cho thấy April 1917 US entry and arrival of fresh troops/material in Europe.

INPUT:
SC26 Uncle Sam just reacted to telegram.

OUTPUT:
Viewer understands US manpower/resources materially change balance and Germany sees trouble.

HANDOFF:
Fresh Allied momentum transitions to Central Powers collapse.

HERO COMPOSITION:
Uncle Sam entry → harbor arrival → troop logistics. Forward motion is the hero; avoid poster slideshow.

WORKING BEATS:
- **Beat 1 — narration-driven:** Uncle Sam steps into frame decisively.
- **Beat 2 — narration-driven:** `APRIL 1917 — USA ENTERS` after character settles.
- **Beat 3 — narration-driven:** Harbor arrival / ships / troops.
- **Beat 4 — narration-driven:** Troop columns / train logistics.
- **Beat 5 — narration-driven:** Allied side morale/strength visual rises.
- **Beat 6 — narration-driven:** Germany reaction / health-pressure cue; transition to 1918 collapse.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p5_03_uncle_sam_joins.png`
- `assets/scene_p5_04_american_troops_arrive.png`
- `assets/stern_uncle_sam_cartoon_character.png`
- `assets/uncle_sam_wants_you_for_war.png`
- `assets/bg_american_arrival_port.png`
- `assets/prop_train.png`
- `assets/marching_wwi_tommy_soldier.png`

TEXT OPTIONS:
- `APRIL 1917`
- `THE UNITED STATES ENTERS THE WAR`

HARD GUARDS:
- Avoid over-patriotic visual excess.
- No floating marching cutouts; use ground plane/contact shadow.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC27_final.mp4`
`reports/SC27_asset_audit.md`
`reports/SC27_narrative_lock.md`
`reports/SC27_composition_blueprint.md`
`reports/SC27_validation.md`
```

---
# SC28 — Game Over — Collapse and Armistice

- **Status:** READY FOR PREFLIGHT
- **Scene type:** COLLAPSE → ARMISTICE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC28`

## Narrative lock
- **Question / purpose:** Diễn tả 1918 Central Powers collapse, unrest, Wilhelm II flees, Armistice 11/11/1918.
- **Input from previous scene:** SC27 fresh US manpower increases pressure.
- **Viewer must understand by the end:** Viewer understands fighting ends via collapse/armistice, not magical instant victory.
- **Next-scene handoff:** Silence after armistice transitions to Paris peace table.

## Hero composition
German collapse/unrest → Wilhelm exits → quiet armistice room. Motion decelerates intentionally.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p7_01_germany_collapse.png`
- `assets/scene_p7_02_wilhelm_flees.png`
- `assets/scene_p7_03_armistice_signed.png`
- `assets/bg_germany_1918_riot.png`
- `assets/bg_armistice_room.png`
- `assets/kaiser_wilhelm_ii_strides_away_with_suitcase.png`
- `assets/prop_suitcase.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** 1918 / exhausted Germany / collapsing allies cue.
- **Beat 2 — narration-driven:** Domestic unrest / food shortage atmosphere.
- **Beat 3 — narration-driven:** Wilhelm II with suitcase exits.
- **Beat 4 — narration-driven:** Armistice room / document signing.
- **Beat 5 — narration-driven:** `11 NOV 1918` appears after signing setup.
- **Beat 6 — narration-driven:** Battlefield sound/visual falls quiet; dissolve to Paris/Versailles room.

## Allowed/preferred on-screen text
- `1918`
- `11 NOVEMBER — ARMISTICE`

## Scene-specific risks — hard guards
- Armistice should slow the pacing; no celebratory fireworks.
- Wilhelm exit asset must match style.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC28`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC28 — Game Over — Collapse and Armistice.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC28_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC28_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC28_narrative_lock.md`.
5. Write `reports/SC28_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC28_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Diễn tả 1918 Central Powers collapse, unrest, Wilhelm II flees, Armistice 11/11/1918.

INPUT:
SC27 fresh US manpower increases pressure.

OUTPUT:
Viewer understands fighting ends via collapse/armistice, not magical instant victory.

HANDOFF:
Silence after armistice transitions to Paris peace table.

HERO COMPOSITION:
German collapse/unrest → Wilhelm exits → quiet armistice room. Motion decelerates intentionally.

WORKING BEATS:
- **Beat 1 — narration-driven:** 1918 / exhausted Germany / collapsing allies cue.
- **Beat 2 — narration-driven:** Domestic unrest / food shortage atmosphere.
- **Beat 3 — narration-driven:** Wilhelm II with suitcase exits.
- **Beat 4 — narration-driven:** Armistice room / document signing.
- **Beat 5 — narration-driven:** `11 NOV 1918` appears after signing setup.
- **Beat 6 — narration-driven:** Battlefield sound/visual falls quiet; dissolve to Paris/Versailles room.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p7_01_germany_collapse.png`
- `assets/scene_p7_02_wilhelm_flees.png`
- `assets/scene_p7_03_armistice_signed.png`
- `assets/bg_germany_1918_riot.png`
- `assets/bg_armistice_room.png`
- `assets/kaiser_wilhelm_ii_strides_away_with_suitcase.png`
- `assets/prop_suitcase.png`

TEXT OPTIONS:
- `1918`
- `11 NOVEMBER — ARMISTICE`

HARD GUARDS:
- Armistice should slow the pacing; no celebratory fireworks.
- Wilhelm exit asset must match style.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC28_final.mp4`
`reports/SC28_asset_audit.md`
`reports/SC28_narrative_lock.md`
`reports/SC28_composition_blueprint.md`
`reports/SC28_validation.md`
```

---
# SC29 — Versailles — Germany Gets the Bill

- **Status:** READY FOR PREFLIGHT
- **Scene type:** DIPLOMATIC / CONSEQUENCE
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 2 major environments
- **Foreground focal-actor budget:** max 3 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC29`

## Narrative lock
- **Question / purpose:** Giải thích 1919 peace settlement, reparations, territorial/military restrictions, humiliation/resentment setup.
- **Input from previous scene:** SC28 ended fighting; now winners decide terms.
- **Viewer must understand by the end:** Viewer understands peace settlement is punitive in script framing and creates deep resentment/economic/political pressure.
- **Next-scene handoff:** Camera finds a small angry veteran → SC30 consequence/Part 2 seed.

## Hero composition
Versailles room is the main world; terms are shown with 2–3 clean visual devices, not a legal-text infographic.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p7_04_versailles_billing_germany.png`
- `assets/bg_versailles_room.png`
- `assets/prop_reparations_bill.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/stern_uncle_sam_cartoon_character.png`
- `assets/germany_present.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Versailles room establishes.
- **Beat 2 — narration-driven:** Britain/France/US side present; Germany enters/receives terms.
- **Beat 3 — narration-driven:** Large reparations bill prop appears.
- **Beat 4 — narration-driven:** Territory/military restriction icons; simple, not legal-text dump.
- **Beat 5 — narration-driven:** Germany reaction / pressure visual.
- **Beat 6 — narration-driven:** Camera shifts away from table toward defeated-soldier consequence cue.

## Allowed/preferred on-screen text
- `VERSAILLES — 1919`
- `GERMANY GETS THE BILL.`

## Scene-specific risks — hard guards
- Do not reduce Treaty of Versailles to a single simplistic causal claim; show terms + resentment as context.
- No wall of treaty text.

## Composition rules
- Stay within **2 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **3 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC29`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC29 — Versailles — Germany Gets the Bill.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC29_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC29_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC29_narrative_lock.md`.
5. Write `reports/SC29_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC29_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Giải thích 1919 peace settlement, reparations, territorial/military restrictions, humiliation/resentment setup.

INPUT:
SC28 ended fighting; now winners decide terms.

OUTPUT:
Viewer understands peace settlement is punitive in script framing and creates deep resentment/economic/political pressure.

HANDOFF:
Camera finds a small angry veteran → SC30 consequence/Part 2 seed.

HERO COMPOSITION:
Versailles room is the main world; terms are shown with 2–3 clean visual devices, not a legal-text infographic.

WORKING BEATS:
- **Beat 1 — narration-driven:** Versailles room establishes.
- **Beat 2 — narration-driven:** Britain/France/US side present; Germany enters/receives terms.
- **Beat 3 — narration-driven:** Large reparations bill prop appears.
- **Beat 4 — narration-driven:** Territory/military restriction icons; simple, not legal-text dump.
- **Beat 5 — narration-driven:** Germany reaction / pressure visual.
- **Beat 6 — narration-driven:** Camera shifts away from table toward defeated-soldier consequence cue.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p7_04_versailles_billing_germany.png`
- `assets/bg_versailles_room.png`
- `assets/prop_reparations_bill.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/stern_uncle_sam_cartoon_character.png`
- `assets/germany_present.png`

TEXT OPTIONS:
- `VERSAILLES — 1919`
- `GERMANY GETS THE BILL.`

HARD GUARDS:
- Do not reduce Treaty of Versailles to a single simplistic causal claim; show terms + resentment as context.
- No wall of treaty text.

- Max 2 major visual worlds.
- Max 3 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC29_final.mp4`
`reports/SC29_asset_audit.md`
`reports/SC29_narrative_lock.md`
`reports/SC29_composition_blueprint.md`
`reports/SC29_validation.md`
```

---
# SC30 — The War to End All Wars? — Seed of Part 2

- **Status:** READY FOR PREFLIGHT
- **Scene type:** REFLECTIVE OUTRO
- **Duration policy:** ADAPTIVE — no fixed band; derive from locked narration + readability holds + transitions.
- **Pacing policy:** narration-first; extend the scene whenever comprehension would otherwise feel rushed.
- **Visual-world budget:** max 3 major environments
- **Foreground focal-actor budget:** max 2 large cutout actors at once
- **Composition ID:** `WWI_EP1_SC30`

## Narrative lock
- **Question / purpose:** Kết video: resentment, young Hitler reaction as Part 2 seed, memorial/`Never Again?`, then end screen.
- **Input from previous scene:** SC29 ends with defeated Germany resentment.
- **Viewer must understand by the end:** Viewer leaves with irony: war ended, but settlement and resentment foreshadow future conflict; then CTA/outro.
- **Next-scene handoff:** Final end screen.

## Hero composition
Defeated consequence → memorial/cemetery → clean end screen. Slowest pacing; no heroic framing of extremist foreshadowing.

## Candidate assets — MUST AUDIT BEFORE USE
- `assets/scene_p7_05_young_hitler_reacts.png`
- `assets/scene_p7_06_never_again_outro.png`
- `assets/bg_cemetery_sunset.png`
- `assets/bg_outro_endscreen.png`
- `assets/grieving_wwi_woman_with_letter.png`

> Candidate list is not approval. Inspect actual pixels and classify A/B/C. Do not use C assets.

## Narrative beat order / adaptive pacing
- **Beat 1 — narration-driven:** Defeated-soldier / young Hitler reaction visual; restrained, not triumphant.
- **Beat 2 — narration-driven:** Resentment/economic hardship visual cue.
- **Beat 3 — narration-driven:** Camera widens to cemetery/memorial.
- **Beat 4 — narration-driven:** Headline `THE WAR TO END ALL WARS?` / `NEVER AGAIN?`.
- **Beat 5 — narration-driven:** Part 2 tease: future danger implied, no flashy glorification.
- **Beat 6 — narration-driven:** Clean end screen / Like-Subscribe / suggested video space.

## Allowed/preferred on-screen text
- `THE WAR TO END ALL WARS?`
- `NEVER AGAIN?`
- `PART 2...`

## Scene-specific risks — hard guards
- No heroic framing of young Hitler/extremist foreshadowing.
- Give memorial beat sufficient hold; preserve end-screen safe area.

## Composition rules
- Stay within **3 major visual worlds**. Build progression inside a world instead of resetting background every 2–3 seconds.
- No more than **2 large foreground actors** simultaneously unless a key-scene image already contains an integrated crowd.
- Every standalone full-body cutout requires ground-plane alignment + subtle contact shadow.
- Hero subject must occupy enough frame area to read on mobile; do not make a country character a tiny corner sticker.
- If a key-scene image already contains a character, do not overlay the same character again.
- Before implementing each beat, specify exact x/y/bottom/scale and z-order in the composition blueprint.

## Text hierarchy
- Max 1 primary headline + 1 support group.
- Subject first → label second → conclusion/headline last when the text identifies or explains the subject.
- Give primary text a readable hold after the final word/line is fully visible.
- Do not use labels as decorative filler.

## Asset-quality rules
- A-quality assets may be foreground heroes.
- B-quality assets may be brief/small/background support only.
- C-quality assets are prohibited.
- No flat vector/pictogram hero props.
- If no A-quality standalone prop exists, prefer an A-quality key scene or procedural effect with clear semantics.

## Map rules (when used)
- Exact region masks from the actual map artwork.
- No approximate polygon/blob country highlight.
- All overlays live inside MapWorld.
- Lines have explicit semantics documented in the blueprint.
- Do not use alliance grouping, military movement, or territorial ownership interchangeably.

## Preflight still checkpoints — semantic, derived after VO lock
After final narration is measured and beat boundaries are derived, render full-resolution stills at:
- **opening continuity frame**, reviewed side-by-side against the final frame / final stable state of the previous LOCKED scene;
- first stable frame of every narrative beat;
- the hero composition after all required subjects are fully established;
- the maximum-complexity frame;
- every distinct map/group/state payoff;
- every text/highlight state boundary where semantic sync matters;
- the final handoff frame.

Choose frames from the **derived timeline**. Never reuse legacy timestamps after duration changes.

The scene may not proceed to MP4 if stills show floating actors, bad props, text collisions, duplicate characters, inaccurate map masks, unclear visual meaning, or a state/text mismatch.

## Production prompt — when user says `render SC30`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md`.
Render ONLY SC30 — The War to End All Wars? — Seed of Part 2.

Do not jump directly to a full 1080p render.

ANTI-RERENDER RULE:
- Do not debug with full-scene 1080p renders.
- Lock narration + adaptive timing before implementation.
- Failed still -> rerender affected still only.
- Failed motion beat -> rerender affected 540p beat only.
- Full 540p preview only after local gates pass.
- Final 1080p only after full 540p PASS.

Execute the mandatory pipeline:
1. STUDY / scope lock.
1a. CONTINUITY LOCK — inspect the ACTUAL final render/source of the previous LOCKED scene, especially its final 3–5 seconds and final full-resolution frame. Do not rely only on the written handoff. Create `reports/SCXX_continuity_lock.md` with the exact exit state and opening-frame inheritance plan.
1b. Render/inspect an opening continuity still for SCXX side-by-side with the previous scene final frame. If the cut feels like an unrelated reset, fix the opening composition before continuing.
2. Inspect actual candidate asset images and write `reports/SC30_asset_audit.md` with A/B/C ratings.
3. Write `reports/SC30_narrative_lock.md`.
4. LOCK narration first: synthesize/measure the complete natural-sentence VO, then derive total scene duration and beat frame boundaries from actual audio + comprehension holds + transitions. Do NOT use a preset duration band or any legacy timestamp.
4a. Pacing gate: if a normal-speed watch feels rushed, extend the scene. Do not speed up TTS or shorten reading holds merely to reduce runtime.
4b. Record the measured narration duration, derived scene duration, and final beat frame ranges in `reports/SC30_narrative_lock.md`.
5. Write `reports/SC30_composition_blueprint.md` with exact per-beat background, actor asset, x/y/bottom/scale, ground plane/contact shadow, z-order, text, text reveal order, motion, map semantics, exit state, and prohibited elements.
6. Render the required preflight stills at full resolution.
7. Self-review stills. Fix source and rerender stills until PASS.
8. Render only motion-critical beats at 540p. If one beat fails, fix and rerender ONLY that beat until PASS.
9. Render one full-scene 540p preview only after all still/beat gates PASS; inspect pacing end-to-end AND review the previous-scene ending → SCXX opening transition as one continuous sequence. The new scene must not feel like an unrelated reset unless the script explicitly requires a hard cut. If feedback is local, return to the affected beat instead of looping full renders.
10. Only after all internal gates PASS, render the final 1920x1080 / 30fps file ONCE for user review. Verify the final file contains the narration/audio stream.
11. Create `reports/SC30_validation.md`.
12. Mark status READY_FOR_USER_REVIEW; do not auto-LOCK.

NARRATIVE PURPOSE:
Kết video: resentment, young Hitler reaction as Part 2 seed, memorial/`Never Again?`, then end screen.

INPUT:
SC29 ends with defeated Germany resentment.

OUTPUT:
Viewer leaves with irony: war ended, but settlement and resentment foreshadow future conflict; then CTA/outro.

HANDOFF:
Final end screen.

HERO COMPOSITION:
Defeated consequence → memorial/cemetery → clean end screen. Slowest pacing; no heroic framing of extremist foreshadowing.

WORKING BEATS:
- **Beat 1 — narration-driven:** Defeated-soldier / young Hitler reaction visual; restrained, not triumphant.
- **Beat 2 — narration-driven:** Resentment/economic hardship visual cue.
- **Beat 3 — narration-driven:** Camera widens to cemetery/memorial.
- **Beat 4 — narration-driven:** Headline `THE WAR TO END ALL WARS?` / `NEVER AGAIN?`.
- **Beat 5 — narration-driven:** Part 2 tease: future danger implied, no flashy glorification.
- **Beat 6 — narration-driven:** Clean end screen / Like-Subscribe / suggested video space.

CANDIDATE ASSETS (AUDIT REQUIRED):
- `assets/scene_p7_05_young_hitler_reacts.png`
- `assets/scene_p7_06_never_again_outro.png`
- `assets/bg_cemetery_sunset.png`
- `assets/bg_outro_endscreen.png`
- `assets/grieving_wwi_woman_with_letter.png`

TEXT OPTIONS:
- `THE WAR TO END ALL WARS?`
- `NEVER AGAIN?`
- `PART 2...`

HARD GUARDS:
- No heroic framing of young Hitler/extremist foreshadowing.
- Give memorial beat sufficient hold; preserve end-screen safe area.

- Max 3 major visual worlds.
- Max 2 large foreground actors at once.
- No C-quality assets in final.
- No duplicate baked + overlay character.
- No static slideshow / Ken Burns-only scene.
- No empty background waiting for an actor unless environment itself is narratively essential.
- No fake STATE cards.
- No subtitles unless explicitly requested.
- Every map effect must have obvious semantic meaning and exact map-local anchoring.
- Full-body cutouts must be grounded and boots readable.
- Do not modify any LOCKED scene.

OUTPUT:
`renders/SC30_final.mp4`
`reports/SC30_asset_audit.md`
`reports/SC30_narrative_lock.md`
`reports/SC30_composition_blueprint.md`
`reports/SC30_validation.md`
```

---
# F. REVIEW / REVISION PROTOCOL V3

## READY_FOR_USER_REVIEW
Agent reaches this state only after:
- A/B/C asset audit,
- narration lock + measured audio,
- adaptive beat timing derived from actual narration,
- static still gate,
- local beat preview gate,
- one full 540p pacing preview,
- one final 1080p technical validation with audio present.

## LOCKED
User explicitly approves scene. Future tasks must not touch it unless user says `UNLOCK SCXX`.

## TARGETED CORRECTION — DEFAULT AFTER USER REVIEW
Use when narrative/structure is correct and issue is local:
- one label,
- one map effect,
- one grounding problem,
- one pacing segment,
- one transition,
- one color/compositing issue,
- one text/state synchronization issue.

Rules:
- modify only the named component/beat;
- render only the affected still/beat first;
- do not change total scene duration unless the requested fix genuinely changes narration/pacing;
- do not rebuild approved map geometry, masks, camera, actors, or unrelated beats;
- after local QA PASS, produce the updated final once.

## REBUILD — EXCEPTION ONLY
Use only when:
- narrative question/answer is wrong,
- scene teaches the wrong concept,
- visual architecture is fundamentally wrong,
- hero asset universe/style is unusable,
- adaptive timing reveals that the entire scene structure cannot support the narration.

A local defect is never justification for a rebuild.

# G. STATUS FILE

Recommended `docs/SCENE_STATUS.md`:

```md
SC01: LOCKED
SC02: LOCKED — ~55s visual/process reference
SC03: READY FOR PREFLIGHT
SC04: NOT STARTED
...
```

After user approves:
`SCXX: LOCKED — <final filename>`

---

# H. FAST COMMANDS

```text
Dùng docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md render SC03.
```

means: run all preflight gates and carry through to final render only after internal PASS.

```text
Review SC03 theo playbook V3.
```

means: compare the output against narrative lock + composition blueprint + validation gates.

```text
UNLOCK SC03: <specific reason>.
```

means: allow a targeted revision without changing unrelated scenes.


# F. SCENE ASSET MATRIX — SC03 → SC30

> Mỗi scene bên dưới ghi rõ **Primary / Support / Avoid / Reuse note**. Đây là danh sách ưu tiên để render ổn định hơn và giảm lặp.

## SC03 — A — Alliances: Everybody Brings Friends
**Primary**
- `assets/bg_euro_map_new.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png` / `assets/french_point.png`
- `assets/russia_idle.png` / `assets/russia_point.png`
- `assets/germany_idle.png` / `assets/germany_point.png`
- `assets/austria-hungary_idle.png` / `assets/austria-hungary_point.png`
- `assets/wwi_italian_bersaglieri_officer.png` (**support only unless style audit passes**)
**Support**
- `assets/scene_p1_02_europe_group_pose.png`
**Avoid / Prohibited**
- `assets/scene_p1_04_alliance_split_two_blocs.png` as the main pre-war alliance explainer
**Reuse note**
- Hero phải là map composition; baked group image chỉ dùng rất ngắn hoặc không dùng.

## SC04 — I — Imperialism: The Scramble for Empires
**Primary**
- `assets/scene_p1_05_imperialism_colonies.png`
- `assets/bg_africa_front.png`
- `assets/bg_middle_east_front.png`
**Support**
- `assets/bg_london_dockyard.png`
- `assets/stern_wwi_era_factory_mechanic.png`
**Avoid / Prohibited**
- Reusing SC03 alliance map as hero
**Reuse note**
- Ưu tiên world/colonial context, không kéo toàn bộ cast châu Âu lên nữa.

## SC05 — N — Nationalism & The Balkan Powder Keg
**Primary**
- `assets/scene_p1_06_nationalism_balkan_tension.png`
- `assets/scene_p1_07_balkan_powder_barrel.png`
- `assets/scene_p1_08_map_zoom_balkan.png`
**Support**
- `assets/bg_balkan_powder_keg.png`
- `assets/defiant_serbian_officer_with_flag_and_rifle.png`
- `assets/brooding_1910s_balkan_young_man.png`
**Avoid / Prohibited**
- Generic Europe group pose as hero
**Reuse note**
- Chỉ một trong ba scene_p1_06/07/08 được làm hero chính; hai ảnh còn lại dùng để chuyển beat.

## SC06 — Franz Ferdinand Arrives in Sarajevo
**Primary**
- `assets/scene_p2_01_franz_arrives.png`
- `assets/scene_p2_02_motorcade_wide.png`
**Support**
- `assets/archduke_in_formal_uniform.png`
- `assets/edwardian_duchess_in_a_carriage_seat.png`
- `assets/prop_royal_car.png`
- `assets/bg_sarajevo_street_wide.png`
**Avoid / Prohibited**
- Reusing Balkan powder-keg visuals as hero
**Reuse note**
- Nếu SC06 mở từ SC05, dùng map zoom Balkan thật ngắn rồi cắt sang motorcade, không giữ map lâu.

## SC07 — The Failed Bomb
**Primary**
- `assets/scene_p2_03_failed_bomb.png`
- `assets/scene_p2_04_speech_after_attack.png`
**Support**
- `assets/bg_sarajevo_street_wide.png`
- `assets/prop_grenade.png`
- `assets/archduke_in_formal_uniform.png`
**Avoid / Prohibited**
- Reusing SC06 motorcade wide as the whole scene
**Reuse note**
- SC07 phải đổi energy sang “attempt failed” thay vì parade intro; cùng location nhưng khác beat.

## SC08 — He Continues — Then the Wrong Turn
**Primary**
- `assets/scene_p2_05_wrong_turn.png`
- `assets/scene_p2_06_princip_with_bread.png`
- `assets/scene_p2_07_target_appears.png`
**Support**
- `assets/bg_sarajevo_cafe_corner.png`
- `assets/prop_bread.png`
- `assets/brooding_revolutionary_with_bread.png`
**Avoid / Prohibited**
- Reusing failed-bomb explosion imagery
**Reuse note**
- Một shot hero cho “wrong turn”, một shot hero cho “bread + target appears”; không làm cả scene chỉ bằng một still.

## SC09 — Princip, Bread, and the Shots
**Primary**
- `assets/scene_p2_08_princip_shoots.png`
**Support**
- `assets/wwi_era_youth_aiming_pistol.png`
- `assets/prop_pistol.png`
- `assets/scene_p2_09_newspaper_breaking_news.png` (very short end bridge only)
**Avoid / Prohibited**
- Overusing gore / clutter
**Reuse note**
- Hero phải là assassination moment; newspaper chỉ dùng để handoff sang SC10.

## SC10 — Breaking News — Europe Is Shocked
**Primary**
- `assets/scene_p2_09_newspaper_breaking_news.png`
- `assets/scene_p2_10_europe_shocked.png`
**Support**
- `assets/prop_newspaper.png`
- `assets/bg_vienna_1914.png` / `assets/bg_berlin_1914.png` / `assets/bg_paris_1914.png`
**Avoid / Prohibited**
- Replaying assassination shot as hero
**Reuse note**
- News image and shocked-Europe image nên chia rõ: first info delivery, then geopolitical reaction.

## SC11 — July Crisis — The Group Chat Explodes
**Primary**
- `assets/scene_p3_01_group_chat_blowup.png`
- `assets/scene_p3_02_austria_tags_serbia.png`
**Support**
- `assets/austria-hungary_talk.png` / `assets/austria-hungary_point.png`
- `assets/serbian_wwi_officer_countryball.png`
- `assets/prop_telegram.png`
**Avoid / Prohibited**
- Using the Europe map as the only explanatory tool
**Reuse note**
- Đây là diplomatic-crisis scene; foreground chat metaphor nên là hero, map chỉ xuất hiện ngắn nếu cần.

## SC12 — Austria Declares War — Russia Mobilizes
**Primary**
- `assets/scene_p3_03_russia_steps_in.png`
**Support**
- `assets/austro_hungarian_officer_proclaims_war.png`
- `assets/russia_step_01.png` / `assets/russia_step_02.png`
- `assets/bg_vienna_1914.png`
- `assets/bg_st_petersburg_1914.png`
**Avoid / Prohibited**
- Reusing SC11 chat image as hero again
**Reuse note**
- Split clearly: Austria war declaration beat, then Russia mobilization beat.

## SC13 — Germany Declares War on Russia and France
**Primary**
- `assets/scene_p3_04_germany_threatens_russia.png`
- `assets/scene_p3_05_germany_declares_war.png`
**Support**
- `assets/germany_angry.png` / `assets/germany_talk.png`
- `assets/french_react.png`
- `assets/russia_react.png`
**Avoid / Prohibited**
- Reusing Austria-centric assets as hero
**Reuse note**
- Hai baked images nên mỗi ảnh phụ trách một diplomatic escalation riêng, không crossfade thành một ý mơ hồ.

## SC14 — The Schlieffen Plan
**Primary**
- `assets/scene_p3_06_schlieffen_map_action.png`
- `assets/bg_euro_map_new.png`
**Support**
- `assets/germany_point.png`
- `assets/prop_train.png`
**Avoid / Prohibited**
- Flat opaque fills over the whole map
**Reuse note**
- Hero là plan/map logic; character chỉ làm presenter, không che map.

## SC15 — Belgium Is Invaded — Britain Puts Down the Tea
**Primary**
- `assets/scene_p3_07_belgium_invaded.png`
- `assets/scene_p3_08_britain_spits_tea.png`
**Support**
- `assets/smug_british_gentleman_with_tea.png` or `assets/smug_british_officer_sipping_tea.png`
- `assets/prop_tea_cup.png`
**Avoid / Prohibited**
- Reusing Schlieffen map as the whole scene
**Reuse note**
- First beat = invasion consequence; second beat = Britain reaction. Keep them distinct.

## SC16 — The Whole Server Joins
**Primary**
- `assets/scene_p3_09_war_posters_everywhere.png`
- `assets/scene_p3_10_world_war_begins.png`
**Support**
- `assets/bg_western_front_wide.png`
- `assets/prop_train.png` / `assets/prop_rifle.png`
**Avoid / Prohibited**
- Reusing alliance explainer visuals from SC03
**Reuse note**
- Scale-up scene: posters/mobilization first, then wide “world war begins” payoff.

## SC17 — The Marne — The Quick War Fails
**Primary**
- `assets/scene_p4_04_marne_stalemate.png`
- `assets/bg_marne_battlefield.png`
**Support**
- `assets/french_point.png`
- `assets/germany_angry.png`
- `assets/prop_artillery.png`
**Avoid / Prohibited**
- Trench-life assets as hero too early
**Reuse note**
- This scene is the “quick war fails” hinge; keep battle-line context broader than trench misery.

## SC18 — A Trench Line Across the West
**Primary**
- `assets/bg_western_front_wide.png`
- `assets/bg_trench_day.png`
**Support**
- `assets/prop_barbed_wire.png`
- `assets/prop_sandbags.png`
- `assets/crouching_wwi_soldier_with_rifle.png`
**Avoid / Prohibited**
- Reusing `scene_p4_04_marne_stalemate.png` as hero again
**Reuse note**
- Build new geography-of-stalemate visual instead of leaning on Marne image twice.

## SC19 — Mud, Rats, and Misery
**Primary**
- `assets/scene_p4_02_trench_life_mud_rats.png`
- `assets/bg_trench_night.png`
**Support**
- `assets/weary_wounded_wwi_soldier.png`
- `assets/prop_rifle.png`
- `assets/wwi_field_medic_cartoon_cutout.png`
**Avoid / Prohibited**
- Hero reuse of SC18 trench establishing frame
**Reuse note**
- Shift from strategic trench line to lived trench hardship. Night / close emotional framing helps differentiation.

## SC20 — Over the Top — Machine Guns Win
**Primary**
- `assets/scene_p4_01_over_the_top_charge.png`
- `assets/scene_p4_03_machine_gun_massacre.png`
**Support**
- `assets/prop_machine_gun.png`
- `assets/running_wwi_cartoon_soldier.png`
- `assets/wwi_soldier_firing_rifle.png`
**Avoid / Prohibited**
- Generic trench-life stills as main climax
**Reuse note**
- One image for charge, one for payoff; do not hold only one battle still for whole scene.

## SC21 — Poison Gas
**Primary**
- `assets/scene_p6_01_gas_mask_horror.png`
- `assets/bg_gas_attack_field.png`
**Support**
- `assets/wwi_gas_mask_soldier_with_bayonet.png`
**Avoid / Prohibited**
- Overusing SC20 gunfire art
**Reuse note**
- Strong single-concept scene; gas imagery should dominate and remain uncluttered.

## SC22 — The Mark I Tank
**Primary**
- `assets/scene_p6_02_mark_i_rollout.png`
- `assets/bg_tank_battlefield.png`
**Support**
- `assets/prop_mark_i_tank.png`
- `assets/prop_artillery.png`
**Avoid / Prohibited**
- Reusing poison-gas atmosphere as hero
**Reuse note**
- Tank scene should feel mechanical / breakthrough-oriented, not like another trench misery beat.

## SC23 — From Waving to Dogfights
**Primary**
- `assets/scene_p6_03_biplane_dogfight.png`
- `assets/scene_p6_04_modern_weapons_vs_old_tactics.png`
**Support**
- `assets/bg_air_combat_sky.png`
- `assets/prop_biplane.png`
**Avoid / Prohibited**
- Keeping the camera grounded in trenches for the whole scene
**Reuse note**
- Must feel like escalation into new technology and vertical warfare.

## SC24 — Russia Goes AFK
**Primary**
- `assets/scene_p4_06_russia_revolution_exit.png`
**Support**
- `assets/secretive_revolutionary_with_folded_letter.png`
- `assets/russia_react.png`
- `assets/bg_st_petersburg_1914.png`
**Avoid / Prohibited**
- Reusing broad alliance map as hero
**Reuse note**
- Focus on internal collapse / exit, not on battlefield action.

## SC25 — Germany's U-Boat Gamble
**Primary**
- `assets/scene_p5_01_u_boat_attack.png`
- `assets/bg_u_boat_ocean.png`
**Support**
- `assets/prop_u_boat.png`
**Avoid / Prohibited**
- Reusing dogfight visual language as hero
**Reuse note**
- Sea-theater scene should visually reset away from land trenches.

## SC26 — The Zimmermann Telegram
**Primary**
- `assets/scene_p5_02_zimmermann_message.png`
**Support**
- `assets/prop_zimmermann_telegram.png`
- `assets/prop_telegram.png`
- `assets/stern_uncle_sam_cartoon_character.png` (reaction only)
**Avoid / Prohibited**
- U-boat battle assets as hero again
**Reuse note**
- Keep it diplomatic / coded-message focused, not action-heavy.

## SC27 — America Enters the War
**Primary**
- `assets/scene_p5_03_uncle_sam_joins.png`
- `assets/scene_p5_04_american_troops_arrive.png`
**Support**
- `assets/uncle_sam_wants_you_for_war.png`
- `assets/stern_uncle_sam_cartoon_character.png`
- `assets/bg_american_arrival_port.png`
**Avoid / Prohibited**
- Reusing Zimmermann prop as the full scene hero
**Reuse note**
- First beat = decision/joining, second beat = physical arrival.

## SC28 — Game Over — Collapse and Armistice
**Primary**
- `assets/scene_p7_01_germany_collapse.png`
- `assets/scene_p7_02_wilhelm_flees.png`
- `assets/scene_p7_03_armistice_signed.png`
**Support**
- `assets/bg_germany_1918_riot.png`
- `assets/kaiser_wilhelm_ii_strides_away_with_suitcase.png`
- `assets/bg_armistice_room.png`
- `assets/prop_suitcase.png`
**Avoid / Prohibited**
- Reusing American-arrival triumph mood as hero
**Reuse note**
- Three-beat collapse arc; riot → flee → sign.

## SC29 — Versailles — Germany Gets the Bill
**Primary**
- `assets/scene_p7_04_versailles_billing_germany.png`
- `assets/bg_versailles_room.png`
**Support**
- `assets/prop_reparations_bill.png`
**Avoid / Prohibited**
- Reusing armistice-signing frame as hero again
**Reuse note**
- Diplomatic punishment scene; keep text/props readable.

## SC30 — The War to End All Wars? — Seed of Part 2
**Primary**
- `assets/scene_p7_05_young_hitler_reacts.png`
- `assets/scene_p7_06_never_again_outro.png`
**Support**
- `assets/bg_cemetery_sunset.png`
- `assets/bg_outro_endscreen.png`
- `assets/grieving_wwi_woman_with_letter.png`
**Avoid / Prohibited**
- Reusing Versailles bill shot as hero to close the episode
**Reuse note**
- Two emotional poles: cost of war + ominous seed of next conflict.

# G. QUICK INDEX — WHAT TO USE / NOT REUSE

## Strong hero assets that should usually be used only once as the main visual
- `scene_p1_05_imperialism_colonies.png`
- `scene_p1_07_balkan_powder_barrel.png`
- `scene_p2_02_motorcade_wide.png`
- `scene_p2_08_princip_shoots.png`
- `scene_p3_06_schlieffen_map_action.png`
- `scene_p3_10_world_war_begins.png`
- `scene_p4_03_machine_gun_massacre.png`
- `scene_p6_01_gas_mask_horror.png`
- `scene_p6_02_mark_i_rollout.png`
- `scene_p6_03_biplane_dogfight.png`
- `scene_p5_01_u_boat_attack.png`
- `scene_p7_03_armistice_signed.png`
- `scene_p7_04_versailles_billing_germany.png`
- `scene_p7_06_never_again_outro.png`

## Assets that are useful as support but risky as repeated heroes
- `scene_p1_02_europe_group_pose.png`
- `scene_p2_09_newspaper_breaking_news.png`
- `scene_p2_10_europe_shocked.png`
- `scene_p3_09_war_posters_everywhere.png`
- `bg_trench_day.png` / `bg_trench_night.png`
- `bg_western_front_wide.png`

## Explicitly restricted assets
- `scene_p1_04_alliance_split_two_blocs.png` for pre-war Triple Alliance explanation
- `bg_europe_1914.png` as final canonical map if `bg_euro_map_new.png` is available
