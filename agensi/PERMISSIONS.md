# Permissions and side effects

Written for a security review. Everything below is what the skill actually does — nothing
runs automatically, and no script is required to use the skill.

## Capabilities in one line

Instructions only, plus three **optional** Python helpers. No install step, no background
process, no credentials, no telemetry.

## Reads

- Its own bundled files: `SKILL.md`, `references/`, `templates/`, `scripts/`.
- The user's building data table, when the user points the agent at one.
- The user's own model file when asked to fix or check it.

Nothing outside the working directory and the skill folder is read.

## Writes

| Action | Output |
|---|---|
| Generating a model | One `.html` file at a path the user picks (default `index.html`) |
| `plan_check.py` | A top-down check image, default `plan_check.png` (path via `-o`) |
| `fetch_ortho.py` | One `.png` basemap plus a `.json` sidecar with scale metadata |

No hidden files, no config mutation, no writes outside the paths above.

## Network

Off by default. Two separate, explicit cases:

1. **`fetch_ortho.py`** — HTTPS GET to `server.arcgisonline.com` (Esri World Imagery tiles),
   only for the bounding box the user supplies. Sends tile coordinates only: no credentials,
   no user identifiers, no telemetry. Skipped entirely if the user does not run it.
2. **The generated HTML, in a browser** — loads `three@0.160.0` from `unpkg.com`. This is the
   output page, not the skill.

If an environment forbids outbound network, both cases are avoidable: the user supplies a
screenshot instead of running `fetch_ortho.py`, and can vendor three.js locally.

## Subprocesses

`python3` for the three scripts. No shell pipelines, no package installation, no elevated
operations.

## Dependencies

- Optional: **Python 3** and **Pillow** (only `plan_check.py` and `fetch_ortho.py` need Pillow).
- Everything else is zero-dependency: the model is plain HTML + ES modules.

## Running without Python (supported path)

Nothing breaks; three checks become manual:

| Script | Manual replacement |
|---|---|
| `plan_check.py` | Compare building rectangles against the site extents by hand, or ask the user for a plan image to overlay |
| `lint_model.py` | Walk `references/acceptance.md` item by item |
| `fetch_ortho.py` | Ask the user for a satellite screenshot; measure a known distance to get metres per pixel |

The skill instructs the agent to never claim "checks passed" unless the corresponding check
actually ran — so a script-free run is described as a script-free run.

## Data handling

The skill collects nothing. No analytics, no phone-home, no scoring. Satellite imagery is
requested by coordinates the user already typed; the imagery itself stays on the user's disk.

## Attribution the skill requires

- Esri World Imagery for tile data (non-commercial learning use; the skill tells the user to
  credit the source and to obtain licensed imagery for commercial publication).
- Campus reference images are the user's responsibility; the skill advises not to scrape a
  school's VR panorama textures.
