import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ALL_LANGS = ['zh', 'en', 'ja', 'de', 'es', 'fr', 'pt', 'ru'];

function loadClientModule() {
  let loaded = null;
  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWindow = globalThis.window;
  globalThis.window = {
    __ModuleLoader__: {
      load(spec) {
        loaded = spec;
      },
    },
  };
  const source = fs.readFileSync(path.join(__dirname, 'client.js'), 'utf8');
  try {
    vm.runInThisContext(source, { filename: 'client.js' });
  } finally {
    if (hadWindow) globalThis.window = prevWindow;
    else delete globalThis.window;
  }
  assert.ok(loaded && loaded.id === 'dsh-turn-rail', 'client.js must register id dsh-turn-rail');
  return loaded.factory((id) => {
    throw new Error(`Unexpected require(${id})`);
  });
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
    _map: map,
  };
}

class FakeElement {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.nodeType = 1;
    this.ownerDocument = ownerDocument;
    this.attributes = new Map();
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.listeners = new Map();
    this._textContent = '';
    this.scrollTop = 0;
    this.clientHeight = 300;
    this.scrollHeight = 300;
    this.classList = {
      toggle: (cls, force) => {
        const set = new Set((this.className || '').split(/\s+/).filter(Boolean));
        const shouldHave = force === undefined ? !set.has(cls) : Boolean(force);
        if (shouldHave) set.add(cls);
        else set.delete(cls);
        this.className = [...set].join(' ');
        return shouldHave;
      },
    };
  }

  get parentElement() {
    return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
  }

  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur === this.ownerDocument.body || cur === this.ownerDocument.head) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  get id() {
    return this.attributes.get('id') ?? '';
  }

  set id(val) {
    const prev = this.attributes.get('id');
    if (prev) this.ownerDocument._byId.delete(prev);
    this.attributes.set('id', String(val));
    if (val) this.ownerDocument._byId.set(String(val), this);
  }

  get className() {
    return this.attributes.get('class') ?? '';
  }

  set className(val) {
    this.attributes.set('class', String(val));
  }

  get textContent() {
    if (this.children.length === 0) return this._textContent;
    return this.children.map((c) => c.textContent).join('');
  }

  set textContent(val) {
    this._textContent = String(val);
    if (this.children.length > 0) {
      for (const c of this.children) c.parentNode = null;
      this.children = [];
    }
  }

  setAttribute(name, value) {
    if (name === 'id') {
      this.id = value;
      return;
    }
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  removeAttribute(name) {
    if (name === 'id') {
      const prev = this.attributes.get('id');
      if (prev) this.ownerDocument._byId.delete(prev);
    }
    this.attributes.delete(name);
  }

  appendChild(child) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.children.push(child);
    if (child.id) this.ownerDocument._byId.set(child.id, child);
    return child;
  }

  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    child.parentNode = null;
    if (child.id && this.ownerDocument._byId.get(child.id) === child) {
      this.ownerDocument._byId.delete(child.id);
    }
    return child;
  }

  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
  }

  removeEventListener(type, fn) {
    this.listeners.get(type)?.delete(fn);
  }

  dispatch(type, event = {}) {
    const ev = {
      type,
      target: this,
      stopPropagation() {},
      ...event,
    };
    for (const fn of [...(this.listeners.get(type) ?? [])]) {
      fn(ev);
    }
  }

  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  getBoundingClientRect() {
    return { top: 200, bottom: 500, left: 900, right: 928, width: 28, height: 300 };
  }

  matches(selector) {
    if (selector === '[data-chat-flow]') return this.hasAttribute('data-chat-flow');
    if (selector === '[data-hovered="1"]') return this.getAttribute('data-hovered') === '1';
    if (selector === 'nav[aria-label]') {
      return this.tagName === 'NAV' && this.hasAttribute('aria-label');
    }
    const navCls = /^nav\.([A-Za-z0-9_-]+)$/.exec(selector);
    if (navCls) {
      return (
        this.tagName === 'NAV' &&
        this.className.split(/\s+/).includes(navCls[1])
      );
    }
    const styleCss = /^style\[data-plugin-css="([^"]+)"\]$/.exec(selector);
    if (styleCss) {
      return (
        this.tagName === 'STYLE' &&
        this.getAttribute('data-plugin-css') === styleCss[1]
      );
    }
    return false;
  }

  querySelectorAll(selector) {
    const out = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (child.matches(selector)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

function createFakeDocument() {
  const doc = {
    _byId: new Map(),
    documentElement: { lang: 'zh-CN' },
    createElement(tag) {
      return new FakeElement(tag, doc);
    },
    getElementById(id) {
      return doc._byId.get(id) ?? null;
    },
    querySelectorAll(selector) {
      return [...doc.head.querySelectorAll(selector), ...doc.body.querySelectorAll(selector)];
    },
    querySelector(selector) {
      return doc.querySelectorAll(selector)[0] ?? null;
    },
  };
  doc.head = new FakeElement('head', doc);
  doc.body = new FakeElement('body', doc);
  return doc;
}

function makeLocalTime(year, month, day, hour = 12, minute = 0) {
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

function makeTurnItem(turn, opts = {}) {
  return {
    turn,
    prompt: opts.prompt ?? `Prompt for turn ${turn}`,
    response: opts.response ?? `Assistant reply for turn ${turn}`,
    anchor: opts.unloaded
      ? { kind: 'unloaded', seq: turn * 10 }
      : { kind: 'loaded', key: `node-${turn}` },
  };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

const mod = loadClientModule();

test('package.json, locales, docs, icons, and README assets are complete and consistent', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'dsh-turn-rail');
  assert.equal(pkg.main, './index.js');
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.ok(fs.existsSync(path.join(__dirname, 'index.js')));
  assert.ok(fs.existsSync(path.join(__dirname, 'cordis.patch.yml')));
  assert.ok(fs.existsSync(path.join(__dirname, 'icon.svg')));
  assert.ok(fs.existsSync(path.join(__dirname, 'LICENSE')));
  assert.ok(fs.existsSync(path.join(__dirname, 'README.md')));
  assert.ok(fs.existsSync(path.join(__dirname, '.github/i18n/README.en.md')));

  for (const lang of ALL_LANGS) {
    const locPath = path.join(__dirname, 'locale', `${lang}.json`);
    assert.ok(fs.existsSync(locPath), `Missing locale/${lang}.json`);
    const loc = JSON.parse(fs.readFileSync(locPath, 'utf8'));
    assert.ok(loc.meta?.title, `Missing title in ${lang}`);
    assert.ok(loc.meta?.description, `Missing description in ${lang}`);
    assert.ok(fs.existsSync(path.join(__dirname, loc.meta.detail)), `Missing detail doc for ${lang}`);
  }

  for (const asset of [
    'docs/preview.zh.svg',
    'docs/preview.svg',
    '.github/assets/hero.svg',
    '.github/assets/hero-dark.svg',
    '.github/assets/hero-en.svg',
    '.github/assets/hero-en-dark.svg',
    '.github/assets/logo-dsh.png',
    '.github/assets/route-01.svg',
  ]) {
    assert.ok(fs.existsSync(path.join(__dirname, asset)), `Missing asset ${asset}`);
  }
});

test('sanitizeSettings clamps bounds and preserves defaults', () => {
  const def = mod.sanitizeSettings(null);
  assert.deepEqual(def, mod.DEFAULT_SETTINGS);

  const clamped = mod.sanitizeSettings({
    enabled: false,
    collapseThreshold: 1,
    minGroupSize: 99,
    recentUnfoldedCount: 10,
    maxLatestDayUnfolded: 4,
    pillMinHeight: 30,
    pillMaxHeight: 20,
    prefetchUnloadedTimes: false,
  });
  assert.equal(clamped.enabled, false);
  assert.equal(clamped.collapseThreshold, 2);
  assert.equal(clamped.minGroupSize, 20);
  assert.equal(clamped.recentUnfoldedCount, 10);
  assert.equal(clamped.maxLatestDayUnfolded, 10);
  assert.equal(clamped.pillMinHeight, 30);
  assert.equal(clamped.pillMaxHeight, 30);
  assert.equal(clamped.prefetchUnloadedTimes, false);
});

test('groupTurnsIntoRailNodes hides < 2 turns and keeps short chats unfolded', () => {
  assert.deepEqual(mod.groupTurnsIntoRailNodes([], new Map()), []);
  assert.deepEqual(mod.groupTurnsIntoRailNodes([makeTurnItem(1)], new Map()), []);

  const items = Array.from({ length: 10 }, (_, i) => makeTurnItem(i + 1));
  const times = new Map(items.map((it, i) => [it.turn, makeLocalTime(2026, 11, 20 + Math.floor(i / 4), 10 + i)]));
  const nodes = mod.groupTurnsIntoRailNodes(items, times, { collapseThreshold: 12 });
  assert.equal(nodes.length, 10);
  assert.ok(nodes.every((n) => n.kind === 'turn'));
});

test('groupTurnsIntoRailNodes reproduces Antigravity multi-day layout (9 day pills + 3 recent dots)', () => {
  const items = [];
  const times = new Map();
  let turn = 1;

  // 9 earlier days (each with 9 turns = 81 turns)
  for (let d = 0; d < 9; d += 1) {
    for (let k = 0; k < 9; k += 1) {
      items.push(makeTurnItem(turn));
      times.set(turn, makeLocalTime(2026, 11, 22 + d, 10 + k, k * 5));
      turn += 1;
    }
  }
  // Latest day (Dec 1): 3 turns
  for (let k = 0; k < 3; k += 1) {
    items.push(makeTurnItem(turn));
    times.set(turn, makeLocalTime(2026, 12, 1, 14, 30 + k * 4));
    turn += 1;
  }

  assert.equal(items.length, 84);
  const nodes = mod.groupTurnsIntoRailNodes(items, times);
  assert.equal(nodes.length, 12);

  const pills = nodes.slice(0, 9);
  const dots = nodes.slice(9);
  assert.ok(pills.every((n) => n.kind === 'day' && n.turns.length === 9));
  assert.ok(dots.every((n) => n.kind === 'turn'));
  assert.deepEqual(
    dots.map((d) => d.item.turn),
    [82, 83, 84],
  );
  assert.equal(dots[1].index, 82);
  assert.equal(dots[1].total, 84);
});

test('groupTurnsIntoRailNodes keeps single-turn past day as dot and splits heavy latest day', () => {
  const items = [];
  const times = new Map();
  // Day 1: 1 turn -> dot
  items.push(makeTurnItem(1));
  times.set(1, makeLocalTime(2026, 11, 20, 9, 0));
  // Day 2: 5 turns -> pill
  for (let t = 2; t <= 6; t += 1) {
    items.push(makeTurnItem(t));
    times.set(t, makeLocalTime(2026, 11, 21, 9 + t, 0));
  }
  // Day 3 (latest): 12 turns -> pill of first 9 + 3 bottom dots
  for (let t = 7; t <= 18; t += 1) {
    items.push(makeTurnItem(t));
    times.set(t, makeLocalTime(2026, 11, 22, 8 + (t - 7), 15));
  }

  const nodes = mod.groupTurnsIntoRailNodes(items, times);
  assert.equal(nodes.length, 6);
  assert.equal(nodes[0].kind, 'turn');
  assert.equal(nodes[0].item.turn, 1);
  assert.equal(nodes[1].kind, 'day');
  assert.equal(nodes[1].turns.length, 5);
  assert.equal(nodes[2].kind, 'day');
  assert.equal(nodes[2].turns.length, 9);
  assert.deepEqual(
    nodes.slice(3).map((n) => n.item.turn),
    [16, 17, 18],
  );
});

test('computePillHeight scales monotonically within configured bounds', () => {
  const h2 = mod.computePillHeight(2);
  const h6 = mod.computePillHeight(6);
  const h17 = mod.computePillHeight(17);
  const h50 = mod.computePillHeight(50);
  assert.equal(h2, mod.DEFAULT_SETTINGS.pillMinHeight);
  assert.ok(h6 > h2);
  assert.ok(h17 >= h6);
  assert.equal(h50, mod.DEFAULT_SETTINGS.pillMaxHeight);
});

test('pickGroupTitle prefers substantive prompt over bare slash command', () => {
  const group = {
    dateMs: makeLocalTime(2026, 11, 23, 11, 23),
    turns: [
      { item: makeTurnItem(1, { prompt: '/compact' }), index: 0, time: makeLocalTime(2026, 11, 23, 11, 23) },
      { item: makeTurnItem(2, { prompt: '新题库录入，线性电子线路' }), index: 1, time: makeLocalTime(2026, 11, 23, 12, 21) },
    ],
  };
  assert.equal(mod.pickGroupTitle(group, 'Fallback Session', 'zh'), '新题库录入，线性电子线路');
});

test('date and subtitle formatters produce Antigravity-style labels', () => {
  const t1 = makeLocalTime(2026, 11, 23, 11, 23);
  const t2 = makeLocalTime(2026, 11, 23, 23, 55);
  const now = makeLocalTime(2026, 12, 6, 12, 0);
  const group = {
    dateMs: t1,
    startTime: t1,
    endTime: t2,
    turns: new Array(17).fill({}),
  };

  const zhSub = mod.formatDaySubtitle(group, 'zh', now);
  assert.ok(zhSub.includes('11月23日周一'), `unexpected zh subtitle: ${zhSub}`);
  assert.ok(zhSub.includes('11:23 – 23:55'), `missing range: ${zhSub}`);
  assert.ok(zhSub.includes('17 轮'), `missing count: ${zhSub}`);

  const enSub = mod.formatDaySubtitle(group, 'en', now);
  assert.ok(enSub.includes('11:23 – 23:55'), `missing en range: ${enSub}`);
  assert.ok(enSub.includes('17 turns'), `missing en count: ${enSub}`);

  const fullZh = mod.formatFullDateTime(makeLocalTime(2026, 12, 1, 14, 38), 'zh');
  assert.equal(fullZh, '2026年12月1日 14:38');
});

test('createTurnTimeCache persists to storage and preserves earliest timestamp', () => {
  const storage = createMemoryStorage();
  const c1 = mod.createTurnTimeCache(storage);
  const tEarly = makeLocalTime(2026, 11, 23, 11, 23);
  const tLate = makeLocalTime(2026, 11, 23, 11, 25);

  assert.equal(c1.setMany('sess-1', [[1, tLate]]), true);
  assert.equal(c1.setMany('sess-1', [[1, tEarly]]), true);
  assert.equal(c1.setMany('sess-1', [[1, tLate]]), false);
  c1.flush();

  const c2 = mod.createTurnTimeCache(storage);
  assert.equal(c2.getMap('sess-1').get(1), tEarly);
  c1.dispose();
  c2.dispose();
});

test('extractTurnTimesFromEvents prioritizes turn/start over user/message', () => {
  const tStart = makeLocalTime(2026, 11, 23, 10, 0);
  const tMsg = makeLocalTime(2026, 11, 23, 10, 1);
  const tOnlyMsg = makeLocalTime(2026, 11, 23, 11, 0);

  const map = mod.extractTurnTimesFromEvents([
    { event: { type: 'user/message', time: tMsg, data: { turn: 1 } } },
    { event: { type: 'turn/start', time: tStart, data: { turn: 1 } } },
    { event: { type: 'user/message', time: tOnlyMsg, data: { turn: 2 } } },
  ]);
  assert.equal(map.get(1), tStart);
  assert.equal(map.get(2), tOnlyMsg);
});

test('controller mounts Antigravity rail, renders interactive popovers, navigates, prefetches, and restores cleanly', async () => {
  const doc = createFakeDocument();
  const storage = createMemoryStorage();

  // Simulate DSH native TurnNavigator CSS + DOM + React Fiber
  const nativeStyle = doc.createElement('style');
  nativeStyle.setAttribute('data-plugin-css', '@deepseek-ai/dsh-client-ui-chat/TurnNavigator.module.css');
  nativeStyle.textContent = '.SNx2jG_slot{position:absolute}.SNx2jG_frame{position:absolute}';
  doc.head.appendChild(nativeStyle);

  const chatFrame = doc.createElement('div');
  const slot = doc.createElement('div');
  slot.className = 'SNx2jG_slot';
  const nativeNav = doc.createElement('nav');
  nativeNav.className = 'SNx2jG_frame';
  nativeNav.setAttribute('aria-label', '对话导航');
  slot.appendChild(nativeNav);
  chatFrame.appendChild(slot);

  const flow = doc.createElement('div');
  flow.setAttribute('data-chat-flow', '');
  chatFrame.appendChild(flow);
  doc.body.appendChild(chatFrame);

  // Build 16 turns: turns 1..6 unloaded (day 1), 7..13 loaded (day 2), 14..16 loaded (day 3)
  const items = [];
  const unloadedEvents = [];
  const loadedEvents = [];
  for (let t = 1; t <= 6; t += 1) {
    items.push(makeTurnItem(t, { unloaded: true, prompt: `Day1 task ${t}` }));
    unloadedEvents.push({
      event: { seq: t * 10, type: 'turn/start', time: makeLocalTime(2026, 11, 20, 9 + t, 10), data: { turn: t } },
    });
  }
  for (let t = 7; t <= 13; t += 1) {
    items.push(makeTurnItem(t, { prompt: `Day2 task ${t}` }));
    loadedEvents.push({
      event: { seq: t * 10, type: 'turn/start', time: makeLocalTime(2026, 11, 23, 10 + (t - 7), 20), data: { turn: t } },
    });
  }
  for (let t = 14; t <= 16; t += 1) {
    items.push(makeTurnItem(t, { prompt: `Today task ${t}`, response: `Reply for today ${t}` }));
    loadedEvents.push({
      event: { seq: t * 10, type: 'turn/start', time: makeLocalTime(2026, 12, 1, 14, 30 + (t - 14) * 4), data: { turn: t } },
    });
  }

  const navigated = [];
  nativeNav.__reactFiber$test = {
    memoizedProps: {
      items,
      activeTurn: 15,
      busyTurn: null,
      onNavigate: (item) => navigated.push(item.turn),
    },
    return: {
      memoizedProps: { sessionId: 'sess-demo' },
      return: null,
    },
  };

  let pageCalls = 0;
  const fakeBinding = {
    eventSource: {
      getSnapshot: () => ({ entries: loadedEvents }),
      subscribe: () => () => {},
    },
    session: {
      baseSeq: 70,
      sessionAddress: () => ({ kind: 'session', sessionId: 'sess-demo' }),
      projections: { faceOf: () => ({ subscribe: () => () => {} }) },
      remote: {
        session: {
          page: async () => {
            pageCalls += 1;
            return { ok: true, value: { records: unloadedEvents, hasMore: false } };
          },
        },
      },
    },
  };

  const ctx = {
    sessions: {
      list: { getSnapshot: () => ({ byId: { 'sess-demo': { id: 'sess-demo', title: 'Demo Session', retainedBy: { mainView: 1 } } } }) },
      binding: (id) => (id === 'sess-demo' ? fakeBinding : undefined),
    },
    locale: { current: { getSnapshot: () => 'zh' } },
  };

  const controller = mod.createController(ctx, {
    document: doc,
    storage,
    now: () => makeLocalTime(2026, 12, 6, 12, 0),
  });

  controller.syncNow();

  // Wait for async read-only prefetch to resolve unloaded turn timestamps and re-sync
  await new Promise((r) => setTimeout(r, 80));
  controller.syncNow();

  assert.equal(pageCalls, 1, 'should prefetch unloaded turn timestamps once');
  assert.equal(nativeNav.getAttribute('data-dsh-turn-rail-native-hidden'), '1');
  assert.equal(nativeNav.getAttribute('aria-hidden'), 'true');
  assert.ok(nativeNav.hasAttribute('inert'));

  const state = controller.getState();
  assert.equal(state.railCount, 1);
  assert.equal(state.rails[0].turnCount, 16);
  assert.equal(state.rails[0].pillCount, 2); // Day 1 (6 turns) + Day 2 (7 turns)
  assert.equal(state.rails[0].dotCount, 3); // Day 3 (turns 14, 15, 16)

  const customFrame = slot.children.find((el) => el.getAttribute('data-dsh-turn-rail') === '1');
  assert.ok(customFrame, 'custom rail frame should be mounted inside native slot');
  const scroller = customFrame.children[0];
  assert.equal(scroller.children.length, 5);

  // Hover Day 2 pill -> opens interactive popover with 7 rows
  const day2Pill = scroller.children[1];
  assert.ok(day2Pill.className.includes('dtr-pill'));
  day2Pill.dispatch('pointerenter');
  const dayPop = customFrame.children.find((el) => el.className === 'dtr-popover');
  assert.ok(dayPop, 'day popover should appear on pill hover');
  assert.ok(dayPop.textContent.includes('11月23日周一'));
  assert.ok(dayPop.textContent.includes('7 轮'));

  // Click 3rd turn in Day 2 popover -> jumps to turn 9!
  const listEl = dayPop.children.find((el) => el.className === 'dtr-pop-list');
  assert.equal(listEl.children.length, 7);
  listEl.children[2].dispatch('click');
  assert.deepEqual(navigated, [9]);

  // Hover active dot (turn 15 = index 14 -> "15 / 16")
  const dot15 = scroller.children[3];
  assert.ok(dot15.className.includes('dtr-dot'));
  assert.ok(dot15.className.includes('dtr-active'));
  dot15.dispatch('pointerenter');
  const dotPop = customFrame.children.find((el) => el.className === 'dtr-popover');
  assert.ok(dotPop, 'dot popover should appear on dot hover');
  assert.ok(dotPop.textContent.includes('Today task 15'));
  assert.ok(dotPop.textContent.includes('Reply for today 15'));
  assert.ok(dotPop.textContent.includes('15 / 16'));
  assert.ok(dotPop.textContent.includes('2026年12月1日 14:34'));

  dot15.dispatch('click');
  assert.deepEqual(navigated, [9, 15]);

  // Disable restores native nav cleanly
  controller.updateSettings({ enabled: false });
  assert.equal(controller.getState().railCount, 0);
  assert.equal(nativeNav.getAttribute('data-dsh-turn-rail-native-hidden'), null);
  assert.equal(nativeNav.getAttribute('aria-hidden'), null);
  assert.equal(nativeNav.hasAttribute('inert'), false);
  assert.equal(doc.getElementById(mod.STYLE_ID), null);

  controller.dispose();
});

let passed = 0;
let failed = 0;
for (const { name, fn } of tests) {
  try {
    await fn();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`✗ ${name}`);
    console.error(err);
  }
}

console.log(`\n${passed}/${tests.length} tests passed`);
if (failed > 0) process.exit(1);
