# Character style and variant workflow

Authoritative reference: assets/scene_p3_06_schlieffen_map_action.png and asset-library/canonical/STYLE_BIBLE.md, which links actual image boards and original copies. Existing family decisions remain in effect. Preserve white human-shaped heads, black ink outline, expressive eyes/brows, cel-shaded detailed clothes, body proportions, full boots, and illustrated environments. A newly drawn person defaults to R-illustrated. Reused M identities stay M; no family mixing. Props must match the canonical art, not flat generic vectors. Map content must match the topic and historical period.

1. Add missing assets to the episode asset-requests.json (array of objects with id, category, description, styleFamily, identity, pose, referenceId as applicable).
2. Run brief-assets. Use the referenced images for image editing or artwork generation outside the renderer. Never overwrite canonical images.
3. Store candidate PNG in episode assets/. Prepare a side-by-side comparison board at equal head height and equal full body height. Record generation inputs and provenance, alpha/grounding, style/family, proportions, face identity, historical appropriateness and licensing in a report.
4. Review actual artwork; get explicit user approval.
5. Run variant-add with an episode-relative metadata JSON containing id, file, category, styleFamily, identity, pose, referenceId, board, report, evidence, license, source. For map overlays specify mapId. File paths are relative to the episode directory. Reference IDs come from the pinned registry/episode variants. Example:

    {
      "id": "roman-consul-idle-v1",
      "file": "assets/roman-consul-idle-v1.png",
      "category": "character-cutout",
      "styleFamily": "R-illustrated",
      "identity": "roman-consul",
      "pose": "idle",
      "referenceId": "scene_p3_06_schlieffen_map_action",
      "board": "review/roman-consul-board.png",
      "report": "review/roman-consul-review.md",
      "evidence": "<actual user approval>",
      "license": "<actual rights evidence>",
      "source": "<actual artwork tool / source and generation inputs>"
    }

The placeholders are not approvals. Automatic checks cannot establish visual quality or usage rights. The new asset is episode-scoped, hash-verified, and only available after recording actual approval.
