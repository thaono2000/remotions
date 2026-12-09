# Visual smoke repair

User screenshot: dark canvas, broken background icon and empty actor bounds. Failed visual QA. Code uses repository-relative staticFile paths, while normal Remotion launch uses example/public. Precise local HTTP failure has not been reproduced here. Dedicated launcher removes path ambiguity by staging only verified media under a temporary public root and supplying explicit --public-dir and --props for Studio and rendering. Avoids serving the entire repository.

Smoke is independent of Ryan and approvals. Both actors visible at frame 0, approved pose changes at 30 and 60. 90 frames, 30fps, visual-only. No placeholder art. Production rendering shares staging helper; approved episodes use CLI open.

Remote checks: 15 pure core assertions; smoke plan against actual GitHub registry resolves five approved PNGs; 6 unsafe path checks; JS syntax parse with imports excluded. Local filesystem test, FFmpeg/browser decoding, real PNG/MP4 and visual review remain NOT VERIFIED. Run node studio/public-media.test.mjs, node studio/smoke.mjs check, node studio/smoke.mjs open. Inspect actual output.

Local Codex reported 15/15 tests and 64/64 build tasks, but its changes were not pushed to this branch at patch start. Equivalent PNG/SVG duplicate resolution is now included remotely. Preserve local edits and reconcile conflicts rather than resetting the worktree.
