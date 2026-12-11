# Engine migration report — candidate V1

Base main commit: b21c380e244da08f37dbf21897e673de114853aa.

Inspected root, asset-library registry, canonical Style Bible, existing reusable-system plan, WWI scene folder and status docs, example package, SC01 Actor and MapCamera, existing LayeredCharacter rig, Ryan V2 synthesis script and manifest. Existing registry and approved original artwork are reused by reference, not copied/regenerated. The repository already contains a working voice synthesis approach and the canonical reference library; the new namespace avoids rewriting legacy code.

Implemented: episode scaffold; executable schema and approved asset resolution; source hash checks; identity and family checks; measured WAV timeline; local Ryan adapter and cache; bilingual review and asset brief export; episode-scoped approved variants; separate Remotion data-driven entrypoint; render gates, technical MP4 checks and explicit final LOCK. Included a draft two-group pilot using existing approved Britain and Germany artwork.

Verified in the remote coding environment: 12 pure planning assertions run successfully on the committed core/test source; committed CLI parsed as JavaScript after stripping imports for isolated syntax verification. GitHub commits written to a separate branch. No legacy file edits intended.

NOT VERIFIED: actual Node filesystem CLI run; Remotion bundling/TypeScript build; FFmpeg processing; MLX checkpoint/runtime on the user's Mac; Ryan listening; image pixel integrity on local disk; actual pilot stills/preview/final; visual parity; native accent and synchronization; rights. This environment has no runnable repository checkout or accessible Mac MLX environment. Run the local pilot and inspect before merging or producing episodes.

Not implemented automatically: research or native script authoring, artwork generation or approval, speech forced alignment, full music/SFX mix, complex deformation, legacy scene migration. These require creative inputs and/or a verified production implementation. No full new episode was requested by topic or approved. The pilot remains DRAFT.
