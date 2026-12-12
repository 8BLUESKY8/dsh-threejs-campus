#!/usr/bin/env node
/**
 * 组装 Agensi（以及任何 SKILL.md 市场）用的便携版技能。
 *
 *   node scripts/build-agensi.mjs
 *
 * 从唯一来源 skills/threejs-campus/ 取文件，加上 agensi/ 下的市场专用文档，
 * 输出到 dist/agensi/threejs-campus/。不复制第二份源码，避免两处漂移。
 *
 * 便携版与 DSH 版的唯一区别：
 *   - 不含 cordis.patch.yml / locale / package.json（DSH 插件的东西）
 *   - 多 PERMISSIONS.md / NOTICE.md / LICENSE / README.md
 *   - SKILL.md 末尾追加一节「非 DSH 运行时」说明
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const source = join(root, 'skills', 'threejs-campus');
const extras = join(root, 'agensi');
const outRoot = join(root, 'dist', 'agensi');
const out = join(outRoot, 'threejs-campus');

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

/** 便携版追加的运行环境说明；DSH 版不需要。 */
const RUNTIME_SECTION = `

---

## 运行环境（非 DSH 平台）

这个技能在 DSH 里是插件，在其他 agent 里就是这一个文件夹：放进对方的 skills 目录即可。

没有 Python 时跳过脚本，改用人工核对，**不要声称"检查通过"**：

| 跑不了 | 替代做法 |
|---|---|
| \`plan_check.py\` | 拿用户的平面图/截图，人工比对楼栋矩形是否重叠、是否超出场地 |
| \`lint_model.py\` | 按 \`references/acceptance.md\` 的清单逐条人工检查 |
| \`fetch_ortho.py\` | 让用户给一张卫星截图，量两个已知点算出 米/像素 |

技能本身不联网。只有你主动运行 \`fetch_ortho.py\` 才会访问 Esri 瓦片；
生成出来的 HTML 在浏览器里会从 unpkg 加载 three.js。详见 \`PERMISSIONS.md\`。
`;

const LICENSE = `MIT License

Copyright (c) 2026 ${pkg.author}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

// 1. 清空并建立输出目录
rmSync(outRoot, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// 2. 技能本体：只取市场需要的东西
for (const item of ['references', 'templates', 'scripts']) {
  cpSync(join(source, item), join(out, item), { recursive: true });
}
cpSync(join(source, 'SKILL.md'), join(out, 'SKILL.md'));

// 3. SKILL.md 追加运行时说明
const skillBody = readFileSync(join(out, 'SKILL.md'), 'utf8');
if (!skillBody.includes('## 运行环境（非 DSH 平台）')) {
  writeFileSync(join(out, 'SKILL.md'), skillBody.trimEnd() + '\n' + RUNTIME_SECTION, 'utf8');
}

// 4. 市场专用文档
for (const doc of ['README.md', 'PERMISSIONS.md', 'NOTICE.md']) {
  cpSync(join(extras, doc), join(out, doc));
}
writeFileSync(join(out, 'LICENSE'), LICENSE, 'utf8');

// 5. 清单
function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}
const files = walk(out).sort();
let bytes = 0;
for (const file of files) bytes += statSync(file).size;

console.log(`AGENSI BUILD  ${pkg.name} ${pkg.version}`);
console.log(`output  ${relative(root, out)}`);
console.log(`files   ${files.length}`);
console.log(`size    ${(bytes / 1024).toFixed(1)} KB`);
console.log('');
for (const file of files) {
  const kb = (statSync(file).size / 1024).toFixed(1).padStart(7);
  console.log(`  ${kb} KB  ${relative(out, file)}`);
}
