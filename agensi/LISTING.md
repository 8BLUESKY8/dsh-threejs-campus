# threejs-campus — skill listing copy

Copy-paste material for the Agensi upload form. English matches the marketplace; Chinese
notes are for the author.

---

## Title

```
Three.js Campus Builder
```

## One-line (short description)

```
Turns a building data table into an interactive single-file Three.js campus model: click a
building, explode the floors, switch layers, drag the clock from noon to night.
```

## Category

```
Development / 3D & Graphics
```

## Price

```
Free
```

## Tags

```
three.js, 3d, campus, digital twin, webgl, architecture, data-driven, single-file,
procedural geometry
```

## Full description

```
Most 3D campus projects die in the modelling stage: too many buildings, too little data,
and a hand-modelled scene nobody can maintain. This skill removes that stage.

You give it one row per building — position, footprint, floor count, and optional massing
blocks. It gives you back a single HTML file that runs in any browser:

- click any building for its details
- drag a slider to pull the floors apart and see the massing
- toggle layers (buildings, roads, water, greenery, labels, site-in-progress)
- drag a 24-hour clock and the sun, sky, fog, exposure and window lights follow
- six camera presets plus an automatic tour, and first-person walking

The model is generated, not modelled: facades, windows, ground, running track and trees are
all produced by code from the data table. Swap the table and the same file becomes another
campus.

Included:

- a runnable template (sample campus, 7 buildings) to replace data in
- a real 19-building dataset as a reference
- six reference documents: data schema, massing recipes, materials, interaction, acceptance
  checklist, external prompt pack
- three optional Python helpers: fetch a scaled satellite basemap, check building placement
  for overlaps and out-of-bounds, and lint the generated HTML

Honest scope: this is a massing-level visual model, not survey data. Do not use it for
planning approval or construction. The output page is labelled accordingly.

Requires a browser with network access for the three.js CDN. Python and Pillow are optional —
without them the three checks become manual, and the skill says so instead of pretending.
```

## What's inside (for the listing body or screenshots)

```
SKILL.md              five-stage workflow with gates
templates/            runnable model + 19-building sample data
references/           data schema, massing recipes, materials, interaction, acceptance, prompts
scripts/              fetch_ortho.py, plan_check.py, lint_model.py  (optional)
PERMISSIONS.md        what it reads, writes, and connects to
```

## Requirements field

```
A browser with internet access to open the generated model. Optional: Python 3 + Pillow for
the three helper scripts.
```

## License

```
MIT
```

## Author

```
8BLUESKY8
```

## Links

```
Source:  https://github.com/8BLUESKY8/dsh-threejs-campus
Issues:  https://github.com/8BLUESKY8/dsh-threejs-campus/issues
```

---

## 中文备注（不用贴到表单）

- **免费上架**：代码是 MIT 且公开在 GitHub，收费卖同一份代码会被买家发现免费版，先做分发。
- **别答应独家**：非独家是这封邮件自己写的卖点，回复里要明确保持 MIT + 公开仓库。
- **扫描重点**：`PERMISSIONS.md` 已把三类动作写清楚（读写、`server.arcgisonline.com`、`unpkg.com` 的 three.js）。如果扫描对联网报警，回答口径就是：联网脚本是可选的人工触发步骤，不跑也能用。
- **若对方要求"不能执行 Python"**：技能已写明无 Python 的手工替代路径，不会撒谎说检查通过。
