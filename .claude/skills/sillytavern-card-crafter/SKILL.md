---
name: sillytavern-card-crafter
description: "SillyTavern 角色卡创作技能。通过对话收集用户的角色设定需求，自动生成完整的 SillyTavern 角色卡 JSON 文件。当用户想要创建角色卡、需要生成 SillyTavern 角色、想要构建 AI 角色设定时激活。支持的场景：角色扮演设定创作、SillyTavern 角色导入包生成、从零开始设计角色人设。不需要额外工具即可完成全流程。"
---

# SillyTavern 角色卡创作 (sillytavern-card-crafter)

通过对话即可完成从需求到 SillyTavern 可用角色卡的全流程。

## 完整工作流

```
对话收集需求
    ↓
生成所有源文件（角色设定、开场白、背景、状态栏等）
    ↓
生成 config.yaml 配置清单
    ↓
运行 build-card.js 打包生成 JSON
    ↓
交付最终角色卡 JSON
```

## Step 1: 收集需求（对话中完成）

通过对话收集以下信息：

| 字段 | 是否必填 | 说明 |
|------|---------|------|
| 作品名称 | ✅ | 用于文件/目录命名 |
| 角色名称 | ✅ | 角色名 |
| 角色性别 | ✅ | |
| 角色年龄 | ✅ | |
| 世界观/背景 | ✅ | 简单描述，如"现代都市/奇幻异世界/科幻太空" |
| 角色定位/职业 | ✅ | 如"中世纪骑士/星际商人/校园学生" |
| 性格特征 | ✅ | 核心性格，简述 |
| 外观描述 | ✅ | 外貌发型穿着等 |
| 与{{user}}的关系 | ✅ | 初始关系设定 |
| 开场白场景 | ✅ | 在哪里/什么情境下开场 |
| 开场白篇幅 | 选填 | 简单(300-500字)/标准(500-800字)/复杂(800-1500字)，默认标准 |
| MVU动态变量 | 选填 | 是否需要变量系统，默认不需要 |
| 状态栏 | 选填 | 是否需要状态栏显示，默认不需要 |

**对话风格：** 模拟一个友好的角色卡创作助手，引导式提问，也可以接受用户一次性描述所有需求。

## Step 2: 生成源文件

在 workspace 下创建以下目录结构：

```
作品/<作品名称>/
├── 角色设定_<角色名>.xyaml
├── 开场白.md
├── 背景设定.xyaml          # 如果需要世界观
├── 状态栏.html             # 如果需要
├── 玩家角色_{{user}}.xyaml # 玩家角色设定
├── 变量初始化.xyaml        # 如果需要MVU
└── 变量更新规则.xyaml       # 如果需要MVU
```

### 文件内容规范

**角色设定** — 参考 `references/xyaml-format.md` 中的 `<character_information>` 模板，用中文填写所有字段。

**开场白** — 参考 `references/xyaml-format.md`，使用 `{{user}}` 代替"你"，包含场景描写+角色对话+互动引导，第三人称视角，篇幅按约定。

**背景设定** — 参考 `references/xyaml-format.md` 中的 `<kingdom>` 或 `<world_setting>` 模板。

**状态栏** — 简单HTML片段，CSS内联，变量用 `<span id="变量名">初始值</span>`。

**玩家角色** — 参考模板，简洁描述 {{user}} 的基本设定和与角色的关系。

## Step 3: 生成 config.yaml

在 `作品/<作品名称>/` 下创建 `config.yaml`。**所有 `fields` 和 `entries[].content` 路径都相对于 config.yaml 文件自身所在目录。**

```yaml
name: <作品名称>
creator: ""
character_version: "1.0"

fields:
  description: 角色设定_<角色名>.xyaml
  personality: ""
  scenario: ""
  first_mes: 开场白.md
  mes_example: ""
  creator_notes: ""
  system_prompt: ""
  post_history_instructions: ""

extensions:
  talkativeness: "0.5"
  fav: false
  world: <作品名称>
  # status_bar: 状态栏.html  # 有状态栏时取消注释

character_book:
  name: <作品名称>
  entries:
    - comment: "背景设定"
      content: 背景设定.xyaml
      enabled: true
      position: before_char
      insertion_order: 1
      depth: 4
      role: 0

    - comment: "玩家角色_{{user}}"
      content: 玩家角色_{{user}}.xyaml
      enabled: true
      position: before_char
      insertion_order: 2
      depth: 4
      role: 0
```

**根据实际需求调整：**
- 有状态栏 → 添加 `status_bar` 字段并创建状态栏文件
- 无背景设定 → 删除背景设定 entry 和文件
- 需要 MVU 变量系统 → 参考 `references/config-reference.md` 添加变量初始化和更新规则条目

## Step 4: 打包生成 JSON

```bash
node <skill脚本目录>/scripts/build-card.js 作品/<作品名称>/config.yaml
```

**要求：** Node.js 22+（内置 ESM 支持，无需安装额外依赖）

## Step 5: 交付

将生成的 JSON 文件路径告知用户，说明如何导入 SillyTavern：
1. 打开 SillyTavern
2. 导入角色 → 选择 JSON 文件
3. 开始使用

## 文件路径速查

- 打包脚本：`skills/sillytavern-card-crafter/scripts/build-card.js`
- xyaml格式参考：`skills/sillytavern-card-crafter/references/xyaml-format.md`
- config.yaml参考：`skills/sillytavern-card-crafter/references/config-reference.md`

## 常见问题

**Q: 用户只给了很简单的描述怎么办？**
A: 先用合理的默认设定填充基础字段，生成后让用户确认修改。不必等用户想好所有细节。

**Q: 生成的JSON导入SillyTavern报错？**
A: 常见原因：YAML文件有格式错误导致内容为空，或config.yaml中路径写错。先检查YAML语法。

**Q: 是否需要实现MVU变量系统？**
A: 默认不需要。只有用户明确要求时才生成 `变量初始化.xyaml` 和 `变量更新规则.xyaml`，并在config.yaml中添加对应entries。MVU是进阶功能。

**Q: 角色卡格式版本？**
A: 生成的是 `chara_card_v3` / `spec_version: 3.0`，这是当前SillyTavern最新格式。
