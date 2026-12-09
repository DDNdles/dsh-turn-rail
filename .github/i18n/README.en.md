<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/hero-en-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="../assets/hero-en.svg" />
  <img alt="dsh-turn-rail" src="../assets/hero-en.svg" width="100%" />
</picture>
<p>
  <a href="../../LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/license-MIT-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="../../package.json"><img alt="Node >=20" src="https://img.shields.io/badge/node-%E2%89%A520-3A7BE0?style=flat-square&labelColor=24292F&logo=node.js&logoColor=white" /></a>
  <a href="../../package.json"><img alt="DSH 0.2.x" src="https://img.shields.io/badge/dsh-0.2.x-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="../../client.js"><img alt="Pure Client UI" src="https://img.shields.io/badge/surface-client_UI-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="../../package.json"><img alt="Zero Dependencies" src="https://img.shields.io/badge/dependencies-0-3A7BE0?style=flat-square&labelColor=24292F" /></a>
</p>
<p>
  <img alt="DeepSeek Harness" src="../assets/logo-dsh.png" width="22" height="22" align="absmiddle" />
  &nbsp;<strong>DeepSeek Harness</strong>
</p>
<p>
  <a href="../../README.md">简体中文</a> ·
  <strong>English</strong>
</p>
<p>
  <a href="#architecture">01 Architecture</a> &nbsp;&nbsp;
  <a href="#installation--usage">02 Installation &amp; Usage</a> &nbsp;&nbsp;
  <a href="#features--ui">03 Features &amp; UI</a> &nbsp;&nbsp;
  <a href="#ecosystem">04 Ecosystem</a> &nbsp;&nbsp;
  <a href="#repository-structure">05 Repository Structure</a>
</p>
</div>

A **native-styled day-grouped turn navigator rail** for **DeepSeek Harness (DSH)**. Preserves DSH's signature right-aligned horizontal tick style (thin `2px` ticks that expand leftward on hover and active state—never turning them into circles). When a conversation grows long, turns from the same calendar day automatically merge into a restrained, fixed **`3px`** horizontal bar. Hovering a merged day bar opens an interactive, scrollable list of every turn in that day with `HH:MM` timestamps for one-click jumping, while the most recent turns stay unfolded as native thin ticks—**pure client UI, zero external dependencies, ready out of the box**.

<p align="center">
  <img alt="dsh-turn-rail preview" src="../../docs/preview.svg" width="100%" />
</p>

> **Design Principles**: Runs 100% on the browser surface with **zero host modifications, zero external packages, and no build step**. Delegates navigation directly to DSH's native `TurnNavigator` handler (including lazy pagination via `loadThrough`), inherits light/dark tokens and narrow-viewport hiding, and cleanly restores the stock rail when disabled or uninstalled. See [LICENSE](../../LICENSE).

<img alt="01" src="../assets/route-01.svg" width="100%" />

## Architecture

| Layer | Core Components | Responsibility |
| --- | --- | --- |
| **Day-Grouping & Steering Engine** | `expandRailItems` + `groupTurnsIntoRailNodes` | Captures mid-turn `steering` messages with their own segmented response previews, timestamps, and direct DOM scroll; merges contiguous same-day entries into fixed `3px` right-aligned bars once total items exceed `collapseThreshold` (default `12`) |
| **3-Tier Timestamp Resolution** | `timeline.turns` + `eventSource` + `localStorage` LRU + read-only page prefetch | Reads exact `turn/start` epoch timestamps from loaded session events, caches them in a bounded LRU store, and gently prefetches timestamps for older unloaded turns via read-only `remote.session.page` without disturbing scroll position |
| **Non-Invasive Mounting** | Native `.slot` host + React fiber sync + `MutationObserver` | Mounts inside DSH's existing `TurnNavigator` `.slot` to inherit viewport measurements and responsive container queries, while delegating every click straight to DSH's native `onNavigate` |
| **Interactive Popovers** | Close-intent delay + 16px hover bridge + viewport clamping | Merged day bars open a scrollable turn picker (`HH:MM` + prompt + active turn highlight); single ticks show prompt title, 3-line response preview, `idx of total`, and full timestamp |

<img alt="02" src="../assets/route-02.svg" width="100%" />

## Installation & Usage

### Requirements

| Dependency | Requirement | Notes |
| --- | --- | --- |
| <img alt="DSH" src="../assets/logo-dsh.png" width="16" height="16" align="absmiddle" /> DeepSeek Harness | `>= 0.2.2-rc.1 < 0.3.0` | Works on both Web and Desktop clients |
| Node.js | `>= 20.0.0` | Pure ESM client plugin, zero dependencies, no build step |
| [`dsh-active-top`](https://github.com/DDNdles/dsh-active-top) · [`dsh-sidebar-chat`](https://github.com/DDNdles/dsh-sidebar-chat) (optional) | — | Composes cleanly with left-sidebar auto-float and right-sidebar chat views |

### Install

Download the latest `dsh-turn-rail-0.1.6.tgz` from [Releases](https://github.com/DDNdles/dsh-turn-rail/releases), or pack from source:

```bash
git clone https://github.com/DDNdles/dsh-turn-rail.git
cd dsh-turn-rail
npm test
npm pack --pack-destination ~/.dsh/plugin-cache
```

**Option 1: CLI / Web profile**

```bash
dsh plugin --profile web add ~/.dsh/plugin-cache/dsh-turn-rail-0.1.6.tgz
```

**Option 2: Desktop client**

Open **Settings → Plugins → Install from file** and pick the `.tgz` archive, or run the bundled CLI after closing Desktop:

```powershell
& "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" plugin --profile desktop add "$env:USERPROFILE\.dsh\plugin-cache\dsh-turn-rail-0.1.6.tgz"
```

<img alt="03" src="../assets/route-03.svg" width="100%" />

## Features & UI

| Feature | Surface | Behavior |
| --- | --- | --- |
| **Native-Style Day Bars** | Chat right rail | Preserves DSH's right-aligned horizontal bar aesthetic; merges busy days into restrained fixed `3px` bars with matching `8px` spacing once a conversation exceeds 12 turns |
| **Interactive Day Popover** | Left of hovered bar | Displays a meaningful day headline (skipping bare slash commands like `/compact`), date & time range, turn count, and clickable `HH:MM` rows |
| **Recent Native Ticks** | Bottom of rail / short chats | Keeps the latest day (up to 5 turns) or most recent 3 turns unfolded as native `2px` ticks; hover shows prompt, 3-line response preview, `83 of 84`, and full date/time |
| **Mid-Turn Steering Messages** | Long-running turns | Automatically indexes mid-turn `steering` inputs with segmented reply previews, per-message active highlighting, and direct scroll-to-message (even within a single-turn session) |
| **Lazy History Jump** | Long multi-day chats | Delegates directly to DSH's native `onNavigate`, seamlessly paging unloaded history via `loadThrough` with a subtle pulse indicator |
| **Themes & 8 Locales** | Client UI | Native `--dsw-alias-*` light/dark support, narrow-viewport container hiding, and 8 locales (`zh / en / ja / de / es / fr / pt / ru`) |

<img alt="04" src="../assets/route-04.svg" width="100%" />

## Ecosystem

- **With [`dsh-active-top`](https://github.com/DDNdles/dsh-active-top)**: Keep active projects and chats pinned to the top of the left sidebar while `dsh-turn-rail` keeps long multi-day transcripts navigable on the right.
- **With [`dsh-sidebar-chat`](https://github.com/DDNdles/dsh-sidebar-chat)**: Multi-instance safe—tracks every mounted `TurnNavigator` independently.
- **Runtime Debug Bridge**: Exposes `globalThis.__DSH_TURN_RAIL__` with `getSettings()`, `updateSettings(patch)`, `resetSettings()`, `getState()`, and `refresh()`.

<img alt="05" src="../assets/route-05.svg" width="100%" />

## Repository Structure

```text
dsh-turn-rail/
├── index.js                  # Cordis host shim shipping ./client to the browser
├── client.js                 # Core client plugin: day grouping, timestamp cache/prefetch, Antigravity-style rail & popovers
├── cordis.patch.yml          # Cordis bundle declaration
├── icon.svg                  # 64×64 native horizontal tick-to-bar fold icon
├── locale/                   # 8 DSH UI locales (zh / en / ja / de / es / fr / pt / ru)
├── docs/                     # Plugin detail docs & vector previews (DETAIL.zh.md / DETAIL.md / preview*.svg)
├── test.mjs                  # Zero-dependency Node unit & DOM integration test suite
└── package.json              # DSH bundle metadata
```

<details>
<summary>Advanced runtime settings (`__DSH_TURN_RAIL__`)</summary>

| Key | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Master toggle; disabling immediately unmounts custom rails and restores stock `TurnNavigator` |
| `collapseThreshold` | `12` | Minimum turn count before day-level folding activates (below this, every turn stays a native `2px` tick) |
| `minGroupSize` | `2` | Minimum turns in a day to merge into a thickened bar (single-turn days stay thin ticks) |
| `recentUnfoldedCount` | `3` | Recent turns kept unfolded as native thin ticks at the bottom when the latest day itself is long |
| `maxLatestDayUnfolded` | `5` | Keep the entire latest day unfolded as native ticks when it has at most this many turns |
| `pillHeight` | `3` | Fixed height of merged day bars in px (restrained thickness vs native `2px` ticks) |
| `prefetchUnloadedTimes` | `true` | Background read-only pagination to resolve timestamps for unloaded turns (cached in LRU `localStorage`) |

</details>
