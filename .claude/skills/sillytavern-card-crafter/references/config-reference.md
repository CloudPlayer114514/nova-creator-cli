# config.yaml 结构参考

`config.yaml` 是 build-card.js 的中央清单文件，负责将各源文件路径映射到角色卡字段。

---

## 顶层字段

```yaml
# 基础信息
name: 作品名称           # 输出文件名（不含扩展名）
creator: "作者名"
character_version: "版本号"
```

---

## fields（字段映射）

值为相对于 config.yaml 的相对路径：

| 字段 | 说明 | 示例 |
|------|------|------|
| `description` | 角色设定（通常为 xyaml） | `作品/作品名/角色设定.xyaml` |
| `personality` | 性格描述 | `""` |
| `scenario` | 场景/世界观 | `""` |
| `first_mes` | 开场白 | `作品/作品名/开场白.md` |
| `mes_example` | 对话示例 | `""` |
| `creator_notes` | 作者备注 | `""` |
| `system_prompt` | 系统提示 | `""` |
| `post_history_instructions` | 后续历史指令 | `""` |

---

## extensions（扩展字段）

```yaml
extensions:
  talkativeness: "0.5"   # 健谈程度，0-1 浮点数
  fav: false              # 是否收藏
  world: 作品名称         # 世界设定名
  status_bar: 作品/作品名/状态栏.html   # 可选，状态栏文件路径
```

---

## character_book（角色书配置）

```yaml
character_book:
  name: 作品名称

  entries:
    # [InitVar]初始化条目 - 默认关闭
    - comment: "[InitVar]初始化"
      content: 作品/作品名/变量初始化.xyaml
      enabled: false
      position: before_char
      insertion_order: 100
      depth: 4
      role: 0

    # 变量更新规则
    - comment: "变量更新规则"
      content: 作品/作品名/变量更新规则.xyaml
      enabled: true
      position: at_depth
      insertion_order: 1
      depth: 1
      role: 0

    # 背景设定
    - comment: "背景设定"
      content: 作品/作品名/背景设定.xyaml
      enabled: true
      position: before_char
      insertion_order: 1
      depth: 4
      role: 0

    # 玩家角色
    - comment: "玩家角色_{{user}}"
      content: 作品/作品名/玩家角色_{{user}}.xyaml
      enabled: true
      position: before_char
      insertion_order: 2
      depth: 4
      role: 0

    # 其他设定
    - comment: "其他设定"
      content: 作品/作品名/其他设定.xyaml
      enabled: true
      position: after_char
      insertion_order: 1
      depth: 4
      role: 0
```

---

## Position 值说明

| 值 | 含义 | position 值 |
|----|------|-------------|
| `before_char` | 角色定义之前 | 0 |
| `after_char` | 角色定义之后 | 1 |
| `at_depth` | 在指定深度插入 | 4 |

---

## Depth 值说明

| 值 | 含义 |
|----|------|
| 4 | 角色定义深度（主要设定） |
| 1 | @D系统（变量处理） |

---

## role 值说明

| 值 | 含义 |
|----|------|
| 0 | @D系统 |

---

## 关键规则

1. 所有 `content` 路径相对于 config.yaml 文件位置
2. `name` 字段值用于生成输出文件名 `<name>.json`
3. `fields.description` 对应角色设定内容（通常为 xyaml 格式）
4. `fields.first_mes` 对应开场白内容
5. `enabled: false` 的条目不会在角色书中激活
6. `insertion_order` 数值小的先插入
