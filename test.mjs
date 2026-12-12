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
  assert.ok(loaded && loaded.id === '@ddnoodles/dsh-turn-rail', 'client.js must register id dsh-turn-rail');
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

  get firstChild() {
    return this.children[0] ?? null;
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

  insertBefore(child, refNode) {
    if (!refNode) return this.appendChild(child);
    if (child.parentNode) child.parentNode.removeChild(child);
    const idx = this.children.indexOf(refNode);
    child.parentNode = this;
    if (idx === -1) this.children.push(child);
    else this.children.splice(idx, 0, child);
    if (child.id) this.ownerDocument._byId.set(child.id, child);
    return child;
  }

  scrollTo(opts) {
    if (opts && typeof opts === 'object' && typeof opts.top === 'number') {
      this.scrollTop = opts.top;
    } else if (typeof opts === 'number') {
      this.scrollTop = opts;
    }
  }

  closest(selector) {
    let cur = this;
    while (cur) {
      if (cur.matches(selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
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
    if (this._rect) return this._rect;
    return { top: 200, bottom: 500, left: 900, right: 928, width: 28, height: 300 };
  }

  matches(selector) {
    if (selector.includes(',')) {
      return selector
        .split(',')
        .map((s) => s.trim())
        .some((part) => this.matches(part));
    }
    if (selector === '[data-chat-flow]') return this.hasAttribute('data-chat-flow');
    if (selector === '[data-conversation-scroll]') return this.hasAttribute('data-conversation-scroll');
    if (selector === '[data-chat-node-key]') return this.hasAttribute('data-chat-node-key');
    if (selector === '[data-chat-anchor-key]') return this.hasAttribute('data-chat-anchor-key');
    if (selector === '[data-hovered="1"]') return this.getAttribute('data-hovered') === '1';
    if (/^[a-z]+$/.test(selector)) return this.tagName === selector.toUpperCase();
    if (/^\.[a-z-]+$/.test(selector)) return this.className.split(/\s+/).includes(selector.slice(1));
    if (selector === 'button[aria-current="true"]') {
      return this.tagName === 'BUTTON' && this.getAttribute('aria-current') === 'true';
    }
    if (selector === 'button[aria-busy="true"]') {
      return this.tagName === 'BUTTON' && this.getAttribute('aria-busy') === 'true';
    }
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
    createTextNode(text) {
      const node = new FakeElement('#text', doc);
      node.nodeType = 3;
      node.textContent = text;
      return node;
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
  assert.equal(pkg.name, '@ddnoodles/dsh-turn-rail');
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
    prefetchUnloadedTimes: false,
  });
  assert.equal(clamped.enabled, false);
  assert.equal(clamped.collapseThreshold, 2);
  assert.equal(clamped.minGroupSize, 20);
  assert.equal(clamped.recentUnfoldedCount, 10);
  assert.equal(clamped.maxLatestDayUnfolded, 10);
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

test('groupTurnsIntoRailNodes moves the window within a busy latest day', () => {
  const items = Array.from({ length: 16 }, (_, index) => makeTurnItem(index + 1));
  const times = new Map(items.map((item) => [item.turn, makeLocalTime(2026, 12, 1)]));
  const nodes = mod.groupTurnsIntoRailNodes(items, times, undefined, 'turn:8');
  assert.deepEqual(nodes.map((node) => node.kind === 'day' ? node.turns.length : node.id),
    [5, 'turn:6', 'turn:7', 'turn:8', 'turn:9', 'turn:10', 6]);
  const bottom = mod.groupTurnsIntoRailNodes(items, times, undefined, 'turn:16');
  assert.deepEqual(bottom.map((node) => node.kind === 'day' ? node.turns.length : node.id),
    [13, 'turn:14', 'turn:15', 'turn:16']);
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
    items.push(makeTurnItem(t, {
      prompt: `Today **task ${t}**`,
      response: `Reply for today ${t}: **释放 4.30 GB**，\`SPSS Modeler.iso\` <img src=x> **已截断…`,
    }));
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
  assert.equal(dotPop.querySelector('.dtr-pop-title').querySelector('strong').textContent, 'task 15');
  assert.equal(dotPop.querySelector('.dtr-pop-body').querySelector('strong').textContent, '释放 4.30 GB');
  assert.equal(dotPop.querySelector('code').textContent, 'SPSS Modeler.iso');
  assert.equal(dotPop.querySelectorAll('strong').at(-1).textContent, '已截断');
  assert.ok(dotPop.textContent.includes('<img src=x>'));
  assert.equal(dotPop.querySelector('img'), null);
  assert.ok(!dotPop.textContent.includes('**'));

  dot15.dispatch('click');
  assert.deepEqual(navigated, [9, 15]);

  nativeNav.__reactFiber$test.memoizedProps.activeTurn = 9;
  controller.syncNow();
  assert.deepEqual(scroller.children.map((btn) => btn.getAttribute('data-dtr-node-id')), [
    'day:2026-11-20:turn:1..turn:6',
    'turn:7', 'turn:8', 'turn:9', 'turn:10', 'turn:11', 'turn:12', 'turn:13',
    'day:2026-12-01:turn:14..turn:16',
  ]);
  assert.equal(scroller.querySelector('button[aria-current="true"]').getAttribute('data-dtr-node-id'), 'turn:9');
  nativeNav.__reactFiber$test.memoizedProps.activeTurn = 15;
  controller.syncNow();
  assert.equal(controller.getState().rails[0].pillCount, 2);
  assert.equal(controller.getState().rails[0].dotCount, 3);

  // Disable restores native nav cleanly
  controller.updateSettings({ enabled: false });
  assert.equal(controller.getState().railCount, 0);
  assert.equal(nativeNav.getAttribute('data-dsh-turn-rail-native-hidden'), null);
  assert.equal(nativeNav.getAttribute('aria-hidden'), null);
  assert.equal(nativeNav.hasAttribute('inert'), false);
  assert.equal(doc.getElementById(mod.STYLE_ID), null);

  controller.dispose();
});

test('expandRailItems exposes mid-turn steering messages with segmented responses and true timestamps', () => {
  const tStart = makeLocalTime(2026, 12, 8, 23, 10);
  const tSteer1 = makeLocalTime(2026, 12, 8, 23, 15);
  const tSteer2 = makeLocalTime(2026, 12, 9, 10, 50);
  const tTurn2 = makeLocalTime(2026, 12, 9, 11, 52);

  const nodesMap = new Map([
    [
      'input-message:1',
      {
        key: 'input-message:1',
        kind: 'user',
        anchorSeq: 2,
        visibility: 'visible',
        data: { seq: 2, time: tStart, content: [{ type: 'text', text: '把我的 sources 移到 E 盘' }] },
      },
    ],
    [
      'assistant-step:1:1',
      {
        key: 'assistant-step:1:1',
        kind: 'assistant-step',
        anchorSeq: 5,
        visibility: 'visible',
        data: { blocks: [{ kind: 'text', text: 'Both source folders exist. Moving with robocopy.' }] },
      },
    ],
    [
      'input-message:2',
      {
        key: 'input-message:2',
        kind: 'steering',
        anchorSeq: 12,
        visibility: 'visible',
        data: { seq: 12, messageId: 'm2', time: tSteer1, content: [{ type: 'text', text: '这么慢吗' }] },
      },
    ],
    [
      'assistant-step:1:2',
      {
        key: 'assistant-step:1:2',
        kind: 'assistant-step',
        anchorSeq: 15,
        visibility: 'visible',
        data: { blocks: [{ kind: 'text', text: '确实慢得反常：sources 只有 60 MB 却用了近 3 分钟。' }] },
      },
    ],
    [
      'input-message:3',
      {
        key: 'input-message:3',
        kind: 'steering',
        anchorSeq: 30,
        visibility: 'visible',
        data: { seq: 30, messageId: 'm3', time: tSteer2, content: [{ type: 'text', text: '帮我测一下这个 U 盘' }] },
      },
    ],
    [
      'assistant-step:1:3',
      {
        key: 'assistant-step:1:3',
        kind: 'assistant-step',
        anchorSeq: 35,
        visibility: 'visible',
        data: { blocks: [{ kind: 'text', text: '## U 盘检查结果 这是一块扩容假盘' }] },
      },
    ],
    [
      'input-message:4',
      {
        key: 'input-message:4',
        kind: 'user',
        anchorSeq: 42,
        visibility: 'visible',
        data: { seq: 42, time: tTurn2, content: [{ type: 'text', text: '需要' }] },
      },
    ],
    [
      'assistant-step:2:1',
      {
        key: 'assistant-step:2:1',
        kind: 'assistant-step',
        anchorSeq: 45,
        visibility: 'visible',
        data: { blocks: [{ kind: 'text', text: '缩容/重建分区需要管理员权限' }] },
      },
    ],
  ]);

  const chatSnapshot = {
    timeline: {
      turnOrder: [1, 2],
      turns: new Map([
        [1, { turn: 1, start: { time: tStart } }],
        [2, { turn: 2, start: { time: tTurn2 } }],
      ]),
    },
    locations: {
      getTurn: (t) =>
        t === 1
          ? [
              'input-message:1',
              'assistant-step:1:1',
              'input-message:2',
              'assistant-step:1:2',
              'input-message:3',
              'assistant-step:1:3',
            ]
          : ['input-message:4', 'assistant-step:2:1'],
    },
    nodes: { get: (k) => nodesMap.get(k) },
  };

  const nativeItems = [
    makeTurnItem(1, { prompt: '把我的 sources 移到 E 盘', response: '## U 盘检查结果 这是一块扩容假盘' }),
    makeTurnItem(2, { prompt: '需要', response: '缩容/重建分区需要管理员权限' }),
  ];

  const expanded = mod.expandRailItems(nativeItems, chatSnapshot, null, new Map([[1, tStart], [2, tTurn2]]));
  assert.equal(expanded.length, 4);
  assert.equal(expanded[0].prompt, '把我的 sources 移到 E 盘');
  assert.equal(expanded[0].response, 'Both source folders exist. Moving with robocopy.');
  assert.equal(expanded[0].isSteering, false);
  assert.equal(expanded[0].time, tStart);

  assert.equal(expanded[1].prompt, '这么慢吗');
  assert.equal(expanded[1].response, '确实慢得反常：sources 只有 60 MB 却用了近 3 分钟。');
  assert.equal(expanded[1].isSteering, true);
  assert.equal(expanded[1].time, tSteer1);
  assert.equal(expanded[1].anchor.key, 'input-message:2');

  assert.equal(expanded[2].prompt, '帮我测一下这个 U 盘');
  assert.equal(expanded[2].response, '## U 盘检查结果 这是一块扩容假盘');
  assert.equal(expanded[2].isSteering, true);
  assert.equal(expanded[2].time, tSteer2);

  assert.equal(expanded[3].prompt, '需要');
  assert.equal(expanded[3].isSteering, false);
  assert.equal(expanded[3].time, tTurn2);

  // Day grouping places Dec 8 messages under Dec 8 and Dec 9 steering message under Dec 9
  const grouped = mod.groupTurnsIntoRailNodes(expanded, new Map(), {
    collapseThreshold: 2,
    minGroupSize: 2,
    maxLatestDayUnfolded: 2,
    recentUnfoldedCount: 1,
  });
  assert.equal(grouped.length, 3);
  assert.equal(grouped[0].kind, 'day');
  assert.equal(grouped[0].dayKey, '2026-12-08');
  assert.equal(grouped[0].turns.length, 2);
  assert.equal(grouped[1].kind, 'turn');
  assert.equal(grouped[1].item.prompt, '帮我测一下这个 U 盘');
  assert.equal(grouped[2].kind, 'turn');
  assert.equal(grouped[2].item.prompt, '需要');
});

test('expandRailItems preserves base opening turn when only steering nodes are in the loaded window', () => {
  const tStart = makeLocalTime(2026, 12, 8, 23, 10);
  const tSteer = makeLocalTime(2026, 12, 9, 10, 0);

  const chatSnapshot = {
    timeline: { turnOrder: [1], turns: new Map() },
    locations: { getTurn: () => ['input-message:steer'] },
    nodes: {
      get: () => ({
        key: 'input-message:steer',
        kind: 'steering',
        anchorSeq: 50,
        visibility: 'visible',
        data: { seq: 50, time: tSteer, content: [{ type: 'text', text: '这么慢吗' }] },
      }),
    },
  };

  const nativeItems = [
    { turn: 1, prompt: '把我的 sources 移到 E 盘', response: '', anchor: { kind: 'unloaded', seq: 1 } },
  ];
  const expanded = mod.expandRailItems(nativeItems, chatSnapshot, null, new Map([[1, tStart]]));
  assert.equal(expanded.length, 2);
  assert.equal(expanded[0].prompt, '把我的 sources 移到 E 盘');
  assert.equal(expanded[0].isSteering, false);
  assert.equal(expanded[1].prompt, '这么慢吗');
  assert.equal(expanded[1].isSteering, true);
});

test('extractMidTurnMessagesFromEvents tracks turn/start boundaries and extracts steering previews', () => {
  const t1 = makeLocalTime(2026, 12, 8, 23, 10);
  const t2 = makeLocalTime(2026, 12, 8, 23, 15);
  const entries = [
    { event: { seq: 1, type: 'turn/start', time: t1, data: { turn: 1 } } },
    {
      event: {
        seq: 2,
        type: 'user/message',
        surfaceOp: 'append',
        time: t1,
        data: { id: 'u1', source: { kind: 'user' }, content: [{ type: 'text', text: '主任务' }] },
      },
    },
    {
      event: {
        seq: 5,
        type: 'assistant/message',
        surfaceOp: 'append',
        time: t1 + 1000,
        data: { message: { content: [{ type: 'text', text: '开始执行主任务' }] } },
      },
    },
    {
      event: {
        seq: 10,
        type: 'user/message',
        surfaceOp: 'append',
        time: t2,
        data: { id: 'u2', source: { kind: 'user' }, content: [{ type: 'text', text: '这么慢吗' }] },
      },
    },
    {
      event: {
        seq: 12,
        type: 'assistant/message',
        surfaceOp: 'append',
        time: t2 + 1000,
        data: { message: { content: [{ type: 'text', text: '确实慢得反常' }] } },
      },
    },
    { event: { seq: 15, type: 'turn/end', time: t2 + 2000, data: { turn: 1 } } },
  ];

  const times = mod.extractTurnTimesFromEvents(entries);
  assert.equal(times.get(1), t1);

  const mid = mod.extractMidTurnMessagesFromEvents(entries);
  assert.equal(mid.size, 1);
  const extras = mid.get(1);
  assert.equal(extras.length, 1);
  assert.equal(extras[0].prompt, '这么慢吗');
  assert.equal(extras[0].response, '确实慢得反常');
  assert.equal(extras[0].seq, 10);
  assert.equal(extras[0].time, t2);
});

test('controller renders steering tick, highlights active steering row, scrolls to DOM row, and supports 1-turn fallback', () => {
  const doc = createFakeDocument();
  const storage = createMemoryStorage();
  const tStart = makeLocalTime(2026, 12, 8, 23, 10);
  const tSteer = makeLocalTime(2026, 12, 8, 23, 15);

  const outerScroll = doc.createElement('div');
  outerScroll.setAttribute('data-conversation-scroll', '');
  outerScroll._rect = { top: 0, bottom: 800, left: 0, right: 1200, width: 1200, height: 800 };
  outerScroll.clientHeight = 800;
  outerScroll.scrollTop = 100;

  const chatFrame = doc.createElement('div');
  const root = doc.createElement('div');
  const innerScroll = doc.createElement('div');
  const flow = doc.createElement('div');
  flow.setAttribute('data-chat-flow', '');

  const row1 = doc.createElement('div');
  row1.setAttribute('data-chat-node-key', 'input-message:1');
  row1.setAttribute('data-chat-anchor-key', 'input-message:1');
  row1._rect = { top: -200, bottom: -150, left: 100, right: 900, width: 800, height: 50 };

  const row2 = doc.createElement('div');
  row2.setAttribute('data-chat-node-key', 'input-message:2');
  row2.setAttribute('data-chat-anchor-key', 'input-message:2');
  row2._rect = { top: 450, bottom: 500, left: 100, right: 900, width: 800, height: 50 };

  flow.appendChild(row1);
  flow.appendChild(row2);
  innerScroll.appendChild(flow);
  root.appendChild(innerScroll);
  chatFrame.appendChild(root);
  outerScroll.appendChild(chatFrame);
  doc.body.appendChild(outerScroll);

  chatFrame.__reactFiber$test = {
    memoizedProps: { sessionId: 'sess-steer' },
    return: null,
  };

  const nodesMap = new Map([
    [
      'input-message:1',
      {
        key: 'input-message:1',
        kind: 'user',
        anchorSeq: 2,
        visibility: 'visible',
        data: { seq: 2, time: tStart, content: [{ type: 'text', text: '把我的 sources 移到 E 盘' }] },
      },
    ],
    [
      'input-message:2',
      {
        key: 'input-message:2',
        kind: 'steering',
        anchorSeq: 12,
        visibility: 'visible',
        data: { seq: 12, messageId: 'm2', time: tSteer, content: [{ type: 'text', text: '这么慢吗' }] },
      },
    ],
    [
      'assistant-step:1:2',
      {
        key: 'assistant-step:1:2',
        kind: 'assistant-step',
        anchorSeq: 15,
        visibility: 'visible',
        data: { blocks: [{ kind: 'text', text: '确实慢得反常' }] },
      },
    ],
  ]);

  const chatSnap = {
    timeline: { turnOrder: [1], turns: new Map([[1, { turn: 1, start: { time: tStart } }]]) },
    locations: { getTurn: () => ['input-message:1', 'input-message:2', 'assistant-step:1:2'] },
    nodes: { get: (k) => nodesMap.get(k) },
  };

  const fakeBinding = {
    eventSource: { getSnapshot: () => ({ entries: [] }), subscribe: () => () => {} },
    session: { projections: { faceOf: () => ({ subscribe: () => () => {} }) } },
  };

  const ctx = {
    sessions: {
      list: { getSnapshot: () => ({ byId: { 'sess-steer': { id: 'sess-steer', title: 'Steer', retainedBy: { mainView: 1 } } } }) },
      binding: (id) => (id === 'sess-steer' ? fakeBinding : undefined),
    },
    uiConversation: {
      binding: () => ({
        snapshot: {
          getSnapshot: () => ({ views: { get: (k) => (k === 'chat' ? chatSnap : undefined) } }),
          subscribe: () => () => {},
        },
      }),
    },
    locale: { current: { getSnapshot: () => 'zh' } },
  };

  const controller = mod.createController(ctx, { document: doc, storage });
  controller.syncNow();

  // Even with only 1 turn (no native TurnNavigator), fallback rail mounts with 2 ticks!
  const st = controller.getState();
  assert.equal(st.railCount, 1);
  assert.equal(st.rails[0].isFallback, true);
  assert.equal(st.rails[0].turnCount, 2);
  assert.equal(st.rails[0].dotCount, 2);

  const fallbackSlot = chatFrame.children[0];
  assert.equal(fallbackSlot.className, 'dtr-slot');
  const dtrFrame = fallbackSlot.children[0];
  const scroller = dtrFrame.children[0];
  assert.equal(scroller.children.length, 2);

  // Hover 2nd tick -> shows "这么慢吗" and "确实慢得反常"
  const steerBtn = scroller.children[1];
  steerBtn.dispatch('pointerenter');
  const pop = dtrFrame.children.find((el) => el.className === 'dtr-popover');
  assert.ok(pop, 'steering popover should open');
  assert.ok(pop.textContent.includes('这么慢吗'));
  assert.ok(pop.textContent.includes('确实慢得反常'));
  assert.ok(pop.textContent.includes('2 / 2'));

  // Clicking steering tick aligns row2 to 24px from scroller top (100 + (450 - 0) - 24 = 526)
  steerBtn.dispatch('click');
  assert.equal(outerScroll.scrollTop, 526);

  // Move row2 into reading band -> active highlight moves to steering tick only
  row2._rect = { top: 24, bottom: 74, left: 100, right: 900, width: 800, height: 50 };
  controller.syncNow();
  assert.ok(!scroller.children[0].className.includes('dtr-active'));
  assert.ok(scroller.children[1].className.includes('dtr-active'));

  controller.dispose();
  assert.equal(chatFrame.children.find((el) => el.className === 'dtr-slot'), undefined);
});

test('readTurnNavigatorState prefers committed React alternate fiber and DOM aria-current over stale fiber', () => {
  const doc = createFakeDocument();
  const nativeNav = doc.createElement('nav');
  const btn0 = doc.createElement('button');
  btn0.setAttribute('data-index', '0');
  const btn1 = doc.createElement('button');
  btn1.setAttribute('data-index', '1');
  btn1.setAttribute('aria-current', 'true');
  nativeNav.appendChild(btn0);
  nativeNav.appendChild(btn1);

  const items = [makeTurnItem(1), makeTurnItem(2)];
  const onNavigate = () => {};

  // Simulate React double-buffering: element.__reactFiber$ points to stale render (activeTurn=1),
  // while rootContainer.current points to the committed alternate tree (activeTurn=2).
  const staleRoot = { return: null, stateNode: null };
  const liveRoot = { return: null, stateNode: null };
  const fiberRoot = { current: liveRoot };
  staleRoot.stateNode = fiberRoot;
  liveRoot.stateNode = fiberRoot;

  const staleParent = { memoizedProps: { items, activeTurn: 1, busyTurn: null, onNavigate }, return: staleRoot };
  const liveParent = { memoizedProps: { items, activeTurn: 2, busyTurn: null, onNavigate }, return: liveRoot };
  const staleFiber = { memoizedProps: {}, return: staleParent, alternate: null };
  const liveFiber = { memoizedProps: {}, return: liveParent, alternate: staleFiber };
  staleFiber.alternate = liveFiber;

  nativeNav.__reactFiber$test = staleFiber;

  const state = mod.readTurnNavigatorState(nativeNav, {});
  assert.equal(state.activeTurn, 2, 'must read activeTurn=2 from live committed tree / DOM');
});

test('resolveActiveNavKey highlights the very last tick when scrolled to bottom, even below reading line', () => {
  const doc = createFakeDocument();
  const outerScroll = doc.createElement('div');
  outerScroll.setAttribute('data-conversation-scroll', '');
  outerScroll._rect = { top: 0, bottom: 800, left: 0, right: 1200, width: 1200, height: 800 };
  outerScroll.clientHeight = 800;
  outerScroll.scrollHeight = 2400;
  outerScroll.scrollTop = 1600; // at the very bottom

  const chatFrame = doc.createElement('div');
  const flow = doc.createElement('div');
  flow.setAttribute('data-chat-flow', '');

  const row1 = doc.createElement('div');
  row1.setAttribute('data-chat-node-key', 'k1');
  row1._rect = { top: -800, bottom: -750, left: 0, right: 800, width: 800, height: 50 };
  const row2 = doc.createElement('div');
  row2.setAttribute('data-chat-node-key', 'k2');
  row2._rect = { top: 420, bottom: 470, left: 0, right: 800, width: 800, height: 50 }; // below 96px line!

  flow.appendChild(row1);
  flow.appendChild(row2);
  chatFrame.appendChild(flow);
  outerScroll.appendChild(chatFrame);

  const items = [
    { turn: 1, navKey: 'turn:1', isSteering: false, anchor: { kind: 'loaded', key: 'k1' } },
    { turn: 1, navKey: 'node:k2', isSteering: true, anchor: { kind: 'loaded', key: 'k2' } },
  ];

  // At bottom -> picks last item even though row2.top (420) > reading line (96)
  assert.equal(mod.resolveActiveNavKey(items, 1, chatFrame), 'node:k2');

  // At top (scrollTop = 0) -> stays on first item
  outerScroll.scrollTop = 0;
  row1._rect = { top: 24, bottom: 74, left: 0, right: 800, width: 800, height: 50 };
  assert.equal(mod.resolveActiveNavKey(items, 1, chatFrame), 'turn:1');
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
