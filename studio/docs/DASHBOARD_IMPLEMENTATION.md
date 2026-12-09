# Standalone dashboard V1

Implemented in response to user screenshots: the earlier dashboard and new-video configuration were mockups, while the visible Remotion window was only a renderer. This local application is separate. Start node studio/app.mjs and open http://127.0.0.1:4317.

Actual data: registry artwork served by SHA-256-verified routes; fixed Ryan config; episode creation via existing CLI, production brief persistence; bilingual script/research/storyboard edits; explicit approval gates; local job logs; playback of actual WAV/MP4 and smoke evidence. No remote TTS, fake thumbnails, or automatic approval. 9:16 intentionally disabled in V1. Script research/writing and artwork generation are not automatic.

Validation in remote environment: seven pure configuration assertions pass; server and browser JS syntax parsed. Actual HTTP/browser launch, local filesystem writes, media loading and render jobs have not been executed here. Local integration is mandatory. User screenshots show visual preview still failed; no visual PASS claimed. Dashboard avoids that path for direct asset inspection; renderer smoke test remains separately required.

Use the original worktree only as reference; never overwrite WWI. Preserve Codex's unpushed local changes when updating.
