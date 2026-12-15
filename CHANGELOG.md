# Changelog

本项目的版本记录。格式参考 Keep a Changelog，版本号遵循 SemVer。

## [0.1.2] - 2026-12-15

### 新增 / 适配

- 适配 DSH 0.3.x：`engines.dsh` 放宽为 `>=0.2.0-0 <0.4.0-0`，修复 0.3.0-rc.2 上的 `incompatible-version` 拒绝
- 为子路径插件行补充展示元数据：导出 `./skill/locale/*.json` 与 `./skill/icon`
  （DSH 自 0.2.0-rc.2 起对子路径插件只读 `<subpath>/locale` 与 `<subpath>/icon`，
  此前插件行退回到通用图标与模块名）

### 说明

- 技能服务契约（`ctx.skills.registerProvider`、`SkillProvider.list/get`、`SkillResourceBase`）
  在 0.3.0 未变，`skill/index.js` 无需改动

## [0.1.1] - 2026-12-12

### 变更

- 市场索引从 npm 源改为 git 源（npm 发布要求账号开启 2FA）
- 文档补充 jsDelivr 索引地址，并固定到 tag `v0.1.1`（避免 CDN 缓存与版本漂移）

### 修复

- 移除误提交的本地 ssh 辅助脚本，新增 `.gitignore`

## [0.1.0] - 2026-12-11

首个发布版本。

### 新增

- 内置技能 `threejs-campus`：用建筑数据表生成可交互 Three.js 校园 3D 模型
- 可运行模板 `templates/index.html`（示例校区 7 栋，含点选、拆层、图层、导览、时钟光照）
- 真实案例数据 `templates/example-data.js`（19 栋）
- 文档：数据规范、体量配方、材质、交互、验收、外部提示词、模型适配
- 脚本 `fetch_ortho.py`：经纬度 → 带比例尺的卫星正射底图，输出 米/像素
- 脚本 `plan_check.py`：数据 → 俯视校核图，检查重叠 / 越界 / 缺字段
- 脚本 `lint_model.py`：生成 HTML 的 15 项静态检查
- 三个脚本统一支持 `--json` 与稳定退出码，供无视觉能力的模型自证
- 面向 DeepSeek 系列模型的适配说明与流程约束
- 市场索引 `market/index.json`（格式 1）与生成脚本

### 修复

- 示例数据中「主教学楼 × 教学楼（东）」的 11×3 米重叠

### 已知限制

- 示意精度，非测绘数据
- 无室内模型
- 模板联网加载 three@0.160