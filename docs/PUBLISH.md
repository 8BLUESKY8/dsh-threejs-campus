# 发布运行手册

本文件是「怎么把它发出去」的逐步操作。代码与内容已完成并本地验证，剩下的是账号动作。

## 0. 发布前替换占位符

三处 `YOUR-*` 必须替换，否则索引和仓库地址是假的：

```bash
# package.json / README.md / docs/DETAIL.md / market/index.json
8BLUESKY8   → 你的 GitHub 用户名
8BLUESKY8          → 你的署名（可写昵称）
```

推荐做法：先设环境变量，再重新生成索引，避免手抄：

```bash
# PowerShell
$env:GITHUB_USER="你的用户名"
node scripts/build-market-index.mjs
node scripts/build-market-index.mjs --check     # 必须 PASS
```

然后手工替换 `package.json` 的 `repository` / `bugs` / `homepage` 与 `author`。

## 1. 本地最终自检

```bash
node --check skill/index.js
node --check scripts/selftest.mjs
node scripts/selftest.mjs                       # 5 项，应全部 PASS
node scripts/build-market-index.mjs --check     # 索引格式 1 合法
```

自检只覆盖结构与数据。**渲染效果需人工在浏览器打开模板确认**——这一步无法自动化。

## 2. 建仓并推 GitHub

```bash
cd dsh-threejs-campus
git init
git add -A
git commit -m "feat: initial release 0.1.0"
git branch -M main
git remote add origin https://github.com/8BLUESKY8/dsh-threejs-campus.git
git push -u origin main
git tag v0.1.0 && git push origin v0.1.0
```

## 3. 发 npm

```bash
npm login                       # 需要 npm 账号
npm publish --access public     # package.json 已声明 publishConfig.access=public
```

发布后确认：

```bash
npm view dsh-threejs-campus version
```

## 4. 托管市场索引

`raw.githubusercontent.com` 在国内经常不可达，主入口改用 jsDelivr 镜像：

```
https://cdn.jsdelivr.net/gh/8BLUESKY8/dsh-threejs-campus@v0.1.1/market/index.json
```

（备选：`https://raw.githubusercontent.com/8BLUESKY8/dsh-threejs-campus/main/market/index.json`）

地址固定到 tag（`@v0.1.1`），是**不可变**引用：没有 CDN 缓存问题，也不会出现
索引内容与版本号不一致。发新版时打新 tag，再把这里的地址换成新的 tag 即可
（也可以改用 GitHub Pages：仓库 Settings → Pages）。

让用户加索引：

- 图形界面：Settings → Plugins → 市场索引，粘贴上面的 URL
- 或让 agent 用 `plugin_market` 检索

索引里登记的是 `git` 源（固定 commit），因为 npm 发布要求账号开启 2FA。
若之后完成了第 5.1 节的 2FA 与 npm 发布，把索引切回 npm 源：

```bash
node scripts/build-market-index.mjs        # 默认 --source=npm
node scripts/build-market-index.mjs --check
git add -A && git commit -m "chore: index uses npm source" && git push
```

## 5. 可选：争取进官方 Discover

向 `awesome-dsh-plugin`（社区索引，官方 Discover 读它）提 PR 或按站点说明提交。
收录由对方决定、时间不受控，**不作为验收项**。

## 5.1 npm 发布被 2FA 拦截时

npm 现在要求发布者开启两步验证，未开启会报：

```
E403  Two-factor authentication or granular access token with bypass 2fa enabled is required
```

两条路：

1. **开 2FA**（推荐，长期）：npmjs.com → Account → Two-Factor Authentication → 用验证器 App 开启。
   之后 `npm publish` 会问一次性验证码。开完把索引切回 npm 源：
   ```bash
   node scripts/build-market-index.mjs            # 默认 --source=npm
   ```
2. **改走 git 源**（不改账号，立刻可用）：索引固定当前 commit，安装时直接从仓库拉。
   ```bash
   node scripts/build-market-index.mjs --source=git
   node scripts/build-market-index.mjs --check
   git add -A && git commit -m "chore: market index uses git source" && git push
   ```
   注意：**每次发新版都要用新 commit 重新生成并推送**，否则索引还指旧版本。

格式 1 不允许同一版本号登记两种 source，所以只能二选一。

## 6. 发布后验证（在干净环境做）

```bash
dsh plugin --profile web add dsh-threejs-campus
```

然后新开会话：

1. 技能目录里应出现 `threejs-campus`
2. 加载后能读到 `references/`、`templates/`、`scripts/`
3. 说「做个校园 3D 模型」能触发

若只发 GitHub、没发 npm，安装命令改为：

```bash
dsh plugin --profile web add github:8BLUESKY8/dsh-threejs-campus
```

## 7. 版本规则

- 改技能内容（文档、模板、脚本）→ patch 位 +1（0.1.1）
- 改注册方式、包结构 → minor（0.2.0）
- 破坏兼容（如改名）→ major
- 每次发版同步更新 `CHANGELOG.md`，并重新生成索引（`publishTimestamp` 会更新）

## 8. 常见失败

| 现象 | 原因 | 处理 |
|---|---|---|
| `install_bundle` 报缺少主入口 | 本包只有 `./skill` 子路径导出 | 加一个 no-op `index.js`（`export function apply(){}`），patch 仍只插 skill 行 |
| 装上了但技能不出现 | 技能服务未挂载 | 确认 profile 里有 `@deepseek-ai/dsh-skill` 与 `dsh-tool-skill` |
| 技能出现但内容是旧的 | 本地 `.dsh/skills/` 有同名技能，rank 更低会覆盖 | 删掉本地副本，或改名 |
| 索引加不上 | `format` 不是 1，或 icon 不是 https/同源 | 跑 `build-market-index.mjs --check` |
| 图标/详情页空白 | 资源未打进发布包 | 检查 `files` 是否包含 `locale/`、`docs/`、`icon.svg` |