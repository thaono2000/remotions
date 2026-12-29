# AI Video Factory V3 — architecture and acceptance

V3 has been on `main` since 25 December 2026, and changes are made there. Do not modify or reset legacy WWI or the approved Host PNGs. No claim of local E2E success until tested on the Mac.

## One workflow
Start node studio/app.mjs, open 127.0.0.1:4317, enter keyword and select 45-second pilot or desired duration. **Viết kịch bản** schedules three evidence tasks, one separate corroboration pass and a writing pass. The episode then waits until you have [approved the script](#approving-the-script). AI uses only supplied accepted sources in the script. Direct/indexed/unavailable labels must be honest; source traces do not guarantee full page verification or measured trend rankings. Keep Ryan English and Vietnamese review. No paid fallback.

New episodes are AUTO-V3-*. V2 AUTO episodes remain read-only for V3. Setup once using AI_FACTORY.md and factory.local.example.json. The local backend still requires actual voice and alignment checkpoints and rights evidence. The audited reference image workflow and the ChatGPT quota confirmation are needed only by the providers that use them, see below. See “Shorter waits” for running local stages together. No automatic model downloads.

## Choosing the AI providers

Choose the model and the reasoning level of each step under its name in the "AI làm phim" panel on the right of the production board ("Phòng sản xuất"): research, script, artwork, and directing with QA. A choice is saved at once to the git-ignored `studio/factory.local.json` (`stepModels`, `stepEfforts`, `imageProvider` and `gptImageModel` only) and is refused while a job runs; you can also edit that file by hand. A step without a choice uses `agentProvider` and `claudeModel`. The director choice also covers scene repairs; the script choice covers targeted revisions. Where AI_FACTORY.md describes only Codex and ComfyUI, this section takes precedence for V3.

| Setting | Value | Does the work | Needs |
| --- | --- | --- | --- |
| `agentProvider` | `claude` | Research, script, scene directing and QA with Opus 5.6 through the Claude CLI | Claude CLI signed in with claude.ai |
| | `codex` (default) | The same work through the Codex CLI | Codex CLI signed in with ChatGPT, `includedCodexQuota: true` |
| `imageProvider` | `gpt` | New artwork with the Codex CLI's built-in image tool. Reference pictures are sent to OpenAI | Codex CLI signed in with ChatGPT, `includedCodexQuota: true`, `gptImageLicenseEvidence` |
| | `comfyui` (default) | New artwork drawn on this computer | Running or startable ComfyUI with both audited workflows |

`claudeModel` (default `claude-opus-5-6`) and `claudePath` are optional. To have Claude write and GPT draw, change these keys and keep the rest of the file:

```json
"agentProvider": "claude",
"stepModels": {"research": "claude:claude-sonnet-5-6", "director": "codex:gpt-6-sol"},
"stepEfforts": {"script": "high", "artwork": "low"},
"imageProvider": "gpt",
"includedCodexQuota": true
```

The GPT list and the levels of each model come from Codex's own `models_cache.json`, so it shows what this account may pick. `codex` without a model, or a step without a level, keeps the settings of `~/.codex/config.toml`. Claude levels are `low` to `max`; some GPT models add `ultra`. Changing to a model that lacks the chosen level returns that step to the default level. `xhigh` and above get twice the normal time limit. For artwork, the choice is the GPT model that calls the image tool (`gptImageModel`); OpenAI picks the image model itself. Changing it keeps pictures already drawn.

GPT images also need `gptImageLicenseEvidence`: your own note of the rights basis for using that artwork.

Switch while no Factory job is running, then press Refresh status in the dashboard. Backend readiness shows the selected providers and only the setup they need. These are configuration flags, not proof that a provider works.

New images are capped per draft: 8 for up to 1 minute, 3 more for each started extra minute, at most 20. A 45-second pilot gets 8, 2 minutes 11, and 5 minutes or longer 20.

Neither provider uses an API key, and Factory does not fall back to a paid API. Claude writing uses the claude.ai account's allowance. Codex writing and GPT images use the ChatGPT/Codex allowance. Factory cannot read the remaining allowance or the account's billing settings, so check in the account that paid extra usage is off. `includedCodexQuota` records your own confirmation of that for ChatGPT.

## Approving the script

A new episode stops at `SCRIPT_READY` once its script has passed every check. The dashboard then opens with the [five theories](#open-episodes-and-their-theories) in Vietnamese. Each card names the clues with their sources, the reasoning that joins them, what does not fit and what would show it. The ones the script tells are ticked, with the minute and the spoken sentence. The full text is folded below, right above the approval. Nothing is drawn, spoken or rendered before you approve it, so a change at this point costs only AI calls for the text.

| You | What happens |
| --- | --- |
| Approve | The dashboard runs `node studio/factory.mjs approve-script AUTO-V3-… <key>` and the episode goes on with artwork and voice. The key is the fingerprint of the words you were shown. If they have changed since, it is refused and the episode keeps waiting |
| Choose other theories | `node studio/factory.mjs rewrite AUTO-V3-… '{"draftHash":"…","picks":[0,2]}'`: the script is written again around exactly these, from the same evidence, and stops here again. The old draft and its writing steps move to `factory/revision-history/` |
| **Tìm 5 giả thuyết khác** | `node studio/factory.mjs theories AUTO-V3-… '{"draftHash":"…"}'`: five new ones from the same evidence, asked to repeat none of those already shown. The script stays as it is; the earlier ones stay on the page and can still be chosen |
| Ask for a change of words | A targeted revision, as at any other time. The episode stops here again with the new text |
| Resume without approving | The episode stops here again and writes nothing new |

The approval is kept in `factory/script-approval.json` and covers the title, the narration in both languages and the theories. If a later revision changes any of them, the episode waits for you again. Delivery notes, scenes and pictures can change without a new approval. Approving the script does not replace the review of the finished video. Episodes started before this step existed have no `scriptApproval` in `factory/request.json` and never stop here.

## Picture language

New episodes are directed with four limits (`v3-acting.mjs`, `v3-stage.mjs`):

- One short line of words at a time, at most four words, on one object. `wordProblems` names every moment with more. Boards with dates or effects are not used.
- `{"kind":"reframe","closeup":"role or object id","cut":true}` is a close-up. The size and place are measured, it lasts 1 to 5 seconds, and a scene of more than 15 seconds needs one. `tilt` turns it by up to 4 degrees.
- `{"kind":"light","mood":"day|warm|cold|dark|alarm"}` changes the light with the feeling of the story.
- The dots at the top left show the chapter (`markChapters`). They move only where a chapter begins, so a still picture is still drawn once.

Sources are not read out or shown; the description of the video lists them.

## Drawings after real photographs

A few pictures of real things stand in the film: the person, the place or the machine that the narrator speaks of, for two to four seconds on the word that names it. `studio/v3-photos.mjs` looks for them once the script is finished and before it waits for you, so you approve them with the words. Episodes from five minutes aim for four photos, from twelve minutes for five, shorter ones for two. The step asks the script AI twice and takes one to two minutes.

- **Where they come from.** The English Wikipedia article about the subject, then Wikimedia Commons, then Openverse for Flickr. One question at a time; an archive that is busy or refuses is not asked again in that run. At most two pictures of a subject come from one archive, the main picture of the article first. Files are loaded only from `upload.wikimedia.org`, `thumb.wikimedia.org` and `live.staticflickr.com`.
- **Which ones.** Only CC0, public domain and CC BY. Share-alike, non-commercial, no-derivatives and unclear terms are refused, and so are pictures from Flickr that only carry its public domain mark, because anybody can set it. The AI then looks at up to three pictures of each subject and takes one or none. This is a careful filter, not legal advice: open the original page before you publish.
- **Where they never stand.** Not in the opening, and never in a group that tells a theory, where a real picture would look like a proof.
- **How they look.** GPT draws every photo anew in the style of the film, with white faces for people; the photograph itself never appears in the video. The AI compares each drawing with its photo and has a wrong one drawn again, at most twice; a photo without a good drawing is left out. The drawing keeps the size and the id of the photo, so a scene that was already directed stays as it is. It is printed on white paper with the name of the subject and whom it was drawn after. This does not replace the licence: a drawing made after a photograph can still need the photographer's permission, so only the free ones above are used and named. The full credit goes into the description, `SOURCES.md` and the review package.
- **Your choice.** The script page shows each photo with its source. **Bỏ ảnh này** takes one out, **Tìm thêm ảnh** keeps those in use and looks for the missing ones, without those you took out. The section also appears on an episode whose script is already approved, until its video is finished. Changing a photo directs only its own scene again. `"realPhotos": false` in `studio/factory.local.json` turns the step off.

## Acting on a stage

New episodes are played like a small theatre piece. The viewer stays in one place for 15 to 35 seconds; people and objects act on the spoken word and change the picture. `"directing": "cuts"` in `studio/factory.local.json` brings back the older way, in which the writer also sets every beat. A draft keeps the way it was written in.

| Step | File | What happens |
| --- | --- | --- |
| Plan | `v3-plans.mjs` | The writer returns scenes without beats: groups, one or two backgrounds, cast with poses, objects and a staging in words. It orders every pose and every state of an object, because nothing can be drawn later |
| Look | `v3-look.mjs` | After the artwork is drawn, the director model sees each picture under a grid and names standing room, surfaces, walls, free hands, held things and empty paper. The pixels correct the rough positions. Kept per file |
| Act | `v3-acting.mjs` | The director gets the pictures, the measurements and the time of each recorded word, and writes the stage of each scene. It then sees stills of its own result and improves them once. An improvement that breaks a check is dropped |
| Build | `v3-stage.mjs` | Turns the directions into positions and checks every third frame for hidden or floating objects, covered faces and crowded people |

A stage is one beat with `"template": "stage"` and up to 60 actions. Besides poses, entrances and camera moves it knows:

| Action | Effect |
| --- | --- |
| `pose` with `takes` or `puts` | The drawn pose takes the object into its hands, or puts it down. `flip` turns the person around |
| `prop-look` | Another picture of the object, new text on it, or a ghost that becomes solid |
| `tag` | A stamp such as HOLD; an empty text takes it off |
| `prop-move` | Slides along its surface, or goes into a hand beside it |
| `prop-reveal`, `prop-hide`, `title` | An object appears or goes; the title changes |

The engine puts small slips right without another model call. An object moves onto its table, shrinks to fit its place or grows until its words have letters of at least 30 pixels, and a push-in pans so that nothing is cut off. It refuses what it cannot solve and names all problems of a scene at once: an object that would fly across the room, a person who cannot reach it, text without room, or four seconds without a change. A scene gets up to four corrections and then one simpler attempt.

When the words on an object change, the old ones are gone before the new ones come, and lines that stay keep still. A big word stands in the middle of the paper, also beside a curled corner; a list goes where its letters are largest. A stamp counts as part of its object: the camera keeps it in the picture, and a stamp that is cut off or hidden is reported.

New pictures are looked at while the drawing model is still loaded, a picture that others are drawn after first. Each is compared with its request. One that a viewer would notice as wrong, such as a third hand or an open lid on a locked box, is drawn again with a new request, at most twice and for at most half of the pictures. The local model copies its reference closely, so words alone do not close a lid: the new request may name another library object of a fitting shape as reference. A revision can change `referenceId` as well. When a picture stays wrong, the director is told and the review says so.

The background removal sometimes takes the white out of a paper and leaves its outline. The drawn colour is still in the file, so an enclosed hole that does not have the colour of the surroundings becomes solid again. Gaps between spokes and inside a handle have that colour and stay open.

The opening beat, with the startled host, is written by code. The director uses the model of the directing step and medium effort unless the dashboard says otherwise; scenes are directed at the same time, as many as `writingConcurrency` allows. Each finished scene is kept, so a stopped job continues with the others. When the allowance runs out while a scene is being reviewed, the job stops, and the next run reviews that scene again from the directions so far. A revision sends the producer's wish to the director as a note for that scene and starts from the directions so far.

The presenter's mouth moves while the narrator speaks (`v3-talk.mjs`). It is closed, half open or open after the loudness of the recording, not after the sounds, and it is drawn over the flat white face at the place measured for each of the six pictures. A changed picture needs a new measurement; until then its mouth keeps still. Everybody else stays silent, because the presenter tells the whole story. The mouth is added after the checks of movement, so it cannot make a still scene pass.

A stamp keeps off the words of its object, also off words written later: `clearStamps` moves it to the free part, a little smaller where that is tight.

Not built: blinking, lip shapes for single sounds, moving eyes and jointed limbs. A person changes by switching between drawn poses with a short lean.

## Limited animation

This section describes ordinary beats: data panels inside a staged episode and all beats of an episode directed in cuts.

Use static backgrounds, grounded cutouts and a small number of phrase-timed pose changes. Start the presenter in place. Enter and exit fade at the current position. Use walk sprites for travel. Plan a setup, decision and consequence with visible changes. An analogy beat cannot use a card, data chart or timeline panel. Give comparisons their own shot. Short cutaways can hold still. Keep the existing 30 fps timing, source checks and approval workflow.

Use one placement per prop. Coordinates are fractions of the picture, measured before the camera transform. Width is a fraction of screen width. The planner can use these directly without another user approval.

| Placement | Example in a beat | Result |
| --- | --- | --- |
| Static | `{"asset":"tray","x":0.3,"y":0.5,"width":0.15}` | Top-left origin behind actors |
| Floor | `{"asset":"oven","x":0.38,"width":0.22,"floor":0.91}` | Bottom of the PNG stays on the specified baseline. Use tightly cropped assets. |
| Insert | `{"asset":"offer","x":0.42,"y":0.25,"width":0.16,"insert":true}` | Static framed close-up in front of actors. Reserve clear space. |
| Held | `{"asset":"offer","width":0.06,"heldBy":"owner"}` | Center on the current pose's measured grip, follow flips and fades, draw above the holder. |

Use an insert when a grip is unavailable. For a held prop, every pose in that beat must have a grip, including walking and end poses. An optional entry in the existing local `poseAnchorFile` looks like `{"owner-idle":{"sha256":"<actual PNG SHA-256>","grip":{"x":220,"y":410}}}`. Coordinates are integer pixels on an opaque part of the original unflipped PNG. Use measured values. This example only shows the format. Foot overrides remain optional as a complete set. Missing grips trigger the existing bounded storyboard repair, which can choose an insert. This approach cannot infer hand locations or finger occlusion.

Use a fixed first oven across cuts. Reveal a second copy of the same prop on the expansion beat and return to one oven for the alternate outcome. Keep documents, inserts, floor props and held props fixed. In analogies only free vehicles can use prop-transfer. The review dashboard lists shot-specific warnings for small objects, changed placement, overlaps and panel-only changes.

The same point serves both a held prop and a one-time interaction. Legacy `contactX` and `contactY` are accepted together and normalized to `grip`. Conflicting points fail validation. The target uses the pose, facing, position and ground at the spoken cue, including any completed walk. A timed pose change within a beat counts even if its continuous motion coverage is zero. The old 8% planned-duration quota is now diagnostic. A hold over four seconds can raise a pacing warning. The six-second static limit and actual MP4 checks still apply.

## Renderer and checks
Separate Remotion entry packages/example/src/studio-v3/index.tsx and shared pure evaluator motion.mjs. Existing V1 entry and legacy code remain unchanged. A V3 timeline cannot silently use V1 composition. Compiler takes measured word timings and actual assets. Each action has exact spoken phrase, semantic reason and bounded duration. Supported: pose reaction, controlled entrance/exit, walk only with distinct actual walk sprites, prop reveal/transfer, map-local reveal, headline, sourced card, animated bars, staged timeline and motivated camera reframing. Camera alone is not semantic motion. Template contracts require appropriate actions; signature must use actual approved surprised Host within 3s. No unsupported skeletal animation or magic human motion from a single PNG.

Each pose uses verified artwork dimensions, alpha-derived foot-band anchor and visible-height normalization; hash-bound optional anatomical overrides in poseAnchorFile contain {assetId:{sha256,anchorX,anchorY,visibleHeight}} in source pixels. Heuristic anchors are not proof of anatomical identity or head-size consistency. Do not double-apply existing offsets. Compare actual PNGs and actual rendered motion. Keep ground, identity, full feet, safe margins. Every frame checks actor clipping and panels; title-area warnings recorded. Static gap over 6s and long camera-only beats blocked; readable payoffs need >=0.8s. QA does not prove semantic correctness or high-quality acting.

## Selective production
Per-image cache binds request/reference/workflow/license; a finished picture is kept when the drawing tool changes between GPT and ComfyUI; changed parent image invalidates dependent poses. Ryan per-group cache and local Whisper word cache; scene cache key includes compiled visual actions, used pixels, renderer version and resolution. Absolute scene time, audio bytes and planning notes are excluded. The original inputs are still hash-checked. Only missing scenes and their visual media are staged for the muted render. Full input fingerprints remain mandatory for approval. Render silent scene chunks, stitch video and mux exactly 800 original PCM samples per frame with <1 frame padding per group. There is one video per episode, rendered at 1080p. The page is bundled once, the browser stays open for all scenes, and only frames that differ from the one before are drawn (`pictureState` in motion.mjs describes a frame completely; the compositor draws from it alone). The encoder repeats the unchanged drawings, so every frame of the file is the same as when all of them are drawn. Chrome puts the pictures together on the graphics chip, and x264 runs with `-preset veryfast -crf 16`: drawing and encoding share one processor, and the lighter preset leaves more of it to the drawing. Actual freeze/black/silence detection on that file, one bounded repair of affected scenes or long-silence group retry. Persistent worker lock prevents duplicate Factory writers. If repair fails, show blocker rather than declare success.

User review contains real MP4, artwork, WAV, evidence, motion report and publishing files. Natural-language revision is restricted to preapproval draft groups, scene beats, generated asset prompts and metadata; changed spoken words must carry matching visual group. Unchanged scene/audio/image cache reused. Existing shared art is immutable; new asset IDs for new variants. Source refresh beyond existing evidence requires a new research job. Old review invalidated when draft changes; historical metadata not a valid reusable approval. **Duyệt video này** checks exact package fingerprint and every file hash, then copies the approved 1080p file into the publishing package; nothing is rendered again. Opening an episode reads a video once and again only after the file changed. After successful final export, only used candidates from approved review are available for reuse in Factory-specific shared library. No changes to canonical WWI registry and no automatic LOCK or publishing.

Export: 1080p MP4, frame-derived 1280×720 thumbnail (not bespoke generated design), English SRT from measured ASR (check names/words), chapters only when valid, title/description, sources and QA report. Final quality depends on actual preview and provider. Music/SFX and advanced body-part rigging are not implemented.

## Recovery during production

On resume, the factory checks the workflow files, rights, request, reference and cached image hashes before reusing episode artwork. Only a missing image requires the selected image provider, which for `comfyui` means a live local service. An altered candidate is left untouched. Correct the underlying file or request a fresh asset through revision. With `comfyui`, the standalone doctor still checks both workflows and the service.

A single FFmpeg decode checks freezes, black frames, silence and pixel differences. The preview blocks on overall pixel activity below 20%. The 8% six-second window count is a separate diagnostic. For a blocked episode, the repair step selects underactive scenes by the actual timeline, together with frozen or black intervals. It keeps the failed report and selected IDs in `factory/render-qa-before-repair.json` and writes the latest result to `factory/render-qa.json`. A visual retry is skipped for a long silence or a patch changing only notes. Scene timing, unaffected visuals and narration stay fixed. Only one visual retry is allowed. The final export cannot rewrite an approved package.

## Acceptance sequence
From root on Mac:
    node studio/v3-check.mjs
    node studio/v3-check.mjs --motion --doctor
Second command executes the real Host 18-second silent motion smoke using six approved PNGs and diagnostic chart/timeline values, plus provider dependency preflight. Inspect studio/v3-smoke-output/<run>/HOST_MOTION_V3_540p.mp4 and contact-sheet.png. Fixture values/timings are explicitly diagnostic, not real narration or facts. Actual motion test requires locally registered Host; fail if artwork missing. Real walk/map/prop motion requires corresponding approved assets (remote registry currently lacks approved transparent props and map overlays). No fallback fabricated artwork.

Motion acceptance uses the WWI reference for legibility and identity. Check for head/foot drift, clipping, unexplained jumps and overlays covering actors. Deliberate entrance and reaction, readable payoff and visual progression. Verify camera/local map transforms. If quality fails, fix motion/scene or actual asset references; do not lower thresholds to pass.
Then use 45-second pilot in Factory with a new keyword. Verify actual multi-source trace, original bilingual script, reference image output if needed, real Ryan audio, word timings, motion preview, consolidated approval and 1080p output. Check selective revision invalidates only relevant cache, and approval fingerprint rejects changes. Full episode should only be produced once this pipeline succeeds. User review remains final creative authority.

Remote validation: pure JavaScript fixtures and syntax checks (imports excluded) only. Node/TSX browser, FFmpeg, Remotion, ComfyUI, MLX, Whisper, direct platform access and actual motion/output must be verified locally. No guarantee of exact cinematic WWI quality from code alone.

## Finding and citing news

Open **Đề tài** and enter a keyword or select a Google Trends US topic. Filter the press directory by name, market, language or category. “Tìm bài” opens a Google News search scoped to that outlet. “Ưu tiên ở Factory” carries the keyword and one preferred domain into the job form for review. Uncheck the preference to clear it. The CLI accepts the same optional `preferredPublisher` domain. The standard news worker receives a compact directory grouped by market and instructions to consult relevant wires, local sources and primary records. It does not query every site or require a paid feed.

“Tải JSON” downloads [the directory](../news-sources.json). Country and language identify a representative market and edition. Priority is an editorial starting list. The directory includes older newspapers alongside modern broadcasters, digital outlets and specialist publications. Only selected entries include a founding year and reference. Inclusion does not certify a particular article, independence, access or republication rights.

“Lấy tin” reads the configured RSS URLs on demand, up to four requests at once. Each outlet contributes up to 25 recent headlines from the past seven days. Failures are named and a total failure preserves the previous snapshot. Reuters, AP and AFP are searched on the web. Only rows with an explicit RSS URL participate in this refresh. Neither a headline nor a count of republications measures public demand.

Use the article URL and a note when adding News evidence to a manual topic. For Factory jobs the verifier checks the original reporting credit. Known aliases and declared wire reprints count once toward the two-outlet requirement across the evidence packet. This check depends on the reported credit and does not establish independent confirmation for every sentence. Review the bylines, publication dates and original text using the linked script citations. The export SOURCES.md separates cited items with group start times from other reviewed material. Existing saved drafts keep their original research.

## Daily video ideas

Open **Đề tài → Đề tài trong ngày**. The local dashboard checks for a new edition every minute. It refreshes at 07:00 Vietnam time (00:00 UTC) or on startup if the edition is overdue. Keep the dashboard server running for scheduled collection. Set `STUDIO_DAILY_NEWS=0` to disable automatic requests. **Cập nhật đề tài** still works manually. Concurrent requests share a refresh. A failed edition retains the previous results and retries hourly.

The desk reads the 14 RSS feeds configured in the press directory. It uses headlines from the last 72 hours and targets 10–20 distinct ideas, showing fewer when necessary. It groups canonical URLs and overlapping headline terms, including common Vietnamese and English variants. It estimates independent coverage using hosting domains, available wire credits and near-identical headlines. Different headlines can describe one event, and missing syndication credits can inflate counts. Multi-source events come first. To keep the selection suitable for a comedy channel, the desk normally includes at most four sensitive stories and two uses of the same hook. It relaxes those limits to reach ten ideas on quiet days.

`topic-vi.mjs` then writes the page in Vietnamese. For each daily idea Claude Sonnet 5.6 retells the outlets' headlines and teasers and proposes an open question with one or two theories drawn from details in them, a spoken opening question and a scene; the card shows them and the Factory receives the same idea. The theories are worded as possibilities, and a serious story gets only the question and what the news leaves unexplained. Without a Claude login the model of the research step does it. A story with a figure that is not in the supplied text is refused. Titles of saved topics, trends, reference videos and news are translated as well. The texts help you choose a topic; they never enter the evidence ledger. They stay in the git-ignored `topic-vi.local.json`, only new items are written, and a failure is retried after an hour. `STUDIO_DAILY_NEWS=0` turns this off too.

The score out of 100 combines estimated coverage (30), freshness (20), editorial source signals (20), illustration potential (12), humor potential (8) and available background links (10). Source signals use directory priority, visible credits, publication time, opinion markers and the latest verdict per article from local Factory evidence. Sparse history gets a neutral prior. Open **Nguồn, bối cảnh và điểm** to inspect the counts. The score helps compare ideas and cannot forecast views or certify accuracy.

The local cache `studio/daily-news.local.json` keeps at most 6,000 headlines for up to 90 days across successful updates. Context suggestions use earlier related articles, previous corroborated sources and selected institutional histories. The desk prepares a historical search query, an English opening question, a Vietnamese angle and character direction using local rules. Sensitive topics get a sober treatment. No AI job or render starts during collection.

**Tạo video →** opens the production board (**Phòng sản xuất**) with the selected idea, where you choose the length, humor and preferred publisher. The board then follows the nine stages, scenes, script and log of the episode. Marking a scene as seen or needing a fix is a private browser note and never approves an export. Starting research asks the news worker to check the articles, trace reporting credits and find dated historical records. Only the normal evidence review can qualify material for citation.

## Direction checks before rendering

The writer plans an opening question, a visible consequence and a complete ending even for a short pilot. Factory checks closing punctuation before artwork and voice work. A newly generated incomplete ending gets one correction limited to the last bilingual group and its beats. The original draft is saved in `factory/draft-before-closing-repair.json`. Saved drafts with incomplete endings stop for revision. Approved episodes stay locked to their original inputs.

After alignment the final transcript is compared with the script tail. A likely missing suffix gets one delivery retry with a new instruction for the last group. Other matching WAVs can reuse the voice cache. A persistent truncation blocks the preview. An isolated ASR substitution is a warning. Listen to the actual ending during review.

Before the preview, Factory evaluates timed shots using the existing compositor state functions. It checks floor prop height (minimum 20% of the frame), sustained occlusion (over 70% of a prop rectangle behind an actor for 15 consecutive frames) and whether panel references belong to the spoken group. Intentional inserts and held objects are exempt from the behind-actor check. Rectangles only approximate opaque artwork.

A separate review by the selected `agentProvider` uses that account's allowance with search disabled. It receives the script and an interval list of aligned words, poses, props and panel content. It must locate the opening puzzle and the sentence that says what the evidence settles about it, list theories that are told as facts, and identify clear visual contradictions by scene and beat. This is a text and timing review. It cannot inspect actual artwork or guarantee semantic accuracy. Results are cached by review instructions, script text and shot descriptions. Changed shots may need another call. A failed review call stops production.

Staging is checked in the draft, in every storyboard repair and in revisions. Characters may not stand on an open-water background, and a ship cutout needs open water without a ship already painted in it. The kind of background is read from its ID and drawing request (`settingOf` in `studio/factory-core.mjs`); add shared pictures that show ships or open water to the two lists there. Revisions also follow the image limit and the pacing rules.

On a stage, what this check says about people and objects is advice. It reads labels and times, while the director has already looked at stills. Advice gets one correction, and what is left appears in the review under "Gợi ý trước khi duyệt" and no longer stops the episode. Wrong panels, missing citations and an unfinished story still stop it. The check knows what each available picture shows and may not ask for others, and a correction is told what earlier rounds already settled.

Storyboard corrections share the existing limit of two attempts with compilation repairs. A directed correction is restricted to the affected scene IDs. The same checks run again after a pixel QA repair. The job panel shows findings and time offsets. Inspect `factory/director-qa.json` for the current draft report. A missing opening puzzle or closing sentence, or an unresolved error, requires targeted revision before render. A theory told as a fact is listed as a suggestion for your review. Review the actual preview before final approval.

## Speech-timed graphics

For a comparison with several branches, use a `flow` beat. The example assumes
the group cites S1 and the recording says “Compare loans and new cards with
savings.” Use the actual cited source and transcript in production.

```json
{
  "template": "flow",
  "actions": [{
    "kind": "flow-map",
    "heading": "Financing options",
    "phrase": "",
    "seconds": 0.6,
    "reason": "Highlight each option as it is named",
    "sourceId": "S1",
    "x": 0.25,
    "items": [
      {"label":"Loans", "detail":"New offers", "phrase":"loans"},
      {"label":"Cards", "detail":"Variable rates", "phrase":"new cards", "wordOffset":1},
      {"label":"Savings", "detail":"Deposit rates", "phrase":"savings"}
    ]
  }]
}
```

Use the centered example with no actors or props. For a presenter on the left,
omit x and y to put the 960 × 600 panel on the right of the 1920 × 1080 frame.
A flow supports 2–4 branches. Keep the heading within 24 characters, labels
within 22 and details within 34. The graph shows a shared topic. Use a timeline
for sequential events.

Each item starts on a unique phrase within the beat. The optional zero-based
wordOffset selects a word inside that phrase. Cues must be in spoken order,
at least nine frames apart and at or after the panel start. At 30 fps each
reveal lasts 0.6–3 seconds. Leave at least 24 frames after the last reveal.
The director checks group citations and receives the highlighted label and
absolute times. Source support and visual readability still need review.

For data-bars and timeline-steps, include phrases on every item for speech
timing or omit all item cues for the original stagger. A bar with
`{"label":"Votes","value":12,"display":"12","countUp":true}` counts up
to twelve. Use literal displays for ranges, percentages and years.

Run `node studio/v3-graphics.test.mjs` to check timing, source scope, actor
overlap and cache invalidation without invoking the renderer.

## Shorter waits

These settings live in the ignored `studio/factory.local.json`. They change speed only, so `studio/v3-performance.mjs` is left out of the review fingerprint and the scene cache key.

| Setting | Default | Meaning |
| --- | --- | --- |
| `researchConcurrency` | 3 | Research groups at the same time, 1 to 3 |
| `writingConcurrency` | 4 | Chapters written, and groups of scenes directed, at the same time, 1 to 4 |
| `renderConcurrency` | `"auto"` | Render threads. Auto uses half the cores and about 1 GB of free memory each, from 2 to 5. A number from 1 to 8 overrides it |
| `parallelLocalStages` | `"auto"` | Artwork and Ryan together. Auto does this when GPT draws; ComfyUI and the voice model take turns to save memory |
| `prefetchTopics` | 0 | Daily leads researched ahead while the dashboard is open, at most 3 per edition. Each one uses AI allowance even if no video follows |

**Memory check.** Research and writing use no local model, so a new episode, and any job before its script is approved, starts without this check. Before the dashboard starts any other Factory job, a voice recording or a render, `studio/v3-memory.mjs` looks at this Mac. The job is refused, with the reason on screen, while another heavy job runs (ComfyUI, Factory, Ryan, Whisper or a render), when macOS reports memory pressure, or when free memory is below 50% (Factory with ComfyUI, and voice), 45% (Factory with GPT artwork) or 20% (render only). It also needs 10 GB of free disk. The check runs once, when the button is pressed; it does not stop a job that is already running, and it does not cover commands typed in a terminal.

**Research ahead.** Use “Nghiên cứu trước” on a card in **Đề tài**, or run `node studio/v3-prefetch.mjs "keyword"`. It uses the same prompts, second pass and checks as an episode. Results stay in the ignored `studio/prefetch/`.

| Earlier research | What an episode does |
| --- | --- |
| Same topic, checked within the hour | Uses it as it is |
| Same topic, collected within three days | Reopens every source the writer could cite and searches for changes. Any doubt or change collects the news again and repeats the second pass |
| Same topic older than that, or a related topic, up to 14 days | Keeps the YouTube storytelling lessons and passes earlier articles on as leads only. News, social posts and the second pass are new |

A freshness check does not extend the three days, and a source that no claim cites becomes metadata only when it cannot be confirmed. Social posts and channel lessons keep their own collection time, up to three and 14 days. A job that stopped before the second pass searches for news again after one day. Entries are removed after 30 days.

**Picture ideas** are planned while the sources are being verified. They name places and objects only and are never evidence.

**Reusable artwork.** Approving a video adds its new pictures to the shared library with a short description for later writers. If two episodes used one name, the first approved picture keeps it.

**Timing.** Each run is recorded in `factory/timings.json` and shown in the Factory panel. The time a script waits for your approval is not counted. `node studio/v3-timing.mjs AUTO-V3-…` prints the same table.

## Which sources are trusted

One opened article of a major agency or newsroom (`majorOutlets` in `news.mjs`: Reuters, AP, AFP, BBC, Al Jazeera and others, also in a credited reprint) is enough for a fact. Any other outlet needs a second, independent one. A page that could not be opened, or that another report contradicts, is still not used, and an accusation or a motive keeps the name of whoever said it. A claim without support is left out; the research fails only when more than half of the claims have none.

## Two lanes, a queue and a pause when an allowance ends

The dashboard runs two jobs side by side: one in the writing lane (`write-start`, `write-resume`, `write-revise`, `write-theories`, `write-rewrite`), which stops at the script, and one in the making lane, which draws, speaks and renders. Each lane has its own lock, `factory-writer.lock` and `factory-worker.lock`. A request that finds its lane taken waits in line (`job-queue.mjs`) and starts when the lane is free and, for the making lane, when there is enough memory. The line lives in the dashboard process: after a restart it is empty and every episode waits where it stood.

On the home board you drag an episode between four equal columns: a stopped one to "Đang làm" continues it, a running one to "Cần bạn" stops it after a question, and a queued one to "Cần bạn" leaves the queue. A script or a video that waits for approval only opens for reading; dragging never approves it. The production board shows five steps on one line and the scenes in story order in an even grid, with a filter for their state. During the review the scenes stand in three equal columns, and you drag one to "Cần sửa" or "Đã xem". While scenes are directed, `scene-work.mjs` reads the kept answers in `factory/acting/` to tell which scenes are finished, which are in work and how often one was corrected, and `/api/factory/shot/<episode>?scene=SC05` serves the frame drawn for the check.

"Dừng" on the production board ends the running job with every program it started (`stop-job.mjs`). Finished parts stay, and "Chạy tiếp" continues from there. Models and accounts can be changed while nothing runs.

The "AI làm phim" panel of the production board shows how much of the ChatGPT allowance is left and what the rest of the episode is expected to need (`ai-forecast.mjs`); a new episode shows it for the chosen length. Every GPT and Claude call adds its token counts, without any text, to `factory/ai-usage.jsonl` (`ai-usage.mjs`), and later forecasts learn from them. The percentages come from the free `account/rateLimits/read` request of `codex app-server`. They are estimates: retries and corrections vary, and other use of the same account counts too. While a job runs, the dashboard checks once a minute and sends a macOS notification at 80% and 95%, or when the rest will not fit. `STUDIO_NOTIFY=0` turns the notifications off. Voice, alignment and the Remotion render run on this Mac and need no tokens.

When the allowance of Claude or ChatGPT is used up, the episode pauses and keeps what is finished. macOS shows a notice, and the board says when the allowance returns. The user changes the account or the model of a step and presses "Chạy tiếp"; nothing starts again by itself. A revision that was interrupted is asked again with the same notes while the dashboard runs. `aiBackup: true` in `factory.local.json` would let the other AI answer instead (`ai-limits.mjs`, at the High level at most); `false` is what this Studio uses.

The same place on the board lists the user's own ChatGPT accounts (`gpt-accounts.mjs`). "Thêm tài khoản" runs the official `codex login` with a separate `CODEX_HOME` in `~/.codex-accounts/`; the user signs in on OpenAI's page. `factory.local.json` keeps the name and folder of each account in `codexAccounts` and the folder in use in `codexHome`; `codexMainName` is the name shown for the login of this Mac; without `codexHome` it is Codex's usual login. Studio never reads the login files and never changes the account by itself. After a change, episodes that waited for an allowance go on at once.

## Writing by chapters

An episode of five minutes or more is written in parts by `studio/v3-chapters.mjs`. A shorter one keeps one writing call.

The [theories](#open-episodes-and-their-theories) are settled before the first of these steps.

1. **Outline:** one call fixes the title, story, key sentences, facts and length of each group, plus the places, cast and new pictures of each scene. The plan needs at least 95% of the words that fill the ordered minutes at Ryan's measured pace, 167 words a minute, and tells the first theory within the first quarter.
2. **Chapters:** up to four calls write the narration at the same time, each from the full outline.
3. **Joining:** one call reads the whole narration and smooths links, repetition and tone. It returns only changed groups. It may not add a number, lose a key sentence, or cut the text below 95% of the ordered length.
4. **Scenes:** up to four calls direct the scenes at the same time from the final narration. A staged episode skips this step: its scenes are planned in the outline and directed on the recording.

Each answer is checked and saved in `factory/writing/`. A stopped job continues from there and asks only for what is missing. A new picture that no scene uses is not drawn.

## Ryan's voice and pace

The default reading style in `studio/ryan.config.json` is the one of the World War I video. `pitch` holds Ryan's usual range there, 130 to 180 Hz. A group outside it is recorded again, up to four takes, and the nearest take is kept.

`tempo` in `studio/ryan.config.json` speeds up Ryan's recordings after they are made. Each group is brought toward `wordsPerMinute` (165), never by less than `min` (1.10) or more than `max` (1.25). FFmpeg's `atempo` keeps the pitch. The recording itself stays in `audio/natural/`, so another tempo needs no new recording. The writer, the rehearsal and the word counts assume about 160 words a minute. An episode keeps the settings in its own `voice.config.json`.

## Rehearsal before the voice

Only for episodes directed in cuts; a staged episode has no beats before the recording. `studio/v3-rehearsal.mjs` estimates when Ryan says each word and runs the storyboard checks before any voice or picture exists. It tries a normal, a faster and a slower reading. Only the scenes with a problem go back to the writer, at most twice, and the writer returns only the groups it changed. Too little movement is reported together with the faults of a scene, so one correction can settle both. A correction that breaks a scene is dropped, and the next request says why. A remaining question about timing waits for the real recording. A structural fault stops the job before artwork and voice work. The checks after the real voice are unchanged.

## Writing rules

`writingInstructions()` in `studio/v3-story.mjs` guides every new script:

1. The writer drafts and scores ten opening lines under 12 words, then speaks the strongest. All ten stay in `script.story.openings`, with their meaning and the reason for the score in Vietnamese, and appear in the Factory panel.
2. Each phase does one job, from the strange fact in the hook to the open question in the last sentence.
3. Sentences are short, spoken and easy to read aloud.
4. Pictures are planned sentence by sentence, with a change about every 3 seconds in a pilot and every 3 to 5 seconds in a longer video.
5. The last sentence is one open question to the viewer. In a pilot it leads back into the opening line. There is no goodbye or request to subscribe.

Verified facts, the signature and the story rules below take priority.

Text that only explains the work, such as source notes and reasons, has no practical length limit. Text that viewers read or hear keeps one.

## What keeps a viewer

Rules in `writingRules()`, with checks in `v3-story.mjs`, for every new script:

| Weak point | What the Studio does |
|---|---|
| A story far from daily life | The producer picks the topic; the Studio does not rank it. Research looks for the effect on ordinary people, and the first minute says what it changes for them. |
| Small risk | `story.stakes`: a loss that hurts, with a deadline, spoken before the setup. `story.price`: what the choice costs. |
| Narration that keeps stopping itself | `brakes()` counts sentences that name a source or say that something is unknown. Above one in 200 words, one more edit takes them out; statements, accusations and motives keep their source. |
| People beside papers | The plan and the director play things instead of writing them: at most two written objects at a time, written scenes in at most a third. |
| No answer at the end | `story.answer`: which explanation fits best, spoken as a judgement, never as proof. |
| Thumbnail nobody understands | `thumbnail`: two to four words that name what happens and do not only ask or repeat the title. |

From five minutes, `v3-viewer.mjs` also shows the plan to a reader who knows nothing about the topic, first the packaging alone. Its faults go back to the writer once; a usable plan is never lost to it. The approval page shows the stakes, the price, the answer and the thumbnail in Vietnamese. Earlier drafts keep their old form.

## Open episodes and their theories

A new episode does not present a theory as proven, but the narrator says at the end which one the clues fit best and what would change that. It tells verified facts as facts and offers labelled theories that follow from them: one or two in a 45-second pilot, two or three from five minutes, two to four from twelve. The last sentence leaves a question to the viewer. They are found first, by `studio/v3-theories.mjs`, and only then does anybody write.

**Finding them.** One call does nothing but reason over the evidence ledger. A theory here answers a question that the public story leaves open about something that has already happened: why now, why this number, who needed it. A forecast, an if-then calculation or a summary does not count. The call returns five, best first, each with

- three or four clues, which are ledger claims from at least two publishers, at least one of them a fact or context,
- the reasoning from the clues to the theory, the strongest ordinary explanation, and what we would see if it were right,
- two scores from 1 to 10: `surprise`, how far it goes beyond what a source or the official explanation already says, and `strength`, how well its clues carry it together.

`checkFound()` refuses an answer that breaks one of these rules or is not in Vietnamese. A second reader then looks for clear faults: a claim that already says it, a mere forecast, a sentence that would fit any company, a missing step, a broken limit. It must quote the words. The finder then corrects a clue or sentence that says too much, and replaces an idea that has no way out, at most twice. No idea of a search is thrown away: the best five without a fault come first, and the others stand below them with their weak spot, so you can still choose one. If this reading fails, the five stay and the page says that nobody checked them.

The five are kept in `factory/theories.json`, together with a fingerprint of the claims they were worked out from and the other ideas found so far (`earlier`). A resumed job uses them again.

**Telling them.** The writer tells them from the top of the list, or exactly the ones you chose. It decides where and in which words, and returns that in `script.story.theories`; `settleTheories()` fills in the idea, its meaning and the clue texts from the list, whatever the writer returned for them:

```json
{"id": "T1", "from": "C1", "group": "G05", "quote": "exact spoken sentence",
 "clues": [{"claim": "CLAIM-3", "group": "G05"}, {"claim": "CLAIM-8", "group": "G06"}],
 "doubt": {"group": "G06", "quote": "exact spoken words", "vi": "…"}}
```

`C1` is the first theory of the list and `CLAIM-3` the third entry of `claims` in `factory/evidence.json`. From five minutes a script speaks every clue of each theory it tells. `validateTheories()` in `studio/v3-story.mjs` refuses a script before any voice or picture exists when a theory

- is not presented with a word such as *theory*, *maybe*, *could* or *what if*,
- has fewer than two different claims as clues, or none that is a confirmed fact,
- names a claim that is not in the ledger, or a clue whose group does not cite the source of that claim,
- comes without a spoken doubt,

or when the last group does not end with a question. A beat title in the group of a theory must contain the word THEORY. These checks prove where a clue comes from. They cannot prove that an inference is good, so the page shows the whole chain to you. All five stay in `script.story.candidates` with their reasoning; `used` holds the ID of the theory that tells it, or `null`.

**Comparison with the finished script.** The words of a script can still give a theory away, so a reader compares them once more (`studio/v3-script-review.mjs`). It reports a theory when one claim, or the words spoken right before it, already state the same idea, and it must quote those words exactly. In a 45-second episode the script then goes back to the writer, at most twice, to change the words and not the idea. What is left is saved in `factory/theory-check.json` for the script page. If the comparison itself fails, the script goes on without it.

`limits` in `writingRules()` keeps theories about how a decision, rule, product, market or timing works. They may not accuse a named or identifiable person, company or group beyond what a cited source reports, target anyone for a protected trait, or concern medicine, vaccines, a rigged vote or a staged tragedy. On war, death, disaster, abuse and the safety of children only explanations raised by a cited source are used. YouTube removes content that targets someone through a harmful conspiracy theory ([harassment policy](https://support.google.com/youtube/answer/2802268?hl=en)) and conspiratorial claims about protected groups ([hate speech policy](https://support.google.com/youtube/answer/2801939?hl=en)). The second page wants the context in the video itself, which is why the label is spoken and shown.

The research step looks for official explanations, coinciding dates, who gains or pays, and unanswered questions. Drafts written before this rule keep their story and are not checked for theories.

## Story direction and chapters

New Factory drafts carry `script.story`. See the [bilingual story example](../research-packs/2026-12-10-trump-fed/script.json).
Long episodes use hook, conflict, setup, explanation, escalation, twist, payoff and outro. The 45-second pilot uses hook, explanation and payoff. A phase starts at a narration group and can span multiple scenes. The Factory panel shows group IDs until speech has been measured.

The writer supplies one recurring role, its goal and exact narration fragments for the setup, choice and callback. The factory allows one metadata correction before artwork and voice. Revisions that change these fragments also replace the story metadata. Older drafts keep scene-based chapters. Existing reviews remain subject to the original engine hash checks.

The director checks the second What against the surprised pose when both words are recognized. Missing character appearances in setup or decision groups and a mistimed surprise go through the existing bounded visual repair. Late introductions, repeated framing, long panel sequences and ambiguous audio cues are review suggestions. Inspect the preview for timing, humor and actual acting. The cue list marks potential sound edits only. It adds no effects to the mix.

Chapters use measured clip offsets, including multiple groups in a scene. Short sections merge into the previous chapter. With fewer than three valid starts, export tries the scene titles and otherwise leaves timestamps out of the description.

### Original host artwork

If your pinned registry already contains the approved host, keep it. Otherwise put the original approved pose records in the ignored `studio/news-host.local.json` before starting a new draft. Use an object with an `assets` array of the existing host records only. Each row needs id, category `character-cutout`, identity `news-host`, pose, styleFamily, approved status, alpha, width, height, repository-relative PNG path under `assets/` and SHA-256 in `sha256`. Include idle and surprised at minimum. The motion smoke also uses talk, point, explain and skeptical. The episode pins these rows with the shared library. Changing the local list never replaces art in an existing draft.
