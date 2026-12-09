# WWI EP01 — FULL SCENE RENDER PLAYBOOK

> **Mục đích của file này:** đây là **source of truth để render SC01 → SC30**.
>
> Từ giờ, khi user nói ví dụ:
>
> **“Dùng `WWI_SCENE_RENDER_PLAYBOOK_FULL.md` render SC12.”**
>
> agent/Codex phải đọc **GLOBAL RULES + SC12 + handoff của SC11/SC13**, inspect `assets/`, rồi triển khai SC12 đúng specification bên dưới. Không tự nghĩ lại cấu trúc nội dung từ đầu.

---

# 0. EXECUTION PROTOCOL — BẮT BUỘC

Khi nhận lệnh `render SCXX`, thực hiện đúng thứ tự:

1. Đọc toàn bộ phần **GLOBAL PROJECT RULES** trong file này.
2. Đọc section **SCXX** được yêu cầu.
3. Đọc:
   - `Previous scene exit`
   - `Narrative input`
   - `Narrative output`
   - `Next scene handoff`
4. Inspect `assets/` và xác nhận các filename được liệt kê thật sự tồn tại.
5. Inspect scene trước nếu source/render tồn tại để giữ continuity.
6. Chỉ implement scene được yêu cầu.
7. Không sửa scene `LOCKED` khác trừ khi user nói rõ `UNLOCK SCXX`.
8. Nếu asset phụ thiếu, ưu tiên:
   - dùng asset hiện có gần nhất **cùng nhân vật/cùng style**
   - hoặc dựng graphic đơn giản bằng CSS/SVG/Remotion
   - không tự tạo character mới.
9. Render scene.
10. Tạo validation report.
11. Chỉ đánh `PASS` nếu visual criteria thật sự đạt.

## Command semantics

### User says:
`Dùng file này render SC08`

=> hiểu là:

- đọc section SC08
- giữ continuity từ SC07
- render đúng duration/frame count của SC08
- dùng asset đã chỉ định
- tuân thủ global rules
- output video + validation report

### User says:
`Review SC08`

=> review dựa trên:
- narrative goal
- beat timing
- pacing
- character consistency
- map anchoring
- semantic correctness
- transition sang SC09

### User says:
`UNLOCK SC01`

=> SC01 được phép sửa lại. `LOCKED` **không có nghĩa là vĩnh viễn cấm sửa**, chỉ có nghĩa là không được tự ý sửa trong task khác.

---

# 1. PROJECT BASELINE

- Topic: **World War I / Thế chiến I (1914–1918)**
- Target runtime: **15:00**
- Resolution: **1920×1080**
- FPS: **30**
- Renderer: **Remotion**
- Visual language benchmark: **SC01_europe_is_totally_fine_v9.mp4**
- SC01 status: **LOCKED / approved baseline**
- Tone: historical explainer + dry comedy/meme timing; serious when casualties/aftermath are discussed.
- No subtitles unless explicitly requested.
- Use source narration as timing authority when final VO is available.

---

# 2. SC01 VISUAL GRAMMAR — PHẢI KẾ THỪA

SC01 đã ổn và là benchmark cho các scene sau. Kế thừa các quyết định sau:

## Pacing
- Không slideshow.
- Không dùng một still 8–10s rồi chỉ zoom.
- Một scene có 4–7 macro beats.
- Mỗi macro beat có micro-action.
- Cho viewer khoảng thở sau payoff; không đổi composition quá gấp.
- Motion không cần nhiều, nhưng phải có **ý nghĩa**.

## Character staging
- Character là actor, không phải sticker.
- Character vào frame trước.
- Settle/reaction/pose change.
- Label xuất hiện sau.
- Headline/conclusion xuất hiện sau cùng nếu cần.
- Country label có thể đặt **trên đầu** như SC01 nếu bố cục phù hợp.
- Giữ full boots / lower legs rõ ràng.
- Có bottom breathing room và grounding/contact cue.
- Không để foreground nuốt chân.

## Character asset rule
- Dùng đúng canonical character hiện có.
- Không redesign.
- Không đổi head/body ratio.
- Không đổi meme-style white/off-white head.
- Pose-based animation được ưu tiên.
- Không giả vờ Remotion có thể skeletal-rig một PNG phẳng.
- Nếu thiếu pose: dùng idle/react/point/talk hiện có hoặc request pose mới; không “bẻ” tay chân bằng clip-path một cách giả.

## Map rule — CRITICAL
Mọi geographic overlay phải cùng một coordinate system:

```text
MapCamera
└── MapWorld
    ├── MapImage
    ├── CountryLabels
    ├── Flags
    ├── Markers
    ├── Highlights
    └── Arrows
```

Camera transform áp dụng lên parent.
Không để label/flag/arrow dùng screen coordinates độc lập khiến drift khi zoom.

## Text rule
- Một headline lớn là đủ.
- Text hỗ trợ ngắn.
- Không paragraph.
- Không state-card giả animation.
- Không `STATE 01`, `STATE 02` trong production.
- Text không được xuất hiện vô cớ trước subject nếu nó đang đóng vai trò label.
- Headline top-center được dùng khi hợp bố cục.

## Transition rule
Scene sau phải nhận được **visual/emotional handoff** từ scene trước.
Không reset như một video mới.

---

# 3. MASTER TIMELINE — EXACT TARGET

Tổng = **900 giây = 15:00**

| Scene | Duration | Chapter |
|---|---:|---|
| SC01 | 35s | Intro / overview |
| SC02 | 28s | Militarism |
| SC03 | 29s | Alliances |
| SC04 | 28s | Imperialism |
| SC05 | 30s | Nationalism / Balkans |
| SC06 | 28s | Sarajevo arrival |
| SC07 | 30s | Failed bomb |
| SC08 | 30s | Continue trip / wrong turn |
| SC09 | 30s | Princip / assassination |
| SC10 | 32s | Breaking news / shock |
| SC11 | 28s | July Crisis / ultimatum |
| SC12 | 30s | Austria vs Serbia / Russia mobilizes |
| SC13 | 30s | Germany declares war |
| SC14 | 30s | Schlieffen Plan |
| SC15 | 30s | Belgium / Britain joins |
| SC16 | 32s | Europe becomes world war |
| SC17 | 30s | Marne / stalemate |
| SC18 | 30s | Trench system |
| SC19 | 30s | Trench life |
| SC20 | 30s | Over the top / machine guns / attrition |
| SC21 | 30s | Poison gas |
| SC22 | 30s | Tanks |
| SC23 | 30s | Aircraft / modern weapons / US tease |
| SC24 | 30s | Russia exits |
| SC25 | 30s | U-boat gamble |
| SC26 | 30s | Zimmermann Telegram |
| SC27 | 30s | USA joins / arrives |
| SC28 | 30s | Central Powers collapse / Armistice |
| SC29 | 30s | Versailles |
| SC30 | 30s | Consequences / Part 2 seed / Outro |

**Nếu final narration duration lệch:** chỉ được chỉnh timing sau khi align VO theo natural sentence. Không cắt TTS giữa cụm từ để ép scene.

---

# 4. SHARED IMPLEMENTATION REQUIREMENTS

Mỗi scene render phải:

- Composition ID: `WWI_EP1_SCXX`
- 1920×1080
- 30 FPS
- exact frame count = duration × 30
- output: `renders/SCXX_<slug>.mp4`
- report: `reports/SCXX_validation.md`

Use:
- `useCurrentFrame`
- `useVideoConfig`
- `interpolate`
- `spring`
- `<Sequence>`
- `<AbsoluteFill>`
- `<Img>`
- existing asset loading convention

Do not:
- download new media
- invent filenames
- rename/move the whole asset library
- modify unrelated locked scenes
- add subtitles unless explicitly requested

---

# SC01 — Europe Is Totally Fine

- **Status:** LOCKED / APPROVED
- **Duration:** 35s
- **Frames:** 1050 @ 30fps
- **Composition:** `WWI_EP1_SC01`
- **Output:** `renders/SC01_europe_is_totally_fine.mp4`

## Narrative contract
- **Scene purpose:** Hook toàn video; thiết lập Châu Âu 1914 như một hệ thống tưởng bình yên nhưng đầy rivalry, alliances, Balkan tension và chỉ còn thiếu một tia lửa.
- **Narrative input / previous scene exit:** Cold open — không có scene trước.
- **Narrative output:** Viewer hiểu: Europe is tense, rivalries growing, alliances exist, Balkans là điểm nóng, một spark có thể kích nổ mọi thứ.
- **Next scene handoff:** SC02 phải trả lời: **Vì sao Europe đã sẵn sàng cho chiến tranh?** Bắt đầu với M — Militarism.

## Approved / preferred assets
- `assets/scene_p1_01_this_is_fine_intro.png`
- `assets/bg_europe_1914.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/germany_idle.png`

## Detailed beat plan
- **0–4s:** Hook: `EUROPE, 1914`; ironic calm; subtle push.
- **4–8s:** Britain reaction; character foreground; `THIS IS FINE.`
- **8–13s:** Clean Europe map reset; establish geography.
- **13–19s:** Britain vs Germany rivalry; characters → labels above heads → headline.
- **19–24s:** Alliance overview graphic; simple two-bloc read.
- **24–29s:** Balkans warning; map zoom with anchored overlays.
- **29–35s:** Neutral spark/fuse metaphor; flash out.

## On-screen text
- `EUROPE, 1914`
- `THIS IS FINE.`
- `RIVALRIES WERE GROWING.`
- `ALLIANCES`
- `THE BALKANS`
- `EUROPE'S POWDER KEG`
- `IT ONLY NEEDED A SPARK.`

## Motion / staging
SC01_v9 là reference. Giữ pacing, label-above-head, grounding, map anchoring.

## Scene-specific validation
- SC01 is already approved; do not modify unless explicitly UNLOCKED.

## RENDER PROMPT — use when user says `render SC01`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC01 — Europe Is Totally Fine.

Duration: 35 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 1050
Composition ID: WWI_EP1_SC01

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Hook toàn video; thiết lập Châu Âu 1914 như một hệ thống tưởng bình yên nhưng đầy rivalry, alliances, Balkan tension và chỉ còn thiếu một tia lửa.

Continuity from previous scene:
Fade from black / immediate cold open.

The viewer must understand by the end:
Viewer hiểu: Europe is tense, rivalries growing, alliances exist, Balkans là điểm nóng, một spark có thể kích nổ mọi thứ.

Required beat plan:
- 0–4s: Hook: `EUROPE, 1914`; ironic calm; subtle push.
- 4–8s: Britain reaction; character foreground; `THIS IS FINE.`
- 8–13s: Clean Europe map reset; establish geography.
- 13–19s: Britain vs Germany rivalry; characters → labels above heads → headline.
- 19–24s: Alliance overview graphic; simple two-bloc read.
- 24–29s: Balkans warning; map zoom with anchored overlays.
- 29–35s: Neutral spark/fuse metaphor; flash out.

Use these existing assets where applicable:
- assets/scene_p1_01_this_is_fine_intro.png
- assets/bg_europe_1914.png
- assets/british_wwi_officer_meme_character.png
- assets/germany_idle.png

Text allowed/preferred:
- EUROPE, 1914
- THIS IS FINE.
- RIVALRIES WERE GROWING.
- ALLIANCES
- THE BALKANS
- EUROPE'S POWDER KEG
- IT ONLY NEEDED A SPARK.

Motion/staging requirement:
SC01_v9 là reference. Giữ pacing, label-above-head, grounding, map anchoring.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
SC02 phải trả lời: **Vì sao Europe đã sẵn sàng cho chiến tranh?** Bắt đầu với M — Militarism.

Validation before final render:
- SC01 is already approved; do not modify unless explicitly UNLOCKED.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC01_final.mp4`.
Create `reports/SC01_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC02 — M — Militarism: Everybody Is Arming Up

- **Status:** NOT STARTED
- **Duration:** 28s
- **Frames:** 840 @ 30fps
- **Composition:** `WWI_EP1_SC02`
- **Output:** `renders/SC02_m__militarism:_everybody_is_arming_up.mp4`

## Narrative contract
- **Scene purpose:** Giải thích `M — Militarism`: các cường quốc mở rộng quân đội và coi sức mạnh quân sự là công cụ chính; Britain–Germany naval race là ví dụ trực quan.
- **Narrative input / previous scene exit:** SC01 kết bằng spark/tension. Viewer vừa biết Europe là powder keg nhưng chưa biết một nguyên nhân cụ thể.
- **Narrative output:** Viewer hiểu militarism = armies/fleets expanding + readiness for war; Britain và Germany đang khè nhau về naval power.
- **Next scene handoff:** SC03 chuyển từ `mỗi nước tự tăng lực chiến` sang `sợ đánh lẻ nên lập hội` — Alliances.

## Approved / preferred assets
- `assets/scene_p1_03_militarism_naval_rivalry.png`
- `assets/bg_london_dockyard.png`
- `assets/bg_berlin_1914.png`
- `assets/prop_dreadnought.png`
- `assets/prop_rifle.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/germany_idle.png`
- `assets/germany_point.png`
- `assets/french_idle.png`
- `assets/russia_idle.png`

## Detailed beat plan
- **0–4s:** Carry-over: spark → steel/shipyard/military buildup. Headline `M — MILITARISM` after visual establishes.
- **4–9s:** Europe arms up: rifles/troops/army icons stagger in; no dense chart.
- **9–15s:** France and Russia reserve/mobilization cue; use character/army silhouettes, not full lecture.
- **15–22s:** Britain vs Germany naval rivalry: Britain enters, Germany enters, dreadnought appears center/back.
- **22–26s:** Dreadnought escalation: second ship / ship silhouettes / dockyard industrial push.
- **26–28s:** Payoff: `EVERYONE WAS GETTING READY FOR WAR.` Quick transition to alliance map.

## On-screen text
- `M — MILITARISM`
- `NAVAL ARMS RACE`
- `EVERYONE WAS GETTING READY FOR WAR.`

## Motion / staging
Shipyard parallax, troop stagger, characters large enough to read. Avoid tiny people over map. Use pose swap Germany idle→point; Britain react/talk if appropriate.

## Scene-specific validation
- No slideshow.
- Headline does not precede establishing subject.
- Britain/Germany style matches SC01.
- No legs cropped.
- Scene exits on map/bloc setup, not a random fade.

## RENDER PROMPT — use when user says `render SC02`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC02 — M — Militarism: Everybody Is Arming Up.

Duration: 28 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 840
Composition ID: WWI_EP1_SC02

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích `M — Militarism`: các cường quốc mở rộng quân đội và coi sức mạnh quân sự là công cụ chính; Britain–Germany naval race là ví dụ trực quan.

Continuity from previous scene:
Flash/spark cuối SC01 → match cut thành industrial sparks / shipyard / military steel.

The viewer must understand by the end:
Viewer hiểu militarism = armies/fleets expanding + readiness for war; Britain và Germany đang khè nhau về naval power.

Required beat plan:
- 0–4s: Carry-over: spark → steel/shipyard/military buildup. Headline `M — MILITARISM` after visual establishes.
- 4–9s: Europe arms up: rifles/troops/army icons stagger in; no dense chart.
- 9–15s: France and Russia reserve/mobilization cue; use character/army silhouettes, not full lecture.
- 15–22s: Britain vs Germany naval rivalry: Britain enters, Germany enters, dreadnought appears center/back.
- 22–26s: Dreadnought escalation: second ship / ship silhouettes / dockyard industrial push.
- 26–28s: Payoff: `EVERYONE WAS GETTING READY FOR WAR.` Quick transition to alliance map.

Use these existing assets where applicable:
- assets/scene_p1_03_militarism_naval_rivalry.png
- assets/bg_london_dockyard.png
- assets/bg_berlin_1914.png
- assets/prop_dreadnought.png
- assets/prop_rifle.png
- assets/british_wwi_officer_meme_character.png
- assets/germany_idle.png
- assets/germany_point.png
- assets/french_idle.png
- assets/russia_idle.png

Text allowed/preferred:
- M — MILITARISM
- NAVAL ARMS RACE
- EVERYONE WAS GETTING READY FOR WAR.

Motion/staging requirement:
Shipyard parallax, troop stagger, characters large enough to read. Avoid tiny people over map. Use pose swap Germany idle→point; Britain react/talk if appropriate.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
SC03 chuyển từ `mỗi nước tự tăng lực chiến` sang `sợ đánh lẻ nên lập hội` — Alliances.

Validation before final render:
- No slideshow.
- Headline does not precede establishing subject.
- Britain/Germany style matches SC01.
- No legs cropped.
- Scene exits on map/bloc setup, not a random fade.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC02_final.mp4`.
Create `reports/SC02_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC03 — A — Alliances: Everybody Brings Friends

- **Status:** NOT STARTED
- **Duration:** 29s
- **Frames:** 870 @ 30fps
- **Composition:** `WWI_EP1_SC03`
- **Output:** `renders/SC03_a__alliances:_everybody_brings_friends.mp4`

## Narrative contract
- **Scene purpose:** Giải thích `A — Alliances`: Châu Âu chia thành hai khối; một xung đột địa phương có thể kéo thêm đồng minh vào.
- **Narrative input / previous scene exit:** SC02 vừa cho thấy các nước đang tự tăng lực chiến.
- **Narrative output:** Viewer hiểu Entente vs Central Powers và logic `đụng một người → cả nhóm nhập cuộc`.
- **Next scene handoff:** SC04: dù chia phe, các đế quốc còn cạnh tranh tài nguyên/thuộc địa — Imperialism.

## Approved / preferred assets
- `assets/scene_p1_04_alliance_split_two_blocs.png`
- `assets/bg_europe_1914.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/russia_idle.png`
- `assets/germany_idle.png`
- `assets/austria-hungary_idle.png`
- `assets/ottoman_military_officer_character_illustration.png`

## Detailed beat plan
- **0–4s:** Map appears clean; `A — ALLIANCES` after map settle.
- **4–10s:** Entente: Britain → France → Russia appear sequentially; labels after characters.
- **10–16s:** Central side: Germany → Austria-Hungary appear sequentially.
- **16–22s:** Map regions/lines connect blocs; MapWorld anchoring mandatory.
- **22–27s:** Simple domino demonstration: one local conflict node pulses → alliance lines light up.
- **27–29s:** Hold final two-bloc composition long enough to read; transition outward to colonies/world.

## On-screen text
- `A — ALLIANCES`
- `TRIPLE ENTENTE`
- `CENTRAL POWERS`
- `TOUCH ONE. THE OTHERS JOIN.`

## Motion / staging
Characters enter one-by-one; no all-at-once crowd. Region highlight and connective lines animate inside MapWorld.

## Scene-specific validation
- Map overlays do not drift.
- Not more than 5 major characters simultaneously at large scale.
- Blocs readable within 1 second.
- Labels follow characters.

## RENDER PROMPT — use when user says `render SC03`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC03 — A — Alliances: Everybody Brings Friends.

Duration: 29 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 870
Composition ID: WWI_EP1_SC03

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích `A — Alliances`: Châu Âu chia thành hai khối; một xung đột địa phương có thể kéo thêm đồng minh vào.

Continuity from previous scene:
Military/naval buildup zooms back to Europe map.

The viewer must understand by the end:
Viewer hiểu Entente vs Central Powers và logic `đụng một người → cả nhóm nhập cuộc`.

Required beat plan:
- 0–4s: Map appears clean; `A — ALLIANCES` after map settle.
- 4–10s: Entente: Britain → France → Russia appear sequentially; labels after characters.
- 10–16s: Central side: Germany → Austria-Hungary appear sequentially.
- 16–22s: Map regions/lines connect blocs; MapWorld anchoring mandatory.
- 22–27s: Simple domino demonstration: one local conflict node pulses → alliance lines light up.
- 27–29s: Hold final two-bloc composition long enough to read; transition outward to colonies/world.

Use these existing assets where applicable:
- assets/scene_p1_04_alliance_split_two_blocs.png
- assets/bg_europe_1914.png
- assets/british_wwi_officer_meme_character.png
- assets/french_idle.png
- assets/russia_idle.png
- assets/germany_idle.png
- assets/austria-hungary_idle.png
- assets/ottoman_military_officer_character_illustration.png

Text allowed/preferred:
- A — ALLIANCES
- TRIPLE ENTENTE
- CENTRAL POWERS
- TOUCH ONE. THE OTHERS JOIN.

Motion/staging requirement:
Characters enter one-by-one; no all-at-once crowd. Region highlight and connective lines animate inside MapWorld.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
SC04: dù chia phe, các đế quốc còn cạnh tranh tài nguyên/thuộc địa — Imperialism.

Validation before final render:
- Map overlays do not drift.
- Not more than 5 major characters simultaneously at large scale.
- Blocs readable within 1 second.
- Labels follow characters.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC03_final.mp4`.
Create `reports/SC03_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC04 — I — Imperialism: The Scramble for Empires

- **Status:** NOT STARTED
- **Duration:** 28s
- **Frames:** 840 @ 30fps
- **Composition:** `WWI_EP1_SC04`
- **Output:** `renders/SC04_i__imperialism:_the_scramble_for_empires.mp4`

## Narrative contract
- **Scene purpose:** Giải thích `I — Imperialism`: Britain/France đã có nhiều thuộc địa; Germany là latecomer và cạnh tranh ảnh hưởng.
- **Narrative input / previous scene exit:** Europe already armed and divided into blocs.
- **Narrative output:** Viewer hiểu competition không chỉ ở Europe mà còn ở colonies/resources/status.
- **Next scene handoff:** SC05 thu hẹp trở lại Europe/Balkans: nationalism biến competition thành powder keg.

## Approved / preferred assets
- `assets/scene_p1_05_imperialism_colonies.png`
- `assets/bg_europe_1914.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/germany_react.png`
- `assets/germany_angry.png`

## Detailed beat plan
- **0–4s:** World/colonial visual establishes; then `I — IMPERIALISM`.
- **4–10s:** Britain appears with large empire cue.
- **10–15s:** France appears; existing colonial holdings fill more space.
- **15–21s:** Germany appears as latecomer; smaller share → react/angry pose.
- **21–26s:** Competition graphic: arrows/resources/colonial zones without dense text.
- **26–28s:** World view collapses back toward Europe; transition to nationalism/Balkans.

## On-screen text
- `I — IMPERIALISM`
- `EMPIRES WANTED MORE.`
- `GERMANY ARRIVED LATE.`

## Motion / staging
Use map/territory reveals and character reactions; do not use a static colonial map for whole scene.

## Scene-specific validation
- No geographic label drift.
- Germany's frustration shown descriptively, not via new redesign.
- Transition returns focus to Europe.

## RENDER PROMPT — use when user says `render SC04`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC04 — I — Imperialism: The Scramble for Empires.

Duration: 28 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 840
Composition ID: WWI_EP1_SC04

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích `I — Imperialism`: Britain/France đã có nhiều thuộc địa; Germany là latecomer và cạnh tranh ảnh hưởng.

Continuity from previous scene:
Europe alliance map zooms outward to a wider world/colonial composition.

The viewer must understand by the end:
Viewer hiểu competition không chỉ ở Europe mà còn ở colonies/resources/status.

Required beat plan:
- 0–4s: World/colonial visual establishes; then `I — IMPERIALISM`.
- 4–10s: Britain appears with large empire cue.
- 10–15s: France appears; existing colonial holdings fill more space.
- 15–21s: Germany appears as latecomer; smaller share → react/angry pose.
- 21–26s: Competition graphic: arrows/resources/colonial zones without dense text.
- 26–28s: World view collapses back toward Europe; transition to nationalism/Balkans.

Use these existing assets where applicable:
- assets/scene_p1_05_imperialism_colonies.png
- assets/bg_europe_1914.png
- assets/british_wwi_officer_meme_character.png
- assets/french_idle.png
- assets/germany_react.png
- assets/germany_angry.png

Text allowed/preferred:
- I — IMPERIALISM
- EMPIRES WANTED MORE.
- GERMANY ARRIVED LATE.

Motion/staging requirement:
Use map/territory reveals and character reactions; do not use a static colonial map for whole scene.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
SC05 thu hẹp trở lại Europe/Balkans: nationalism biến competition thành powder keg.

Validation before final render:
- No geographic label drift.
- Germany's frustration shown descriptively, not via new redesign.
- Transition returns focus to Europe.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC04_final.mp4`.
Create `reports/SC04_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC05 — N — Nationalism & The Balkan Powder Keg

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC05`
- **Output:** `renders/SC05_n__nationalism_&_the_balkan_powder_keg.mp4`

## Narrative contract
- **Scene purpose:** Giải thích `N — Nationalism` và chốt Part 1 bằng Balkans/powder-keg metaphor dẫn thẳng tới Sarajevo.
- **Narrative input / previous scene exit:** Militarism + alliances + imperial competition have built pressure.
- **Narrative output:** Viewer hiểu nationalism làm Balkan đặc biệt dễ bùng nổ; segue sang Franz Ferdinand/Sarajevo.
- **Next scene handoff:** SC06 bắt đầu bằng Sarajevo street / motorcade, không reset mood.

## Approved / preferred assets
- `assets/scene_p1_06_nationalism_balkan_tension.png`
- `assets/scene_p1_07_balkan_powder_barrel.png`
- `assets/scene_p1_08_map_zoom_balkan.png`
- `assets/scene_p1_10_transition_match_lit.png`
- `assets/bg_balkan_powder_keg.png`
- `assets/defiant_serbian_officer_with_flag_and_rifle.png`
- `assets/austria-hungary_react.png`

## Detailed beat plan
- **0–5s:** `N — NATIONALISM`; flags/characters imply identity tension.
- **5–11s:** Austria-Hungary vs Serbian/Balkan tension; character interaction, not tiny map stickers.
- **11–17s:** Europe map → controlled zoom to Balkans.
- **17–23s:** Balkan region pulses/highlights; headline `EUROPE'S POWDER KEG`.
- **23–27s:** Powder keg/fuse metaphor; no specific country shown as sole igniter.
- **27–30s:** Match/fuse flash → Sarajevo street.

## On-screen text
- `N — NATIONALISM`
- `THE BALKANS`
- `EUROPE'S POWDER KEG`
- `ALL IT NEEDED WAS A SPARK.`

## Motion / staging
Map zoom must use MapWorld. Spark is neutral metaphor. Avoid dense Balkan infographic.

## Scene-specific validation
- Balkan overlay anchored.
- No misleading visual that Germany alone lights fuse.
- Transition lands directly into Sarajevo.

## RENDER PROMPT — use when user says `render SC05`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC05 — N — Nationalism & The Balkan Powder Keg.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC05

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích `N — Nationalism` và chốt Part 1 bằng Balkans/powder-keg metaphor dẫn thẳng tới Sarajevo.

Continuity from previous scene:
World/empire visual zooms back to Southeast Europe.

The viewer must understand by the end:
Viewer hiểu nationalism làm Balkan đặc biệt dễ bùng nổ; segue sang Franz Ferdinand/Sarajevo.

Required beat plan:
- 0–5s: `N — NATIONALISM`; flags/characters imply identity tension.
- 5–11s: Austria-Hungary vs Serbian/Balkan tension; character interaction, not tiny map stickers.
- 11–17s: Europe map → controlled zoom to Balkans.
- 17–23s: Balkan region pulses/highlights; headline `EUROPE'S POWDER KEG`.
- 23–27s: Powder keg/fuse metaphor; no specific country shown as sole igniter.
- 27–30s: Match/fuse flash → Sarajevo street.

Use these existing assets where applicable:
- assets/scene_p1_06_nationalism_balkan_tension.png
- assets/scene_p1_07_balkan_powder_barrel.png
- assets/scene_p1_08_map_zoom_balkan.png
- assets/scene_p1_10_transition_match_lit.png
- assets/bg_balkan_powder_keg.png
- assets/defiant_serbian_officer_with_flag_and_rifle.png
- assets/austria-hungary_react.png

Text allowed/preferred:
- N — NATIONALISM
- THE BALKANS
- EUROPE'S POWDER KEG
- ALL IT NEEDED WAS A SPARK.

Motion/staging requirement:
Map zoom must use MapWorld. Spark is neutral metaphor. Avoid dense Balkan infographic.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
SC06 bắt đầu bằng Sarajevo street / motorcade, không reset mood.

Validation before final render:
- Balkan overlay anchored.
- No misleading visual that Germany alone lights fuse.
- Transition lands directly into Sarajevo.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC05_final.mp4`.
Create `reports/SC05_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC06 — Franz Ferdinand Arrives in Sarajevo

- **Status:** NOT STARTED
- **Duration:** 28s
- **Frames:** 840 @ 30fps
- **Composition:** `WWI_EP1_SC06`
- **Output:** `renders/SC06_franz_ferdinand_arrives_in_sarajevo.mp4`

## Narrative contract
- **Scene purpose:** Thiết lập ngày 28/6/1914, Franz Ferdinand, Sarajevo/Bosnia và sự hiện diện của âm mưu ám sát.
- **Narrative input / previous scene exit:** SC05 flash/fuse chuyển thành nắng/ánh sáng trên Sarajevo street.
- **Narrative output:** Viewer biết ai là mục tiêu, ở đâu, và danger is already present.
- **Next scene handoff:** Motorcade tiếp tục → chuẩn bị failed bomb.

## Approved / preferred assets
- `assets/scene_p2_01_franz_arrives.png`
- `assets/scene_p2_02_motorcade_wide.png`
- `assets/archduke_in_formal_uniform.png`
- `assets/edwardian_duchess_in_a_carriage_seat.png`
- `assets/prop_royal_car.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/brooding_1910s_balkan_young_man.png`

## Detailed beat plan
- **0–4s:** Flash từ SC05 resolves into Sarajevo street; location/date card ngắn.
- **4–10s:** Franz + Sophie / royal car establish; car moves across frame.
- **10–16s:** Motorcade wide; crowd parallax; celebratory surface.
- **16–22s:** Subtle danger: suspicious figures/cutouts appear in depth, not overt horror.
- **22–28s:** Car approaches attack zone; tension rises; cut toward grenade attempt.

## On-screen text
- `SARAJEVO — 28 JUNE 1914`
- `FRANZ FERDINAND`

## Motion / staging
Car/foreground parallax, slow motorcade, subtle crowd motion. Do not overanimate.

## Scene-specific validation
- Archduke/Sophie style consistent.
- Car not floating.
- End frame points forward along street.

## RENDER PROMPT — use when user says `render SC06`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC06 — Franz Ferdinand Arrives in Sarajevo.

Duration: 28 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 840
Composition ID: WWI_EP1_SC06

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Thiết lập ngày 28/6/1914, Franz Ferdinand, Sarajevo/Bosnia và sự hiện diện của âm mưu ám sát.

Continuity from previous scene:
SC05 flash/fuse chuyển thành nắng/ánh sáng trên Sarajevo street.

The viewer must understand by the end:
Viewer biết ai là mục tiêu, ở đâu, và danger is already present.

Required beat plan:
- 0–4s: Flash từ SC05 resolves into Sarajevo street; location/date card ngắn.
- 4–10s: Franz + Sophie / royal car establish; car moves across frame.
- 10–16s: Motorcade wide; crowd parallax; celebratory surface.
- 16–22s: Subtle danger: suspicious figures/cutouts appear in depth, not overt horror.
- 22–28s: Car approaches attack zone; tension rises; cut toward grenade attempt.

Use these existing assets where applicable:
- assets/scene_p2_01_franz_arrives.png
- assets/scene_p2_02_motorcade_wide.png
- assets/archduke_in_formal_uniform.png
- assets/edwardian_duchess_in_a_carriage_seat.png
- assets/prop_royal_car.png
- assets/bg_sarajevo_street_wide.png
- assets/brooding_1910s_balkan_young_man.png

Text allowed/preferred:
- SARAJEVO — 28 JUNE 1914
- FRANZ FERDINAND

Motion/staging requirement:
Car/foreground parallax, slow motorcade, subtle crowd motion. Do not overanimate.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Motorcade tiếp tục → chuẩn bị failed bomb.

Validation before final render:
- Archduke/Sophie style consistent.
- Car not floating.
- End frame points forward along street.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC06_final.mp4`.
Create `reports/SC06_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC07 — The Failed Bomb

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC07`
- **Output:** `renders/SC07_the_failed_bomb.mp4`

## Narrative contract
- **Scene purpose:** Diễn tả lần ám sát đầu bằng grenade thất bại và Franz sống sót.
- **Narrative input / previous scene exit:** SC06 motorcade đang tiến vào danger zone.
- **Narrative output:** Viewer hiểu đã có một assassination attempt nhưng thất bại.
- **Next scene handoff:** Chaos hạ nhiệt → Franz vẫn tiếp tục itinerary.

## Approved / preferred assets
- `assets/scene_p2_03_failed_bomb.png`
- `assets/prop_grenade.png`
- `assets/prop_royal_car.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/archduke_in_formal_uniform.png`

## Detailed beat plan
- **0–5s:** Attacker/grenade setup; subject first, text minimal.
- **5–10s:** Grenade travels / misses; car continues.
- **10–15s:** Explosion/smoke behind; short camera impact, no gore.
- **15–21s:** Crowd reaction / motorcade escapes.
- **21–26s:** Franz reaction: angry/shaken but alive.
- **26–30s:** Calmer settle; transition to official speech/decision to continue.

## On-screen text
- `FAILED.`
- `HE SURVIVED.`

## Motion / staging
Use short recoil, smoke layers, 2–4 frame shake only at explosion.

## Scene-specific validation
- No graphic gore.
- Grenade trajectory readable.
- Action does not become chaotic unreadable montage.

## RENDER PROMPT — use when user says `render SC07`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC07 — The Failed Bomb.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC07

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Diễn tả lần ám sát đầu bằng grenade thất bại và Franz sống sót.

Continuity from previous scene:
SC06 motorcade đang tiến vào danger zone.

The viewer must understand by the end:
Viewer hiểu đã có một assassination attempt nhưng thất bại.

Required beat plan:
- 0–5s: Attacker/grenade setup; subject first, text minimal.
- 5–10s: Grenade travels / misses; car continues.
- 10–15s: Explosion/smoke behind; short camera impact, no gore.
- 15–21s: Crowd reaction / motorcade escapes.
- 21–26s: Franz reaction: angry/shaken but alive.
- 26–30s: Calmer settle; transition to official speech/decision to continue.

Use these existing assets where applicable:
- assets/scene_p2_03_failed_bomb.png
- assets/prop_grenade.png
- assets/prop_royal_car.png
- assets/bg_sarajevo_street_wide.png
- assets/archduke_in_formal_uniform.png

Text allowed/preferred:
- FAILED.
- HE SURVIVED.

Motion/staging requirement:
Use short recoil, smoke layers, 2–4 frame shake only at explosion.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Chaos hạ nhiệt → Franz vẫn tiếp tục itinerary.

Validation before final render:
- No graphic gore.
- Grenade trajectory readable.
- Action does not become chaotic unreadable montage.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC07_final.mp4`.
Create `reports/SC07_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC08 — He Continues — Then the Wrong Turn

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC08`
- **Output:** `renders/SC08_he_continues__then_the_wrong_turn.mp4`

## Narrative contract
- **Scene purpose:** Cho thấy Franz vẫn đi đọc diễn văn/đi thăm người bị thương; quyết định này dẫn tới wrong turn.
- **Narrative input / previous scene exit:** SC07 kết bằng failed attack nhưng Archduke vẫn sống.
- **Narrative output:** Viewer hiểu absurd decision to continue, then route error sets up coincidence.
- **Next scene handoff:** Car brakes near Princip/cafe.

## Approved / preferred assets
- `assets/scene_p2_04_speech_after_attack.png`
- `assets/scene_p2_05_wrong_turn.png`
- `assets/bg_austria_palace.png`
- `assets/bg_sarajevo_street_wide.png`
- `assets/prop_royal_car.png`
- `assets/archduke_in_formal_uniform.png`

## Detailed beat plan
- **0–6s:** Official/speech scene; calm after chaos.
- **6–12s:** Franz decides to continue / visit wounded; small route card.
- **12–18s:** Car returns to Sarajevo street; route overlay appears.
- **18–24s:** Wrong turn: route arrow takes incorrect branch; `WRONG TURN` after visual.
- **24–30s:** Car slows/brakes; camera reframes toward cafe corner.

## On-screen text
- `HE KEPT GOING.`
- `WRONG TURN.`

## Motion / staging
Use map/route line locked to local map/street graphic; car move must feel directional.

## Scene-specific validation
- Do not overuse GPS UI.
- Wrong-turn text appears after route mistake is shown.
- End prepares Princip reveal.

## RENDER PROMPT — use when user says `render SC08`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC08 — He Continues — Then the Wrong Turn.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC08

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Cho thấy Franz vẫn đi đọc diễn văn/đi thăm người bị thương; quyết định này dẫn tới wrong turn.

Continuity from previous scene:
SC07 kết bằng failed attack nhưng Archduke vẫn sống.

The viewer must understand by the end:
Viewer hiểu absurd decision to continue, then route error sets up coincidence.

Required beat plan:
- 0–6s: Official/speech scene; calm after chaos.
- 6–12s: Franz decides to continue / visit wounded; small route card.
- 12–18s: Car returns to Sarajevo street; route overlay appears.
- 18–24s: Wrong turn: route arrow takes incorrect branch; `WRONG TURN` after visual.
- 24–30s: Car slows/brakes; camera reframes toward cafe corner.

Use these existing assets where applicable:
- assets/scene_p2_04_speech_after_attack.png
- assets/scene_p2_05_wrong_turn.png
- assets/bg_austria_palace.png
- assets/bg_sarajevo_street_wide.png
- assets/prop_royal_car.png
- assets/archduke_in_formal_uniform.png

Text allowed/preferred:
- HE KEPT GOING.
- WRONG TURN.

Motion/staging requirement:
Use map/route line locked to local map/street graphic; car move must feel directional.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Car brakes near Princip/cafe.

Validation before final render:
- Do not overuse GPS UI.
- Wrong-turn text appears after route mistake is shown.
- End prepares Princip reveal.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC08_final.mp4`.
Create `reports/SC08_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC09 — Princip, Bread, and the Shots

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC09`
- **Output:** `renders/SC09_princip,_bread,_and_the_shots.mp4`

## Narrative contract
- **Scene purpose:** Payoff cho coincidence: Princip đang gần cafe, car dừng trước mặt, Princip nhận ra cơ hội và bắn.
- **Narrative input / previous scene exit:** SC08 car vừa dừng sai chỗ.
- **Narrative output:** Viewer hiểu coincidence dẫn trực tiếp tới assassination.
- **Next scene handoff:** Shot impact transitions to newspaper/Europe shock.

## Approved / preferred assets
- `assets/scene_p2_06_princip_with_bread.png`
- `assets/scene_p2_07_target_appears.png`
- `assets/scene_p2_08_princip_shoots.png`
- `assets/brooding_revolutionary_with_bread.png`
- `assets/wwi_era_youth_aiming_pistol.png`
- `assets/prop_bread.png`
- `assets/prop_pistol.png`
- `assets/bg_sarajevo_cafe_corner.png`

## Detailed beat plan
- **0–6s:** Princip with bread; comic calm. Establish him first.
- **6–11s:** Car/target appears into his eyeline; reaction beat.
- **11–16s:** Recognition: Princip lowers bread / shifts to weapon pose.
- **16–21s:** Aim / tension; avoid long melodramatic hold.
- **21–24s:** Shots: muzzle flash + impact cue, no gore.
- **24–30s:** Freeze/shock → newspaper paper edge wipes in.

## On-screen text
- `PRINCIP`
- `THE TARGET CAME TO HIM.`

## Motion / staging
Pose swap bread→aim; no morphing. Short muzzle flash, no gore.

## Scene-specific validation
- Identity of Princip consistent.
- Shot is clear but not graphic.
- Newspaper transition begins by final frames.

## RENDER PROMPT — use when user says `render SC09`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC09 — Princip, Bread, and the Shots.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC09

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Payoff cho coincidence: Princip đang gần cafe, car dừng trước mặt, Princip nhận ra cơ hội và bắn.

Continuity from previous scene:
SC08 car vừa dừng sai chỗ.

The viewer must understand by the end:
Viewer hiểu coincidence dẫn trực tiếp tới assassination.

Required beat plan:
- 0–6s: Princip with bread; comic calm. Establish him first.
- 6–11s: Car/target appears into his eyeline; reaction beat.
- 11–16s: Recognition: Princip lowers bread / shifts to weapon pose.
- 16–21s: Aim / tension; avoid long melodramatic hold.
- 21–24s: Shots: muzzle flash + impact cue, no gore.
- 24–30s: Freeze/shock → newspaper paper edge wipes in.

Use these existing assets where applicable:
- assets/scene_p2_06_princip_with_bread.png
- assets/scene_p2_07_target_appears.png
- assets/scene_p2_08_princip_shoots.png
- assets/brooding_revolutionary_with_bread.png
- assets/wwi_era_youth_aiming_pistol.png
- assets/prop_bread.png
- assets/prop_pistol.png
- assets/bg_sarajevo_cafe_corner.png

Text allowed/preferred:
- PRINCIP
- THE TARGET CAME TO HIM.

Motion/staging requirement:
Pose swap bread→aim; no morphing. Short muzzle flash, no gore.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Shot impact transitions to newspaper/Europe shock.

Validation before final render:
- Identity of Princip consistent.
- Shot is clear but not graphic.
- Newspaper transition begins by final frames.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC09_final.mp4`.
Create `reports/SC09_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC10 — Breaking News — Europe Is Shocked

- **Status:** NOT STARTED
- **Duration:** 32s
- **Frames:** 960 @ 30fps
- **Composition:** `WWI_EP1_SC10`
- **Output:** `renders/SC10_breaking_news__europe_is_shocked.mp4`

## Narrative contract
- **Scene purpose:** Cho thấy assassination lan thành tin tức toàn châu Âu; chuyển từ cá nhân sang crisis quốc tế.
- **Narrative input / previous scene exit:** SC09 kết bằng shot/shock.
- **Narrative output:** Viewer hiểu đây không còn là local incident; các capitals phản ứng.
- **Next scene handoff:** Notifications/ultimatum energy mở sang July Crisis.

## Approved / preferred assets
- `assets/scene_p2_09_newspaper_breaking_news.png`
- `assets/scene_p2_10_europe_shocked.png`
- `assets/prop_newspaper.png`
- `assets/bg_vienna_1914.png`
- `assets/bg_berlin_1914.png`
- `assets/bg_paris_1914.png`
- `assets/bg_st_petersburg_1914.png`

## Detailed beat plan
- **0–5s:** Newspaper slams into frame; breaking headline.
- **5–11s:** Paper copies / city-to-city montage; keep readable.
- **11–17s:** Vienna reaction.
- **17–22s:** Berlin reaction.
- **22–27s:** Paris/Russia reaction quick pair.
- **27–32s:** Europe-wide reaction composition; notification/chat motif begins.

## On-screen text
- `SARAJEVO!`
- `EUROPE REACTS.`

## Motion / staging
Use paper wipes and 1–2 sec capital reaction shots; not ten tiny panels at once.

## Scene-specific validation
- No exact false newspaper claims beyond script.
- End clearly hands off to diplomatic crisis.

## RENDER PROMPT — use when user says `render SC10`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC10 — Breaking News — Europe Is Shocked.

Duration: 32 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 960
Composition ID: WWI_EP1_SC10

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Cho thấy assassination lan thành tin tức toàn châu Âu; chuyển từ cá nhân sang crisis quốc tế.

Continuity from previous scene:
SC09 kết bằng shot/shock.

The viewer must understand by the end:
Viewer hiểu đây không còn là local incident; các capitals phản ứng.

Required beat plan:
- 0–5s: Newspaper slams into frame; breaking headline.
- 5–11s: Paper copies / city-to-city montage; keep readable.
- 11–17s: Vienna reaction.
- 17–22s: Berlin reaction.
- 22–27s: Paris/Russia reaction quick pair.
- 27–32s: Europe-wide reaction composition; notification/chat motif begins.

Use these existing assets where applicable:
- assets/scene_p2_09_newspaper_breaking_news.png
- assets/scene_p2_10_europe_shocked.png
- assets/prop_newspaper.png
- assets/bg_vienna_1914.png
- assets/bg_berlin_1914.png
- assets/bg_paris_1914.png
- assets/bg_st_petersburg_1914.png

Text allowed/preferred:
- SARAJEVO!
- EUROPE REACTS.

Motion/staging requirement:
Use paper wipes and 1–2 sec capital reaction shots; not ten tiny panels at once.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Notifications/ultimatum energy mở sang July Crisis.

Validation before final render:
- No exact false newspaper claims beyond script.
- End clearly hands off to diplomatic crisis.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC10_final.mp4`.
Create `reports/SC10_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC11 — July Crisis — The Group Chat Explodes

- **Status:** NOT STARTED
- **Duration:** 28s
- **Frames:** 840 @ 30fps
- **Composition:** `WWI_EP1_SC11`
- **Output:** `renders/SC11_july_crisis__the_group_chat_explodes.mp4`

## Narrative contract
- **Scene purpose:** Biến diplomatic escalation thành visual group-chat metaphor; Austria-Hungary confronts Serbia.
- **Narrative input / previous scene exit:** SC10 Europe reaction turns into notifications.
- **Narrative output:** Viewer hiểu Austria-Hungary blames Serbia and issues harsh demands.
- **Next scene handoff:** Ultimatum rejection leads to declaration of war.

## Approved / preferred assets
- `assets/scene_p3_01_group_chat_blowup.png`
- `assets/scene_p3_02_austria_tags_serbia.png`
- `assets/austria-hungary_point.png`
- `assets/defiant_serbian_officer_with_flag_and_rifle.png`

## Detailed beat plan
- **0–5s:** Europe reaction collapses into group-chat UI.
- **5–10s:** Austria-Hungary enters / tags Serbia; label after character.
- **10–16s:** Ultimatum card appears; 2–3 concise demand icons, no paragraph.
- **16–22s:** Serbia reacts/refuses full terms.
- **22–28s:** Chat explodes / declaration cue begins.

## On-screen text
- `JULY CRISIS`
- `ULTIMATUM`

## Motion / staging
UI should animate as a tool, not dominate entire scene. Character first, message second.

## Scene-specific validation
- No `STATE XX` labels.
- Chat text concise.
- Transition points to actual war declaration.

## RENDER PROMPT — use when user says `render SC11`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC11 — July Crisis — The Group Chat Explodes.

Duration: 28 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 840
Composition ID: WWI_EP1_SC11

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Biến diplomatic escalation thành visual group-chat metaphor; Austria-Hungary confronts Serbia.

Continuity from previous scene:
SC10 Europe reaction turns into notifications.

The viewer must understand by the end:
Viewer hiểu Austria-Hungary blames Serbia and issues harsh demands.

Required beat plan:
- 0–5s: Europe reaction collapses into group-chat UI.
- 5–10s: Austria-Hungary enters / tags Serbia; label after character.
- 10–16s: Ultimatum card appears; 2–3 concise demand icons, no paragraph.
- 16–22s: Serbia reacts/refuses full terms.
- 22–28s: Chat explodes / declaration cue begins.

Use these existing assets where applicable:
- assets/scene_p3_01_group_chat_blowup.png
- assets/scene_p3_02_austria_tags_serbia.png
- assets/austria-hungary_point.png
- assets/defiant_serbian_officer_with_flag_and_rifle.png

Text allowed/preferred:
- JULY CRISIS
- ULTIMATUM

Motion/staging requirement:
UI should animate as a tool, not dominate entire scene. Character first, message second.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Ultimatum rejection leads to declaration of war.

Validation before final render:
- No `STATE XX` labels.
- Chat text concise.
- Transition points to actual war declaration.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC11_final.mp4`.
Create `reports/SC11_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC12 — Austria Declares War — Russia Mobilizes

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC12`
- **Output:** `renders/SC12_austria_declares_war__russia_mobilizes.mp4`

## Narrative contract
- **Scene purpose:** Chuyển từ ultimatum sang 28/7 declaration; Russia steps in for Serbia.
- **Narrative input / previous scene exit:** SC11 ends with failed ultimatum / declaration cue.
- **Narrative output:** Viewer hiểu local Austria–Serbia conflict immediately pulls in Russia.
- **Next scene handoff:** Germany notices Russian mobilization.

## Approved / preferred assets
- `assets/scene_p3_02_austria_tags_serbia.png`
- `assets/scene_p3_03_russia_steps_in.png`
- `assets/austro_hungarian_officer_proclaims_war.png`
- `assets/russia_salute.png`
- `assets/russia_point.png`
- `assets/prop_telegram.png`
- `assets/bg_europe_1914.png`

## Detailed beat plan
- **0–5s:** War declaration document/telegram lands.
- **5–10s:** Austria-Hungary confronts Serbia; border pulse.
- **10–15s:** Russia character enters.
- **15–21s:** Russia mobilization: pose/rail/troop cue.
- **21–26s:** Map shows pressure widening.
- **26–30s:** Germany character/marker enters edge of frame observing Russia.

## On-screen text
- `28 JULY 1914`
- `RUSSIA MOBILIZES`

## Motion / staging
Map elements anchored. Use train/troop cues rather than dozens of text labels.

## Scene-specific validation
- Chronology readable.
- Russia enters after Austria–Serbia conflict.
- Germany tease only at end.

## RENDER PROMPT — use when user says `render SC12`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC12 — Austria Declares War — Russia Mobilizes.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC12

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Chuyển từ ultimatum sang 28/7 declaration; Russia steps in for Serbia.

Continuity from previous scene:
SC11 ends with failed ultimatum / declaration cue.

The viewer must understand by the end:
Viewer hiểu local Austria–Serbia conflict immediately pulls in Russia.

Required beat plan:
- 0–5s: War declaration document/telegram lands.
- 5–10s: Austria-Hungary confronts Serbia; border pulse.
- 10–15s: Russia character enters.
- 15–21s: Russia mobilization: pose/rail/troop cue.
- 21–26s: Map shows pressure widening.
- 26–30s: Germany character/marker enters edge of frame observing Russia.

Use these existing assets where applicable:
- assets/scene_p3_02_austria_tags_serbia.png
- assets/scene_p3_03_russia_steps_in.png
- assets/austro_hungarian_officer_proclaims_war.png
- assets/russia_salute.png
- assets/russia_point.png
- assets/prop_telegram.png
- assets/bg_europe_1914.png

Text allowed/preferred:
- 28 JULY 1914
- RUSSIA MOBILIZES

Motion/staging requirement:
Map elements anchored. Use train/troop cues rather than dozens of text labels.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Germany notices Russian mobilization.

Validation before final render:
- Chronology readable.
- Russia enters after Austria–Serbia conflict.
- Germany tease only at end.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC12_final.mp4`.
Create `reports/SC12_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC13 — Germany Declares War on Russia and France

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC13`
- **Output:** `renders/SC13_germany_declares_war_on_russia_and_france.mp4`

## Narrative contract
- **Scene purpose:** Diễn tả escalation 1/8 và 3/8; Germany threatens Russia then declarations stack.
- **Narrative input / previous scene exit:** SC12 ends with Germany reacting to Russian mobilization.
- **Narrative output:** Viewer hiểu crisis has become great-power war.
- **Next scene handoff:** Germany now needs a plan to hit France quickly → Schlieffen.

## Approved / preferred assets
- `assets/scene_p3_04_germany_threatens_russia.png`
- `assets/scene_p3_05_germany_declares_war.png`
- `assets/germany_idle.png`
- `assets/germany_point.png`
- `assets/germany_angry.png`
- `assets/russia_react.png`
- `assets/french_react.png`
- `assets/prop_telegram.png`

## Detailed beat plan
- **0–5s:** Germany enters large; Russia opposite.
- **5–10s:** Threat/warning telegram; Russia does not stand down.
- **10–15s:** `1 AUG` declaration vs Russia.
- **15–21s:** France appears; Germany pivots.
- **21–26s:** `3 AUG` declaration vs France.
- **26–30s:** Map arrows/war-plan papers enter; transition to strategy.

## On-screen text
- `1 AUG — WAR WITH RUSSIA`
- `3 AUG — WAR WITH FRANCE`

## Motion / staging
Use date cards briefly, after relevant character pairing. No dense timeline table.

## Scene-specific validation
- Germany identity consistent.
- Dates appear with correct target.
- Exit clearly signals war plan.

## RENDER PROMPT — use when user says `render SC13`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC13 — Germany Declares War on Russia and France.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC13

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Diễn tả escalation 1/8 và 3/8; Germany threatens Russia then declarations stack.

Continuity from previous scene:
SC12 ends with Germany reacting to Russian mobilization.

The viewer must understand by the end:
Viewer hiểu crisis has become great-power war.

Required beat plan:
- 0–5s: Germany enters large; Russia opposite.
- 5–10s: Threat/warning telegram; Russia does not stand down.
- 10–15s: `1 AUG` declaration vs Russia.
- 15–21s: France appears; Germany pivots.
- 21–26s: `3 AUG` declaration vs France.
- 26–30s: Map arrows/war-plan papers enter; transition to strategy.

Use these existing assets where applicable:
- assets/scene_p3_04_germany_threatens_russia.png
- assets/scene_p3_05_germany_declares_war.png
- assets/germany_idle.png
- assets/germany_point.png
- assets/germany_angry.png
- assets/russia_react.png
- assets/french_react.png
- assets/prop_telegram.png

Text allowed/preferred:
- 1 AUG — WAR WITH RUSSIA
- 3 AUG — WAR WITH FRANCE

Motion/staging requirement:
Use date cards briefly, after relevant character pairing. No dense timeline table.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Germany now needs a plan to hit France quickly → Schlieffen.

Validation before final render:
- Germany identity consistent.
- Dates appear with correct target.
- Exit clearly signals war plan.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC13_final.mp4`.
Create `reports/SC13_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC14 — The Schlieffen Plan

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC14`
- **Output:** `renders/SC14_the_schlieffen_plan.mp4`

## Narrative contract
- **Scene purpose:** Giải thích chiến lược Đức: đánh France nhanh rồi quay sang Russia; route via Belgium.
- **Narrative input / previous scene exit:** SC13 ends with Germany needing a two-front solution.
- **Narrative output:** Viewer hiểu why Germany chooses Belgium route.
- **Next scene handoff:** Belgium neutrality becomes next moral/political trigger.

## Approved / preferred assets
- `assets/scene_p3_06_schlieffen_map_action.png`
- `assets/bg_europe_1914.png`
- `assets/germany_present.png`
- `assets/germany_point.png`
- `assets/prop_train.png`

## Detailed beat plan
- **0–5s:** Germany presents map; `SCHLIEFFEN PLAN` after map appears.
- **5–11s:** Arrow sweeps through Belgium toward France.
- **11–17s:** Secondary arrow/clock logic: France first.
- **17–22s:** Map pans east toward Russia: `THEN TURN EAST` cue.
- **22–27s:** Belgium highlighted with neutrality cue.
- **27–30s:** German arrow crosses Belgium border; cut to invasion.

## On-screen text
- `SCHLIEFFEN PLAN`
- `FRANCE FIRST.`
- `THEN RUSSIA.`

## Motion / staging
CRITICAL MapWorld anchoring for arrows/labels. Arrow follows map coordinates.

## Scene-specific validation
- No drifting arrows.
- No character standing as giant map marker.
- Belgium route clear.

## RENDER PROMPT — use when user says `render SC14`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC14 — The Schlieffen Plan.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC14

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích chiến lược Đức: đánh France nhanh rồi quay sang Russia; route via Belgium.

Continuity from previous scene:
SC13 ends with Germany needing a two-front solution.

The viewer must understand by the end:
Viewer hiểu why Germany chooses Belgium route.

Required beat plan:
- 0–5s: Germany presents map; `SCHLIEFFEN PLAN` after map appears.
- 5–11s: Arrow sweeps through Belgium toward France.
- 11–17s: Secondary arrow/clock logic: France first.
- 17–22s: Map pans east toward Russia: `THEN TURN EAST` cue.
- 22–27s: Belgium highlighted with neutrality cue.
- 27–30s: German arrow crosses Belgium border; cut to invasion.

Use these existing assets where applicable:
- assets/scene_p3_06_schlieffen_map_action.png
- assets/bg_europe_1914.png
- assets/germany_present.png
- assets/germany_point.png
- assets/prop_train.png

Text allowed/preferred:
- SCHLIEFFEN PLAN
- FRANCE FIRST.
- THEN RUSSIA.

Motion/staging requirement:
CRITICAL MapWorld anchoring for arrows/labels. Arrow follows map coordinates.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Belgium neutrality becomes next moral/political trigger.

Validation before final render:
- No drifting arrows.
- No character standing as giant map marker.
- Belgium route clear.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC14_final.mp4`.
Create `reports/SC14_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC15 — Belgium Is Invaded — Britain Puts Down the Tea

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC15`
- **Output:** `renders/SC15_belgium_is_invaded__britain_puts_down_the_tea.mp4`

## Narrative contract
- **Scene purpose:** Cho thấy Belgium bị xâm phạm trung lập; Britain reacts and enters war on 4/8.
- **Narrative input / previous scene exit:** SC14 German arrow crosses Belgium.
- **Narrative output:** Viewer hiểu violation of Belgian neutrality triggers Britain’s entry.
- **Next scene handoff:** War is now fully continental; SC16 expands scale.

## Approved / preferred assets
- `assets/scene_p3_07_belgium_invaded.png`
- `assets/scene_p3_08_britain_spits_tea.png`
- `assets/smug_british_officer_sipping_tea.png`
- `assets/startled_british_officer_in_defensive_pose.png`
- `assets/pointing_british_officer_in_uniform.png`
- `assets/prop_tea_cup.png`

## Detailed beat plan
- **0–6s:** Belgium invasion visual; neutrality sign/label.
- **6–11s:** Britain calm with tea; subject establishes.
- **11–16s:** Britain sees invasion → react/spit/tea drop beat.
- **16–22s:** Britain shifts react→angry/point pose.
- **22–27s:** `4 AUG — BRITAIN ENTERS THE WAR` after action.
- **27–30s:** Camera/map pulls out; recruitment/poster noise begins.

## On-screen text
- `BELGIUM: NEUTRAL`
- `4 AUG — BRITAIN ENTERS THE WAR`

## Motion / staging
Use actual Britain pose variants; no facial redesign. Keep full boots if full-body.

## Scene-specific validation
- Tea gag readable before text.
- Britain label if used appears after character.
- No cropped feet.

## RENDER PROMPT — use when user says `render SC15`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC15 — Belgium Is Invaded — Britain Puts Down the Tea.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC15

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Cho thấy Belgium bị xâm phạm trung lập; Britain reacts and enters war on 4/8.

Continuity from previous scene:
SC14 German arrow crosses Belgium.

The viewer must understand by the end:
Viewer hiểu violation of Belgian neutrality triggers Britain’s entry.

Required beat plan:
- 0–6s: Belgium invasion visual; neutrality sign/label.
- 6–11s: Britain calm with tea; subject establishes.
- 11–16s: Britain sees invasion → react/spit/tea drop beat.
- 16–22s: Britain shifts react→angry/point pose.
- 22–27s: `4 AUG — BRITAIN ENTERS THE WAR` after action.
- 27–30s: Camera/map pulls out; recruitment/poster noise begins.

Use these existing assets where applicable:
- assets/scene_p3_07_belgium_invaded.png
- assets/scene_p3_08_britain_spits_tea.png
- assets/smug_british_officer_sipping_tea.png
- assets/startled_british_officer_in_defensive_pose.png
- assets/pointing_british_officer_in_uniform.png
- assets/prop_tea_cup.png

Text allowed/preferred:
- BELGIUM: NEUTRAL
- 4 AUG — BRITAIN ENTERS THE WAR

Motion/staging requirement:
Use actual Britain pose variants; no facial redesign. Keep full boots if full-body.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
War is now fully continental; SC16 expands scale.

Validation before final render:
- Tea gag readable before text.
- Britain label if used appears after character.
- No cropped feet.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC15_final.mp4`.
Create `reports/SC15_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC16 — The Whole Server Joins

- **Status:** NOT STARTED
- **Duration:** 32s
- **Frames:** 960 @ 30fps
- **Composition:** `WWI_EP1_SC16`
- **Output:** `renders/SC16_the_whole_server_joins.mp4`

## Narrative contract
- **Scene purpose:** Chốt Part 3: recruitment, blocs, mobilization, conflict now a full-scale European/world war.
- **Narrative input / previous scene exit:** SC15 Britain has joined.
- **Narrative output:** Viewer hiểu two major camps and war officially broadens.
- **Next scene handoff:** Political explainer transitions into battlefield reality.

## Approved / preferred assets
- `assets/scene_p3_09_war_posters_everywhere.png`
- `assets/scene_p3_10_world_war_begins.png`
- `assets/scene_p1_09_prewar_posters.png`
- `assets/stern_imperial_officer_mobilize_poster.png`
- `assets/ottoman_military_officer_character_illustration.png`
- `assets/wwi_italian_bersaglieri_officer.png`

## Detailed beat plan
- **0–6s:** Recruitment posters multiply; poster wall motion.
- **6–12s:** Entente lineup / map side.
- **12–18s:** Central Powers lineup / map side.
- **18–24s:** Mobilization trains/troops / arrows across Europe.
- **24–29s:** Wide `WORLD WAR` composition; scale peaks.
- **29–32s:** Map texture dissolves into battlefield mud/smoke.

## On-screen text
- `EUROPE GOES TO WAR`
- `TWO CAMPS. ONE CONTINENT.`

## Motion / staging
Poster pop-ins staggered. Final dissolve maps political borders into trench lines.

## Scene-specific validation
- No cluttered 10-character lineup held too long.
- Transition to battlefield is visually continuous.

## RENDER PROMPT — use when user says `render SC16`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC16 — The Whole Server Joins.

Duration: 32 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 960
Composition ID: WWI_EP1_SC16

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Chốt Part 3: recruitment, blocs, mobilization, conflict now a full-scale European/world war.

Continuity from previous scene:
SC15 Britain has joined.

The viewer must understand by the end:
Viewer hiểu two major camps and war officially broadens.

Required beat plan:
- 0–6s: Recruitment posters multiply; poster wall motion.
- 6–12s: Entente lineup / map side.
- 12–18s: Central Powers lineup / map side.
- 18–24s: Mobilization trains/troops / arrows across Europe.
- 24–29s: Wide `WORLD WAR` composition; scale peaks.
- 29–32s: Map texture dissolves into battlefield mud/smoke.

Use these existing assets where applicable:
- assets/scene_p3_09_war_posters_everywhere.png
- assets/scene_p3_10_world_war_begins.png
- assets/scene_p1_09_prewar_posters.png
- assets/stern_imperial_officer_mobilize_poster.png
- assets/ottoman_military_officer_character_illustration.png
- assets/wwi_italian_bersaglieri_officer.png

Text allowed/preferred:
- EUROPE GOES TO WAR
- TWO CAMPS. ONE CONTINENT.

Motion/staging requirement:
Poster pop-ins staggered. Final dissolve maps political borders into trench lines.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Political explainer transitions into battlefield reality.

Validation before final render:
- No cluttered 10-character lineup held too long.
- Transition to battlefield is visually continuous.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC16_final.mp4`.
Create `reports/SC16_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC17 — The Marne — The Quick War Fails

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC17`
- **Output:** `renders/SC17_the_marne__the_quick_war_fails.mp4`

## Narrative contract
- **Scene purpose:** Cho thấy kỳ vọng `home by Christmas` sụp đổ khi German advance bị chặn ở Marne và front freezes.
- **Narrative input / previous scene exit:** SC16 war begins at continental scale.
- **Narrative output:** Viewer hiểu quick victory failed; stalemate begins.
- **Next scene handoff:** Both sides dig in → SC18 trench system.

## Approved / preferred assets
- `assets/scene_p4_04_marne_stalemate.png`
- `assets/bg_marne_battlefield.png`
- `assets/bg_western_front_wide.png`
- `assets/running_wwi_cartoon_soldier.png`
- `assets/prop_artillery.png`

## Detailed beat plan
- **0–5s:** Optimistic fast-war cue / advancing arrows.
- **5–11s:** Marne battlefield; advance slows.
- **11–17s:** Opposing forces collide / artillery.
- **17–23s:** Map/front line stops moving.
- **23–27s:** Headline `STALEMATE`.
- **27–30s:** Soldiers begin digging / ground cutaway transition.

## On-screen text
- `HOME BY CHRISTMAS?`
- `STALEMATE.`

## Motion / staging
Use contrast: fast opening → visibly frozen front.

## Scene-specific validation
- Front line movement stops clearly.
- No misleading claim of instant trench system before setup.

## RENDER PROMPT — use when user says `render SC17`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC17 — The Marne — The Quick War Fails.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC17

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Cho thấy kỳ vọng `home by Christmas` sụp đổ khi German advance bị chặn ở Marne và front freezes.

Continuity from previous scene:
SC16 war begins at continental scale.

The viewer must understand by the end:
Viewer hiểu quick victory failed; stalemate begins.

Required beat plan:
- 0–5s: Optimistic fast-war cue / advancing arrows.
- 5–11s: Marne battlefield; advance slows.
- 11–17s: Opposing forces collide / artillery.
- 17–23s: Map/front line stops moving.
- 23–27s: Headline `STALEMATE`.
- 27–30s: Soldiers begin digging / ground cutaway transition.

Use these existing assets where applicable:
- assets/scene_p4_04_marne_stalemate.png
- assets/bg_marne_battlefield.png
- assets/bg_western_front_wide.png
- assets/running_wwi_cartoon_soldier.png
- assets/prop_artillery.png

Text allowed/preferred:
- HOME BY CHRISTMAS?
- STALEMATE.

Motion/staging requirement:
Use contrast: fast opening → visibly frozen front.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Both sides dig in → SC18 trench system.

Validation before final render:
- Front line movement stops clearly.
- No misleading claim of instant trench system before setup.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC17_final.mp4`.
Create `reports/SC17_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC18 — A Trench Line Across the West

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC18`
- **Output:** `renders/SC18_a_trench_line_across_the_west.mp4`

## Narrative contract
- **Scene purpose:** Giải thích trench system dài từ Switzerland tới North Sea và vì sao hai bên đào hào.
- **Narrative input / previous scene exit:** SC17 ends with soldiers digging.
- **Narrative output:** Viewer hiểu trench warfare là system, không phải một trench đơn lẻ.
- **Next scene handoff:** Zoom into daily trench life.

## Approved / preferred assets
- `assets/bg_western_front_wide.png`
- `assets/bg_trench_day.png`
- `assets/bg_trench_night.png`
- `assets/prop_barbed_wire.png`
- `assets/prop_sandbags.png`
- `assets/crouching_wwi_soldier_with_rifle.png`

## Detailed beat plan
- **0–6s:** Wide Western Front map/line.
- **6–12s:** Trench line extends across frame/map.
- **12–18s:** Cutaway/foreground sandbags + barbed wire build up.
- **18–24s:** Day trench view; soldiers settle.
- **24–30s:** Camera pushes down into trench; ambient tone becomes miserable.

## On-screen text
- `TRENCH WARFARE`
- `FROM SWITZERLAND TO THE NORTH SEA`

## Motion / staging
Build trench layers progressively; don't use one trench still for all 30s.

## Scene-specific validation
- Scale of system readable.
- Map line anchored.
- End is intimate enough for SC19.

## RENDER PROMPT — use when user says `render SC18`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC18 — A Trench Line Across the West.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC18

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích trench system dài từ Switzerland tới North Sea và vì sao hai bên đào hào.

Continuity from previous scene:
SC17 ends with soldiers digging.

The viewer must understand by the end:
Viewer hiểu trench warfare là system, không phải một trench đơn lẻ.

Required beat plan:
- 0–6s: Wide Western Front map/line.
- 6–12s: Trench line extends across frame/map.
- 12–18s: Cutaway/foreground sandbags + barbed wire build up.
- 18–24s: Day trench view; soldiers settle.
- 24–30s: Camera pushes down into trench; ambient tone becomes miserable.

Use these existing assets where applicable:
- assets/bg_western_front_wide.png
- assets/bg_trench_day.png
- assets/bg_trench_night.png
- assets/prop_barbed_wire.png
- assets/prop_sandbags.png
- assets/crouching_wwi_soldier_with_rifle.png

Text allowed/preferred:
- TRENCH WARFARE
- FROM SWITZERLAND TO THE NORTH SEA

Motion/staging requirement:
Build trench layers progressively; don't use one trench still for all 30s.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Zoom into daily trench life.

Validation before final render:
- Scale of system readable.
- Map line anchored.
- End is intimate enough for SC19.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC18_final.mp4`.
Create `reports/SC18_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC19 — Mud, Rats, and Misery

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC19`
- **Output:** `renders/SC19_mud,_rats,_and_misery.mp4`

## Narrative contract
- **Scene purpose:** Cho viewer trải nghiệm trench life: mud, trench foot, rats, boredom, exhaustion.
- **Narrative input / previous scene exit:** SC18 zoomed inside trench.
- **Narrative output:** Viewer understands suffering even when no attack is happening.
- **Next scene handoff:** Boredom breaks with command to go over the top.

## Approved / preferred assets
- `assets/scene_p4_02_trench_life_mud_rats.png`
- `assets/bg_trench_day.png`
- `assets/bg_trench_night.png`
- `assets/weary_wounded_wwi_soldier.png`
- `assets/wwi_field_medic_cartoon_cutout.png`
- `assets/skeptical_wwi_soldier_sprite.png`

## Detailed beat plan
- **0–6s:** Mud/water at boots; character grounding emphasized.
- **6–11s:** Rat/environment gag; subtle movement.
- **11–17s:** Exhausted soldier / trench foot implication, no gore.
- **17–23s:** Night/boredom/cold beat; slower pacing.
- **23–27s:** Officer/whistle/order interrupts calm.
- **27–30s:** Soldiers climb ladder → cut to no man's land.

## On-screen text
- `THE WORST CAMPING TRIP IN HISTORY`
- `MUD. RATS. BOREDOM.`

## Motion / staging
Slower than battle scenes; ambient micro-motion.

## Scene-specific validation
- No graphic injury.
- Boots/mud readable.
- Final ladder/climb clearly sets up charge.

## RENDER PROMPT — use when user says `render SC19`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC19 — Mud, Rats, and Misery.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC19

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Cho viewer trải nghiệm trench life: mud, trench foot, rats, boredom, exhaustion.

Continuity from previous scene:
SC18 zoomed inside trench.

The viewer must understand by the end:
Viewer understands suffering even when no attack is happening.

Required beat plan:
- 0–6s: Mud/water at boots; character grounding emphasized.
- 6–11s: Rat/environment gag; subtle movement.
- 11–17s: Exhausted soldier / trench foot implication, no gore.
- 17–23s: Night/boredom/cold beat; slower pacing.
- 23–27s: Officer/whistle/order interrupts calm.
- 27–30s: Soldiers climb ladder → cut to no man's land.

Use these existing assets where applicable:
- assets/scene_p4_02_trench_life_mud_rats.png
- assets/bg_trench_day.png
- assets/bg_trench_night.png
- assets/weary_wounded_wwi_soldier.png
- assets/wwi_field_medic_cartoon_cutout.png
- assets/skeptical_wwi_soldier_sprite.png

Text allowed/preferred:
- THE WORST CAMPING TRIP IN HISTORY
- MUD. RATS. BOREDOM.

Motion/staging requirement:
Slower than battle scenes; ambient micro-motion.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Boredom breaks with command to go over the top.

Validation before final render:
- No graphic injury.
- Boots/mud readable.
- Final ladder/climb clearly sets up charge.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC19_final.mp4`.
Create `reports/SC19_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC20 — Over the Top — Machine Guns Win

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC20`
- **Output:** `renders/SC20_over_the_top__machine_guns_win.mp4`

## Narrative contract
- **Scene purpose:** Giải thích brutal mismatch: 19th-century assault tactics vs machine guns; attrition/Verdun imagery.
- **Narrative input / previous scene exit:** SC19 soldiers climb out.
- **Narrative output:** Viewer understands why frontal attacks repeatedly fail and casualties mount.
- **Next scene handoff:** Necessity for new technology leads to gas/tanks/planes.

## Approved / preferred assets
- `assets/scene_p4_01_over_the_top_charge.png`
- `assets/scene_p4_03_machine_gun_massacre.png`
- `assets/scene_p4_05_verdun_signpost.png`
- `assets/bg_no_mans_land.png`
- `assets/bg_verdun_battlefield.png`
- `assets/prop_machine_gun.png`
- `assets/prop_rifle.png`
- `assets/marching_wwi_tommy_soldier.png`
- `assets/running_wwi_cartoon_soldier.png`

## Detailed beat plan
- **0–5s:** Charge begins.
- **5–10s:** Machine gun reveal.
- **10–15s:** Muzzle flash/recoil/smoke; soldiers stop/duck/fall offscreen, no gore.
- **15–21s:** Looping attrition montage; same ground gained/lost.
- **21–26s:** Verdun signpost / devastated field.
- **26–30s:** Headline contrast `OLD TACTICS. MODERN FIREPOWER.` → gas cloud tease.

## On-screen text
- `OVER THE TOP`
- `OLD TACTICS. MODERN FIREPOWER.`

## Motion / staging
Use action beats but not rapid 0.5s cuts. No gore.

## Scene-specific validation
- Machine gun concept clear.
- No glorification framing.
- Gas transition visible at end.

## RENDER PROMPT — use when user says `render SC20`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC20 — Over the Top — Machine Guns Win.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC20

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích brutal mismatch: 19th-century assault tactics vs machine guns; attrition/Verdun imagery.

Continuity from previous scene:
SC19 soldiers climb out.

The viewer must understand by the end:
Viewer understands why frontal attacks repeatedly fail and casualties mount.

Required beat plan:
- 0–5s: Charge begins.
- 5–10s: Machine gun reveal.
- 10–15s: Muzzle flash/recoil/smoke; soldiers stop/duck/fall offscreen, no gore.
- 15–21s: Looping attrition montage; same ground gained/lost.
- 21–26s: Verdun signpost / devastated field.
- 26–30s: Headline contrast `OLD TACTICS. MODERN FIREPOWER.` → gas cloud tease.

Use these existing assets where applicable:
- assets/scene_p4_01_over_the_top_charge.png
- assets/scene_p4_03_machine_gun_massacre.png
- assets/scene_p4_05_verdun_signpost.png
- assets/bg_no_mans_land.png
- assets/bg_verdun_battlefield.png
- assets/prop_machine_gun.png
- assets/prop_rifle.png
- assets/marching_wwi_tommy_soldier.png
- assets/running_wwi_cartoon_soldier.png

Text allowed/preferred:
- OVER THE TOP
- OLD TACTICS. MODERN FIREPOWER.

Motion/staging requirement:
Use action beats but not rapid 0.5s cuts. No gore.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Necessity for new technology leads to gas/tanks/planes.

Validation before final render:
- Machine gun concept clear.
- No glorification framing.
- Gas transition visible at end.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC20_final.mp4`.
Create `reports/SC20_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC21 — Poison Gas

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC21`
- **Output:** `renders/SC21_poison_gas.mp4`

## Narrative contract
- **Scene purpose:** Giới thiệu chemical warfare / gas masks như một attempt to break stalemate.
- **Narrative input / previous scene exit:** SC20 ends with gas cloud tease.
- **Narrative output:** Viewer understands gas adds new horror but does not magically end stalemate.
- **Next scene handoff:** Tank silhouette enters through smoke.

## Approved / preferred assets
- `assets/scene_p6_01_gas_mask_horror.png`
- `assets/bg_gas_attack_field.png`
- `assets/wwi_gas_mask_soldier_with_bayonet.png`

## Detailed beat plan
- **0–5s:** Gas cloud rolls in; subject not yet fully visible.
- **5–11s:** Soldiers react / masks come into view.
- **11–17s:** Gas-mask soldier foreground; eerie slow push.
- **17–23s:** Gas spreads across battlefield; visibility drops.
- **23–27s:** Headline `POISON GAS`.
- **27–30s:** Dark armored silhouette emerges through haze.

## On-screen text
- `POISON GAS`
- `A NEW KIND OF WAR.`

## Motion / staging
Use smoke layers; slower, unsettling movement. No excessive green neon.

## Scene-specific validation
- Gas visual clear but not sensationalized.
- Mask character style consistent.
- Tank tease only at end.

## RENDER PROMPT — use when user says `render SC21`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC21 — Poison Gas.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC21

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giới thiệu chemical warfare / gas masks như một attempt to break stalemate.

Continuity from previous scene:
SC20 ends with gas cloud tease.

The viewer must understand by the end:
Viewer understands gas adds new horror but does not magically end stalemate.

Required beat plan:
- 0–5s: Gas cloud rolls in; subject not yet fully visible.
- 5–11s: Soldiers react / masks come into view.
- 11–17s: Gas-mask soldier foreground; eerie slow push.
- 17–23s: Gas spreads across battlefield; visibility drops.
- 23–27s: Headline `POISON GAS`.
- 27–30s: Dark armored silhouette emerges through haze.

Use these existing assets where applicable:
- assets/scene_p6_01_gas_mask_horror.png
- assets/bg_gas_attack_field.png
- assets/wwi_gas_mask_soldier_with_bayonet.png

Text allowed/preferred:
- POISON GAS
- A NEW KIND OF WAR.

Motion/staging requirement:
Use smoke layers; slower, unsettling movement. No excessive green neon.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Tank silhouette enters through smoke.

Validation before final render:
- Gas visual clear but not sensationalized.
- Mask character style consistent.
- Tank tease only at end.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC21_final.mp4`.
Create `reports/SC21_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC22 — The Mark I Tank

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC22`
- **Output:** `renders/SC22_the_mark_i_tank.mp4`

## Narrative contract
- **Scene purpose:** Giới thiệu British tank như attempt phá trench deadlock; intimidating but early reliability limited.
- **Narrative input / previous scene exit:** SC21 smoke hides emerging armored silhouette.
- **Narrative output:** Viewer understands why tank is novel and slow/awkward.
- **Next scene handoff:** Camera tilts skyward / propeller sound cue for aircraft.

## Approved / preferred assets
- `assets/scene_p6_02_mark_i_rollout.png`
- `assets/bg_tank_battlefield.png`
- `assets/prop_mark_i_tank.png`
- `assets/prop_barbed_wire.png`
- `assets/prop_machine_gun.png`

## Detailed beat plan
- **0–5s:** Tank emerges from gas/smoke.
- **5–11s:** Full Mark I reveal; moves slowly across terrain.
- **11–16s:** Tank crosses wire/trench obstacle.
- **16–21s:** Enemy reaction / machine gun ineffective visual cue.
- **21–26s:** Comedic slow-speed beat / mechanical stumble.
- **26–30s:** Camera/visual lifts to sky; aircraft silhouette crosses.

## On-screen text
- `MARK I`
- `ARMORED. SLOW. TERRIFYING.`

## Motion / staging
Tank should move slowly with subtle hull bob. Do not animate like a fast vehicle.

## Scene-specific validation
- Scale consistent.
- No cartoon speed blur.
- Aircraft handoff at end.

## RENDER PROMPT — use when user says `render SC22`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC22 — The Mark I Tank.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC22

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giới thiệu British tank như attempt phá trench deadlock; intimidating but early reliability limited.

Continuity from previous scene:
SC21 smoke hides emerging armored silhouette.

The viewer must understand by the end:
Viewer understands why tank is novel and slow/awkward.

Required beat plan:
- 0–5s: Tank emerges from gas/smoke.
- 5–11s: Full Mark I reveal; moves slowly across terrain.
- 11–16s: Tank crosses wire/trench obstacle.
- 16–21s: Enemy reaction / machine gun ineffective visual cue.
- 21–26s: Comedic slow-speed beat / mechanical stumble.
- 26–30s: Camera/visual lifts to sky; aircraft silhouette crosses.

Use these existing assets where applicable:
- assets/scene_p6_02_mark_i_rollout.png
- assets/bg_tank_battlefield.png
- assets/prop_mark_i_tank.png
- assets/prop_barbed_wire.png
- assets/prop_machine_gun.png

Text allowed/preferred:
- MARK I
- ARMORED. SLOW. TERRIFYING.

Motion/staging requirement:
Tank should move slowly with subtle hull bob. Do not animate like a fast vehicle.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Camera tilts skyward / propeller sound cue for aircraft.

Validation before final render:
- Scale consistent.
- No cartoon speed blur.
- Aircraft handoff at end.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC22_final.mp4`.
Create `reports/SC22_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC23 — From Waving to Dogfights

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC23`
- **Output:** `renders/SC23_from_waving_to_dogfights.mp4`

## Narrative contract
- **Scene purpose:** Giới thiệu aircraft evolution và chốt chapter bằng `modern weapons, old tactics, front barely moves`; tease USA.
- **Narrative input / previous scene exit:** SC22 ends with aircraft silhouette overhead.
- **Narrative output:** Viewer understands air war evolution and 3-year deadlock; asks who can break balance.
- **Next scene handoff:** Camera/pan crosses Atlantic toward America / harbor.

## Approved / preferred assets
- `assets/scene_p6_03_biplane_dogfight.png`
- `assets/scene_p6_04_modern_weapons_vs_old_tactics.png`
- `assets/bg_air_combat_sky.png`
- `assets/prop_biplane.png`
- `assets/prop_artillery.png`

## Detailed beat plan
- **0–5s:** Two biplanes enter; initially non-hostile pass.
- **5–10s:** Comedic wave / primitive conflict cue.
- **10–16s:** Weapons appear; dogfight begins.
- **16–21s:** Dogfight / muzzle flashes; clean readable arcs.
- **21–26s:** Montage: gas + tank + plane vs static front line.
- **26–30s:** Map shows front still barely moved; pan/line toward Atlantic / `UNTIL 1917...`.

## On-screen text
- `WAR TAKES TO THE SKY`
- `NEW WEAPONS. SAME DEADLOCK.`
- `UNTIL 1917...`

## Motion / staging
Aircraft arcs smooth, not random bouncing. Final map movement sets Atlantic/America chapter.

## Scene-specific validation
- No impossible teleporting planes.
- Front-line stalemate visually clear.
- End points west across Atlantic.

## RENDER PROMPT — use when user says `render SC23`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC23 — From Waving to Dogfights.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC23

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giới thiệu aircraft evolution và chốt chapter bằng `modern weapons, old tactics, front barely moves`; tease USA.

Continuity from previous scene:
SC22 ends with aircraft silhouette overhead.

The viewer must understand by the end:
Viewer understands air war evolution and 3-year deadlock; asks who can break balance.

Required beat plan:
- 0–5s: Two biplanes enter; initially non-hostile pass.
- 5–10s: Comedic wave / primitive conflict cue.
- 10–16s: Weapons appear; dogfight begins.
- 16–21s: Dogfight / muzzle flashes; clean readable arcs.
- 21–26s: Montage: gas + tank + plane vs static front line.
- 26–30s: Map shows front still barely moved; pan/line toward Atlantic / `UNTIL 1917...`.

Use these existing assets where applicable:
- assets/scene_p6_03_biplane_dogfight.png
- assets/scene_p6_04_modern_weapons_vs_old_tactics.png
- assets/bg_air_combat_sky.png
- assets/prop_biplane.png
- assets/prop_artillery.png

Text allowed/preferred:
- WAR TAKES TO THE SKY
- NEW WEAPONS. SAME DEADLOCK.
- UNTIL 1917...

Motion/staging requirement:
Aircraft arcs smooth, not random bouncing. Final map movement sets Atlantic/America chapter.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Camera/pan crosses Atlantic toward America / harbor.

Validation before final render:
- No impossible teleporting planes.
- Front-line stalemate visually clear.
- End points west across Atlantic.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC23_final.mp4`.
Create `reports/SC23_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC24 — Russia Goes AFK

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC24`
- **Output:** `renders/SC24_russia_goes_afk.mp4`

## Narrative contract
- **Scene purpose:** Giải thích Russian Revolution/internal collapse và Russia leaves the war.
- **Narrative input / previous scene exit:** SC23 teases 1917 as balance-changing year.
- **Narrative output:** Viewer understands one major ally exits and Germany is freed from two-front pressure.
- **Next scene handoff:** Germany celebrates and shifts attention west.

## Approved / preferred assets
- `assets/scene_p4_06_russia_revolution_exit.png`
- `assets/bg_eastern_front_winter.png`
- `assets/russia_react.png`
- `assets/russia_crossed_arms.png`
- `assets/secretive_revolutionary_with_folded_letter.png`
- `assets/brooding_revolutionary_with_bread.png`

## Detailed beat plan
- **0–5s:** 1917 / Russia map cue.
- **5–11s:** Russia exhausted/reaction.
- **11–17s:** Revolution/crowd/internal crisis imagery.
- **17–22s:** Russia character turns/leaves composition.
- **22–27s:** Eastern front line fades / exit marker.
- **27–30s:** Germany reacts with relief; westward arrow begins.

## On-screen text
- `1917`
- `RUSSIA LEAVES THE WAR`

## Motion / staging
Russia exit should be clear and slightly slower than meme gag. Preserve character identity.

## Scene-specific validation
- No confusing Soviet detail beyond script's simplified revolution cue.
- Exit/westward German focus obvious.

## RENDER PROMPT — use when user says `render SC24`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC24 — Russia Goes AFK.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC24

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích Russian Revolution/internal collapse và Russia leaves the war.

Continuity from previous scene:
SC23 teases 1917 as balance-changing year.

The viewer must understand by the end:
Viewer understands one major ally exits and Germany is freed from two-front pressure.

Required beat plan:
- 0–5s: 1917 / Russia map cue.
- 5–11s: Russia exhausted/reaction.
- 11–17s: Revolution/crowd/internal crisis imagery.
- 17–22s: Russia character turns/leaves composition.
- 22–27s: Eastern front line fades / exit marker.
- 27–30s: Germany reacts with relief; westward arrow begins.

Use these existing assets where applicable:
- assets/scene_p4_06_russia_revolution_exit.png
- assets/bg_eastern_front_winter.png
- assets/russia_react.png
- assets/russia_crossed_arms.png
- assets/secretive_revolutionary_with_folded_letter.png
- assets/brooding_revolutionary_with_bread.png

Text allowed/preferred:
- 1917
- RUSSIA LEAVES THE WAR

Motion/staging requirement:
Russia exit should be clear and slightly slower than meme gag. Preserve character identity.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Germany celebrates and shifts attention west.

Validation before final render:
- No confusing Soviet detail beyond script's simplified revolution cue.
- Exit/westward German focus obvious.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC24_final.mp4`.
Create `reports/SC24_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC25 — Germany's U-Boat Gamble

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC25`
- **Output:** `renders/SC25_germany's_u-boat_gamble.mp4`

## Narrative contract
- **Scene purpose:** Cho thấy Germany now hopes to focus west, but unrestricted submarine warfare antagonizes America.
- **Narrative input / previous scene exit:** SC24 Germany freed from east.
- **Narrative output:** Viewer understands Germany's naval strategy hits civilian/supply shipping and increases US anger.
- **Next scene handoff:** Secret diplomatic gamble follows: Zimmermann Telegram.

## Approved / preferred assets
- `assets/scene_p5_01_u_boat_attack.png`
- `assets/bg_u_boat_ocean.png`
- `assets/bg_naval_battlefield.png`
- `assets/prop_u_boat.png`
- `assets/prop_dreadnought.png`
- `assets/prop_newspaper.png`

## Detailed beat plan
- **0–5s:** Germany relief / westward strategic cue.
- **5–10s:** Ocean transition; U-boat submerged silhouette.
- **10–16s:** Merchant/supply ship target.
- **16–21s:** Torpedo/impact implied with smoke/splash, no graphic casualties.
- **21–26s:** US-neutrality/anger cue via newspaper/flag motif.
- **26–30s:** Encrypted telegram paper enters frame.

## On-screen text
- `UNRESTRICTED SUBMARINE WARFARE`
- `AMERICA WAS WATCHING.`

## Motion / staging
Underwater parallax / periscope motion. Avoid action overload.

## Scene-specific validation
- U-boat readable.
- No false exact ship detail unless narration supplies it.
- Telegram handoff clear.

## RENDER PROMPT — use when user says `render SC25`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC25 — Germany's U-Boat Gamble.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC25

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Cho thấy Germany now hopes to focus west, but unrestricted submarine warfare antagonizes America.

Continuity from previous scene:
SC24 Germany freed from east.

The viewer must understand by the end:
Viewer understands Germany's naval strategy hits civilian/supply shipping and increases US anger.

Required beat plan:
- 0–5s: Germany relief / westward strategic cue.
- 5–10s: Ocean transition; U-boat submerged silhouette.
- 10–16s: Merchant/supply ship target.
- 16–21s: Torpedo/impact implied with smoke/splash, no graphic casualties.
- 21–26s: US-neutrality/anger cue via newspaper/flag motif.
- 26–30s: Encrypted telegram paper enters frame.

Use these existing assets where applicable:
- assets/scene_p5_01_u_boat_attack.png
- assets/bg_u_boat_ocean.png
- assets/bg_naval_battlefield.png
- assets/prop_u_boat.png
- assets/prop_dreadnought.png
- assets/prop_newspaper.png

Text allowed/preferred:
- UNRESTRICTED SUBMARINE WARFARE
- AMERICA WAS WATCHING.

Motion/staging requirement:
Underwater parallax / periscope motion. Avoid action overload.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Secret diplomatic gamble follows: Zimmermann Telegram.

Validation before final render:
- U-boat readable.
- No false exact ship detail unless narration supplies it.
- Telegram handoff clear.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC25_final.mp4`.
Create `reports/SC25_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC26 — The Zimmermann Telegram

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC26`
- **Output:** `renders/SC26_the_zimmermann_telegram.mp4`

## Narrative contract
- **Scene purpose:** Giải thích Germany's secret message to Mexico, British interception/decryption, and US reaction.
- **Narrative input / previous scene exit:** SC25 ends with encrypted telegram entering.
- **Narrative output:** Viewer understands the diplomatic blunder that pushes US opinion toward war.
- **Next scene handoff:** Uncle Sam receives document and prepares to enter.

## Approved / preferred assets
- `assets/scene_p5_02_zimmermann_message.png`
- `assets/prop_zimmermann_telegram.png`
- `assets/prop_telegram.png`
- `assets/secretive_revolutionary_with_folded_letter.png`
- `assets/stern_uncle_sam_cartoon_character.png`

## Detailed beat plan
- **0–5s:** Telegram close-up / Germany→Mexico route graphic.
- **5–10s:** Message implication with 2–3 icon beats; no giant paragraph.
- **10–16s:** British interception/decode visual.
- **16–21s:** Decoded paper travels to USA/Uncle Sam.
- **21–26s:** Uncle Sam reads / reaction.
- **26–30s:** Character posture changes to decisive; US entry headline prepares.

## On-screen text
- `ZIMMERMANN TELEGRAM`
- `BRITAIN INTERCEPTS IT.`

## Motion / staging
Paper/route animation should be clean. Character appears before any label.

## Scene-specific validation
- Message not reproduced as fake long quote.
- US reaction comes after decode.
- Next scene obvious.

## RENDER PROMPT — use when user says `render SC26`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC26 — The Zimmermann Telegram.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC26

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích Germany's secret message to Mexico, British interception/decryption, and US reaction.

Continuity from previous scene:
SC25 ends with encrypted telegram entering.

The viewer must understand by the end:
Viewer understands the diplomatic blunder that pushes US opinion toward war.

Required beat plan:
- 0–5s: Telegram close-up / Germany→Mexico route graphic.
- 5–10s: Message implication with 2–3 icon beats; no giant paragraph.
- 10–16s: British interception/decode visual.
- 16–21s: Decoded paper travels to USA/Uncle Sam.
- 21–26s: Uncle Sam reads / reaction.
- 26–30s: Character posture changes to decisive; US entry headline prepares.

Use these existing assets where applicable:
- assets/scene_p5_02_zimmermann_message.png
- assets/prop_zimmermann_telegram.png
- assets/prop_telegram.png
- assets/secretive_revolutionary_with_folded_letter.png
- assets/stern_uncle_sam_cartoon_character.png

Text allowed/preferred:
- ZIMMERMANN TELEGRAM
- BRITAIN INTERCEPTS IT.

Motion/staging requirement:
Paper/route animation should be clean. Character appears before any label.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Uncle Sam receives document and prepares to enter.

Validation before final render:
- Message not reproduced as fake long quote.
- US reaction comes after decode.
- Next scene obvious.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC26_final.mp4`.
Create `reports/SC26_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC27 — America Enters the War

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC27`
- **Output:** `renders/SC27_america_enters_the_war.mp4`

## Narrative contract
- **Scene purpose:** Cho thấy April 1917 US entry and arrival of fresh troops/material in Europe.
- **Narrative input / previous scene exit:** SC26 Uncle Sam just reacted to telegram.
- **Narrative output:** Viewer understands US manpower/resources materially change balance and Germany sees trouble.
- **Next scene handoff:** Fresh Allied momentum transitions to Central Powers collapse.

## Approved / preferred assets
- `assets/scene_p5_03_uncle_sam_joins.png`
- `assets/scene_p5_04_american_troops_arrive.png`
- `assets/stern_uncle_sam_cartoon_character.png`
- `assets/uncle_sam_wants_you_for_war.png`
- `assets/bg_american_arrival_port.png`
- `assets/prop_train.png`
- `assets/marching_wwi_tommy_soldier.png`

## Detailed beat plan
- **0–5s:** Uncle Sam steps into frame decisively.
- **5–10s:** `APRIL 1917 — USA ENTERS` after character settles.
- **10–16s:** Harbor arrival / ships / troops.
- **16–21s:** Troop columns / train logistics.
- **21–26s:** Allied side morale/strength visual rises.
- **26–30s:** Germany reaction / health-pressure cue; transition to 1918 collapse.

## On-screen text
- `APRIL 1917`
- `THE UNITED STATES ENTERS THE WAR`

## Motion / staging
Forward marching motion; avoid overlong patriotic poster hold.

## Scene-specific validation
- Country label after character.
- Arrival visuals readable.
- End tone shifts toward exhaustion/collapse.

## RENDER PROMPT — use when user says `render SC27`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC27 — America Enters the War.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC27

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Cho thấy April 1917 US entry and arrival of fresh troops/material in Europe.

Continuity from previous scene:
SC26 Uncle Sam just reacted to telegram.

The viewer must understand by the end:
Viewer understands US manpower/resources materially change balance and Germany sees trouble.

Required beat plan:
- 0–5s: Uncle Sam steps into frame decisively.
- 5–10s: `APRIL 1917 — USA ENTERS` after character settles.
- 10–16s: Harbor arrival / ships / troops.
- 16–21s: Troop columns / train logistics.
- 21–26s: Allied side morale/strength visual rises.
- 26–30s: Germany reaction / health-pressure cue; transition to 1918 collapse.

Use these existing assets where applicable:
- assets/scene_p5_03_uncle_sam_joins.png
- assets/scene_p5_04_american_troops_arrive.png
- assets/stern_uncle_sam_cartoon_character.png
- assets/uncle_sam_wants_you_for_war.png
- assets/bg_american_arrival_port.png
- assets/prop_train.png
- assets/marching_wwi_tommy_soldier.png

Text allowed/preferred:
- APRIL 1917
- THE UNITED STATES ENTERS THE WAR

Motion/staging requirement:
Forward marching motion; avoid overlong patriotic poster hold.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Fresh Allied momentum transitions to Central Powers collapse.

Validation before final render:
- Country label after character.
- Arrival visuals readable.
- End tone shifts toward exhaustion/collapse.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC27_final.mp4`.
Create `reports/SC27_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC28 — Game Over — Collapse and Armistice

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC28`
- **Output:** `renders/SC28_game_over__collapse_and_armistice.mp4`

## Narrative contract
- **Scene purpose:** Diễn tả 1918 Central Powers collapse, unrest, Wilhelm II flees, Armistice 11/11/1918.
- **Narrative input / previous scene exit:** SC27 fresh US manpower increases pressure.
- **Narrative output:** Viewer understands fighting ends via collapse/armistice, not magical instant victory.
- **Next scene handoff:** Silence after armistice transitions to Paris peace table.

## Approved / preferred assets
- `assets/scene_p7_01_germany_collapse.png`
- `assets/scene_p7_02_wilhelm_flees.png`
- `assets/scene_p7_03_armistice_signed.png`
- `assets/bg_germany_1918_riot.png`
- `assets/bg_armistice_room.png`
- `assets/kaiser_wilhelm_ii_strides_away_with_suitcase.png`
- `assets/prop_suitcase.png`

## Detailed beat plan
- **0–5s:** 1918 / exhausted Germany / collapsing allies cue.
- **5–10s:** Domestic unrest / food shortage atmosphere.
- **10–15s:** Wilhelm II with suitcase exits.
- **15–21s:** Armistice room / document signing.
- **21–25s:** `11 NOV 1918` appears after signing setup.
- **25–30s:** Battlefield sound/visual falls quiet; dissolve to Paris/Versailles room.

## On-screen text
- `1918`
- `11 NOVEMBER — ARMISTICE`

## Motion / staging
First half restless; second half deliberately calmer. No celebratory fireworks.

## Scene-specific validation
- Wilhelm exit readable.
- Armistice date clear.
- Transition to peace settlement solemn.

## RENDER PROMPT — use when user says `render SC28`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC28 — Game Over — Collapse and Armistice.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC28

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Diễn tả 1918 Central Powers collapse, unrest, Wilhelm II flees, Armistice 11/11/1918.

Continuity from previous scene:
SC27 fresh US manpower increases pressure.

The viewer must understand by the end:
Viewer understands fighting ends via collapse/armistice, not magical instant victory.

Required beat plan:
- 0–5s: 1918 / exhausted Germany / collapsing allies cue.
- 5–10s: Domestic unrest / food shortage atmosphere.
- 10–15s: Wilhelm II with suitcase exits.
- 15–21s: Armistice room / document signing.
- 21–25s: `11 NOV 1918` appears after signing setup.
- 25–30s: Battlefield sound/visual falls quiet; dissolve to Paris/Versailles room.

Use these existing assets where applicable:
- assets/scene_p7_01_germany_collapse.png
- assets/scene_p7_02_wilhelm_flees.png
- assets/scene_p7_03_armistice_signed.png
- assets/bg_germany_1918_riot.png
- assets/bg_armistice_room.png
- assets/kaiser_wilhelm_ii_strides_away_with_suitcase.png
- assets/prop_suitcase.png

Text allowed/preferred:
- 1918
- 11 NOVEMBER — ARMISTICE

Motion/staging requirement:
First half restless; second half deliberately calmer. No celebratory fireworks.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Silence after armistice transitions to Paris peace table.

Validation before final render:
- Wilhelm exit readable.
- Armistice date clear.
- Transition to peace settlement solemn.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC28_final.mp4`.
Create `reports/SC28_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC29 — Versailles — Germany Gets the Bill

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC29`
- **Output:** `renders/SC29_versailles__germany_gets_the_bill.mp4`

## Narrative contract
- **Scene purpose:** Giải thích 1919 peace settlement, reparations, territorial/military restrictions, humiliation/resentment setup.
- **Narrative input / previous scene exit:** SC28 ended fighting; now winners decide terms.
- **Narrative output:** Viewer understands peace settlement is punitive in script framing and creates deep resentment/economic/political pressure.
- **Next scene handoff:** Camera finds a small angry veteran → SC30 consequence/Part 2 seed.

## Approved / preferred assets
- `assets/scene_p7_04_versailles_billing_germany.png`
- `assets/bg_versailles_room.png`
- `assets/prop_reparations_bill.png`
- `assets/british_wwi_officer_meme_character.png`
- `assets/french_idle.png`
- `assets/stern_uncle_sam_cartoon_character.png`
- `assets/germany_react.png`

## Detailed beat plan
- **0–5s:** Versailles room establishes.
- **5–10s:** Britain/France/US side present; Germany enters/receives terms.
- **10–16s:** Large reparations bill prop appears.
- **16–21s:** Territory/military restriction icons; simple, not legal-text dump.
- **21–26s:** Germany reaction / pressure visual.
- **26–30s:** Camera shifts away from table toward defeated-soldier consequence cue.

## On-screen text
- `VERSAILLES — 1919`
- `GERMANY GETS THE BILL.`

## Motion / staging
Use exaggerated bill prop for explainer tone but keep scene increasingly serious.

## Scene-specific validation
- No wall of treaty text.
- Germany not visually morphed.
- Handoff to consequence is clear.

## RENDER PROMPT — use when user says `render SC29`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC29 — Versailles — Germany Gets the Bill.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC29

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Giải thích 1919 peace settlement, reparations, territorial/military restrictions, humiliation/resentment setup.

Continuity from previous scene:
SC28 ended fighting; now winners decide terms.

The viewer must understand by the end:
Viewer understands peace settlement is punitive in script framing and creates deep resentment/economic/political pressure.

Required beat plan:
- 0–5s: Versailles room establishes.
- 5–10s: Britain/France/US side present; Germany enters/receives terms.
- 10–16s: Large reparations bill prop appears.
- 16–21s: Territory/military restriction icons; simple, not legal-text dump.
- 21–26s: Germany reaction / pressure visual.
- 26–30s: Camera shifts away from table toward defeated-soldier consequence cue.

Use these existing assets where applicable:
- assets/scene_p7_04_versailles_billing_germany.png
- assets/bg_versailles_room.png
- assets/prop_reparations_bill.png
- assets/british_wwi_officer_meme_character.png
- assets/french_idle.png
- assets/stern_uncle_sam_cartoon_character.png
- assets/germany_react.png

Text allowed/preferred:
- VERSAILLES — 1919
- GERMANY GETS THE BILL.

Motion/staging requirement:
Use exaggerated bill prop for explainer tone but keep scene increasingly serious.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Camera finds a small angry veteran → SC30 consequence/Part 2 seed.

Validation before final render:
- No wall of treaty text.
- Germany not visually morphed.
- Handoff to consequence is clear.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC29_final.mp4`.
Create `reports/SC29_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# SC30 — The War to End All Wars? — Seed of Part 2

- **Status:** NOT STARTED
- **Duration:** 30s
- **Frames:** 900 @ 30fps
- **Composition:** `WWI_EP1_SC30`
- **Output:** `renders/SC30_the_war_to_end_all_wars?__seed_of_part_2.mp4`

## Narrative contract
- **Scene purpose:** Kết video: resentment, young Hitler reaction as Part 2 seed, memorial/`Never Again?`, then end screen.
- **Narrative input / previous scene exit:** SC29 ends with defeated Germany resentment.
- **Narrative output:** Viewer leaves with irony: war ended, but settlement and resentment foreshadow future conflict; then CTA/outro.
- **Next scene handoff:** Final end screen.

## Approved / preferred assets
- `assets/scene_p7_05_young_hitler_reacts.png`
- `assets/scene_p7_06_never_again_outro.png`
- `assets/bg_cemetery_sunset.png`
- `assets/bg_outro_endscreen.png`
- `assets/grieving_wwi_woman_with_letter.png`

## Detailed beat plan
- **0–6s:** Defeated-soldier / young Hitler reaction visual; restrained, not triumphant.
- **6–12s:** Resentment/economic hardship visual cue.
- **12–18s:** Camera widens to cemetery/memorial.
- **18–23s:** Headline `THE WAR TO END ALL WARS?` / `NEVER AGAIN?`.
- **23–27s:** Part 2 tease: future danger implied, no flashy glorification.
- **27–30s:** Clean end screen / Like-Subscribe / suggested video space.

## On-screen text
- `THE WAR TO END ALL WARS?`
- `NEVER AGAIN?`
- `PART 2...`

## Motion / staging
Slowest/most reflective pacing of episode. Preserve end-screen safe zones.

## Scene-specific validation
- Young Hitler is contextual foreshadowing, not heroic framing.
- Memorial beat gets breathing room.
- End screen clean and usable.

## RENDER PROMPT — use when user says `render SC30`

```text
Read `docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md` first.
Render ONLY SC30 — The War to End All Wars? — Seed of Part 2.

Duration: 30 seconds
FPS: 30
Resolution: 1920x1080
Total frames: 900
Composition ID: WWI_EP1_SC30

Follow all GLOBAL PROJECT RULES and SC01 visual grammar from the playbook.

Narrative purpose:
Kết video: resentment, young Hitler reaction as Part 2 seed, memorial/`Never Again?`, then end screen.

Continuity from previous scene:
SC29 ends with defeated Germany resentment.

The viewer must understand by the end:
Viewer leaves with irony: war ended, but settlement and resentment foreshadow future conflict; then CTA/outro.

Required beat plan:
- 0–6s: Defeated-soldier / young Hitler reaction visual; restrained, not triumphant.
- 6–12s: Resentment/economic hardship visual cue.
- 12–18s: Camera widens to cemetery/memorial.
- 18–23s: Headline `THE WAR TO END ALL WARS?` / `NEVER AGAIN?`.
- 23–27s: Part 2 tease: future danger implied, no flashy glorification.
- 27–30s: Clean end screen / Like-Subscribe / suggested video space.

Use these existing assets where applicable:
- assets/scene_p7_05_young_hitler_reacts.png
- assets/scene_p7_06_never_again_outro.png
- assets/bg_cemetery_sunset.png
- assets/bg_outro_endscreen.png
- assets/grieving_wwi_woman_with_letter.png

Text allowed/preferred:
- THE WAR TO END ALL WARS?
- NEVER AGAIN?
- PART 2...

Motion/staging requirement:
Slowest/most reflective pacing of episode. Preserve end-screen safe zones.

Critical global rules:
- character is shown before its identification label when a label is used
- preserve canonical character identity and art style
- no static slideshow / Ken Burns-only scene
- no fake STATE cards
- no subtitles unless explicitly requested
- keep full-body character grounding readable; do not crop boots accidentally
- all map overlays must remain inside one map-local coordinate system
- do not invent asset filenames
- inspect existing assets before implementation
- do not modify other LOCKED scenes

Transition out:
Final end screen.

Validation before final render:
- Young Hitler is contextual foreshadowing, not heroic framing.
- Memorial beat gets breathing room.
- End screen clean and usable.
- scene duration and frame count are exact
- no console/render errors
- the final frames create a clear handoff to the next scene

Render to `renders/SC30_final.mp4`.
Create `reports/SC30_validation.md` with assets used, exact beat ranges, representative frames checked, and PASS/FAIL.
```

---

# 5. REVIEW / REVISION PROTOCOL

Sau khi render một scene:

## PASS
Scene được `LOCKED` nếu:
- narrative goal rõ
- pacing không rushed/sluggish
- visual continuity với scene trước/sau ổn
- character identity chuẩn
- text hierarchy chuẩn
- map không drift
- không bị sticker/slideshow feel
- transition out chuẩn

## CORRECTION PASS
Nếu chỉ có lỗi cục bộ:
- label
- foot grounding
- timing 1 beat
- map anchoring
- text order
- character scale
- transition

=> chỉ sửa region/beat đó. Không rebuild toàn scene.

## REBUILD
Chỉ rebuild khi:
- scene kể sai nội dung
- structure sai
- asset/style sai toàn scene
- pacing architecture sai từ đầu

---

# 6. STATUS FILE RECOMMENDATION

`docs/SCENE_STATUS.md` chỉ nên giữ status/ngắn gọn:

```md
SC01: LOCKED
SC02: READY
SC03: NOT STARTED
...
```

File **này** (`WWI_SCENE_RENDER_PLAYBOOK_FULL.md`) giữ toàn bộ knowledge/prompt.

Khi SCXX PASS:
1. update status → LOCKED
2. ghi final filename
3. nếu có decision mới ảnh hưởng scene sau, cập nhật section tương ứng trong playbook.

---

# 7. ONE-LINE COMMANDS

Sau khi file này nằm trong repo:

```text
Dùng docs/WWI_SCENE_RENDER_PLAYBOOK_FULL.md render SC02.
```

hoặc:

```text
Dùng playbook render SC14. Không sửa scene locked khác.
```

là đủ để agent biết:
- SC đó kể gì
- scene trước kết thúc thế nào
- scene sau cần nhận gì
- duration/frame count
- asset nào dùng
- beat nào render
- motion/text/validation rule nào áp dụng.

