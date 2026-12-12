# threejs-campus — NOTICE

This skill bundles no third-party code. It references two external services at runtime:

## Esri World Imagery

`scripts/fetch_ortho.py` requests map tiles from
`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer`.

- Tiles are fetched only when the user runs the script, for a bounding box the user supplies.
- The imagery remains the property of Esri and its data providers.
- Intended for personal learning and prototyping. For any public or commercial use, the user
  must review Esri's terms and obtain an appropriate licence, and must visibly credit the
  source. The skill instructs the agent to say this out loud rather than assume it is fine.

## three.js

`templates/index.html` loads `three@0.160.0` and its addons from `https://unpkg.com` in the
**generated output page** (not inside this skill). three.js is MIT licensed:
https://github.com/mrdoob/three.js

The user may vendor three.js locally; the template is plain ES modules and the import map can
point anywhere.

## Fonts and imagery

No fonts, textures, photographs, or model files are bundled. Every facade, window, roof,
running track, road marking, and tree in the generated model is drawn by code (Canvas 2D) or
built from primitives. This is deliberate: it keeps the output a single file and avoids
redistributing anyone's assets.

## Campus reference material

Layouts derived from a school's public planning documents or satellite imagery are the user's
responsibility. The skill advises against scraping a school's VR panorama textures, and
requires the generated page to carry an "indicative model, not survey data" label.
