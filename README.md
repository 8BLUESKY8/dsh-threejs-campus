# dsh-threejs-campus

给 DeepSeek Harness 装一个会做**校园 3D 模型**的技能：给一张建筑数据表，
产出一个双击就能打开的单文件 HTML——可旋转缩放、点击建筑看信息、拖滑杆拆楼层、
图层开关、时钟调光照。

- 技能名：`threejs-campus`
- 产出：单文件 HTML，仅依赖 CDN 上的 three@0.160
- 附带：取卫星底图、校核布局、检查结构三个脚本

## 安装

```
dsh plugin --profile <profile> add dsh-threejs-campus
```

从仓库安装：

```
dsh plugin --profile <profile> add github:8BLUESKY8/dsh-threejs-campus
```

本地开发（指向本目录）：

```
dsh plugin --profile <profile> add link:<本目录绝对路径>
```

装好后新开会话，技能目录里会出现 `threejs-campus`。

## 市场索引

把这个地址加到 Settings → Plugins 的市场索引里，就能在 Discover 中搜到并一键安装：

```
https://cdn.jsdelivr.net/gh/8BLUESKY8/dsh-threejs-campus@v0.1.1/market/index.json
```

`raw.githubusercontent.com` 在国内经常不可达，所以主入口用 jsDelivr 镜像。
地址固定到 tag（`@v0.1.1`）而不是 `@main`：内容不可变、不受 CDN 缓存影响，
版本号和索引永远一致。索引里登记的是 git 源（固定 commit），因此**不依赖 npm 发布**也能安装。
发新版时换新 tag 即可；若之后发布到 npm，可把索引切回 npm 源（见 `docs/PUBLISH.md`）。

## 用法

直接说：

> 帮我做一个 XX 大学的 3D 校园模型

或显式加载技能。它会按五步走：找图 → 建数据表 → 校核 → 套模板 → 验收。

只换数据表也能复用同一套模板：

```js
{ id:'lib', name:'图书馆', zone:'东区',
  x:106, z:-8,
  blocks:[{ w:54, d:46, floors:2 },
          { w:40, d:34, floors:3, f0:2 }],
  color:0x8f4437, accent:0xffd166 }
```

## 脚本

```bash
python scripts/fetch_ortho.py --bbox <lon0> <lon1> <lat0> <lat1> --pad 0.15 --out ortho.png
python scripts/plan_check.py index.html -o plan_check.png --json
python scripts/lint_model.py index.html --json
```

依赖 Python 3 + Pillow；`fetch_ortho.py` 需要联网。

## 目录

```
dsh-threejs-campus/
├─ skill/index.js                     注册内置技能的 provider
├─ skills/threejs-campus/             技能本体
│   ├─ SKILL.md                       流程、闸门、红线
│   ├─ references/                    数据规范、体量、材质、交互、验收、提示词、模型适配
│   ├─ templates/                     可运行模板 + 真实案例数据
│   └─ scripts/                       三个脚本
├─ locale/                            en / zh 显示元数据
├─ docs/DETAIL.md                     插件详情页
└─ market/index.json                  市场索引（格式 1）
```

## 已知限制

- 示意精度，非测绘数据，不能用于报建或施工
- 无室内；仅有外部体量与入口灰空间
- 模板联网加载 three；卫星图来自 Esri 公开瓦片，仅供学习
- 脚本需要 Python 3 + Pillow

## 许可

MIT。技能文档与模板可自由取用、修改，转载保留出处。