# threejs-campus · Three.js 校园 3D 沙盘

一个 DSH（DeepSeek Harness）skill：让 AI 用 **Three.js + 一份数据表**，
做出可交互的校园 3D 模型——单文件 HTML，双击就能打开。

不需要建模基础，不需要 Blender，不需要买软件。

---

## 它能做出什么

一个网页，里面是你的学校：能旋转缩放、点建筑弹出信息卡、
拖滑杆把楼层拆开看结构、开关图层、拖时钟换成黄昏或夜景。
全部几何与贴图由代码生成，不依赖任何模型或图片素材。

换学校 = 换一张数据表，不重写代码。

## 安装

### DeepSeek Harness

把 `threejs-campus` 整个文件夹放到任一 skills 根目录：

| 范围 | 路径 |
|---|---|
| 当前项目 | `<项目>/.dsh/skills/threejs-campus/` |
| 当前项目（兼容） | `<项目>/.agents/skills/threejs-campus/` |
| 全局 | `~/.dsh/skills/threejs-campus/` |

放好后新开会话即可，无需重启。用 `/skills` 或提问「做个校园 3D 模型」触发。

### 其他 AI 工具

`references/prompts.md` 里有一段可直接复制的提示词，任何对话式 AI 都能用。
不装 skill，也能靠那段提示词做出同样的东西（只是少了模板和检查脚本）。

## 怎么用

直接说：

> 帮我做一个 XX 大学的 3D 校园模型

AI 会依次：找图 → 建数据表 → 跑校核图 → 套模板 → 细化 → 验收。

### 三个脚本也能单独用

```bash
# 按经纬度抓卫星正射底图（带比例尺、米/像素）
python scripts/fetch_ortho.py --bbox 117.278 117.285 31.970 31.976 --pad 0.15 --out ortho.png

# 数据 → 俯视校核图，并检查重叠 / 越界 / 缺字段
python scripts/plan_check.py index.html -o plan_check.png

# 生成的 HTML 静态检查（15 项）
python scripts/lint_model.py index.html
```

依赖：Python 3 + Pillow；`fetch_ortho.py` 需要联网。

## 目录

```
threejs-campus/
├─ SKILL.md                 流程、闸门、红线
├─ templates/
│  ├─ index.html            可运行模板（示例校区，7 栋）
│  └─ example-data.js       真实案例数据（19 栋）
├─ references/
│  ├─ data-schema.md        字段表、坐标换算、常见错数据
│  ├─ modeling.md           体量与屋顶配方
│  ├─ materials.md          Canvas 程序化立面与配色
│  ├─ interaction.md        拾取/拆解/图层/导览/时钟光照
│  ├─ acceptance.md         验收清单 + 故障对照
│  └─ prompts.md            给外部 AI 的提示词
└─ scripts/
   ├─ fetch_ortho.py
   ├─ plan_check.py
   └─ lint_model.py
```

## 三条硬约定（不遵守必错位）

1. 单位统一 **米**
2. 原点在**场地中心**，x 向东、z 向南
3. 标准层高 **4.1 米**

## 已知限制

- **示意精度**：体量级沙盘，不是测绘成果，不能用于报建或施工。
- **无室内**：只有外部体量与少量入口灰空间。
- **模板需要联网**：three 从 CDN 加载（可自行本地化）。
- **卫星图版权**：`fetch_ortho.py` 取的是 Esri 公开瓦片，仅供学习；
  对外发布请注明来源并遵守其条款，商用请改用授权影像。
- **学校素材**：公示图属政府公开信息，课程/个人作品可用；
  公开发布或商用建议先联系学校宣传部门。不要抓取学校 VR 全景的贴图。

## 致谢与许可

由「安徽理工大学合肥校区」这个实际项目沉淀而来。
文档与模板可自由取用、修改；转载或二次分发请保留出处。