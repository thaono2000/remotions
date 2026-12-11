# Remotion Simplified — Master production context

Effective 2026-12-09. User instructions and actual approved artifacts override earlier plans. Keep global channel identity separate from episode-specific facts.

## Global channel rules

English is the publishing language. Vietnamese text is only for content review. Ryan (Qwen3-TTS 1.7B CustomVoice, local MLX) is the selected voice identity. Zero API cost; do not switch speaker or activate paid generation. General American English is the delivery target; actual accent, clarity, stress, comedic timing and proper names require listening approval. The user selected Ryan from audition samples, not a universal approval of every synthesized performance.

Canonical character artwork: assets/scene_p3_06_schlieffen_map_action.png, and the approved original assets/identity references in asset-library. The illustrated R family is the default for new identities; preserve the existing M family for new variants of an existing M identity. Do not mix identity families. No generic redesigns, countryball, realistic faces, flat props or unsupported oversize variants. Use original artwork or reference-based variants, never a text-only substitute. Preserve character grounding, readable staging and natural semantic motion.

New episodes are narration-first: research -> Vietnamese content approval -> native English adaptation -> Ryan generation and listening -> measured audio anchors -> scene and asset planning -> stills -> targeted beat previews -> full 540p -> final 1080p -> user lock. Runtime is adaptive. Do not force audio into a fixed slot or fabricate QA. No automatic LOCK. Default 1920x1080/30fps.

## Legacy WWI episode — preserve

Legacy sources, assets, registry, compositions and scene status remain untouched. The baseline context is historical and was superseded in several places by later decisions. Consult actual repository docs/SCENE_STATUS.md, playbooks, registry and actual renders; when status sources conflict, preserve both and ask the user before changing any approval. Do not infer that all 28 scenes are LOCKED. The visual master was reported as 31,625 frames; English Ryan V2 manifest exists in production/voiceover_en. Final voice performance and master approval have not been independently verified here. The Vietnamese V1/V2 voice approaches were rejected. Gemini Puck was not used for production because free quota was insufficient. These are not fallback choices.

## Current implementation

The separate studio/ namespace and packages/example/src/studio-v1 entrypoint form the candidate reusable engine. No new topic has been approved. The WWI-assets pilot is a technical draft only. See ENGINE_MIGRATION_REPORT.md for completed checks and outstanding local integration work.

## Content discovery (2026-12-10)

Research YouTube, X and Truth Social for topic opportunities; distinguish public search interest, uploads and actual platform trending. Use dated source URLs and independent factual corroboration. Learn transferable storytelling, hooks, pacing, packaging and visual explanation from reference channels without copying scripts, jokes, art or voices. New video configuration includes actual content/outline, not only topic metadata. Save selected research and lessons into the draft episode before Vietnamese review. No approval implied by research scores. Keep Ryan and canonical style.

## Automation mandate (2026-12-11; overrides prior per-stage manual workflow for new Factory episodes)
The user wants keyword → multi-platform research → original content → canonical reference-based art → one consolidated review → automatic final MP4. Do not require repeated user prompts, manual JSON entry, asset ID copying, or pose QA gates. Keep approved Host V2 and six-pose pack; never redesign just to start a topic. All generation and technical corrections run internally; only true blockers or major creative decisions are surfaced. Keep Ryan English / Vietnamese review and signature "What—WHAT?! ... Alright, let's cure that brain rot." No paid API fallback. Keep old WWI and EP002 intact. The new Factory path uses isolated AUTO-* projects; its user approval is an exact draft package fingerprint, not a fabricated set of prior approvals or a LOCK. Creative final verification and publication remain separate from technical completion.

## V3 refactor mandate (2026-12-11)

User explicitly requires separate V3 branch and preservation of video quality, especially movement. V3 semantic motion engine must not regress to slideshow. Actual WWI render quality remains the benchmark; motion follows measured narration, stable pose grounding and purposeful semantic change. Separate renderer, versioned cache, source and revision records, one consolidated user review, no paid fallback, no automatic LOCK. The V3 branch is an integration candidate until actual local provider smoke and pilot MP4 pass. Do not claim generated artwork or motion quality without viewing actual output.
