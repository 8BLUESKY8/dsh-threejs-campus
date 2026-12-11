#!/usr/bin/env node
/**
 * 生成 / 校验 market/index.json（DSH 插件市场格式 1）。
 *
 *   node scripts/build-market-index.mjs            # 写入 market/index.json
 *   node scripts/build-market-index.mjs --check    # 只校验现有文件
 *
 * 规则按 @deepseek-ai/dsh-plugin-market-index 的 format 1 实现（见其 src/index.ts）：
 *   - 顶层 format === 1；title 为字符串或含 en 的语言表
 *   - 每个 plugin：name 是合法 npm 包名；versions 非空、版本号唯一且为精确 SemVer
 *   - version.publishTimestamp 是 [0,10^11) 的整数（Unix 秒）
 *   - version.source.type 为 npm 或 git；git 需 40 位小写 commit
 *   - metadata.category / labels 必须先在顶层 metadata 里声明
 * 这里只实现生成需要的子集，故意不引入运行时依赖。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const indexPath = join(root, 'market', 'index.json');
const checkOnly = process.argv.includes('--check');

const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/u;
const SEMVER = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*)?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/u;
const COMMIT = /^[0-9a-f]{40}$/u;

const problems = [];
const fail = (path, reason) => problems.push(`${path}: ${reason}`);

function hasEn(value, path) {
  if (typeof value === 'string') return value.trim() !== '' || fail(path, 'must be non-empty');
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    fail(path, 'must be a string or a language map');
    return false;
  }
  if (!Object.hasOwn(value, 'en')) fail(path, 'must contain en');
  return true;
}

/** @param {any} doc */
function validate(doc) {
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    fail('$', 'must be an object');
    return;
  }
  if (doc.format !== 1) fail('$.format', 'must be 1');
  hasEn(doc.title, '$.title');

  const categories = Object.keys(doc.metadata?.categories ?? {});
  const labels = Object.keys(doc.metadata?.labels ?? {});
  for (const [id, category] of Object.entries(doc.metadata?.categories ?? {})) {
    hasEn(category?.title, `$.metadata.categories.${id}.title`);
  }

  if (!Array.isArray(doc.plugins) || doc.plugins.length === 0) {
    fail('$.plugins', 'must be a non-empty array');
    return;
  }

  const names = new Set();
  doc.plugins.forEach((plugin, index) => {
    const at = `$.plugins[${index}]`;
    if (typeof plugin?.name !== 'string' || !PACKAGE_NAME.test(plugin.name)) {
      fail(`${at}.name`, 'must be a valid npm package name');
    } else if (names.has(plugin.name)) {
      fail(`${at}.name`, `duplicates ${plugin.name}`);
    } else {
      names.add(plugin.name);
    }
    if (plugin.title !== undefined) hasEn(plugin.title, `${at}.title`);
    if (plugin.description !== undefined) hasEn(plugin.description, `${at}.description`);

    const category = plugin.metadata?.category;
    if (category !== undefined && category !== null && !categories.includes(category)) {
      fail(`${at}.metadata.category`, `references undeclared id ${JSON.stringify(category)}`);
    }
    for (const label of plugin.metadata?.labels ?? []) {
      if (!labels.includes(label)) fail(`${at}.metadata.labels`, `references undeclared id ${JSON.stringify(label)}`);
    }

    if (!Array.isArray(plugin.versions) || plugin.versions.length === 0) {
      fail(`${at}.versions`, 'must be a non-empty array');
      return;
    }
    const seen = new Set();
    plugin.versions.forEach((version, position) => {
      const vat = `${at}.versions[${position}]`;
      if (typeof version?.version !== 'string' || !SEMVER.test(version.version)) {
        fail(`${vat}.version`, 'must be an exact SemVer version');
      } else if (seen.has(version.version)) {
        fail(`${vat}.version`, `duplicates ${version.version}`);
      } else {
        seen.add(version.version);
      }
      const ts = version.publishTimestamp;
      if (!Number.isInteger(ts) || ts < 0 || ts >= 1e11) {
        fail(`${vat}.publishTimestamp`, 'must be an integer number of Unix seconds in [0, 10^11)');
      }
      const source = version.source;
      if (source?.type === 'npm') {
        // registry 可选
      } else if (source?.type === 'git') {
        if (typeof source.commit !== 'string' || !COMMIT.test(source.commit)) {
          fail(`${vat}.source.commit`, 'must be a lowercase 40-hex-digit commit SHA');
        }
        if (typeof source.url !== 'string' || !source.url.startsWith('https://')) {
          fail(`${vat}.source.url`, 'must be an https repository URL');
        }
      } else {
        fail(`${vat}.source.type`, 'must be "npm" or "git"');
      }
    });
  });
}

if (checkOnly) {
  if (!existsSync(indexPath)) {
    console.log(`ERROR  market/index.json 不存在`);
    process.exit(1);
  }
  const doc = JSON.parse(readFileSync(indexPath, 'utf8'));
  validate(doc);
  if (problems.length) {
    console.log(`FAIL  ${problems.length} 处不符合格式 1：`);
    for (const problem of problems) console.log('  ' + problem);
    process.exit(1);
  }
  const count = doc.plugins.reduce((sum, p) => sum + p.versions.length, 0);
  console.log(`PASS  market/index.json 合法：${doc.plugins.length} 个插件，${count} 个版本`);
  process.exit(0);
}

// ---- 生成 ----
const githubUser = process.env.GITHUB_USER ?? '8BLUESKY8';
const repoUrl = `https://github.com/${githubUser}/dsh-threejs-campus`;
const publishTimestamp = Math.floor(Date.now() / 1000);

/**
 * 源的两种写法：
 *   npm —— 已发布到 registry，安装走 name@version
 *   git —— 未发布或用不了 npm 时，安装走仓库 + 固定 commit
 * 格式 1 不允许同一版本号登记两次，所以二选一，用 --source 切换。
 */
const sourceArg = process.argv.find(a => a.startsWith('--source='))?.split('=')[1] ?? 'npm';
if (!['npm', 'git'].includes(sourceArg)) {
  console.log(`FAIL  --source 只能是 npm 或 git，收到 ${sourceArg}`);
  process.exit(1);
}

/**
 * 直接读 .git 拿 HEAD commit，不启动 git 子进程。
 * 这样在限制子进程管道的沙箱里也能工作。
 */
function readHeadCommit() {
  const gitDir = join(root, '.git');
  let head = '';
  try {
    head = readFileSync(join(gitDir, 'HEAD'), 'utf8').trim();
  } catch {
    return '';
  }
  if (!head.startsWith('ref:')) return head; // detached HEAD 里直接就是 sha
  const ref = head.slice(4).trim();
  try {
    return readFileSync(join(gitDir, ref), 'utf8').trim();
  } catch {
    // 引用可能被 pack 进 packed-refs
  }
  try {
    for (const line of readFileSync(join(gitDir, 'packed-refs'), 'utf8').split('\n')) {
      const [sha, name] = line.trim().split(' ');
      if (name === ref && sha) return sha;
    }
  } catch {
    // 没有 packed-refs
  }
  return '';
}

let versionSource = { type: 'npm' };
if (sourceArg === 'git') {
  const explicit = process.argv.find(a => a.startsWith('--commit='))?.split('=')[1];
  const commit = explicit || readHeadCommit();
  if (!COMMIT.test(commit)) {
    console.log('FAIL  取不到当前 commit：先 git commit，或用 --commit=<sha> 显式指定');
    process.exit(1);
  }
  versionSource = { type: 'git', url: `${repoUrl}.git`, commit };
  console.log(`source = git @ ${commit.slice(0, 7)}`);
} else {
  console.log('source = npm');
}

const doc = {
  format: 1,
  title: { en: 'dsh-threejs-campus index', zh: 'dsh-threejs-campus 插件源' },
  description: {
    en: 'Personal index for the Three.js campus builder plugin.',
    zh: 'Three.js 校园 3D 建模插件的个人索引。',
  },
  metadata: {
    categories: { tools: { title: { en: 'Tools', zh: '工具与能力' } } },
    labels: {},
    sortKeys: {},
  },
  plugins: [
    {
      name: pkg.name,
      title: { en: 'Three.js campus builder', zh: 'Three.js 校园 3D 建模' },
      description: {
        en: 'Build an interactive Three.js 3D campus model from a building data table: '
          + 'single-file HTML with click-to-inspect, floor explode, layer toggles and time-of-day '
          + 'lighting, plus satellite-image, layout-check and structure-check scripts.',
        zh: pkg.description,
      },
      icon: './icon.svg',
      author: pkg.author,
      homepage: pkg.homepage,
      repository: { url: repoUrl },
      metadata: {
        category: 'tools',
        keywords: ['threejs', '3d', 'campus', 'digital-twin'],
      },
      versions: [
        {
          version: pkg.version,
          publishTimestamp,
          // npm 与 git 二选一：npm 需已发布且账号允许发布；
          // git 固定当前 commit，不依赖 registry。
          source: versionSource,
          engines: { dsh: pkg.engines.dsh },
        },
      ],
    },
  ],
};

validate(doc);
if (problems.length) {
  console.log(`FAIL  生成的 JSON 不符合格式 1：`);
  for (const problem of problems) console.log('  ' + problem);
  process.exit(1);
}

mkdirSync(join(root, 'market'), { recursive: true });
writeFileSync(indexPath, JSON.stringify(doc, null, 2) + '\n', 'utf8');
console.log(`WROTE market/index.json  ${pkg.name}@${pkg.version}  ts=${publishTimestamp}`);
