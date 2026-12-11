#!/usr/bin/env node
/**
 * 一条命令自证：模板可加载、数据布局无重叠、结构检查通过。
 *
 *   node scripts/selftest.mjs
 *   node scripts/selftest.mjs --python C:\path\to\python.exe
 *
 * 输出 PASS/WARN/FAIL 汇总，退出码 0 = 无 FAIL。
 *
 * 注意：子进程用 stdio:'inherit'，退出码是唯一判据。这样在限制管道 stdio 的
 * 沙箱里也能跑（管道捕获会 EPERM），同时不吞掉脚本自己的可读输出。
 * 本脚本只做静态与数据检查；渲染效果仍需在浏览器里人眼确认。
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
/** 技能本体在 skills/threejs-campus/，本脚本在包根的 scripts/ 下。 */
const skill = join(here, '..', 'skills', 'threejs-campus');
const tpl = join(skill, 'templates', 'index.html');
const example = join(skill, 'templates', 'example-data.js');

const results = [];
function record(name, state, detail) {
  results.push({ name, state });
  const tag = state === 'pass' ? 'PASS' : state === 'warn' ? 'WARN' : 'FAIL';
  console.log(`${tag}  ${name}${detail ? '  — ' + detail : ''}`);
}

function heading(text) {
  console.log(`\n--- ${text} ---`);
}

/**
 * 跑一个技能脚本，输出直接透传。
 * @returns {{status: number|null, error?: string}}
 */
function run(python, script, args) {
  const result = spawnSync(python, [join(skill, 'scripts', script), ...args], {
    cwd: skill,
    stdio: 'inherit',
  });
  return { status: result.status, error: result.error?.code };
}

/** 找可用的 Python：--python 优先，其次 DSH_PYTHON，最后试常见命令。 */
function resolvePython() {
  const index = process.argv.indexOf('--python');
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  if (process.env.DSH_PYTHON) return process.env.DSH_PYTHON;
  for (const candidate of ['python', 'python3', 'py']) {
    const probe = spawnSync(candidate, ['-c', 'import PIL'], { stdio: 'ignore' });
    if (probe.status === 0) return candidate;
  }
  return null;
}

// 1. 模板存在且自洽
heading('模板');
const tplOk = existsSync(tpl);
if (!tplOk) {
  record('模板存在', 'fail', tpl);
} else {
  const html = readFileSync(tpl, 'utf8');
  const hasModule = /<script type="module">[\s\S]*?<\/script>/.test(html);
  const hasData = /CAMPUS_DATA\s*=\s*\[/.test(html);
  const hasImportmap = /importmap/.test(html);
  const buildings = (html.match(/\{\s*id\s*:/g) ?? []).length;
  record('模板结构完整', hasModule && hasData && hasImportmap ? 'pass' : 'fail',
    `建筑 ${buildings} 栋`);
}

// 2. Python 与 Pillow
const python = resolvePython();
record('Python + Pillow 可用', python === null ? 'fail' : 'pass', python ?? '未找到');

if (python !== null) {
  // 3. 数据布局
  heading('数据布局（plan_check.py）');
  const plan = run(python, 'plan_check.py', [tpl, '-o', join(tmpdir(), 'dsh-threejs-campus-selftest-plan.png')]);
  if (plan.status === 0) record('模板数据布局', 'pass');
  else record('模板数据布局', 'fail', plan.error ? `无法启动：${plan.error}` : `退出码 ${plan.status}`);

  // 4. 结构检查
  heading('结构检查（lint_model.py）');
  const lint = run(python, 'lint_model.py', [tpl]);
  if (lint.status === 0) record('模板结构检查', 'pass');
  else if (lint.status === 2) record('模板结构检查', 'warn', '仅有 WARN');
  else record('模板结构检查', 'fail', lint.error ? `无法启动：${lint.error}` : `退出码 ${lint.status}`);

  // 5. 真实案例数据
  if (existsSync(example)) {
    heading('案例数据（19 栋）');
    const ex = run(python, 'plan_check.py', [example, '-o', join(tmpdir(), 'dsh-threejs-campus-selftest-example.png')]);
    if (ex.status === 0) record('案例数据布局', 'pass');
    else record('案例数据布局', 'fail', ex.error ? `无法启动：${ex.error}` : `退出码 ${ex.status}`);
  }
}

// 汇总
const failed = results.filter(r => r.state === 'fail');
const warned = results.filter(r => r.state === 'warn');
console.log('');
if (failed.length === 0) {
  const tail = warned.length ? `，${warned.length} 项 WARN` : '';
  console.log(`自检通过（${results.length} 项${tail}）。渲染效果仍需在浏览器中确认。`);
  process.exit(0);
}
console.log(`自检失败：${failed.map(r => r.name).join('、')}`);
process.exit(1);