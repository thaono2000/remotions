# Host pose QA (EP002)

Diagnostic only; no artwork creation, registry write, approval, lock, script change, or WWI modification.

Run from the local studio worktree:

    node studio/host-pose-qa.mjs EP002

Uses the actual Studio composition, existing Bun/Remotion and FFmpeg/ffprobe. Finds reviewed Host PNG candidates in the episode and shared asset folders. Prefers the exact hash-verified approved idle registry record if found. If no unique candidate exists, stops rather than guessing; specify a JSON manifest as second argument containing keys idle, surprised, talk, point, explain, skeptical and exact workspace-relative PNG paths. Only select the six files from the reviewed board. Do not point at a composite board or use a new generated image.

Example shape (replace paths with actual files):
    {"idle":"studio/projects/EP002/review/actual-idle.png","surprised":"...","talk":"...","point":"...","explain":"...","skeptical":"..."}

    node studio/host-pose-qa.mjs EP002 studio/projects/EP002/review/host-pose-inputs.json

The tool checks source hashes, RGBA decoding, nonempty alpha, visible bounds, potential clipping and estimated display offsets under the current renderer's canvas-centered placement. This is a diagnostic, not a normalization step. The foot-band midpoint is only a heuristic. It renders 210 frames at 30 fps, 960x540, with the exact six PNGs and idle callback, fixed camera and neutral background. It decodes the MP4 and extracts a review board from the actual output. Each run has a new directory under studio/projects/EP002/qa/host-pose-*.

Actual viewing of the MP4 and individual PNGs remains mandatory before approving or changing registration. If alignment fails, inspect anatomical anchors and correct only placement, not the artwork. Do not infer user approval from successful technical checks.

Remote implementation has only been syntax-checked and tested for filename classification with fixtures. Local PNGs were not available remotely and no actual MP4 is claimed.
