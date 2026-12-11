---
name: threejs-campus
description: Build an interactive Three.js 3D campus (school) model as a single runnable HTML file, or fix, extend, and check an existing one. Use when asked for 校园 3D 模型 / 学校沙盘 / 三维校园 / 数字孪生校园 / campus digital twin, or when preparing the building data table, checking building placement, or making an existing campus model look right.
whenToUse: The user wants a 3D model of a school or campus viewable in a browser (rotate, click buildings, explode floors, day-night), or asks how to model one from a plan or satellite image.
---

# Three.js 校园 3D 沙盘

产出一个**双击就能打开的单文件 HTML**：可旋转缩放、点击建筑看信息、拖滑杆拆楼层、
图层开关、时钟调光照。全部几何与贴图由代码生成，不依赖任何模型或图片素材。

核心思路：**不写模型，写数据**。一栋楼是一行数据，几何由代码按数据生成。
所以换学校 = 换数据表，不用重写程序。

---

## 先确认这四件事（一次性问完，不要逐条追问）

1. **哪所学校 / 多大范围**（一个校区？几栋楼？）
2. **有没有图**：总平面图 / 卫星截图 / 楼栋名单，有哪个算哪个
3. **要什么精度**：示意沙盘（默认）还是接近现状
4. **交付形态**：单文件 HTML（默认）、要不要部署

问不到就用默认值直接开工，最后在报告里说明假设。

---

## 五个阶段（每个阶段有闸门，别跳）

### 阶段 1 · 拿数据

按有无材料分三条路：

| 手上的材料 | 怎么做 |
|---|---|
| 有总平面图 / 卫星截图 | 直接量：在图上标两点已知距离，算出 米/像素 |
| 只有地名 | 跑 `python scripts/fetch_ortho.py --bbox 西 东 南 北 --pad 0.15`，得到带比例尺的正射底图与 `ortho.json`（含米/像素） |
| 什么都没有 | 先出「骨架版」：6–8 栋占位楼 + 场地，把流程跑通，再让用户补图替换数据 |

**闸门**：没有图就开写体量 = 布局全靠编，后面每改一次都要返工。宁可先要一张截图。

### 阶段 2 · 建数据表（本项目最重要的一步）

把每栋楼写成一行，字段见 `references/data-schema.md`：

```js
{ id:'lib', name:'图书馆', zone:'东区',
  x:106, z:-8,                  // 中心坐标（米），原点在场地中心，x 东 z 南
  blocks:[{ w:54, d:46, floors:2 },              // 二层基座
          { w:40, d:34, floors:3, f0:2 },        // 上部退台
          { w:16, d:16, floors:2, f0:5 }],       // 采光亭
  color:0x8f4437, accent:0xffd166 }
```

三条硬约定：**单位米**、**原点在场地中心**、**标准层高 4.1 米**。违反任一条，拆解与相机取景都会错位。

**闸门**：跑校核图，确认没有重叠与越界，再进 3D。

```
python scripts/plan_check.py index.html -o plan_check.png
```

有 `[重叠]` / `[越界]` / `[缺字段]` 就先改数据。这张图是全流程唯一能一眼看出布局错误的东西。

### 阶段 3 · 生成模型

**不要从零写。** 复制 `templates/index.html`，只替换里面的 `CAMPUS_DATA`：

- 模板已实现：相机、拾取、拆解、图层、导览、时钟光照、程序化材质、性能设置
- 你只需要填数据，以及按需调 `CONFIG`（场地尺寸、层高）
- 需要加新建筑类型时，看 `references/modeling.md` 的体量配方，改 `blocks` 而不是改代码

若用户要的是「从零生成代码」而不是用模板，把 `references/prompts.md` 的提示词交给对方或自己照做，但仍遵守同一套数据契约与验收标准。

### 阶段 4 · 细化

按需要挑选，别一次全上：

| 想做 | 看 |
|---|---|
| 体量不像方盒子、屋顶形式、入口门廊 | `references/modeling.md` |
| 红砖墙、白板带、窗、夜景窗光 | `references/materials.md` |
| 拾取/拆解/图层/导览/时钟光照 | `references/interaction.md` |

细化顺序建议：体量 → 材质 → 场地设施（跑道/球场）→ 交互。反过来做会返工。

### 阶段 5 · 验收

```
python scripts/lint_model.py index.html --json
python scripts/plan_check.py index.html --json
```

15 项静态检查（依赖、程序化、拾取范围、拆解层号、像素比、视口、循环…）。
退出码：0 通过 / 1 有 FAIL 或问题 / 2 仅 WARN。先修 FAIL 再做下一步。
全部 PASS 后仍必须**在浏览器打开一次**：静态检查不看渲染。

逐条过 `references/acceptance.md` 的清单。常见现象与原因也在那份文件末尾。

---

## 模型适配（先读这条再干活）

默认按「模型看不到渲染结果」来做：验收只用脚本退出码与文本报告，
**不要写「打开看看像不像」这类无法自证的步骤**，也不要在没跑脚本时说「检查通过」。

- 单轮改动不超过 2000 行，优先改模板而不是重写
- 一次只改一处，改完立即跑检查
- 每轮回执三行：改了什么 / 验证结果 / 下一步
- 颜色、体量、文字溢出这类只能人眼判断的，列成清单交给用户确认

完整约定见 `references/model-adaptation.md`。换用支持视觉的模型时，可以额外看渲染图，
但结论仍以脚本为准。

---

## 红线（违反就会出问题）

- **一次生成超过 2000 行**：必被截断或开始省略细节。用模板 + 分段改。
- **每栋楼单独建材质**：draw call 爆炸。同色共用，重复元素用 `InstancedMesh`。
- **对全场景做 Raycaster**：点湖面、草坪都会触发。只对 `pickables` 里的楼层网格。
- **拆解用数组下标当层号**：组合体量（基座+塔楼）会错位。用 `floorIndex`（绝对层号）。
- **同一轮改三处**：坏了找不到原因。一次一个变量，用数字说话（「往东 20 米」而不是「有点挤」）。
- **把示意模型当测绘数据**：页面必须标「示意模型 · 非测绘数据」。

---

## 文件地图

```
threejs-campus/
├─ SKILL.md                  ← 你正在读的这份：流程、闸门、红线
├─ templates/index.html      ← 可运行模板，只换 CAMPUS_DATA 即可出图
├─ templates/example-data.js ← 19 栋真实案例（安理合肥校区），当参考
├─ references/
│  ├─ data-schema.md         字段表、坐标换算、blocks、常见错数据
│  ├─ modeling.md            体量与屋顶配方（长板+端头、L、U、退台…）
│  ├─ materials.md           Canvas 程序化立面、夜景窗光、配色
│  ├─ interaction.md         拾取、拆解、图层、导览、时钟光照、性能预算
│  ├─ acceptance.md          验收清单 + 故障对照
│  ├─ prompts.md             给外部 AI 用的提示词（含分轮追问）
│  └─ model-adaptation.md    模型适配：无视觉怎么验收、抗截断、退出码契约
└─ scripts/
   ├─ fetch_ortho.py         经纬度 → 带比例尺的卫星正射底图
   ├─ plan_check.py          数据 → 俯视校核图 + 重叠/越界检查
   └─ lint_model.py          HTML 静态检查
```

脚本需要 Python 3 + Pillow；`fetch_ortho.py` 还需要联网（Esri 公开瓦片，仅供学习，对外发布请注明来源）。

---

## 交付时说明什么

1. 怎么打开（双击即可；被浏览器拦就用 `python -m http.server`）
2. 数据的来源与精度（「示意模型，非测绘数据」）
3. 已知限制（哪些楼是推定的层数、哪些区域还没建）
4. 换学校改哪里（就一处：`CAMPUS_DATA`）