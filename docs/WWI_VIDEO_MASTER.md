# WWI VIDEO MASTER SPEC

Status: active source of truth  
Last locked scene: `SC02` v7
Next scene: `SC03`

This document is the project contract for the WWI Remotion video. It is more authoritative than conversational memory. Exact filenames, frame ranges, validation results and locked decisions belong in the repository.

## Source-of-truth priority

When information conflicts, use this order:

1. Current code and runtime assets in the repository.
2. The latest validation report for the scene.
3. This master spec and `docs/SCENE_STATUS.md`.
4. A new user correction pass.
5. Conversational memory.

Never infer a filename, asset mapping or frame range when the repository or validation report can answer it.

## Project

- Title: World War I
- Period: 1914–1918
- Format: historical explainer
- Renderer: Remotion
- Target long-form duration: approximately 15 minutes
- Default preview resolution: `1920x1080`
- Default preview FPS: `30`
- Repository: `/Users/thao/Workspace/remotion`
- SC02 render public directory: repository root (the render script passes `--public-dir="$repo_root"`); its runtime images are in root `assets/`. Some shared images are also present under `packages/example/public/assets/`.
- Source scenes: `packages/example/src/episode-01/scenes/`
- Render outputs: `renders/`
- Validation reports: `reports/`

## Visual style lock

Characters must remain:

- white/off-white oversized meme-style heads
- simple facial anatomy
- thick black outlines
- clean 2D explainer rendering
- restrained cel shading
- WWI-era clothing and props
- consistent identity across poses

Forbidden unless explicitly requested in a new correction pass:

- realistic human faces
- anime, 3D or semi-realistic rendering
- generic chibi redesign
- countryball style
- changed head shape or facial structure
- replacing an established character with a visually unrelated asset

## Editing language

Do not build scenes as a slideshow of still images. Avoid long static holds, Ken Burns-only pacing, random floating elements, excessive fades and tiny sticker-like characters.

Prefer:

- restrained character entrance
- settle or reaction
- pose swap
- prop interaction
- short camera push
- clean cut or short impact transition
- map highlight or warning pulse
- readable text payoff

Camera movement alone does not count as a new visual beat. Every macro beat must contain internal motion, progression or emphasis.

## Pacing rules

Scene duration follows narration and information density; it does not need to be exactly 30 seconds. A longer scene must gain breathing room through real internal progression, not by freezing a frame.

**User rule (2026-11-26):** every scene runs **at least 30 seconds**, and the whole episode targets **15–20 minutes**. Follow the scene split of `docs/WWI_SCENE_RENDER_PLAYBOOK_V4.md` (SC01–SC30): one playbook scene = one composition. Do not merge several playbook scenes into one composition to save time.

Preferred information order:

```text
character enters
→ settles / reacts
→ country label appears
→ main idea or headline appears
→ short readable hold
```

Avoid rushed text, dead holds, long soft fades and empty lingering.

## Character labels and headline

Country labels are character tags, not lower-thirds.

- Labels must be visually anchored to the character motion.
- Prefer labels above the head when the composition supports it.
- Leave a visible gap above the hat or helmet.
- Labels must not collide with the main headline.
- Labels must not drift independently while the character enters or settles.

The main headline is normally top-center when the composition supports it. Do not move it to a lower-third without an explicit request.

## Character grounding

Foreground characters must have:

- full boots visible
- readable lower legs
- clear ground contact
- bottom breathing room
- separation from rubble, barbed wire and dark foreground layers

PNG character sheets are not automatically riggable. A full-body PNG cannot independently move an arm or leg unless the project has a pose pack or body-part rig. Use pose swaps or a controlled rig instead of pretending a single PNG is fully rigged.

## Map system

All geographic elements must share one coordinate space:

```text
MapCamera
└── MapWorld
    ├── MapImage
    ├── Labels
    ├── Flags
    ├── Markers
    ├── Highlights
    ├── Arrows
    └── Warning rings
```

Only transform `MapWorld` or its camera parent. Map image, labels, flags, highlights and warning rings must move together during zoom and pan. Never compensate each overlay independently in screen coordinates.

## Asset policy

- Use existing project assets unless the user explicitly authorizes new artwork.
- Do not infer or remap an asset mapping.
- Verify every referenced asset exists under `packages/example/public/assets/` before rendering.
- Do not use a semantically misleading asset simply because it is visually convenient.
- Keep canonical Britain and Germany assets consistent across rivalry scenes.
- For the spark metaphor, do not depict Germany or another nation personally lighting the fuse unless explicitly requested.

## Correction-pass policy

Each correction pass must:

1. Read this file and the scene's latest validation report.
2. Inspect the current implementation and actual assets.
3. Change only the requested scene or concern.
4. Preserve all previously passed decisions unless the new request explicitly overrides them.
5. Render the requested output.
6. Inspect representative frames.
7. Write or update the scene validation report.
8. Update `docs/SCENE_STATUS.md`.

Do not rebuild a locked scene. If a locked scene needs a change, create an explicit new revision request and record why the lock is being reopened.

## Standard scene workflow

```text
breakdown
→ implement
→ render preview
→ inspect representative frames
→ correction pass if needed
→ validation report
→ LOCK
→ update scene status
→ continue to next NOT STARTED scene
```

Use CodeGraph before locating or understanding repository code when `.codegraph/` exists. Use the project's Remotion render workflow and preserve existing unrelated changes.

## Review checklist

### Pacing

- Is there enough breathing room?
- Is any section a dead hold?
- Does text arrive after the visual subject is established?
- Does camera movement accompany meaningful progression?

### Character

- Same identity and art style?
- Correct pose and inward-facing direction?
- Full body, boots and lower legs readable?
- Ground contact clear?
- Character large enough to be a subject rather than a marker?

### Composition

- Is the primary subject obvious?
- Is text hierarchy clear?
- Are labels attached and separated from the headline?
- Is the lower frame intentional?

### Map

- Are labels, flags and highlights anchored to `MapWorld`?
- Do overlays remain locked during zoom and pan?
- Is the map secondary when characters are the subject?

### Semantics

- Does the visual accurately represent the narration or intended idea?
- Is any accidental historical implication introduced?
- Is the spark metaphor neutral when required?

### Transition

- Does the scene connect cleanly to the next scene?
- Is the final payoff strong enough?
- Is there an abrupt unexplained reset?

## SC01 — locked direction

Status: `LOCKED`  
Revision: `v9`  
Composition: `WWI_EP1_SC01`  
Duration: `35s`  
FPS: `30`  
Frames: `1050`  
Resolution: `1920x1080`

### Approved timeline

| Beat | Frames | Time |
|---|---:|---:|
| Hook | `0–119` | `0–4s` |
| Britain reaction | `120–239` | `4–8s` |
| Europe map | `240–389` | `8–13s` |
| Britain vs Germany | `390–569` | `13–19s` |
| Alliances | `570–719` | `19–24s` |
| Balkan warning | `720–869` | `24–29s` |
| Spark transition | `870–1049` | `29–35s` |

### Locked decisions

- Britain and Germany are the rivalry foreground subjects.
- Britain is on the left and Germany is on the right, facing inward.
- `BRITAIN` and `GERMANY` appear above the characters' heads and follow actor motion.
- `RIVALRIES WERE GROWING.` remains top-center.
- Full boots and lower legs are visible with bottom breathing room.
- Contact shadow and subtle ground separation are used for grounding.
- Map overlays remain inside the shared `MapCamera` / `MapWorld` coordinate system.
- Alliance treatment stays simple: Entente versus Central Powers.
- Balkan treatment stays simple: controlled zoom, warning ring and readable payoff.
- The spark is a neutral procedural fuse/flame/flash metaphor.
- `scene_p1_10_transition_match_lit.png` is not used.
- No subtitles, voice-over or music are required for this preview.

### Locked runtime assets

- `scene_p1_01_this_is_fine_intro.png`
- `bg_europe_1914.png`
- `british_wwi_officer_meme_character.png`
- `skeptical_british_wwi_officer_cartoon.png`
- `germany_idle.png`
- `germany_point.png`

### Locked outputs

- Render: `renders/SC01_europe_is_totally_fine_v9.mp4`
- Report: `reports/SC01_v9_validation.md`
- Source: `packages/example/src/episode-01/scenes/SC01.tsx`

## SC02 — locked direction

Status: `LOCKED`  
Revision: `v7`  
Composition: `WWI_EP1_SC02`  
Duration: `42s`  
FPS: `30`  
Frames: `1260`  
Resolution: `1920x1080`

### Approved v7 timeline

| Beat | Frames | Time |
|---|---:|---:|
| MAIN framework introduction | `0–269` | `0–9s` |
| MAIN → M → Militarism | `270–449` | `9–15s` |
| Europe arms up — one Berlin environment | `450–659` | `15–22s` |
| Britain vs Germany naval rivalry | `660–1049` | `22–35s` |
| Map payoff | `1050–1199` | `35–40s` |
| MAIN → M complete → A highlight | `1200–1259` | `40–42s` |

### V7 sub-beats

- MAIN finishes with its existing comprehension hold. The M transition clears A/I/N and resolves one M into `MILITARISM`, with no duplicate/ghost M.
- The map-to-Berlin transition begins at `12.5s` and completes by about `13.83s`. The `15–22s` buildup stays on the same Berlin environment, with one foreground marching soldier, visible contact shadow, subtle haze and a controlled camera move that reveals depth before a final push.
- Only `EUROPE WAS ARMING ITSELF.` is used as the buildup headline. The flat artillery prop is removed from this scene; no tank, soldier, ship or other pictogram is substituted.
- The naval hero retains one `scene_p1_03_militarism_naval_rivalry.png` composite. Country labels remain in the camera group; a restrained smoke drift and existing 3% camera push add motion. The baked-in characters and cranes are not duplicated or independently faked.
- The map is clean from `35–36s`; cool, low-opacity regional pulses, three short east-to-west Russian railway lines and a coastal emphasis near Britain build from `36–38s`; the headline holds from `38–40s`.
- MAIN returns at `40s`; M becomes complete at `40.7s` using a dim state and thin underline (no checkmark); A is emphasized at `41.2s` for a direct cut to SC03.

### Locked decisions

- MAIN remains readable with its existing comprehension hold; M grows out of the framework into Militarism.
- Text uses one primary headline at a time; no competing heading system is used.
- The European buildup uses one continuous Berlin environment and one grounded foreground soldier with a contact shadow. No flat props or environment cuts are used in this section.
- The naval hero keeps a single composite image, so Britain and Germany each appear once as the focal characters. Labels and restrained smoke motion stay in the same camera group.
- The map uses localized muted regional glows, short Russian railway lines and a coastal pulse near Britain. All overlays stay anchored inside `MapWorld`; there are no pictograms, network arcs, alliance links, or gold decorative effects.
- The compact MAIN row marks M complete and emphasizes A without explaining Alliances.
- No subtitles, voice-over or music are required for this preview.

### Locked runtime assets

The SC02 render resolves these files from the repository-root `assets/` directory.

- `scene_p1_03_militarism_naval_rivalry.png`
- `bg_berlin_1914.png`
- `bg_europe_1914.png`
- `marching_wwi_tommy_soldier.png`

### Locked outputs

- Render: `renders/SC02_militarism_v7.mp4`
- Report: `reports/SC02_v7_validation.md`
- Source: `packages/example/src/episode-01/scenes/SC02.tsx`

## Next scene rule

The next implementation target is the first scene marked `NOT STARTED` in `docs/SCENE_STATUS.md`. Start every new scene task with:

```text
This is the WWI Remotion project. Read docs/WWI_VIDEO_MASTER.md and docs/SCENE_STATUS.md first. Inspect the real assets. Continue from the first scene marked NOT STARTED. Do not modify LOCKED scenes. Preserve all locked visual and workflow rules.
```
