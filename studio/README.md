## AI Video Factory V3

See [V3 architecture and motion acceptance](docs/AI_FACTORY_V3.md). Start with `node studio/v3-check.mjs --motion --doctor` once dependencies are configured. The default Factory tab now supports a 45-second pilot, consolidated review, targeted revision and full publication output. A new episode first stops at its finished script: nothing is drawn, spoken or rendered until you have judged its theories in Vietnamese, with the full text one click away, and approved it, see [Approving the script](docs/AI_FACTORY_V3.md#approving-the-script). V3 can write with Claude or Codex and draw with GPT or ComfyUI, see [Choosing the AI providers](docs/AI_FACTORY_V3.md#choosing-the-ai-providers). Legacy V2 instructions below are historical; V3 uses its own renderer and AUTO-V3 projects.

## AI Video Factory — default workflow (V2 candidate)

Open the existing dashboard with `node studio/app.mjs`. Factory is now the first/default page. Enter a keyword, select duration and click **Viết kịch bản**. The runner creates a new isolated AUTO-* episode, searches current public sources through the existing signed-in Codex CLI, writes bilingual narration and an original visual plan, generates missing reference-based assets through an audited local ComfyUI workflow, runs Ryan locally, extracts word timestamps via a local Whisper checkpoint, validates the measured Remotion timeline and produces real stills and the complete 1080p video for review. The single review includes source coverage, script, actual artwork, WAVs and the MP4. **Duyệt video này** binds the exact package fingerprint to the user decision and packages that same video for publishing. No auto LOCK or upload. No manual stage approvals for Factory episodes; the legacy CLI remains available for older episodes.

One-time backend setup is required: see [AI Factory setup](docs/AI_FACTORY.md). Do not call the pipeline end-to-end verified until the actual local integration test succeeds. Source access and local model capability are not assumed.

# Remotion Simplified Studio V1

New production path, independent of the legacy WWI compositions. The original assets and scenes remain unchanged. Run commands from the repository root on the Mac.

## Production dashboard — user interface

Launch the standalone local application (not Remotion Studio):

    node studio/app.mjs

Open http://127.0.0.1:4317 in Chrome or Safari. The sidebar has three pages, backed by local files. No dependency installation is required for the dashboard itself (Node 20+). Use STUDIO_PORT for a different local port.

- **Sản xuất** shows the episodes on a board: waiting for their turn, being made, needing you (amber) and posted. Drag an episode to another column to continue it, stop it or take it out of the queue; approvals always happen on the page itself. A switch turns the board into a list. Beside it stand the AI models with what each one is doing and the GPT allowance that is left; the search field on top finds an episode by title. Opening an episode shows it on its own page. It also starts a Factory video, opens the production board and holds the script approval, review, revision and 1080p steps. A waiting script opens with five theories in Vietnamese, each with the clues and sources it was inferred from, the reasoning, what does not fit and what would show it; you can choose which ones the script tells or ask for others. The number in the sidebar counts episodes waiting for you. **Xóa** moves an episode to the Trash of this Mac; it is refused while a job runs or when another episode shows its pictures. The facts of a finished episode stay in `studio/made-episodes.local.json` (Git-ignored), so new ideas are still compared with it. **Dọn cảnh cũ** removes cached scenes of earlier versions that the current video no longer uses.
- **Đề tài** holds the daily ideas, the breakout videos of the followed channels, news search and saved topics. Titles and daily ideas are in Vietnamese, with the original title below.
- **Kênh** prepares an episode for YouTube: title, description with chapters and cited sources, and the video, thumbnail and subtitle files. It uploads nothing. Below it are the public view counts of your own channel. Name the channel once in `studio/my-channel.local.json` (Git-ignored): `{"id":"UC…","name":"…"}`. The page asks YouTube's public feed when the figures are over an hour old and compares them with the last figures of an earlier day.
- Manual episodes (`EP…`) have no page any more. Create, voice, approve and render them with `node studio/cli.mjs`; run the smoke test with `node studio/smoke.mjs`.
- The application does not pretend to generate scripts, images or voices when their input/runtime is missing. 9:16 is disabled; only 16:9 is implemented. Artwork generation and semantic anchor annotation still need creative work.
- The server binds loopback only and uses a same-origin action token. Do not expose it on a network. Close the terminal to stop it. Keep local environment variables such as STUDIO_BUNX/STUDIO_PYTHON available in that terminal.

Remotion Studio remains a separate timeline/preview tool.

## Visual smoke test — start here

Use this dedicated launcher, not the upstream example's dev command or a bare Remotion Studio launch. It copies only hash-verified media into an isolated temporary public directory, then passes the same directory to Studio and render. It does not expose the repository root or edit legacy assets.

    node studio/smoke.mjs open

Select STUDIO-SMOKE (3 seconds, no audio). At frame 0 the real dockyard and both approved actors should be visible; frames 30 and 60 change poses. This is a technical test, not an episode or voice approval.

Stop Studio and produce actual visual evidence:

    node studio/public-media.test.mjs
    node studio/smoke.mjs check

Output: studio/smoke-output/frame_0.png, frame_30.png, frame_60.png, frame_89.png, STUDIO-SMOKE_540p.mp4 and qa.json. Input image decoding, output dimensions, frame count and decoding are checked automatically. Open the PNGs and play the MP4; creative QA is NOT VERIFIED until reviewed. Missing or corrupted images fail before rendering. Output is Git-ignored.

Prerequisites: built example dependencies, Bun/bunx and FFmpeg/ffprobe on PATH. If Bun is in the temporary tools directory used by local integration, set STUDIO_BUNX to its absolute bunx executable. No auto-install, no paid APIs. Close Studio before temporary media is removed.

For approved episodes use node studio/cli.mjs open EP002 after plan and storyboard approval. Production renders use the same public media staging.

## First run

Requirements: Node.js 20+, Bun and existing Remotion example workspace dependencies; FFmpeg/ffprobe; Python 3.10+ with mlx-audio, mlx and numpy on Apple Silicon. Reuse the local environment that generated WWI English Ryan V2. Install the pinned MLX model separately if needed. No paid API or remote synthesis is used. No GitHub Actions or new dependencies are installed by the CLI.

    node studio/core.test.mjs
    node studio/cli.mjs help
    node studio/cli.mjs pilot STUDIO_PILOT

The pilot uses existing approved Britain/Germany assets from the registry. It is a new, draft technical test, not a modification of WWI, not an approved voice performance. Review the bilingual script before any generation. The supplied beat timestamps are provisional and must be corrected against the real audio.

To create a different topic:

    node studio/cli.mjs new EP002 "The Fall of Rome" "Late antiquity"

The episode scaffold includes research.md, script.json, storyboard.json, asset-requests.json, variants.json, voice.config.json, approvals.json, a pinned registry snapshot and project.json. Nothing is automatically approved.

## Production sequence

1. Research facts and cite sources in research.md; write script.json with groups containing id, vi (Vietnamese review), en (native English adaptation), direction (delivery). First approve Vietnamese content, then the English adaptation. Fictional dialogue must not be mistaken for authentic quotations.
2. Generate Ryan locally and listen to raw WAVs. Correct text/phrasing or delivery direction before approval. Do not force speech to preallocated slots.
3. After approval, edit storyboard.json to map groups, explicit actors/assets, semantic beats and observed audio anchors. A beat starts at an actual spoken anchor in seconds, relative to its group. First beat at zero. No arbitrary fixed scene durations. The engine measures every WAV and rounds up to the next video frame, never truncating speech.
4. Audit assets. Reuse approved originals; create missing artwork externally with the reference images and Style Bible, then register only after visual comparison and explicit user approval.
5. Plan, review storyboard, render stills, inspect, render beat previews, inspect, full 540p preview, inspect, final 1080p, inspect and explicitly lock.

Example commands (replace approval evidence with actual user decision, do not copy the placeholders blindly):

    node studio/cli.mjs approve EP002 vi "USER: Vietnamese script approved in review..."
    node studio/cli.mjs approve EP002 en "USER: English adaptation approved..."
    node studio/cli.mjs voice EP002
    node studio/cli.mjs approve EP002 voice "USER: listened to all Ryan WAVs, approved delivery..."
    node studio/cli.mjs assets EP002
    node studio/cli.mjs plan EP002
    node studio/cli.mjs approve EP002 storyboard "USER: actual audio anchors and artwork approved..."
    node studio/cli.mjs stills EP002
    node studio/cli.mjs approve EP002 stills "USER: inspected the actual stills..."
    node studio/cli.mjs beats EP002
    node studio/cli.mjs approve EP002 beats "USER: inspected beat previews..."
    node studio/cli.mjs preview EP002
    node studio/cli.mjs approve EP002 preview "USER: watched and listened to full preview..."
    node studio/cli.mjs final EP002
    node studio/cli.mjs approve EP002 final "USER: final audio/visual and rights review approved..."
    node studio/cli.mjs lock EP002
    node studio/cli.mjs verify EP002

If the installed Python environment differs, set STUDIO_PYTHON to its executable. If the checkpoint is not in the default cache, set RYAN_MODEL_PATH to the exact pinned snapshot directory. Do not substitute another speaker or use paid APIs. The license of the exact model/conversion and artwork must be reviewed before publication. See the existing WWI Ryan manifest for the checkpoint previously used. The pinned config is episode-specific; changes require reapproval.

Use "node studio/cli.mjs status EP002" to see blocked/stale stages. Use "node studio/cli.mjs scene EP002 SC01" for an isolated 540p scene preview after storyboard approval. The final composition is rendered in one pass so audio is not stitched from separate AAC files.

All generated assets, QA, audio and video live under studio/projects/EP002, not the legacy renders or source files. The render entrypoint is packages/example/src/studio-v1/index.tsx; it uses existing Remotion dependencies and a validated timeline passed via props. Default 1920×1080, 30fps; previews at scale .5.

## Approvals and integrity

Approvals hash the actual stage inputs and artifacts. Script changes invalidate downstream approvals. Asset paths and SHA-256 are verified before planning/rendering. New variants are scoped to an episode; shared registry files and originals are never written by the CLI. LOCK is an explicit user gate, not an automatic quality claim; verify detects changed dependencies. Keep generated audio, renders, timeline and QA with the local project or back them up: they are intentionally ignored by Git.

Machine validation checks technical properties and actual decoded MP4s. It cannot judge comedic timing, distortion, pronunciation, visual quality, historical truth or semantic continuity. Those checks require actual listening and viewing. See QA_PROTOCOL.md. A valid time slot is not proof of correct synchronization.

## What V1 does and does not do

Implemented: new episode scaffold; bilingual script gates; local Ryan pipeline/cache; measured audio plan; explicit registry resolution and hash checks; per-episode asset variants; data-driven Remotion composition; map-local overlay/camera transform; grounded cutouts/pose swap/label, timed prop reveals, scene/full renders; still/beat/preview/final gates; MP4 decode/frame QA; explicit LOCK.

Not automatic: research, factual verification, writing quality, costume/pose/background generation, alpha cleanup, visual comparisons, native accent listening, speech anchor annotation, natural deformation, frame-parity with legacy scenes, music/SFX mixing. No old WWI scene is migrated. New topics must supply actual topic-specific artwork; no placeholder or text-only art is silently substituted. The existing layered character rig is left available but is not automatically used by the new compositor until its artwork anchors and variants are verified.

This branch is an implementation candidate, not a claim that the pilot was rendered or that Ryan was listened to on the Mac. See ENGINE_MIGRATION_REPORT.md.

## Additional review files

- `node studio/cli.mjs review EP002` exports the bilingual script for review.
- `pronunciation.json`: array of `{ "term": "Versailles", "guide": "ver-SIGH" }` entries, fed to Ryan as delivery guidance, not narration. Verify actual pronunciation by listening; this is not phoneme-level control.
- `rights.json`: record exact model/conversion and artwork usage-rights evidence before final approval.
- `node studio/cli.mjs brief-assets EP002`: expands `asset-requests.json` into reference-based briefs. This does not create artwork or auto-approve it. See the asset workflow in `docs/CHARACTER_STYLE_BIBLE.md`.

## Research workspace (Đề tài)

Open YouTube/X/Truth Social indexed search; explicitly refresh US Google Trends RSS (search interest, not YouTube ranking); maintain topic candidates, evidence with observation dates, and an editorial score. Feeds can fail or omit metrics; errors are displayed, never fabricated. X and Truth Social do not have automatic ingestion in this release. No API keys or paid services are required.

The page has five tabs. “Trong ngày” holds everything described below. The other four are a research desk ([finder.mjs](finder.mjs), [web/finder.js](web/finder.js)):

- **Video nổi bật**: every video in the feeds of the followed channels, with its views, views per day, the multiple of its own channel's usual views and its place in the channel. It can be filtered, compared by channel, niche and shape of title, saved as an idea, hidden, or exported as CSV.
- **Từ khóa**: Google's searches of the day for 12 countries, and one to five words compared over five years. The line counts readers of the closest Wikipedia article. It is not a count of YouTube searches. The score is a suggestion: 60% demand, 20% growth, 20% how little the followed channels have made of it.
- **Kiếm tiền**: YouTube's conditions from 1 February 2027 and an estimate per niche. The reward per 1,000 views and all other inputs are the user's assumptions, not measurements.
- **Đã lưu**: ideas, followed channels and earlier keyword searches, in `finder.local.json`, which Git ignores.

No key is used. YouTube's rules forbid reading its search pages, and forbid making new figures from its API without permission, so the desk leaves out what those would give: subscribers of other channels, video length and search volume.

“Video bùng nổ” shows long videos of the last 30 days that far outran their own channel, one card each: thumbnail, views, views per hour since publication, and the multiple of the channel's usual video. The usual video is the median of at least four others that are older than it or at least a week old. A card needs 50,000 views and three times that median (constants in `breakouts.mjs`). At first the page shows one video per channel. The list starts with the channels in `breakouts.mjs`; paste a channel or video link to follow another. Only followed channels are covered: searching all of YouTube is “Tìm ngách”, which needs `YOUTUBE_API_KEY`.

The figures come from YouTube's public feed, which holds 15 videos per channel, gives no duration and often answers with an error. One look therefore keeps asking for up to a minute and a half, a channel that did not answer keeps its old figures and is asked again after 20 minutes, and older videos stay in `studio/breakouts.local.json` (Git-ignored) for the comparison. While the dashboard runs it looks twice a day. Thumbnails load from i.ytimg.com.

Local research records persist in studio/research-local.json (Git-ignored); seed includes a sourced seasonal Christmas Truce candidate, not a verified live trend. Import a JSON object with topics and studies (see templates/research-seed.json and research.test.mjs). Source metrics, dates and notes must be supplied from actual observation. Run node studio/research.test.mjs.

### Local research/dashboard verification

Run `node studio/research.test.mjs` for validation, scoring and parser fixtures, then `node studio/dashboard.test.mjs` for actual local HTTP startup, research routes, content field, the picture of a finished episode and action-token guard. This starts a temporary loopback server and performs read-only checks (no real feed request, project creation or render). Review the actual browser screens and explicitly test live feeds and new episode creation before production use. Pattern Library groups actual video observations by hook, title/thumbnail, narrative structure, pacing, humor and visuals; it does not claim private engagement metrics or automatically watch videos.
