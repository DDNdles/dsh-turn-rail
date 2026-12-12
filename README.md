<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/hero.svg" />
  <img alt="dsh-turn-rail" src=".github/assets/hero.svg" width="100%" />
</picture>
<p>
  <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/license-MIT-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="package.json"><img alt="Node >=20" src="https://img.shields.io/badge/node-%E2%89%A520-3A7BE0?style=flat-square&labelColor=24292F&logo=node.js&logoColor=white" /></a>
  <a href="package.json"><img alt="DSH 0.2.x" src="https://img.shields.io/badge/dsh-0.2.x-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="client.js"><img alt="Pure Client UI" src="https://img.shields.io/badge/surface-client_UI-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="package.json"><img alt="Zero Dependencies" src="https://img.shields.io/badge/dependencies-0-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="https://www.npmjs.com/package/@ddnoodles/dsh-turn-rail"><img alt="npm" src="https://img.shields.io/npm/v/@ddnoodles/dsh-turn-rail?style=flat-square&labelColor=24292F&color=3A7BE0&logo=npm&logoColor=white" /></a>
  <a href="https://github.com/DDNdles/dsh-turn-rail/releases"><img alt="Release" src="https://img.shields.io/github/v/release/DDNdles/dsh-turn-rail?style=flat-square&labelColor=24292F&color=3A7BE0&label=release" /></a>
</p>
<p>
  <img alt="DeepSeek Harness" src=".github/assets/logo-dsh.png" width="22" height="22" align="absmiddle" />
  &nbsp;<strong>DeepSeek Harness</strong>
</p>
<p>
  <strong>简体中文</strong> ·
  <a href=".github/i18n/README.en.md">English</a>
</p>
<p>
  <a href="#核心架构">01 核心架构</a> &nbsp;&nbsp;
  <a href="#安装与使用">02 安装与使用</a> &nbsp;&nbsp;
  <a href="#能力与界面">03 能力与界面</a> &nbsp;&nbsp;
  <a href="#生态联动">04 生态联动</a> &nbsp;&nbsp;
  <a href="#仓库结构">05 仓库结构</a>
</p>
</div>

面向 **DeepSeek Harness (DSH)** 的对话侧边时间轴插件。单条提问显示为圆点，折叠的日期分组显示为等高的竖向圆角条。滚动或跳转到另一组时，时间轴自动展开当前组并收起上一组。悬停圆点可查看带 Markdown 格式的提问和回复摘要、轮次进度与时间。

<p align="center">
  <img alt="对话时间轴日聚合界面预览" src="docs/preview.zh.svg" width="100%" />
</p>

> **设计边界与原则**：插件完全运行在浏览器前端，**零宿主代码修改、零外部依赖、无需构建步骤、不篡改原生会话数据**。原生复用 DSH `TurnNavigator` 的跳转与未加载历史分页能力，同时支持亮暗主题与窄屏自动隐藏；停用或卸载即干净回收全部样式、监听器与 DOM 节点，瞬时恢复 DSH 原生导航条；完整许可见 [LICENSE](LICENSE)。

<img alt="01" src=".github/assets/route-01.svg" width="100%" />

## 核心架构

| 层级 | 核心组件 | 职责说明 |
| --- | --- | --- |
| **日聚合与中途插话补齐** | `expandRailItems` + `groupTurnsIntoRailNodes` | 收录中途插话（`steering`）及其分段回复摘要。总条目超过 `collapseThreshold`（默认 12）时，按本地自然日合并为等高圆角条，并跟随当前提问切换展开组 |
| **三级时间解析** | `timeline.turns` + `eventSource` + `localStorage` LRU + 只读分页预取 | 优先读取已加载会话的 `turn/start` 精确毫秒时间戳并持久化至本地 LRU 缓存；遇到仅存在于 `turnOutline` 的未加载旧轮次时，后台只读分页补齐时间戳并无缝拆分日期分组，不干扰主对话滚动状态 |
| **无侵入挂载** | 原生 `.slot` 复用 + Fiber 状态同步 + `MutationObserver` | 在 DSH 原生 `TurnNavigator` 的同一 `.slot` 容器中挂载新时间轴，自动继承 `--dsh-conversation-viewport-height`、`--dsh-composer-height` 与 `@container (max-width: 900px)` 响应规则，点击直接调用原生 `onNavigate` |
| **交互式悬停卡片** | 延迟关闭防抖 + 16px 隐形桥接 + 视口边界钳制 | 圆角条弹出可点击的轮次清单。圆点弹出提问、3 行回复摘要、进度与时间，并渲染加粗、斜体、行内代码等常见 Markdown 格式 |

<img alt="02" src=".github/assets/route-02.svg" width="100%" />

## 安装与使用

### 运行要求

| 依赖 | 要求 | 说明 |
| --- | --- | --- |
| <img alt="DSH" src=".github/assets/logo-dsh.png" width="16" height="16" align="absmiddle" /> DeepSeek Harness | `>= 0.2.2-rc.1 < 0.3.0` | 同时兼容 Web 与 Desktop 客户端 |
| Node.js | `>= 20.0.0` | 纯 ESM 客户端插件，零外部依赖、无需构建 |
| [`dsh-active-top`](https://github.com/DDNdles/dsh-active-top) · [`dsh-sidebar-chat`](https://github.com/DDNdles/dsh-sidebar-chat)（可选） | — | 左侧活跃置顶 + 主视图日聚合时间轴 + 右侧子智能体只读对话，互不冲突 |

### 安装插件

已发布至 npm（[`@ddnoodles/dsh-turn-rail`](https://www.npmjs.com/package/@ddnoodles/dsh-turn-rail)），推荐直接一键安装：

```bash
# CLI / Web profile
dsh plugin --profile web add @ddnoodles/dsh-turn-rail

# Desktop 客户端（退出 Desktop 后执行）
dsh plugin --profile desktop add @ddnoodles/dsh-turn-rail
```

可从 [Releases](https://github.com/DDNdles/dsh-turn-rail/releases) 下载已发布版本，也可从源码打包 `0.1.10`。

```bash
git clone https://github.com/DDNdles/dsh-turn-rail.git
cd dsh-turn-rail
npm test
npm pack --pack-destination ~/.dsh/plugin-cache
```

**方式一：CLI / Web profile 安装**

```bash
dsh plugin --profile web add ~/.dsh/plugin-cache/ddnoodles-dsh-turn-rail-0.1.11.tgz
```

**方式二：Desktop 客户端安装**

在客户端 **设置 → 插件 → 从文件安装** 中选择 `.tgz` 包，或在客户端退出后使用内置 CLI 安装并重启：

```powershell
& "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" plugin --profile desktop add "$env:USERPROFILE\.dsh\plugin-cache\ddnoodles-dsh-turn-rail-0.1.11.tgz"
```

安装重启后即刻自动生效，**无需任何配置**：
1. 短对话（`<= 12` 轮）逐条显示圆点，当前提问的圆点颜色更深。
2. 长对话（`> 12` 轮）按日期折叠。悬停圆角条可选择一条提问，点击圆角条可跳到该组首条提问。滚动和跳转都会切换展开组。

<img alt="03" src=".github/assets/route-03.svg" width="100%" />

## 能力与界面

| 界面 / 能力 | 位置 | 特性说明 |
| --- | --- | --- |
| **按天自动折叠** | 对话视图右侧时间轴 | 折叠组显示为 `4 × 18px` 竖向圆角条；展开提问使用同轴的 `6px` 正圆，相邻圆点中心相距 `12px` |
| **当日交互式悬停卡片** | 宽条左侧浮层 | 展示当日代表性标题（自动跳过 `/compact` 等纯指令）、日期与起止时间段、轮次数及可滚动点击的 `HH:MM` 轮次列表 |
| **圆点与详情卡** | 时间轴展开区 / 短对话 | 悬停可查看带行内 Markdown 的提问、3 行回复摘要、`83 / 84` 进度与完整日期时间 |
| **中途插话完整收录** | 任意长任务运行中 | 自动识别中途插话（`steering` 消息），为其生成独立圆点、分段回复预览与精确点击定位（仅有一轮也可显示时间轴） |
| **未加载历史按需直跳** | 跨日超长会话 | 完整透传 DSH 原生 `onNavigate`，点击尚未分页加载的早期轮次时自动触发 `loadThrough` 并在时间轴脉冲提示加载态 |
| **多语言与主题自适应** | 全局前端 | 完整支持 8 门 DSH 语言（`zh / en / ja / de / es / fr / pt / ru`）与原生 `--dsw-alias-*` 亮暗配色变量，窄屏自动隐藏 |

<img alt="04" src=".github/assets/route-04.svg" width="100%" />

## 生态联动

`dsh-turn-rail` 与 DSH 原生能力及其他社区插件**零硬依赖自然协同**：

- **与 [`dsh-active-top`](https://github.com/DDNdles/dsh-active-top) 协同**：左侧边栏专注将活跃项目与会话浮至最前，主聊天区右侧由 `dsh-turn-rail` 负责跨日长对话的时间轴收纳，双侧各司其职。
- **与 [`dsh-sidebar-chat`](https://github.com/DDNdles/dsh-sidebar-chat) 协同**：支持多实例挂载，主对话区与任意带有原生 `TurnNavigator` 的对话容器各自独立维护时间轴状态。
- **运行时调试桥接**：客户端挂载 `globalThis.__DSH_TURN_RAIL__`，提供 `getSettings()`、`updateSettings(patch)`、`resetSettings()`、`getState()` 与 `refresh()` 以便按需微调阈值或排查联调。

<img alt="05" src=".github/assets/route-05.svg" width="100%" />

## 仓库结构

```text
dsh-turn-rail/
├── index.js                  # Cordis 宿主垫片：声明插件包并向浏览器分发 ./client
├── client.js                 # 纯前端核心：日聚合算法、时间戳缓存与预取、Antigravity 风格时间轴与交互卡片
├── cordis.patch.yml          # Cordis bundle 声明
├── icon.svg                  # 64×64 原生横条按天折叠图标
├── locale/                   # 8 门 DSH 界面语言包（zh / en / ja / de / es / fr / pt / ru）
├── docs/                     # DSH 插件详情页文档与矢量预览图（DETAIL.zh.md / DETAIL.md / preview*.svg）
├── test.mjs                  # 零依赖 Node 单元测试与 DOM 集成测试
└── package.json              # DSH bundle 元数据
```

<details>
<summary>展开查看高级运行时参数（`__DSH_TURN_RAIL__`）</summary>

| 配置键 | 默认值 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 总开关；关闭后立即卸载自定义时间轴并恢复 DSH 原生导航条 |
| `collapseThreshold` | `12` | 超过该轮数时触发按天折叠 |
| `minGroupSize` | `2` | 折叠组的最小轮数 |
| `recentUnfoldedCount` | `3` | 在长对话末尾展开的最近轮数 |
| `maxLatestDayUnfolded` | `5` | 最新一天可整日展开的轮数上限，也用于同日较早提问附近的展开范围 |
| `prefetchUnloadedTimes` | `true` | 是否在后台只读分页补齐未加载旧轮次的时间戳（自动写入本地 LRU 缓存） |

</details>
