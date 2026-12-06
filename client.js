window.__ModuleLoader__.load({
  id: 'dsh-turn-rail',
  factory() {
    const PLUGIN_ID = 'dsh-turn-rail';
    const SETTINGS_KEY = 'dsh-turn-rail.settings.v1';
    const TIMES_KEY = 'dsh-turn-rail.times.v1';
    const STYLE_ID = 'dsh-turn-rail/styles';
    const MAX_CACHED_SESSIONS = 120;
    const MAX_PREFETCH_PAGES = 20;
    const PREFETCH_PAGE_MESSAGES = 500;
    const PREFETCH_YIELD_MS = 24;
    const POPOVER_CLOSE_DELAY_MS = 180;
    const SYNC_DEBOUNCE_MS = 32;

    const DEFAULT_SETTINGS = Object.freeze({
      enabled: true,
      collapseThreshold: 12,
      minGroupSize: 2,
      recentUnfoldedCount: 3,
      maxLatestDayUnfolded: 5,
      pillMinHeight: 5,
      pillMaxHeight: 11,
      prefetchUnloadedTimes: true,
    });

    const STRINGS = {
      zh: {
        railLabel: '对话时间轴导航',
        turnFallback: (n) => `第 ${n} 轮对话`,
        turnsCount: (n) => `${n} 轮`,
        counter: (idx, total) => `${idx} / ${total}`,
        earlierTitle: '早期对话',
        earlierSubtitle: (n) => `早期对话 · ${n} 轮`,
        jumpTurn: (n) => `跳转到第 ${n} 轮`,
        jumpDay: (label, n) => `${label} · 共 ${n} 轮`,
        loading: '加载中…',
      },
      en: {
        railLabel: 'Conversation timeline',
        turnFallback: (n) => `Turn ${n}`,
        turnsCount: (n) => (n === 1 ? '1 turn' : `${n} turns`),
        counter: (idx, total) => `${idx} of ${total}`,
        earlierTitle: 'Earlier conversation',
        earlierSubtitle: (n) => `Earlier · ${n === 1 ? '1 turn' : `${n} turns`}`,
        jumpTurn: (n) => `Jump to turn ${n}`,
        jumpDay: (label, n) => `${label} · ${n} turns`,
        loading: 'Loading…',
      },
      ja: {
        railLabel: '会話タイムライン',
        turnFallback: (n) => `ターン ${n}`,
        turnsCount: (n) => `${n} ターン`,
        counter: (idx, total) => `${idx} / ${total}`,
        earlierTitle: '以前の会話',
        earlierSubtitle: (n) => `以前 · ${n} ターン`,
        jumpTurn: (n) => `ターン ${n} へ移動`,
        jumpDay: (label, n) => `${label} · ${n} ターン`,
        loading: '読み込み中…',
      },
      de: {
        railLabel: 'Gesprächs-Zeitachse',
        turnFallback: (n) => `Runde ${n}`,
        turnsCount: (n) => (n === 1 ? '1 Runde' : `${n} Runden`),
        counter: (idx, total) => `${idx} von ${total}`,
        earlierTitle: 'Frühere Nachrichten',
        earlierSubtitle: (n) => `Früher · ${n} Runden`,
        jumpTurn: (n) => `Zu Runde ${n} springen`,
        jumpDay: (label, n) => `${label} · ${n} Runden`,
        loading: 'Wird geladen…',
      },
      es: {
        railLabel: 'Línea temporal',
        turnFallback: (n) => `Turno ${n}`,
        turnsCount: (n) => (n === 1 ? '1 turno' : `${n} turnos`),
        counter: (idx, total) => `${idx} de ${total}`,
        earlierTitle: 'Conversación anterior',
        earlierSubtitle: (n) => `Anterior · ${n} turnos`,
        jumpTurn: (n) => `Ir al turno ${n}`,
        jumpDay: (label, n) => `${label} · ${n} turnos`,
        loading: 'Cargando…',
      },
      fr: {
        railLabel: 'Chronologie de conversation',
        turnFallback: (n) => `Tour ${n}`,
        turnsCount: (n) => (n === 1 ? '1 tour' : `${n} tours`),
        counter: (idx, total) => `${idx} sur ${total}`,
        earlierTitle: 'Échanges précédents',
        earlierSubtitle: (n) => `Précédent · ${n} tours`,
        jumpTurn: (n) => `Aller au tour ${n}`,
        jumpDay: (label, n) => `${label} · ${n} tours`,
        loading: 'Chargement…',
      },
      pt: {
        railLabel: 'Linha do tempo',
        turnFallback: (n) => `Turno ${n}`,
        turnsCount: (n) => (n === 1 ? '1 turno' : `${n} turnos`),
        counter: (idx, total) => `${idx} de ${total}`,
        earlierTitle: 'Conversa anterior',
        earlierSubtitle: (n) => `Anterior · ${n} turnos`,
        jumpTurn: (n) => `Ir para o turno ${n}`,
        jumpDay: (label, n) => `${label} · ${n} turnos`,
        loading: 'Carregando…',
      },
      ru: {
        railLabel: 'Лента диалога',
        turnFallback: (n) => `Ход ${n}`,
        turnsCount: (n) => `${n} ход.`,
        counter: (idx, total) => `${idx} из ${total}`,
        earlierTitle: 'Ранее в диалоге',
        earlierSubtitle: (n) => `Ранее · ${n} ход.`,
        jumpTurn: (n) => `Перейти к ходу ${n}`,
        jumpDay: (label, n) => `${label} · ${n} ход.`,
        loading: 'Загрузка…',
      },
    };

    const ZH_WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const JA_WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

    function clampInt(value, min, max, fallback) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
      const n = Math.round(value);
      return Math.max(min, Math.min(max, n));
    }

    function sanitizeSettings(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      const pillMinHeight = clampInt(src.pillMinHeight, 4, 36, DEFAULT_SETTINGS.pillMinHeight);
      const pillMaxHeight = clampInt(
        src.pillMaxHeight,
        pillMinHeight,
        48,
        Math.max(pillMinHeight, DEFAULT_SETTINGS.pillMaxHeight),
      );
      const recentUnfoldedCount = clampInt(
        src.recentUnfoldedCount,
        0,
        20,
        DEFAULT_SETTINGS.recentUnfoldedCount,
      );
      const maxLatestDayUnfolded = clampInt(
        src.maxLatestDayUnfolded,
        recentUnfoldedCount,
        30,
        Math.max(recentUnfoldedCount, DEFAULT_SETTINGS.maxLatestDayUnfolded),
      );
      return {
        enabled: typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled,
        collapseThreshold: clampInt(src.collapseThreshold, 2, 200, DEFAULT_SETTINGS.collapseThreshold),
        minGroupSize: clampInt(src.minGroupSize, 2, 20, DEFAULT_SETTINGS.minGroupSize),
        recentUnfoldedCount,
        maxLatestDayUnfolded,
        pillMinHeight,
        pillMaxHeight,
        prefetchUnloadedTimes:
          typeof src.prefetchUnloadedTimes === 'boolean'
            ? src.prefetchUnloadedTimes
            : DEFAULT_SETTINGS.prefetchUnloadedTimes,
      };
    }

    function readSettings(storage) {
      try {
        const raw = storage?.getItem?.(SETTINGS_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        return sanitizeSettings(JSON.parse(raw));
      } catch {
        return { ...DEFAULT_SETTINGS };
      }
    }

    function writeSettings(storage, settings) {
      try {
        storage?.setItem?.(SETTINGS_KEY, JSON.stringify(sanitizeSettings(settings)));
      } catch {
        // Ignore quota / private-mode failures.
      }
    }

    function normalizeLocale(raw) {
      const s = String(raw || '').trim().toLowerCase();
      if (!s) return 'en';
      const base = s.split(/[-_]/)[0];
      return Object.prototype.hasOwnProperty.call(STRINGS, base) ? base : 'en';
    }

    function resolveLocale(ctx) {
      try {
        const localeSvc = ctx?.get?.('locale') ?? ctx?.locale;
        const snap = localeSvc?.current?.getSnapshot?.() ?? localeSvc?.language?.getSnapshot?.();
        if (typeof snap === 'string' && snap) return normalizeLocale(snap);
      } catch {
        // Ignore locale lookup errors.
      }
      if (typeof document !== 'undefined' && document.documentElement?.lang) {
        return normalizeLocale(document.documentElement.lang);
      }
      if (typeof navigator !== 'undefined' && navigator.language) {
        return normalizeLocale(navigator.language);
      }
      return 'en';
    }

    function getStrings(locale) {
      return STRINGS[normalizeLocale(locale)] ?? STRINGS.en;
    }

    function pad2(n) {
      return n < 10 ? `0${n}` : String(n);
    }

    function isValidTimeMs(ms) {
      return typeof ms === 'number' && Number.isFinite(ms) && ms > 946684800000;
    }

    function getLocalDayKey(ms) {
      if (!isValidTimeMs(ms)) return null;
      const d = new Date(ms);
      if (Number.isNaN(d.getTime())) return null;
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    }

    function formatTimeHHMM(ms) {
      if (!isValidTimeMs(ms)) return '';
      const d = new Date(ms);
      return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }

    function formatDayLabel(ms, locale, nowMs) {
      if (!isValidTimeMs(ms)) return '';
      const lang = normalizeLocale(locale);
      const d = new Date(ms);
      const now = new Date(typeof nowMs === 'number' ? nowMs : Date.now());
      const sameYear = d.getFullYear() === now.getFullYear();

      if (lang === 'zh') {
        const prefix = sameYear ? '' : `${d.getFullYear()}年`;
        return `${prefix}${d.getMonth() + 1}月${d.getDate()}日${ZH_WEEKDAYS[d.getDay()]}`;
      }
      if (lang === 'ja') {
        const prefix = sameYear ? '' : `${d.getFullYear()}年`;
        return `${prefix}${d.getMonth() + 1}月${d.getDate()}日(${JA_WEEKDAYS[d.getDay()]})`;
      }
      try {
        const opts = sameYear
          ? { weekday: 'short', month: 'short', day: 'numeric' }
          : { year: 'numeric', weekday: 'short', month: 'short', day: 'numeric' };
        return new Intl.DateTimeFormat(lang, opts).format(d);
      } catch {
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
      }
    }

    function formatDaySubtitle(group, locale, nowMs) {
      const s = getStrings(locale);
      const count = group.turns.length;
      if (!isValidTimeMs(group.dateMs)) {
        return s.earlierSubtitle(count);
      }
      const dayPart = formatDayLabel(group.dateMs, locale, nowMs);
      const startStr = formatTimeHHMM(group.startTime);
      const endStr = formatTimeHHMM(group.endTime);
      const timeRange =
        startStr && endStr && startStr !== endStr ? `${startStr} – ${endStr}` : startStr || '';
      const sep = normalizeLocale(locale) === 'ja' ? ' ' : ', ';
      const timePart = timeRange ? `${sep}${timeRange}` : '';
      return `${dayPart}${timePart} · ${s.turnsCount(count)}`;
    }

    function formatFullDateTime(ms, locale) {
      if (!isValidTimeMs(ms)) return '';
      const lang = normalizeLocale(locale);
      const d = new Date(ms);
      const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      if (lang === 'zh' || lang === 'ja') {
        return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${hm}`;
      }
      try {
        const datePart = new Intl.DateTimeFormat(lang, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }).format(d);
        return `${datePart}, ${hm}`;
      } catch {
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${hm}`;
      }
    }

    function cleanPromptSnippet(text) {
      if (typeof text !== 'string') return '';
      return text.replace(/\s+/g, ' ').trim();
    }

    function pickGroupTitle(group, sessionTitle, locale) {
      let firstNonEmpty = '';
      for (const entry of group.turns) {
        const p = cleanPromptSnippet(entry.item?.prompt);
        if (!p) continue;
        if (!firstNonEmpty) firstNonEmpty = p;
        // Prefer a substantive prompt over a bare slash command like `/compact`.
        if (!/^\/[a-z0-9_-]+$/i.test(p)) {
          return p;
        }
      }
      if (firstNonEmpty) return firstNonEmpty;
      const cleanSession = cleanPromptSnippet(sessionTitle);
      if (cleanSession) return cleanSession;
      if (isValidTimeMs(group.dateMs)) return formatDayLabel(group.dateMs, locale);
      return getStrings(locale).earlierTitle;
    }

    function computePillHeight(count, settings) {
      const cfg = settings ?? DEFAULT_SETTINGS;
      const minH = cfg.pillMinHeight ?? DEFAULT_SETTINGS.pillMinHeight;
      const maxH = cfg.pillMaxHeight ?? DEFAULT_SETTINGS.pillMaxHeight;
      if (count <= 2) return minH;
      const ratio = Math.min(1, Math.log2(count) / Math.log2(20));
      return Math.round(minH + (maxH - minH) * ratio);
    }

    function makeTurnNode(item, index, total, time) {
      return {
        kind: 'turn',
        id: `turn:${item.turn}`,
        item,
        index,
        total,
        time: isValidTimeMs(time) ? time : null,
      };
    }

    function makeDayNode(dayKey, entries, settings) {
      let startTime = null;
      let endTime = null;
      for (const entry of entries) {
        if (isValidTimeMs(entry.time)) {
          if (startTime === null || entry.time < startTime) startTime = entry.time;
          if (endTime === null || entry.time > endTime) endTime = entry.time;
        }
      }
      const firstTurn = entries[0]?.item?.turn ?? 0;
      const lastTurn = entries[entries.length - 1]?.item?.turn ?? firstTurn;
      return {
        kind: 'day',
        id: `day:${dayKey ?? 'unknown'}:${firstTurn}-${lastTurn}`,
        dayKey,
        dateMs: startTime,
        startTime,
        endTime,
        turns: entries,
        pillHeight: computePillHeight(entries.length, settings),
      };
    }

    /**
     * Core grouping algorithm:
     * - When total turns <= collapseThreshold, every turn stays an individual dot.
     * - When total turns > collapseThreshold, contiguous runs by local calendar day
     *   are collapsed into vertical pill bars (for days with >= minGroupSize turns),
     *   while keeping the most recent turns unfolded as crisp dots at the bottom.
     */
    function groupTurnsIntoRailNodes(items, turnTimes, rawSettings) {
      if (!Array.isArray(items) || items.length < 2) return [];
      const settings = sanitizeSettings(rawSettings);
      const total = items.length;
      const getTime = (turn) => {
        if (!turnTimes) return null;
        const val = typeof turnTimes.get === 'function' ? turnTimes.get(turn) : turnTimes[turn];
        return isValidTimeMs(val) ? val : null;
      };

      if (!settings.enabled || total <= settings.collapseThreshold) {
        return items.map((item, index) => makeTurnNode(item, index, total, getTime(item.turn)));
      }

      // Partition chronologically into contiguous local-day runs.
      const runs = [];
      for (let index = 0; index < total; index += 1) {
        const item = items[index];
        const time = getTime(item.turn);
        const dayKey = getLocalDayKey(time);
        const entry = { item, index, time };
        const prev = runs[runs.length - 1];
        if (prev && prev.dayKey === dayKey) {
          prev.entries.push(entry);
        } else {
          runs.push({ dayKey, entries: [entry] });
        }
      }

      const nodes = [];
      const lastRunIndex = runs.length - 1;

      for (let r = 0; r < runs.length; r += 1) {
        const run = runs[r];
        const isLastRun = r === lastRunIndex;

        if (isLastRun) {
          if (
            run.dayKey !== null &&
            run.entries.length <= settings.maxLatestDayUnfolded
          ) {
            for (const entry of run.entries) {
              nodes.push(makeTurnNode(entry.item, entry.index, total, entry.time));
            }
          } else {
            const tailCount = Math.min(settings.recentUnfoldedCount, run.entries.length);
            const headCount = run.entries.length - tailCount;
            if (headCount >= settings.minGroupSize) {
              nodes.push(makeDayNode(run.dayKey, run.entries.slice(0, headCount), settings));
            } else {
              for (let i = 0; i < headCount; i += 1) {
                const entry = run.entries[i];
                nodes.push(makeTurnNode(entry.item, entry.index, total, entry.time));
              }
            }
            for (let i = headCount; i < run.entries.length; i += 1) {
              const entry = run.entries[i];
              nodes.push(makeTurnNode(entry.item, entry.index, total, entry.time));
            }
          }
          continue;
        }

        if (run.entries.length >= settings.minGroupSize) {
          nodes.push(makeDayNode(run.dayKey, run.entries, settings));
        } else {
          for (const entry of run.entries) {
            nodes.push(makeTurnNode(entry.item, entry.index, total, entry.time));
          }
        }
      }

      return nodes;
    }

    function createTurnTimeCache(storage) {
      const bySession = new Map();
      const lruOrder = [];
      let dirty = false;
      let saveTimer = null;

      const touchSession = (sessionId) => {
        const idx = lruOrder.indexOf(sessionId);
        if (idx !== -1) lruOrder.splice(idx, 1);
        lruOrder.push(sessionId);
        while (lruOrder.length > MAX_CACHED_SESSIONS) {
          const evicted = lruOrder.shift();
          if (evicted !== undefined) bySession.delete(evicted);
        }
      };

      const load = () => {
        try {
          const raw = storage?.getItem?.(TIMES_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object') return;
          const entries = Array.isArray(parsed.sessions) ? parsed.sessions : [];
          for (const entry of entries) {
            if (!entry || typeof entry.id !== 'string' || !entry.times || typeof entry.times !== 'object') {
              continue;
            }
            const map = new Map();
            for (const [k, v] of Object.entries(entry.times)) {
              const turn = Number(k);
              if (Number.isSafeInteger(turn) && turn >= 0 && isValidTimeMs(v)) {
                map.set(turn, v);
              }
            }
            if (map.size > 0) {
              bySession.set(entry.id, map);
              touchSession(entry.id);
            }
          }
        } catch {
          // Ignore corrupted cache.
        }
      };

      const flush = () => {
        if (saveTimer !== null) {
          clearTimeout(saveTimer);
          saveTimer = null;
        }
        if (!dirty) return;
        dirty = false;
        try {
          const sessions = [];
          for (const id of lruOrder) {
            const map = bySession.get(id);
            if (!map || map.size === 0) continue;
            const times = {};
            for (const [turn, ms] of map.entries()) {
              times[String(turn)] = ms;
            }
            sessions.push({ id, times });
          }
          storage?.setItem?.(TIMES_KEY, JSON.stringify({ v: 1, sessions }));
        } catch {
          // Ignore storage quota errors.
        }
      };

      const scheduleFlush = () => {
        if (!dirty || saveTimer !== null) return;
        saveTimer = setTimeout(() => {
          saveTimer = null;
          flush();
        }, 400);
      };

      const getMap = (sessionId) => {
        if (!sessionId) return new Map();
        let map = bySession.get(sessionId);
        if (!map) {
          map = new Map();
          bySession.set(sessionId, map);
        }
        touchSession(sessionId);
        return map;
      };

      const setMany = (sessionId, pairs) => {
        if (!sessionId || !pairs) return false;
        const map = getMap(sessionId);
        let changed = false;
        for (const [turn, ms] of pairs) {
          if (!Number.isSafeInteger(turn) || turn < 0 || !isValidTimeMs(ms)) continue;
          const prev = map.get(turn);
          if (prev === undefined || ms < prev) {
            map.set(turn, ms);
            changed = true;
          }
        }
        if (changed) {
          dirty = true;
          scheduleFlush();
        }
        return changed;
      };

      const dispose = () => {
        flush();
      };

      load();

      return {
        getMap,
        setMany,
        flush,
        dispose,
        getSessionCount: () => bySession.size,
      };
    }

    function extractTurnTimesFromEvents(entries) {
      const times = new Map();
      if (!Array.isArray(entries)) return times;
      for (const record of entries) {
        const event = record?.event ?? record;
        if (!event || typeof event !== 'object') continue;
        if (!isValidTimeMs(event.time)) continue;
        const turn = event.data?.turn;
        if (typeof turn !== 'number' || !Number.isSafeInteger(turn) || turn < 0) continue;
        if (event.type === 'turn/start') {
          times.set(turn, event.time);
        } else if (event.type === 'user/message' && !times.has(turn)) {
          times.set(turn, event.time);
        }
      }
      return times;
    }

    function extractTurnTimesFromBinding(ctx, sessionId) {
      const pairs = [];
      if (!sessionId || typeof ctx?.sessions?.binding !== 'function') return pairs;
      let binding;
      try {
        binding = ctx.sessions.binding(sessionId);
      } catch {
        return pairs;
      }
      if (!binding) return pairs;

      try {
        const uiConv = ctx?.get?.('uiConversation') ?? ctx?.uiConversation;
        const conv = uiConv?.binding?.(binding);
        const timeline = conv?.snapshot?.getSnapshot?.()?.timeline;
        if (timeline?.turns && typeof timeline.turns.values === 'function') {
          for (const turn of timeline.turns.values()) {
            const ms = turn?.start?.time;
            if (typeof turn?.turn === 'number' && isValidTimeMs(ms)) {
              pairs.push([turn.turn, ms]);
            }
          }
        }
      } catch {
        // Ignore transient conversation store access errors.
      }

      try {
        const snap = binding.eventSource?.getSnapshot?.();
        const evTimes = extractTurnTimesFromEvents(snap?.entries);
        for (const pair of evTimes.entries()) {
          pairs.push(pair);
        }
      } catch {
        // Ignore transient eventSource access errors.
      }

      return pairs;
    }

    function getReactFiber(element) {
      if (!element || typeof element !== 'object') return null;
      const keys = Object.keys(element);
      for (const key of keys) {
        if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
          return element[key] ?? null;
        }
      }
      return null;
    }

    function readTurnNavigatorState(navElement, ctx) {
      const startFiber = getReactFiber(navElement);
      let items = null;
      let activeTurn = null;
      let busyTurn = null;
      let onNavigate = null;
      let sessionId = null;

      let fiber = startFiber;
      let hops = 0;
      while (fiber && hops < 24) {
        const props = fiber.memoizedProps;
        if (props && typeof props === 'object') {
          if (
            items === null &&
            Array.isArray(props.items) &&
            typeof props.onNavigate === 'function' &&
            'activeTurn' in props
          ) {
            items = props.items;
            activeTurn = typeof props.activeTurn === 'number' ? props.activeTurn : null;
            busyTurn = typeof props.busyTurn === 'number' ? props.busyTurn : null;
            onNavigate = props.onNavigate;
          }
          if (sessionId === null && typeof props.sessionId === 'string' && props.sessionId) {
            sessionId = props.sessionId;
          }
        }
        if (items !== null && sessionId !== null) break;
        fiber = fiber.return;
        hops += 1;
      }

      if (sessionId === null) {
        try {
          const byId = ctx?.sessions?.list?.getSnapshot?.()?.byId;
          if (byId && typeof byId === 'object') {
            for (const summary of Object.values(byId)) {
              if (summary && (summary.retainedBy?.mainView ?? 0) > 0) {
                sessionId = summary.id;
                break;
              }
            }
          }
        } catch {
          // Ignore session list lookup failure.
        }
      }

      if (!items || typeof onNavigate !== 'function') return null;
      return { items, activeTurn, busyTurn, onNavigate, sessionId };
    }

    function detectNativeTurnNavClass(doc) {
      try {
        const styleEl = doc?.querySelector?.(
          'style[data-plugin-css="@deepseek-ai/dsh-client-ui-chat/TurnNavigator.module.css"]',
        );
        const cssText = styleEl?.textContent ?? '';
        const match = /\.([A-Za-z0-9_-]+_frame)\b/.exec(cssText);
        return match ? match[1] : null;
      } catch {
        return null;
      }
    }

    function findNativeTurnNavigators(doc) {
      if (!doc || typeof doc.querySelectorAll !== 'function') return [];
      const found = [];
      const seen = new Set();

      const frameClass = detectNativeTurnNavClass(doc);
      if (frameClass) {
        const byClass = doc.querySelectorAll(`nav.${frameClass}`);
        for (const el of byClass) {
          if (el.getAttribute?.('data-dsh-turn-rail') === '1') continue;
          if (!seen.has(el)) {
            seen.add(el);
            found.push(el);
          }
        }
      }

      if (found.length === 0) {
        const navs = doc.querySelectorAll('nav[aria-label]');
        for (const el of navs) {
          if (el.getAttribute?.('data-dsh-turn-rail') === '1') continue;
          if (seen.has(el)) continue;
          const slot = el.parentElement;
          const frame = slot?.parentElement;
          if (!frame || typeof frame.querySelector !== 'function') continue;
          if (frame.querySelector('[data-chat-flow]')) {
            seen.add(el);
            found.push(el);
          }
        }
      }

      return found;
    }

    const RAIL_CSS = `
[data-dsh-turn-rail-native-hidden="1"] {
  visibility: hidden !important;
  pointer-events: none !important;
  opacity: 0 !important;
}

.dtr-frame {
  --turn-rail-band: calc(
    var(--dsh-conversation-viewport-height, 100dvh) - var(--dsh-composer-height, 152px)
  );
  position: absolute;
  top: calc(var(--turn-rail-band) / 2);
  right: 12px;
  width: 28px;
  max-height: min(max(0px, calc(var(--turn-rail-band) - 64px)), 420px);
  transform: translateY(-50%);
  pointer-events: auto;
  z-index: 8;
  user-select: none;
  -webkit-user-select: none;
}

@container (max-width: 900px) {
  .dtr-frame {
    display: none;
  }
}

.dtr-scroller {
  position: relative;
  max-height: inherit;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  padding: 6px 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0;
}

.dtr-scroller::-webkit-scrollbar {
  display: none;
}

.dtr-fade-top {
  mask-image: linear-gradient(to bottom, transparent 0, #000 24px, #000 100%);
}

.dtr-fade-bottom {
  mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - 24px), transparent 100%);
}

.dtr-fade-top.dtr-fade-bottom {
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 24px,
    #000 calc(100% - 24px),
    transparent 100%
  );
}

.dtr-node {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  flex: 0 0 auto;
  outline: none;
}

/* Native DSH single-turn horizontal tick */
.dtr-dot {
  height: 10px;
}

/* Merged day bar: native right-aligned bar with increased vertical height */
.dtr-pill {
  padding: 2.5px 0;
}

.dtr-glyph {
  display: block;
  width: 12px;
  background: var(--dsw-alias-border-l4, rgba(128, 128, 128, 0.35));
  transition: width 140ms ease, background-color 140ms ease, opacity 140ms ease;
}

.dtr-dot .dtr-glyph {
  height: 2px;
  border-radius: 2px;
}

.dtr-pill .dtr-glyph {
  border-radius: 2.5px;
}

/* Ordered before hover/active so those states keep their stronger bar. */
.dtr-dot.dtr-unloaded .dtr-glyph {
  width: 8px;
  opacity: 0.6;
}

.dtr-pill.dtr-unloaded .dtr-glyph {
  width: 9px;
  opacity: 0.6;
}

.dtr-node:hover .dtr-glyph,
.dtr-node[data-hovered="1"] .dtr-glyph {
  width: 18px;
  background: var(--dsw-alias-label-tertiary, #6b7280);
  opacity: 1;
}

.dtr-busy .dtr-glyph {
  animation: dtr-pulse 1s ease-in-out infinite;
}

.dtr-active .dtr-glyph {
  width: 20px;
  background: var(--dsw-alias-label-primary, #1f2937);
  opacity: 1;
}

.dtr-node:focus-visible .dtr-glyph {
  width: 20px;
  background: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3a7be0));
  opacity: 1;
}

.dtr-node:focus-visible::after {
  content: '';
  position: absolute;
  inset: 0 0 0 auto;
  width: 20px;
  border-radius: inherit;
  outline: 1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3a7be0));
  outline-offset: -1px;
}

.dtr-popover {
  position: absolute;
  right: calc(100% + 10px);
  top: 0;
  box-sizing: border-box;
  width: min(336px, calc(100cqw - 110px));
  padding: 14px 16px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.08));
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: var(--dsw-elevation-panel, 0 10px 32px rgba(0, 0, 0, 0.14));
  pointer-events: auto;
  z-index: 9;
  animation: dtr-pop-in 120ms ease-out;
}

/* Invisible hover bridge spanning the 10px gap between popover and rail */
.dtr-popover::after {
  content: '';
  position: absolute;
  top: -8px;
  bottom: -8px;
  left: 100%;
  width: 16px;
  pointer-events: auto;
}

.dtr-pop-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--dsw-alias-label-primary, #111827);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-word;
}

.dtr-pop-subtitle {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary, #6b7280));
}

.dtr-pop-body {
  margin-top: 8px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary, #4b5563);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  word-break: break-word;
}

.dtr-pop-footer {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  line-height: 1.3;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary, #6b7280));
  font-variant-numeric: tabular-nums;
}

.dtr-pop-list {
  margin-top: 10px;
  max-height: 276px;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-left: -8px;
  margin-right: -8px;
  padding: 0 2px;
  scrollbar-width: thin;
}

.dtr-pop-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  text-align: left;
  font: inherit;
  cursor: pointer;
  transition: background-color 100ms ease;
}

.dtr-pop-row:hover,
.dtr-pop-row:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1));
  outline: none;
}

.dtr-pop-row[data-active="1"] {
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2937) 8%, transparent);
}

.dtr-pop-row-time {
  flex: 0 0 auto;
  min-width: 36px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary, #6b7280));
  font-variant-numeric: tabular-nums;
}

.dtr-pop-row-text {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 13px;
  line-height: 1.4;
  color: var(--dsw-alias-label-primary, #111827);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dtr-pop-row[data-active="1"] .dtr-pop-row-text {
  font-weight: 600;
}

@keyframes dtr-pop-in {
  from {
    opacity: 0;
    transform: translateX(4px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes dtr-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dtr-glyph,
  .dtr-popover,
  .dtr-pop-row,
  .dtr-busy .dtr-glyph {
    transition: none;
    animation: none;
  }
}
`;

    function ensureStyleTag(doc, id, cssText) {
      if (!doc?.head) return;
      let el = doc.getElementById(id);
      if (!cssText) {
        if (el && el.parentNode) el.parentNode.removeChild(el);
        return;
      }
      if (!el) {
        el = doc.createElement('style');
        el.id = id;
        doc.head.appendChild(el);
      }
      if (el.textContent !== cssText) {
        el.textContent = cssText;
      }
    }

    function removeStyleTag(doc, id) {
      const el = doc?.getElementById?.(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    function createController(ctx, options) {
      const storage =
        options?.storage ??
        (typeof globalThis !== 'undefined' && globalThis.localStorage
          ? globalThis.localStorage
          : null);
      const doc =
        options?.document ??
        (typeof document !== 'undefined' ? document : null);
      const nowFn = typeof options?.now === 'function' ? options.now : () => Date.now();

      let settings = readSettings(storage);
      let disposed = false;
      let syncTimer = null;

      const timeCache = createTurnTimeCache(storage);
      const mountedRails = new Map(); // nativeNav -> RailInstance
      const prefetching = new Map(); // sessionId -> { baseSeq, controller }
      const sessionUnsubs = new Map(); // sessionId -> () => void

      const getSessionTitle = (sessionId) => {
        try {
          return ctx?.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.title ?? '';
        } catch {
          return '';
        }
      };

      const ensureSessionSubscription = (sessionId) => {
        if (!sessionId || sessionUnsubs.has(sessionId)) return;
        if (typeof ctx?.sessions?.binding !== 'function') return;
        let binding;
        try {
          binding = ctx.sessions.binding(sessionId);
        } catch {
          return;
        }
        if (!binding) return;
        const unsubs = [];
        try {
          if (typeof binding.eventSource?.subscribe === 'function') {
            unsubs.push(binding.eventSource.subscribe(() => scheduleSync()));
          }
        } catch {
          // Ignore subscribe error.
        }
        try {
          const outlineFace = binding.session?.projections?.faceOf?.('turnOutline');
          if (typeof outlineFace?.subscribe === 'function') {
            unsubs.push(outlineFace.subscribe(() => scheduleSync()));
          }
        } catch {
          // Ignore projection subscribe error.
        }
        if (unsubs.length > 0) {
          sessionUnsubs.set(sessionId, () => {
            for (const u of unsubs) {
              try {
                u();
              } catch {
                // Ignore unsubscribe error.
              }
            }
          });
        }
      };

      const maybePrefetchUnloadedTimes = (sessionId, items) => {
        if (!settings.enabled || !settings.prefetchUnloadedTimes || !sessionId) return;
        if (typeof ctx?.sessions?.binding !== 'function') return;

        const knownMap = timeCache.getMap(sessionId);
        const missingTurns = new Set();
        for (const item of items) {
          if (item.anchor?.kind === 'unloaded' && !knownMap.has(item.turn)) {
            missingTurns.add(item.turn);
          }
        }
        if (missingTurns.size === 0) return;

        let binding;
        try {
          binding = ctx.sessions.binding(sessionId);
        } catch {
          return;
        }
        const session = binding?.session;
        const pageFn = session?.remote?.session?.page;
        if (typeof pageFn !== 'function') return;

        const startBeforeSeq =
          typeof session.baseSeq === 'number' && session.baseSeq > 0 ? session.baseSeq : undefined;
        const existing = prefetching.get(sessionId);
        if (existing && existing.baseSeq === startBeforeSeq) return;
        if (existing) {
          try {
            existing.controller.abort();
          } catch {
            // Ignore abort error.
          }
        }

        const abortController = typeof AbortController === 'function' ? new AbortController() : null;
        const state = { baseSeq: startBeforeSeq, controller: abortController };
        prefetching.set(sessionId, state);

        const address =
          typeof session.sessionAddress === 'function'
            ? session.sessionAddress()
            : session.events?.address ?? { kind: 'session', sessionId };

        (async () => {
          let beforeSeq = startBeforeSeq;
          for (let page = 0; page < MAX_PREFETCH_PAGES; page += 1) {
            if (disposed || abortController?.signal?.aborted) return;
            const res = await pageFn.call(
              session.remote.session,
              {
                address,
                ...(beforeSeq !== undefined ? { beforeSeq } : {}),
                maxMessages: PREFETCH_PAGE_MESSAGES,
              },
              abortController?.signal,
            );
            if (disposed || abortController?.signal?.aborted) return;
            if (!res || res.ok !== true || !res.value) return;

            const records = Array.isArray(res.value.records) ? res.value.records : [];
            const discovered = extractTurnTimesFromEvents(records);
            if (discovered.size > 0) {
              const changed = timeCache.setMany(sessionId, discovered.entries());
              for (const turn of discovered.keys()) missingTurns.delete(turn);
              if (changed) scheduleSync();
            }

            if (missingTurns.size === 0 || !res.value.hasMore || records.length === 0) return;
            const firstSeq = records[0]?.event?.seq;
            if (typeof firstSeq !== 'number' || (beforeSeq !== undefined && firstSeq >= beforeSeq)) {
              return;
            }
            beforeSeq = firstSeq;

            await new Promise((resolve) => setTimeout(resolve, PREFETCH_YIELD_MS));
          }
        })()
          .catch(() => {
            // Silently tolerate aborted or unsupported background page requests.
          })
          .finally(() => {
            if (prefetching.get(sessionId) === state) {
              prefetching.delete(sessionId);
            }
          });
      };

      const mountRail = (nativeNav) => {
        const slot = nativeNav.parentElement;
        if (!slot || !doc) return null;

        const prevHiddenAttr = nativeNav.getAttribute('data-dsh-turn-rail-native-hidden');
        const prevAriaHidden = nativeNav.getAttribute('aria-hidden');
        const prevInert = nativeNav.hasAttribute('inert');
        nativeNav.setAttribute('data-dsh-turn-rail-native-hidden', '1');
        nativeNav.setAttribute('aria-hidden', 'true');
        nativeNav.setAttribute('inert', '');

        const frame = doc.createElement('nav');
        frame.className = 'dtr-frame';
        frame.setAttribute('data-dsh-turn-rail', '1');

        const scroller = doc.createElement('div');
        scroller.className = 'dtr-scroller';
        frame.appendChild(scroller);

        slot.appendChild(frame);

        let currentNodes = [];
        let currentState = null;
        let currentLocale = resolveLocale(ctx);
        let hoveredNodeId = null;
        let pointerInside = false;
        let closeTimer = null;
        let popoverEl = null;
        let lastActiveTurn = null;
        let lastNodeSignature = '';

        const updateScrollerFades = () => {
          if (!scroller) return;
          const top = scroller.scrollTop ?? 0;
          const clientH = scroller.clientHeight ?? 0;
          const scrollH = scroller.scrollHeight ?? 0;
          scroller.classList?.toggle?.('dtr-fade-top', top > 1);
          scroller.classList?.toggle?.('dtr-fade-bottom', top < scrollH - clientH - 1);
        };

        const cancelClose = () => {
          if (closeTimer !== null) {
            clearTimeout(closeTimer);
            closeTimer = null;
          }
        };

        const closePopover = () => {
          cancelClose();
          hoveredNodeId = null;
          if (popoverEl && popoverEl.parentNode) {
            popoverEl.parentNode.removeChild(popoverEl);
          }
          popoverEl = null;
          const buttons = scroller.querySelectorAll?.('[data-hovered="1"]') ?? [];
          for (const btn of buttons) btn.removeAttribute('data-hovered');
        };

        const scheduleClose = () => {
          cancelClose();
          closeTimer = setTimeout(() => {
            closeTimer = null;
            if (!pointerInside) closePopover();
          }, POPOVER_CLOSE_DELAY_MS);
        };

        const positionPopover = (anchorBtn) => {
          if (!popoverEl || !anchorBtn) return;
          try {
            const frameRect = frame.getBoundingClientRect?.();
            const btnRect = anchorBtn.getBoundingClientRect?.();
            const popRect = popoverEl.getBoundingClientRect?.();
            if (!frameRect || !btnRect || !popRect) return;
            const centerY = btnRect.top + btnRect.height / 2 - frameRect.top;
            const popH = popRect.height || 160;
            const desired = Math.round(centerY - popH / 2);

            const winH = typeof window !== 'undefined' ? window.innerHeight || 0 : 0;
            const scrollEl = frame.closest?.('[data-conversation-scroll]');
            const scrollRect = scrollEl?.getBoundingClientRect?.();
            const bandTop = scrollRect ? scrollRect.top + 12 : 12;
            const bandBottom = scrollRect
              ? scrollRect.bottom - 140
              : winH > 0
                ? winH - 140
                : frameRect.bottom;
            const minTop = Math.round(bandTop - frameRect.top);
            const maxTop = Math.max(minTop, Math.round(bandBottom - popH - frameRect.top));
            const clamped = Math.max(minTop, Math.min(maxTop, desired));
            popoverEl.style.top = `${clamped}px`;
          } catch {
            // Fallback to top: 0 in synthetic DOM environments.
          }
        };

        const openPopoverForNode = (node, anchorBtn) => {
          cancelClose();
          hoveredNodeId = node.id;

          const prevBtns = scroller.querySelectorAll?.('[data-hovered="1"]') ?? [];
          for (const btn of prevBtns) {
            if (btn !== anchorBtn) btn.removeAttribute('data-hovered');
          }
          anchorBtn?.setAttribute?.('data-hovered', '1');

          if (popoverEl && popoverEl.parentNode) {
            popoverEl.parentNode.removeChild(popoverEl);
          }

          const pop = doc.createElement('div');
          pop.className = 'dtr-popover';
          pop.setAttribute('role', node.kind === 'day' ? 'dialog' : 'tooltip');
          pop.setAttribute('data-dtr-node-id', node.id);

          pop.addEventListener('pointerenter', () => {
            pointerInside = true;
            cancelClose();
          });
          pop.addEventListener('pointerleave', () => {
            pointerInside = false;
            scheduleClose();
          });

          const strings = getStrings(currentLocale);
          const activeTurn = currentState?.activeTurn ?? null;

          if (node.kind === 'day') {
            const titleEl = doc.createElement('div');
            titleEl.className = 'dtr-pop-title';
            const sessionTitle = getSessionTitle(currentState?.sessionId);
            titleEl.textContent = pickGroupTitle(node, sessionTitle, currentLocale);
            pop.appendChild(titleEl);

            const subEl = doc.createElement('div');
            subEl.className = 'dtr-pop-subtitle';
            subEl.textContent = formatDaySubtitle(node, currentLocale, nowFn());
            pop.appendChild(subEl);

            const listEl = doc.createElement('div');
            listEl.className = 'dtr-pop-list';

            let activeRowEl = null;
            for (const entry of node.turns) {
              const row = doc.createElement('button');
              row.type = 'button';
              row.className = 'dtr-pop-row';
              const isRowActive = entry.item.turn === activeTurn;
              if (isRowActive) {
                row.setAttribute('data-active', '1');
                activeRowEl = row;
              }

              const timeSpan = doc.createElement('span');
              timeSpan.className = 'dtr-pop-row-time';
              timeSpan.textContent =
                formatTimeHHMM(entry.time) || `#${entry.index + 1}`;
              row.appendChild(timeSpan);

              const textSpan = doc.createElement('span');
              textSpan.className = 'dtr-pop-row-text';
              textSpan.textContent =
                cleanPromptSnippet(entry.item.prompt) ||
                strings.turnFallback(entry.item.turn);
              row.appendChild(textSpan);

              row.addEventListener('click', (ev) => {
                ev.stopPropagation();
                currentState?.onNavigate?.(entry.item);
                closePopover();
              });

              listEl.appendChild(row);
            }
            pop.appendChild(listEl);

            frame.appendChild(pop);
            popoverEl = pop;
            positionPopover(anchorBtn);
            if (activeRowEl && typeof activeRowEl.scrollIntoView === 'function') {
              try {
                activeRowEl.scrollIntoView({ block: 'nearest' });
              } catch {
                // Ignore scrollIntoView option errors.
              }
            }
          } else {
            const titleEl = doc.createElement('div');
            titleEl.className = 'dtr-pop-title';
            titleEl.textContent =
              cleanPromptSnippet(node.item.prompt) ||
              strings.turnFallback(node.item.turn);
            pop.appendChild(titleEl);

            const responseText = cleanPromptSnippet(node.item.response);
            if (responseText) {
              const bodyEl = doc.createElement('div');
              bodyEl.className = 'dtr-pop-body';
              bodyEl.textContent = responseText;
              pop.appendChild(bodyEl);
            }

            const footerEl = doc.createElement('div');
            footerEl.className = 'dtr-pop-footer';

            const countSpan = doc.createElement('span');
            countSpan.textContent = strings.counter(node.index + 1, node.total);
            footerEl.appendChild(countSpan);

            const timeText = formatFullDateTime(node.time, currentLocale);
            if (timeText) {
              const dateSpan = doc.createElement('span');
              dateSpan.textContent = timeText;
              footerEl.appendChild(dateSpan);
            }
            pop.appendChild(footerEl);

            frame.appendChild(pop);
            popoverEl = pop;
            positionPopover(anchorBtn);
          }
        };

        const handleFrameEnter = () => {
          pointerInside = true;
          cancelClose();
        };

        const handleFrameLeave = () => {
          pointerInside = false;
          scheduleClose();
        };

        const handleKeyDown = (ev) => {
          if (ev.key === 'Escape') {
            closePopover();
          }
        };

        const handleFocusOut = (ev) => {
          const next = ev?.relatedTarget;
          if (!pointerInside && (!next || !frame.contains?.(next))) {
            closePopover();
          }
        };

        frame.addEventListener('pointerenter', handleFrameEnter);
        frame.addEventListener('pointerleave', handleFrameLeave);
        frame.addEventListener('keydown', handleKeyDown);
        frame.addEventListener('focusout', handleFocusOut);
        scroller.addEventListener('scroll', updateScrollerFades, { passive: true });

        const render = () => {
          const state = readTurnNavigatorState(nativeNav, ctx);
          if (!state || state.items.length < 2) {
            frame.style.display = 'none';
            closePopover();
            currentNodes = [];
            currentState = state;
            lastNodeSignature = '';
            return;
          }

          frame.style.display = '';
          currentState = state;
          currentLocale = resolveLocale(ctx);
          const strings = getStrings(currentLocale);
          frame.setAttribute('aria-label', strings.railLabel);

          if (state.sessionId) {
            ensureSessionSubscription(state.sessionId);
            const livePairs = extractTurnTimesFromBinding(ctx, state.sessionId);
            if (livePairs.length > 0) {
              timeCache.setMany(state.sessionId, livePairs);
            }
            maybePrefetchUnloadedTimes(state.sessionId, state.items);
          }

          const turnTimes = state.sessionId ? timeCache.getMap(state.sessionId) : null;
          const nodes = groupTurnsIntoRailNodes(state.items, turnTimes, settings);
          currentNodes = nodes;

          const activeTurn = state.activeTurn;
          const busyTurn = state.busyTurn;

          const sig = `${currentLocale}|${activeTurn}|${busyTurn}|${nodes
            .map((n) =>
              n.kind === 'day'
                ? `D:${n.id}:${n.pillHeight}:${n.turns.length}:${n.startTime ?? ''}:${n.endTime ?? ''}`
                : `T:${n.id}:${n.item.anchor?.kind ?? ''}:${n.time ?? ''}`,
            )
            .join(',')}`;

          if (sig === lastNodeSignature) {
            updateScrollerFades();
            return;
          }
          lastNodeSignature = sig;

          scroller.textContent = '';
          let activeBtn = null;
          let hoveredBtn = null;
          let hoveredNode = null;

          for (const node of nodes) {
            const btn = doc.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-dtr-node-id', node.id);

            const glyph = doc.createElement('span');
            glyph.className = 'dtr-glyph';

            if (node.kind === 'day') {
              const containsActive =
                activeTurn !== null && node.turns.some((t) => t.item.turn === activeTurn);
              const containsBusy =
                busyTurn !== null && node.turns.some((t) => t.item.turn === busyTurn);
              const allUnloaded = node.turns.every((t) => t.item.anchor?.kind === 'unloaded');

              btn.className = [
                'dtr-node',
                'dtr-pill',
                containsActive ? 'dtr-active' : '',
                containsBusy ? 'dtr-busy' : '',
                allUnloaded ? 'dtr-unloaded' : '',
              ]
                .filter(Boolean)
                .join(' ');
              glyph.style.height = `${node.pillHeight}px`;

              const dayLabel = isValidTimeMs(node.dateMs)
                ? formatDayLabel(node.dateMs, currentLocale, nowFn())
                : strings.earlierTitle;
              btn.setAttribute('aria-label', strings.jumpDay(dayLabel, node.turns.length));
              if (containsActive) {
                btn.setAttribute('aria-current', 'true');
                activeBtn = btn;
              }
              if (containsBusy) btn.setAttribute('aria-busy', 'true');

              btn.addEventListener('click', () => {
                const target =
                  node.turns.find((t) => t.item.turn === activeTurn)?.item ??
                  node.turns[0]?.item;
                if (target) currentState?.onNavigate?.(target);
              });
            } else {
              const isActive = node.item.turn === activeTurn;
              const isBusy = node.item.turn === busyTurn;
              const isUnloaded = node.item.anchor?.kind === 'unloaded';

              btn.className = [
                'dtr-node',
                'dtr-dot',
                isActive ? 'dtr-active' : '',
                isBusy ? 'dtr-busy' : '',
                isUnloaded ? 'dtr-unloaded' : '',
              ]
                .filter(Boolean)
                .join(' ');
              btn.setAttribute('aria-label', strings.jumpTurn(node.item.turn));
              if (isActive) {
                btn.setAttribute('aria-current', 'true');
                activeBtn = btn;
              }
              if (isBusy) btn.setAttribute('aria-busy', 'true');

              btn.addEventListener('click', () => {
                currentState?.onNavigate?.(node.item);
              });
            }

            btn.addEventListener('pointerenter', () => {
              openPopoverForNode(node, btn);
            });
            btn.addEventListener('focus', () => {
              openPopoverForNode(node, btn);
            });

            btn.appendChild(glyph);
            scroller.appendChild(btn);

            if (hoveredNodeId === node.id) {
              hoveredBtn = btn;
              hoveredNode = node;
            }
          }

          if (hoveredNode && hoveredBtn && pointerInside) {
            openPopoverForNode(hoveredNode, hoveredBtn);
          } else if (hoveredNodeId && !hoveredNode) {
            closePopover();
          }

          if (activeBtn && activeTurn !== lastActiveTurn && !pointerInside) {
            lastActiveTurn = activeTurn;
            if (typeof activeBtn.scrollIntoView === 'function') {
              try {
                activeBtn.scrollIntoView({ block: 'nearest' });
              } catch {
                // Ignore scrollIntoView errors.
              }
            }
          }

          updateScrollerFades();
        };

        let navObserver = null;
        if (typeof MutationObserver === 'function') {
          navObserver = new MutationObserver(() => scheduleSync());
          navObserver.observe(nativeNav, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-current', 'aria-busy', 'class', 'data-index'],
          });
        }

        const unmount = () => {
          closePopover();
          if (navObserver) {
            navObserver.disconnect();
            navObserver = null;
          }
          frame.removeEventListener('pointerenter', handleFrameEnter);
          frame.removeEventListener('pointerleave', handleFrameLeave);
          frame.removeEventListener('keydown', handleKeyDown);
          frame.removeEventListener('focusout', handleFocusOut);
          scroller.removeEventListener('scroll', updateScrollerFades);
          if (frame.parentNode) frame.parentNode.removeChild(frame);

          if (prevHiddenAttr === null) {
            nativeNav.removeAttribute('data-dsh-turn-rail-native-hidden');
          } else {
            nativeNav.setAttribute('data-dsh-turn-rail-native-hidden', prevHiddenAttr);
          }
          if (prevAriaHidden === null) {
            nativeNav.removeAttribute('aria-hidden');
          } else {
            nativeNav.setAttribute('aria-hidden', prevAriaHidden);
          }
          if (!prevInert) {
            nativeNav.removeAttribute('inert');
          }
        };

        return {
          nativeNav,
          frame,
          render,
          unmount,
          getSummary: () => ({
            sessionId: currentState?.sessionId ?? null,
            turnCount: currentState?.items?.length ?? 0,
            nodeCount: currentNodes.length,
            pillCount: currentNodes.filter((n) => n.kind === 'day').length,
            dotCount: currentNodes.filter((n) => n.kind === 'turn').length,
            activeTurn: currentState?.activeTurn ?? null,
          }),
        };
      };

      const syncNow = () => {
        if (disposed) return;

        if (!settings.enabled) {
          for (const [nav, instance] of mountedRails.entries()) {
            instance.unmount();
            mountedRails.delete(nav);
          }
          ensureStyleTag(doc, STYLE_ID, '');
          return;
        }

        ensureStyleTag(doc, STYLE_ID, RAIL_CSS);

        const activeNavs = new Set(findNativeTurnNavigators(doc));
        for (const [nav, instance] of mountedRails.entries()) {
          if (!activeNavs.has(nav) || !nav.isConnected) {
            instance.unmount();
            mountedRails.delete(nav);
          }
        }

        for (const nav of activeNavs) {
          let instance = mountedRails.get(nav);
          if (!instance) {
            instance = mountRail(nav);
            if (instance) mountedRails.set(nav, instance);
          }
          instance?.render();
        }
      };

      const scheduleSync = (immediate = false) => {
        if (disposed) return;
        if (syncTimer !== null) {
          clearTimeout(syncTimer);
          syncTimer = null;
        }
        if (immediate) {
          syncNow();
          return;
        }
        syncTimer = setTimeout(() => {
          syncTimer = null;
          syncNow();
        }, SYNC_DEBOUNCE_MS);
      };

      const updateSettings = (patch) => {
        settings = sanitizeSettings({ ...settings, ...(patch ?? {}) });
        writeSettings(storage, settings);
        scheduleSync(true);
        return { ...settings };
      };

      const resetSettings = () => updateSettings(DEFAULT_SETTINGS);

      const getState = () => ({
        settings: { ...settings },
        railCount: mountedRails.size,
        rails: [...mountedRails.values()].map((r) => r.getSummary()),
        cachedSessions: timeCache.getSessionCount(),
      });

      const dispose = () => {
        disposed = true;
        if (syncTimer !== null) {
          clearTimeout(syncTimer);
          syncTimer = null;
        }
        for (const entry of prefetching.values()) {
          try {
            entry.controller?.abort?.();
          } catch {
            // Ignore abort errors.
          }
        }
        prefetching.clear();
        for (const unsub of sessionUnsubs.values()) {
          try {
            unsub();
          } catch {
            // Ignore unsubscribe errors.
          }
        }
        sessionUnsubs.clear();
        for (const instance of mountedRails.values()) {
          instance.unmount();
        }
        mountedRails.clear();
        timeCache.dispose();
        removeStyleTag(doc, STYLE_ID);
      };

      return {
        getSettings: () => ({ ...settings }),
        updateSettings,
        resetSettings,
        getState,
        syncNow,
        scheduleSync,
        dispose,
        _timeCache: timeCache,
      };
    }

    const inject = ['sessions'];

    function apply(ctx) {
      const controller = createController(ctx);

      ctx.effect(() => {
        let domObserver = null;
        if (typeof MutationObserver === 'function' && typeof document !== 'undefined' && document.body) {
          domObserver = new MutationObserver((records) => {
            for (const rec of records) {
              const target = rec.target;
              if (target && typeof target.closest === 'function' && target.closest('[data-dsh-turn-rail="1"]')) {
                continue;
              }
              if (rec.addedNodes?.length || rec.removedNodes?.length) {
                for (const n of rec.addedNodes ?? []) {
                  if (n?.nodeType === 1) {
                    controller.scheduleSync();
                    return;
                  }
                }
                for (const n of rec.removedNodes ?? []) {
                  if (n?.nodeType === 1) {
                    controller.scheduleSync();
                    return;
                  }
                }
              }
            }
          });
          domObserver.observe(document.body, { childList: true, subtree: true });
        }

        const unsubs = [];
        try {
          if (typeof ctx.sessions?.list?.subscribe === 'function') {
            unsubs.push(ctx.sessions.list.subscribe(() => controller.scheduleSync()));
          }
        } catch {
          // Ignore optional session list subscribe failure.
        }

        controller.scheduleSync(true);

        return () => {
          if (domObserver) domObserver.disconnect();
          for (const unsub of unsubs) {
            if (typeof unsub === 'function') unsub();
          }
          controller.dispose();
        };
      }, 'dsh-turn-rail: lifecycle');

      const attachOptional = (serviceName, subscribeFn) => {
        if (typeof ctx.inject === 'function') {
          ctx.inject([serviceName], (scope) => {
            scope.effect(() => {
              const unsub = subscribeFn(scope);
              controller.scheduleSync();
              return () => {
                if (typeof unsub === 'function') unsub();
              };
            }, `dsh-turn-rail: ${serviceName}`);
          });
        }
      };

      attachOptional('locale', (scope) => {
        const svc = scope.get?.('locale') ?? scope.locale;
        return svc?.current?.subscribe?.(() => controller.scheduleSync());
      });
      attachOptional('uiConversation', () => undefined);

      const bridge = {
        id: PLUGIN_ID,
        getSettings: controller.getSettings,
        updateSettings: controller.updateSettings,
        resetSettings: controller.resetSettings,
        getState: controller.getState,
        refresh: () => controller.syncNow(),
      };

      ctx.effect(() => {
        if (typeof globalThis !== 'undefined') {
          globalThis.__DSH_TURN_RAIL__ = bridge;
        }
        return () => {
          if (typeof globalThis !== 'undefined' && globalThis.__DSH_TURN_RAIL__ === bridge) {
            delete globalThis.__DSH_TURN_RAIL__;
          }
        };
      }, 'dsh-turn-rail: bridge');
    }

    return {
      inject,
      apply,
      PLUGIN_ID,
      SETTINGS_KEY,
      TIMES_KEY,
      STYLE_ID,
      DEFAULT_SETTINGS,
      RAIL_CSS,
      sanitizeSettings,
      normalizeLocale,
      getLocalDayKey,
      formatTimeHHMM,
      formatDayLabel,
      formatDaySubtitle,
      formatFullDateTime,
      pickGroupTitle,
      computePillHeight,
      groupTurnsIntoRailNodes,
      createTurnTimeCache,
      extractTurnTimesFromEvents,
      readTurnNavigatorState,
      findNativeTurnNavigators,
      createController,
    };
  },
});
