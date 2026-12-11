/**
 * dsh-threejs-campus —— 内置技能 `threejs-campus` 的 provider。
 *
 * 为什么是一个独立子路径插件（`dsh-threejs-campus/skill`）而不是主入口：
 * 这个包只提供「技能 + 脚本」，没有模型工具、没有 Web 面板。把技能单独作为
 * 一行 Cordis 插件，装不装、开关哪一行都清晰，主入口可以完全不写。
 *
 * 关键设计：
 * - 每次 list() 重读 SKILL.md：改文档立即生效，不必重装插件。
 * - rank 600（内置技能档位）：用户自己 skills 目录里的同名技能 rank 更低，会优先，
 *   所以本插件永远不会盖掉用户的本地版本。
 * - resourceBase 指向技能目录：SKILL.md 里 `references/…`、`templates/…`、`scripts/…`
 *   这些相对路径因此可以被正确解析。
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/** 技能标识；必须 kebab-case，且与 SKILL.md frontmatter 的 name 一致。 */
const SKILL_NAME = 'threejs-campus';
/** provider 名；同一层里重名会被警告，故加后缀区分。 */
const PROVIDER_NAME = 'threejs-campus-bundled-skill';

const SKILL_URL = new URL('../skills/threejs-campus/SKILL.md', import.meta.url);
const SKILL_DIR = fileURLToPath(new URL('../skills/threejs-campus/', import.meta.url));
const RESOURCE_BASE = { kind: 'directory', path: SKILL_DIR };

/** 内置技能的优先级；低于用户本地技能（项目 100–500），高于其他捆绑来源。 */
const BUNDLED_RANK = 600;
const INVOCATION = { modelInvocable: true, userInvocable: true };

/** 仅当 SKILL.md 读不到 description 时使用。 */
const FALLBACK_DESCRIPTION =
  '用一张数据表生成可交互的 Three.js 校园 3D 模型（单文件 HTML）：'
  + '点击建筑看信息、拖滑杆拆楼层、图层开关、时钟调光照；'
  + '含取卫星图、校核布局、检查结构的脚本。';

/**
 * 切出 YAML frontmatter。只识别扁平的 `key: value`，值可带引号；
 * 其它写法跳过而不是猜。换行风格由起始分隔符决定，兼容 Windows 的 CRLF。
 * @param {string} source
 * @returns {{ fields: Record<string, string>, body: string }}
 */
function parseSkillDocument(source) {
  const newline = source.startsWith('---\r\n') ? '\r\n' : '\n';
  const opening = `---${newline}`;
  if (!source.startsWith(opening)) return { fields: {}, body: source };
  const closing = `${newline}---${newline}`;
  const end = source.indexOf(closing, opening.length);
  if (end === -1) return { fields: {}, body: source };

  /** @type {Record<string, string>} */
  const fields = {};
  for (const line of source.slice(opening.length, end).split(newline)) {
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/u.exec(line);
    if (match === null) continue;
    const value = match[2].trim().replace(/^(['"])([\s\S]*)\1$/u, '$2');
    if (value !== '') fields[match[1]] = value;
  }
  return { fields, body: source.slice(end + closing.length) };
}

/**
 * 每次发现都读一遍文件，编辑 SKILL.md 无需重装。
 * 读取失败直接抛：宿主会记为 provider skipped，可诊断；
 * 返回空列表则看不出区别。
 * @param {AbortSignal} [signal]
 */
async function loadSkillDocument(signal) {
  const source = await readFile(SKILL_URL, {
    encoding: 'utf8',
    ...(signal ? { signal } : {}),
  });
  const { fields, body } = parseSkillDocument(source);

  const candidate = {
    name: SKILL_NAME,
    description: fields.description ?? FALLBACK_DESCRIPTION,
    ...(fields.whenToUse !== undefined ? { whenToUse: fields.whenToUse } : {}),
    invocation: INVOCATION,
    provider: PROVIDER_NAME,
    source: 'bundled',
    resourceBase: RESOURCE_BASE,
    rank: BUNDLED_RANK,
    locator: SKILL_URL,
    path: fileURLToPath(SKILL_URL),
    metadata: fields,
  };
  return { candidate, content: body };
}

const skillProvider = {
  name: PROVIDER_NAME,
  /** @param {{ signal?: AbortSignal }} [options] */
  async list(options = {}) {
    const { candidate } = await loadSkillDocument(options.signal);
    return [candidate];
  },
  /** @param {{ name: string }} selected @param {{ signal?: AbortSignal }} [options] */
  async get(selected, options = {}) {
    if (selected.name !== SKILL_NAME) return undefined;
    const { candidate, content } = await loadSkillDocument(options.signal);
    return { ...candidate, content };
  },
};

/** 该行自身不消费任何服务，只在技能服务就绪时注册 provider。 */
export const inject = [];
export const name = 'dsh-threejs-campus-skill';

/**
 * @param {any} ctx
 */
export function apply(ctx) {
  ctx.inject(['skills'], (skillCtx) => {
    skillCtx.skills.registerProvider(() => skillProvider);
  });
}