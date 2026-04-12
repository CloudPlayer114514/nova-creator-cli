/**
 * SillyTavern 角色卡打包程序
 * 用法: node build-card.js <配置文件路径>
 * 示例: node build-card.js config.yaml
 *
 * 根据 config.yaml 在同目录生成 <name>.json
 * 依赖: Node.js 内置模块 (无需 npm install)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─────────────────────────────────────────────
// 简单 YAML 解析器
// ─────────────────────────────────────────────

function unquote(s) {
  s = String(s).trim();
  if (!s) return '';
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  const n = Number(s);
  if (!isNaN(n) && String(n) === s) return n;
  return s;
}

function parseYaml(yamlStr) {
  const rawLines = yamlStr.split('\n');
  const lines = [];
  // 预处理：去除注释
  for (let L of rawLines) {
    let inStr = false, escaped = false;
    for (let i = 0; i < L.length; i++) {
      const c = L[i];
      if (escaped) { escaped = false; continue; }
      if (c === '\\') { escaped = true; continue; }
      if (c === '"' || c === "'") inStr = !inStr;
      if (!inStr && c === '#') { L = L.slice(0, i); break; }
    }
    if (L.trim()) lines.push(L);
  }

  const root = {};
  // 栈: {node, indent, isArr}
  const stack = [{ node: root, indent: -1 }];

  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    const indent = L.search(/\S/);
    const trimmed = L.trim();

    // 缩进回溯
    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    const parent = stack[stack.length - 1].node;
    const isArr = Array.isArray(parent);

    // 列表项
    if (trimmed.startsWith('-')) {
      const rest = trimmed.slice(1);
      const content = rest.trim();

      if (!content) {
        // 空列表项 `-`，后面跟嵌套对象
        const item = {};
        parent.push(item);
        stack.push({ node: item, indent });
        // 收集后续缩进更大的行
        const savedI = i;
        i++;
        while (i < lines.length) {
          const nextL = lines[i];
          const nextIndent = nextL.search(/\S/);
          if (nextIndent <= indent) { i--; break; }
          // 递归解析这一行
          const nextTrimmed = nextL.trim();
          if (nextTrimmed.startsWith('-')) {
            // 子列表项
            const subRest = nextTrimmed.slice(1).trim();
            if (!subRest) {
              const subItem = {};
              item[Object.keys(item).length] = subItem; // 索引列表
              stack.push({ node: subItem, indent: nextIndent });
            } else if (subRest.match(/^[^:]+:\s*/)) {
              const ci = subRest.indexOf(':');
              const k = subRest.slice(0, ci).trim();
              const v = unquote(subRest.slice(ci + 1).trim());
              item[k] = v;
            } else {
              item[Object.keys(item).length] = unquote(subRest);
            }
          } else {
            const cIdx = nextTrimmed.indexOf(':');
            if (cIdx !== -1) {
              const k = nextTrimmed.slice(0, cIdx).trim();
              const rv = nextTrimmed.slice(cIdx + 1).trim();
              if (!rv) {
                // 嵌套对象
                const nested = {};
                item[k] = nested;
                stack.push({ node: nested, indent: nextIndent });
              } else {
                item[k] = unquote(rv);
              }
            }
          }
          i++;
        }
        continue;
      } else if (content.match(/^[^:]+:\s*/)) {
        // inline对象: `- key: value key2: value2`
        const item = {};
        parent.push(item);
        // 逐个解析 key: value 对
        // content 格式: `comment: "玩家角色" content: xxx`
        // 先找第一个 `: `
        const firstColon = content.indexOf(':');
        const k = content.slice(0, firstColon).trim();
        const firstVal = unquote(content.slice(firstColon + 1).trim());
        item[k] = firstVal;
        // 剩余部分: ` content: xxx` → 递归处理
        const remaining = content.slice(firstColon + 1).trim();
        // 尝试匹配更多 key: value
        const kvRegex = /\s+([^:\s]+):\s*([^\n]*?)(?=\s+[^:\s]+:|$)/g;
        let m;
        while ((m = kvRegex.exec(' ' + remaining)) !== null) {
          const kk = m[1], vv = m[2];
          if (!item.hasOwnProperty(kk)) item[kk] = unquote(vv);
        }
        // 后续缩进行
        const savedI = i;
        i++;
        while (i < lines.length) {
          const nextL = lines[i];
          const nextIndent = nextL.search(/\S/);
          if (nextIndent <= indent) { i--; break; }
          const nextTrimmed = nextL.trim();
          if (nextTrimmed.startsWith('-')) {
            const subRest = nextTrimmed.slice(1).trim();
            if (!subRest) {
              const subItem = {};
              item[Object.keys(item).length] = subItem;
              stack.push({ node: subItem, indent: nextIndent });
            } else if (subRest.match(/^[^:]+:\s*/)) {
              const ci = subRest.indexOf(':');
              const k2 = subRest.slice(0, ci).trim();
              const v2 = unquote(subRest.slice(ci + 1).trim());
              item[k2] = v2;
            }
          } else {
            const cIdx = nextTrimmed.indexOf(':');
            if (cIdx !== -1) {
              const k2 = nextTrimmed.slice(0, cIdx).trim();
              const rv = nextTrimmed.slice(cIdx + 1).trim();
              if (!rv) {
                const nested = {};
                item[k2] = nested;
                stack.push({ node: nested, indent: nextIndent });
              } else {
                item[k2] = unquote(rv);
              }
            }
          }
          i++;
        }
      } else {
        // 简单标量列表项
        parent.push(unquote(content));
      }
      continue;
    }

    // 键值对
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const rawVal = trimmed.slice(colonIdx + 1).trim();

    if (!rawVal) {
      // 无值键：检查下一行的缩进来判断是块标量还是嵌套结构
      // 只有当下一行缩进大于当前键的缩进时，才当作嵌套处理
      let nextL = null, nextIndent = -1;
      let j = i + 1;
      while (j < lines.length && !nextL) {
        if (lines[j].trim()) { nextL = lines[j]; nextIndent = nextL.search(/\S/); }
        j++;
      }

      if (!nextL || nextIndent <= indent) {
        // 同级键或文件结束 → 空字符串
        parent[key] = '';
      } else if (nextL.trim() === '|' || nextL.trim() === '>') {
        // 块标量
        const blockLines = [nextL.trim()];
        let k = j;
        while (k < lines.length) {
          const bl = lines[k];
          if (!bl.trim()) { k++; continue; }
          const bi = bl.search(/\S/);
          if (bi <= indent) break;
          blockLines.push(bl.trim());
          k++;
        }
        parent[key] = blockLines.slice(1).join('\n');
        i = k - 1;
      } else if (nextL.trim().startsWith('-')) {
        // 嵌套列表
        const arr = [];
        let k = j - 1;
        while (k < lines.length) {
          const bl = lines[k];
          if (!bl.trim()) { k++; continue; }
          const bi = bl.search(/\S/);
          if (bi <= indent) break;
          const trimmed = bl.trim();
          if (!trimmed.startsWith('-')) break; // 同级非列表键
          const rest = trimmed.slice(1).trim();
          if (!rest) {
            arr.push({});
          } else if (rest.match(/^[^:]+:\s*/)) {
            // inline对象
            const ci = rest.indexOf(':');
            const item = {};
            item[rest.slice(0, ci).trim()] = unquote(rest.slice(ci + 1).trim());
            arr.push(item);
            // 后续缩进行继续填充此 item
            const savedK = k;
            k++;
            while (k < lines.length) {
              const bl2 = lines[k];
              if (!bl2.trim()) { k++; continue; }
              const bi2 = bl2.search(/\S/);
              if (bi2 <= indent) { k--; break; }
              const t2 = bl2.trim();
              if (t2.startsWith('-')) break;
              const ci2 = t2.indexOf(':');
              if (ci2 !== -1) {
                item[t2.slice(0, ci2).trim()] = unquote(t2.slice(ci2 + 1).trim());
              }
              k++;
            }
          } else {
            arr.push(unquote(rest));
          }
          k++;
        }
        parent[key] = arr;
        i = k - 1;
      } else {
        // 嵌套对象：先推进栈，然后让循环自然处理（不在这里i=j-1）
        const nested = {};
        parent[key] = nested;
        stack.push({ node: nested, indent });
      }
    } else {
      parent[key] = unquote(rawVal);
    }
  }

  return root;
}

// ─────────────────────────────────────────────
// 文件操作
// ─────────────────────────────────────────────

function readFile(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf-8');
  } catch (e) {
    console.error(`读取文件失败: ${filePath}`);
    throw e;
  }
}

function resolveFromConfig(filePath, configDir) {
  const normalized = path.normalize(filePath);
  return path.isAbsolute(normalized) ? normalized : path.resolve(configDir, normalized);
}

// ─────────────────────────────────────────────
// 角色卡构建
// ─────────────────────────────────────────────

const POS_MAP = {
  'before_char': 0, 'after_char': 1,
  'before_em': 5, 'after_em': 6,
  'before_an': 2, 'after_an': 3, 'at_depth': 4
};

function createEntryTemplate() {
  return {
    keys: [], secondary_keys: [], constant: true, selective: true, use_regex: true,
    extensions: {
      exclude_recursion: false, probability: 100, useProbability: true,
      selectiveLogic: 0, group: "", group_override: false, group_weight: 100,
      prevent_recursion: false, delay_until_recursion: false,
      scan_depth: null, match_whole_words: null, use_group_scoring: false,
      case_sensitive: null, automation_id: "", vectorized: false,
      sticky: 0, cooldown: 0, delay: 0,
      match_persona_description: false, match_character_description: false,
      match_character_personality: false, match_character_depth_prompt: false,
      match_scenario: false, match_creator_notes: false,
      triggers: [], ignore_budget: false
    }
  };
}

function buildEntry(config, index, configDir) {
  const entry = createEntryTemplate();
  entry.id = index;
  entry.comment = config.comment || '';
  entry.content = config.content ? readFile(resolveFromConfig(config.content, configDir)) : '';
  entry.enabled = config.enabled ?? true;
  entry.position = config.position ?? 'after_char';
  entry.insertion_order = config.insertion_order ?? 100;
  entry.extensions.position = POS_MAP[entry.position] ?? 0;
  entry.extensions.display_index = index;
  entry.extensions.depth = config.depth ?? 4;
  entry.extensions.role = config.role ?? 0;
  if (entry.comment && entry.comment.includes('[InitVar]')) entry.constant = false;
  return entry;
}

function buildRegexScripts(statusBarPath, configDir) {
  const scripts = [
    {
      id: '9698c545-91a1-42c1-a4d5-486057de5d7a',
      scriptName: '对AI隐藏状态栏', disabled: false, runOnEdit: true,
      findRegex: '<StatusPlaceHolderImpl/>', replaceString: '',
      trimStrings: [], placement: [2], substituteRegex: 0,
      minDepth: null, maxDepth: null, markdownOnly: false, promptOnly: true
    },
    {
      id: 'fc3d2d10-c7bc-41b8-8eb5-6d36151134c2',
      scriptName: '去除更新变量', disabled: false, runOnEdit: true,
      findRegex: '/<UpdateVariable>[\\s\\S]*?<\\/UpdateVariable>/gm',
      replaceString: '', trimStrings: [], placement: [2],
      substituteRegex: 0, minDepth: null, maxDepth: null,
      markdownOnly: true, promptOnly: true
    }
  ];
  if (statusBarPath) {
    const content = readFile(resolveFromConfig(statusBarPath, configDir));
    scripts.push({
      id: '0a826eea-6150-4ef8-b31b-0f10f6f12053',
      scriptName: '状态栏', findRegex: '<StatusPlaceHolderImpl/>',
      replaceString: '```\n' + content + '\n```',
      trimStrings: [], placement: [2], disabled: false,
      markdownOnly: true, promptOnly: false,
      runOnEdit: true, substituteRegex: 0, minDepth: null, maxDepth: 2
    });
  }
  return scripts;
}

function buildTavernHelperScripts() {
  return [{
    type: 'script', value: {
      id: '1f84fa2d-cd60-4015-be1b-cc801a8092be',
      name: 'MVU Beta 脚本',
      content: "import 'https://testingcf.jsdelivr.net/gh/MagicalAstrogy/MagVarUpdate@beta/artifact/bundle.js'",
      info: '',
      buttons: [
        { name: '重新处理变量', visible: true },
        { name: '重新读取初始变量', visible: false },
        { name: '清除旧楼层变量', visible: false }
      ],
      data: {
        '是否显示变量更新错误': '是',
        '构建信息': new Date().toISOString() + ' (sillytavern-card-crafter)'
      },
      enabled: true
    }
  }];
}

function buildCharacterCard(configPath) {
  const cfg = parseYaml(readFile(configPath));
  const configDir = path.dirname(path.resolve(configPath));

  const fields = {};
  for (const [k, v] of Object.entries(cfg.fields || {})) {
    fields[k] = (typeof v === 'string' && v) ? readFile(resolveFromConfig(v, configDir)) : '';
  }

  const entries = [];
  const entryList = cfg.character_book?.entries || [];
  if (Array.isArray(entryList)) {
    entryList.forEach((ec, idx) => entries.push(buildEntry(ec, idx, configDir)));
  }

  const now = new Date();
  const createDate = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()} @${now.getHours()}h ${now.getMinutes()}m ${now.getSeconds()}s ${now.getMilliseconds()}ms`;
  const name = cfg.name || '未命名';

  return {
    name,
    description: fields.description || '',
    personality: fields.personality || '',
    scenario: fields.scenario || '',
    first_mes: fields.first_mes || '',
    mes_example: fields.mes_example || '',
    creatorcomment: '',
    avatar: 'none',
    talkativeness: cfg.extensions?.talkativeness ?? '0.5',
    fav: cfg.extensions?.fav ?? false,
    tags: [],
    spec: 'chara_card_v3',
    spec_version: '3.0',
    data: {
      name,
      description: fields.description || '',
      personality: fields.personality || '',
      scenario: fields.scenario || '',
      first_mes: fields.first_mes || '',
      mes_example: fields.mes_example || '',
      creator_notes: fields.creator_notes || '',
      system_prompt: fields.system_prompt || '',
      post_history_instructions: fields.post_history_instructions || '',
      tags: [],
      creator: cfg.creator || '',
      character_version: cfg.character_version || '',
      alternate_greetings: [],
      extensions: {
        talkativeness: cfg.extensions?.talkativeness ?? '0.5',
        fav: cfg.extensions?.fav ?? false,
        world: cfg.extensions?.world || name,
        depth_prompt: { prompt: '', depth: 4, role: 'system' },
        regex_scripts: buildRegexScripts(cfg.extensions?.status_bar, configDir),
        TavernHelper_scripts: buildTavernHelperScripts()
      },
      group_only_greetings: [],
      character_book: { entries, name: cfg.character_book?.name || name }
    },
    create_date: createDate
  };
}

// ─────────────────────────────────────────────
// 主入口
// ─────────────────────────────────────────────

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('用法: node build-card.js <配置文件路径>');
  console.error('示例: node build-card.js config.yaml');
  process.exit(1);
}

try {
  console.log(`正在读取配置文件: ${args[0]}`);
  const card = buildCharacterCard(args[0]);
  const configDir = path.dirname(path.resolve(args[0]));
  const outputPath = path.join(configDir, `${card.name}.json`);
  fs.writeFileSync(outputPath, JSON.stringify(card, null, 2), 'utf-8');
  console.log(`✓ 角色卡已成功生成: ${outputPath}`);
} catch (error) {
  console.error('构建失败:', error.message);
  process.exit(1);
}
