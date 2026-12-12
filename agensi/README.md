# threejs-campus

Turn a **building data table** into a single-file, interactive **Three.js 3D campus model** —
a web page you can open by double-clicking, where buildings can be clicked for details,
floors can be pulled apart with a slider, layers toggle, and a clock changes the light from
noon to night.

The point is that you do not build geometry by hand. One building is one row of data;
the code generates the massing from it. Changing schools means changing the table,
not rewriting the program.

## What you get

| File | What it is |
|---|---|
| `templates/index.html` | A runnable model (7-building sample campus). Replace its `CAMPUS_DATA` and it is your campus. |
| `templates/example-data.js` | A real 19-building dataset, as a reference for the data shape. |
| `references/*.md` | Data schema, massing recipes, materials, interaction, acceptance checklist, external prompts. |
| `scripts/*.py` | Three optional helpers: fetch a satellite basemap, check building placement, lint the generated HTML. |

## Typical flow

1. Get the layout — a plan image, a satellite screenshot, or the bundled `fetch_ortho.py`.
2. Write one row per building: `x`, `z`, `floors`, and `blocks` for composite massing.
3. Run `plan_check.py` to catch overlapping or out-of-bounds buildings **before** modelling.
4. Copy `templates/index.html`, replace `CAMPUS_DATA`, adjust `CONFIG`.
5. Run `lint_model.py`, then open the file in a browser.

## Requirements

- **No build step.** The output is one HTML file.
- **A browser with network access** when opening the model: it loads three.js 0.160 from a CDN.
- **Optional: Python 3 + Pillow** for the three scripts. Without them everything still works —
  see `PERMISSIONS.md` for the script-free path.

## Scope and honesty

This is a **massing-level visual model**, not survey data. It is not suitable for planning
approval, construction, or measurement. The generated page is expected to carry a
"indicative model, not survey data" label, and so does the reference template.

## License

MIT — see `LICENSE`. Use it, modify it, ship it commercially; keep the copyright notice.
