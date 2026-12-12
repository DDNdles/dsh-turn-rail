window.__ModuleLoader__.load({
  id: '@ddnoodles/dsh-turn-rail',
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
    const PROMPT_PREVIEW_LIMIT = 200;
    const RESPONSE_PREVIEW_LIMIT = 480;
    const SCROLL_ALIGN_OFFSET_PX = 24;
    const NEAR_BOTTOM_PX = 25;
    const PENDING_SCROLL_TTL_MS = 8000;

    const DEFAULT_SETTINGS = Object.freeze({
      enabled: true,
      collapseThreshold: 12,
      minGroupSize: 2,
      recentUnfoldedCount: 3,
      maxLatestDayUnfolded: 5,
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

    function renderPreviewMarkdown(el, source) {
      const text = cleanPromptSnippet(source.replace(/^[ \t]{0,3}(?:#{1,6}|>|[-+*]|\d+[.)])[ \t]+/gm, ''));
      const doc = el.ownerDocument;

      const appendInline = (parent, value, depth = 0) => {
        if (depth >= 4) {
          parent.appendChild(doc.createTextNode(value));
          return;
        }
        const token = /\\(?<escaped>[\\`*_~[\]()])|(?<ticks>`+)(?<code>[^`]+?)(?:\k<ticks>|(?=…$))|!?\[(?<label>[^\]\n]+)\]\((?:[^()\n]|\([^()\n]*\))*\)|(?<marker>\*\*\*|___|\*\*|__|~~|\*|_)(?<formatted>\S(?:.*?\S)?)(?:\k<marker>|(?=…$))/g;
        let offset = 0;
        for (const match of value.matchAll(token)) {
          const { escaped, code, label, marker, formatted } = match.groups;
          const end = match.index + match[0].length;
          if (marker?.startsWith('_') && /\w/.test(value[match.index - 1] ?? '') &&
              /\w/.test(value[end] ?? '')) continue;
          if (match.index > offset) parent.appendChild(doc.createTextNode(value.slice(offset, match.index)));
          if (escaped !== undefined) {
            parent.appendChild(doc.createTextNode(escaped));
          } else if (label !== undefined) {
            appendInline(parent, label, depth + 1);
          } else {
            const tag = code !== undefined ? 'code' : marker === '~~' ? 'del' :
              marker.length >= 2 ? 'strong' : 'em';
            const child = doc.createElement(tag);
            if (code !== undefined) {
              child.textContent = code.trim();
            } else if (marker.length === 3) {
              const emphasis = doc.createElement('em');
              appendInline(emphasis, formatted, depth + 1);
              child.appendChild(emphasis);
            } else {
              appendInline(child, formatted, depth + 1);
            }
            parent.appendChild(child);
          }
          offset = end;
        }
        if (offset < value.length) parent.appendChild(doc.createTextNode(value.slice(offset)));
      };

      appendInline(el, text);
    }

    function previewTextParts(parts, limit) {
      let text = '';
      for (const part of parts) {
        if (typeof part !== 'string' || !part) continue;
        const separator = text ? '\n' : '';
        const remaining = Math.max(0, limit - text.length - separator.length);
        if (part.length > remaining) return `${text}${separator}${part.slice(0, remaining).trimEnd()}…`;
        text += separator + part;
      }
      return text.trim();
    }

    function extractContentTextPreview(content, limit) {
      if (!Array.isArray(content)) return '';
      const parts = [];
      for (const block of content) {
        if (block && block.type === 'text' && typeof block.text === 'string') {
          parts.push(block.text);
        }
      }
      return previewTextParts(parts, limit);
    }

    function extractAssistantBlocksPreview(blocks, limit) {
      if (!Array.isArray(blocks)) return '';
      const parts = [];
      for (const block of blocks) {
        if (block && block.kind === 'text' && typeof block.text === 'string') {
          parts.push(block.text);
        }
      }
      return previewTextParts(parts, limit);
    }

    function getItemKey(item) {
      if (item && typeof item.navKey === 'string' && item.navKey) return item.navKey;
      return `turn:${item?.turn ?? 0}`;
    }

    function resolveItemTime(item, turnTimes) {
      if (isValidTimeMs(item?.time)) return item.time;
      if (item?.isSteering) return null;
      if (!turnTimes) return null;
      const val =
        typeof turnTimes.get === 'function' ? turnTimes.get(item?.turn) : turnTimes[item?.turn];
      return isValidTimeMs(val) ? val : null;
    }

    function pickGroupTitle(group, sessionTitle, locale) {
      let firstNonEmpty = '';
      for (const entry of group.turns) {
        const p = cleanPromptSnippet(entry.item?.prompt);
        if (!p) continue;
        if (!firstNonEmpty) firstNonEmpty = p;
        // Prefer a substantive prompt over a bare slash command like `/compact`.
        if (!/^\/[a-z0-9_-]+$/i.test(p)) {
          return entry.item.prompt;
        }
      }
      if (firstNonEmpty) return firstNonEmpty;
      const cleanSession = cleanPromptSnippet(sessionTitle);
      if (cleanSession) return cleanSession;
      if (isValidTimeMs(group.dateMs)) return formatDayLabel(group.dateMs, locale);
      return getStrings(locale).earlierTitle;
    }

    function makeTurnNode(item, index, total, time) {
      return {
        kind: 'turn',
        id: getItemKey(item),
        item,
        index,
        total,
        time: isValidTimeMs(time) ? time : null,
      };
    }

    function makeDayNode(dayKey, entries) {
      let startTime = null;
      let endTime = null;
      for (const entry of entries) {
        if (isValidTimeMs(entry.time)) {
          if (startTime === null || entry.time < startTime) startTime = entry.time;
          if (endTime === null || entry.time > endTime) endTime = entry.time;
        }
      }
      const firstKey = getItemKey(entries[0]?.item);
      const lastKey = getItemKey(entries[entries.length - 1]?.item ?? entries[0]?.item);
      return {
        kind: 'day',
        id: `day:${dayKey ?? 'unknown'}:${firstKey}..${lastKey}`,
        dayKey,
        dateMs: startTime,
        startTime,
        endTime,
        turns: entries,
      };
    }

    /**
     * Core grouping algorithm:
     * - When total turns <= collapseThreshold, every turn stays an individual dot.
     * - When total turns > collapseThreshold, contiguous runs by local calendar day
     *   are collapsed into vertical pill bars (for days with >= minGroupSize turns),
     *   while opening the day containing the active prompt. At the end of a
     *   busy latest day, only its tail stays open; within that day the window moves.
     */
    function groupTurnsIntoRailNodes(items, turnTimes, rawSettings, activeNavKey = null) {
      if (!Array.isArray(items) || items.length < 2) return [];
      const settings = sanitizeSettings(rawSettings);
      const total = items.length;

      if (!settings.enabled || total <= settings.collapseThreshold) {
        return items.map((item, index) =>
          makeTurnNode(item, index, total, resolveItemTime(item, turnTimes)),
        );
      }

      // Partition chronologically into contiguous local-day runs.
      const runs = [];
      for (let index = 0; index < total; index += 1) {
        const item = items[index];
        const time = resolveItemTime(item, turnTimes);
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
      const activeIndex = activeNavKey === null
        ? -1
        : items.findIndex((item) => getItemKey(item) === activeNavKey);
      const appendEntries = (dayKey, entries, unfold = false) => {
        if (!unfold && entries.length >= settings.minGroupSize) {
          nodes.push(makeDayNode(dayKey, entries));
        } else {
          for (const entry of entries) {
            nodes.push(makeTurnNode(entry.item, entry.index, total, entry.time));
          }
        }
      };

      for (const run of runs) {
        const { dayKey, entries } = run;
        const startIndex = entries[0].index;
        const activeOffset = activeIndex - startIndex;
        const containsActive = activeOffset >= 0 && activeOffset < entries.length;
        const isLatest = startIndex + entries.length === total;
        if (!isLatest || (!containsActive && activeIndex !== -1)) {
          appendEntries(dayKey, entries, containsActive);
        } else if (dayKey !== null && entries.length <= settings.maxLatestDayUnfolded) {
          appendEntries(dayKey, entries, true);
        } else {
          let end = entries.length;
          let start = Math.max(0, end - settings.recentUnfoldedCount);
          if (containsActive && activeOffset < start) {
            const windowSize = Math.min(entries.length, Math.max(1, settings.maxLatestDayUnfolded));
            start = Math.max(0, Math.min(activeOffset - Math.floor(windowSize / 2), end - windowSize));
            end = start + windowSize;
          }
          appendEntries(dayKey, entries.slice(0, start));
          appendEntries(dayKey, entries.slice(start, end), true);
          appendEntries(dayKey, entries.slice(end));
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

    function isValidTurnNumber(val) {
      return typeof val === 'number' && Number.isSafeInteger(val) && val >= 0;
    }

    function isHumanUserMessageEvent(event) {
      if (!event || event.type !== 'user/message') return false;
      if (event.surfaceOp !== undefined && event.surfaceOp !== 'append') return false;
      const sourceKind = event.data?.source?.kind;
      return sourceKind === undefined || sourceKind === 'user';
    }

    function extractTurnTimesFromEvents(entries) {
      const times = new Map();
      if (!Array.isArray(entries)) return times;
      let currentTurn = null;
      for (const record of entries) {
        const event = record?.event ?? record;
        if (!event || typeof event !== 'object') continue;
        const explicitTurn = isValidTurnNumber(event.data?.turn) ? event.data.turn : null;
        if (event.type === 'turn/start' && explicitTurn !== null) {
          currentTurn = explicitTurn;
          if (isValidTimeMs(event.time)) times.set(explicitTurn, event.time);
          continue;
        }
        if (event.type === 'turn/end' && explicitTurn !== null) {
          if (currentTurn === explicitTurn) currentTurn = null;
          continue;
        }
        const turn = explicitTurn ?? currentTurn;
        if (turn === null || !isValidTimeMs(event.time)) continue;
        if (event.type === 'user/message' && !times.has(turn)) {
          times.set(turn, event.time);
        }
      }
      return times;
    }

    /**
     * Extract mid-turn human messages (2nd+ user/message within the same turn,
     * i.e. steering inputs) along with their timestamps and following assistant
     * preview from raw event logs (used for unloaded history prefetch & fallback).
     */
    function extractMidTurnMessagesFromEvents(entries) {
      const byTurn = new Map();
      if (!Array.isArray(entries)) return byTurn;

      const humanBuckets = new Map(); // turn -> Array<{ seq, messageId, time, prompt, response }>
      let currentTurn = null;

      for (const record of entries) {
        const event = record?.event ?? record;
        if (!event || typeof event !== 'object') continue;
        const explicitTurn = isValidTurnNumber(event.data?.turn) ? event.data.turn : null;

        if (event.type === 'turn/start' && explicitTurn !== null) {
          currentTurn = explicitTurn;
          continue;
        }
        if (event.type === 'turn/end' && explicitTurn !== null) {
          if (currentTurn === explicitTurn) currentTurn = null;
          continue;
        }

        const turn = explicitTurn ?? currentTurn;
        if (turn === null) continue;

        if (isHumanUserMessageEvent(event) && event.data?.source?.kind === 'user') {
          let list = humanBuckets.get(turn);
          if (!list) {
            list = [];
            humanBuckets.set(turn, list);
          }
          const seq = isValidTurnNumber(event.seq) ? event.seq : null;
          const messageId = event.data?.id !== undefined ? String(event.data.id) : null;
          const prompt = extractContentTextPreview(event.data?.content, PROMPT_PREVIEW_LIMIT);
          const time = isValidTimeMs(event.time) ? event.time : null;
          list.push({ turn, seq, messageId, time, prompt, response: '' });
          continue;
        }

        if (event.type === 'assistant/message') {
          const list = humanBuckets.get(turn);
          if (list && list.length > 0) {
            const resp = extractContentTextPreview(
              event.data?.message?.content,
              RESPONSE_PREVIEW_LIMIT,
            );
            if (resp) {
              list[list.length - 1].response = resp;
            }
          }
        }
      }

      for (const [turn, list] of humanBuckets.entries()) {
        if (list.length > 1) {
          byTurn.set(turn, list.slice(1));
        }
      }
      return byTurn;
    }

    function getChatSnapshotFromBinding(ctx, sessionId) {
      if (!sessionId || typeof ctx?.sessions?.binding !== 'function') return null;
      let binding;
      try {
        binding = ctx.sessions.binding(sessionId);
      } catch {
        return null;
      }
      if (!binding) return null;
      try {
        const uiConv = ctx?.get?.('uiConversation') ?? ctx?.uiConversation;
        const conv = uiConv?.binding?.(binding);
        if (!conv) return null;
        const snap = conv.snapshot?.getSnapshot?.();
        return snap?.views?.get?.('chat') ?? conv.target?.('chat')?.getSnapshot?.() ?? null;
      } catch {
        return null;
      }
    }

    function isVisibleNode(node) {
      if (!node || typeof node !== 'object') return false;
      return node.visibility === undefined || node.visibility === 'visible';
    }

    function isHumanChatNode(node) {
      return isVisibleNode(node) && (node.kind === 'user' || node.kind === 'steering');
    }

    /**
     * Expand native per-turn items so mid-turn human messages (`steering` or
     * additional `user` nodes within a single turn) appear as their own
     * navigable timeline entries with per-segment response previews and true
     * timestamps.
     */
    function expandRailItems(baseItems, chatSnapshot, midTurnByTurn, turnTimes) {
      const normalizedBase = Array.isArray(baseItems) ? baseItems : [];
      const hasChat =
        chatSnapshot &&
        typeof chatSnapshot.locations?.getTurn === 'function' &&
        typeof chatSnapshot.nodes?.get === 'function';

      // Synthesize base turn list when native TurnNavigator did not mount (< 2 turns,
      // e.g. a single long-running turn that already has steering messages).
      let seedItems = normalizedBase;
      if (seedItems.length === 0 && hasChat) {
        const turnOrder = Array.isArray(chatSnapshot.timeline?.turnOrder)
          ? chatSnapshot.timeline.turnOrder
          : [];
        seedItems = turnOrder.map((turn) => ({
          turn,
          prompt: '',
          response: '',
          anchor: { kind: 'loaded', key: '' },
        }));
      }

      if (seedItems.length === 0) return [];

      const expanded = [];

      for (const base of seedItems) {
        const turn = base.turn;
        const baseTurnTime =
          resolveItemTime(base, turnTimes) ??
          (isValidTimeMs(chatSnapshot?.timeline?.turns?.get?.(turn)?.start?.time)
            ? chatSnapshot.timeline.turns.get(turn).start.time
            : null);

        if (hasChat) {
          const keys = chatSnapshot.locations.getTurn(turn);
          if (Array.isArray(keys) && keys.length > 0) {
            const turnNodes = [];
            const humanIndices = [];
            for (const key of keys) {
              const node = chatSnapshot.nodes.get(key);
              if (!isVisibleNode(node)) continue;
              const idx = turnNodes.length;
              turnNodes.push(node);
              if (isHumanChatNode(node)) {
                humanIndices.push(idx);
              }
            }

            if (humanIndices.length >= 1) {
              const firstHuman = turnNodes[humanIndices[0]];
              const firstIsOpeningUser =
                firstHuman.kind === 'user' ||
                (base.anchor?.kind === 'loaded' &&
                  base.anchor.key &&
                  firstHuman.key === base.anchor.key) ||
                (!base.prompt && base.anchor?.kind !== 'unloaded');

              if (!firstIsOpeningUser) {
                // Opening user message of this turn is outside the loaded window;
                // preserve the base turn item first, then append all loaded steering nodes.
                expanded.push({
                  ...base,
                  navKey: `turn:${turn}`,
                  isSteering: false,
                  ...(isValidTimeMs(baseTurnTime) ? { time: baseTurnTime } : {}),
                });
                for (let h = 0; h < humanIndices.length; h += 1) {
                  const startIdx = humanIndices[h];
                  const endIdx =
                    h + 1 < humanIndices.length ? humanIndices[h + 1] : turnNodes.length;
                  const humanNode = turnNodes[startIdx];
                  let segResponse = '';
                  for (let j = endIdx - 1; j > startIdx; j -= 1) {
                    const candidate = turnNodes[j];
                    if (candidate.kind === 'assistant-step') {
                      const text = extractAssistantBlocksPreview(
                        candidate.data?.blocks,
                        RESPONSE_PREVIEW_LIMIT,
                      );
                      if (text) {
                        segResponse = text;
                        break;
                      }
                    }
                  }
                  const nodePrompt = extractContentTextPreview(
                    humanNode.data?.content,
                    PROMPT_PREVIEW_LIMIT,
                  );
                  const nodeTime = isValidTimeMs(humanNode.data?.time)
                    ? humanNode.data.time
                    : null;
                  const nodeKey = typeof humanNode.key === 'string' ? humanNode.key : '';
                  const nodeSeq = isValidTurnNumber(humanNode.data?.seq)
                    ? humanNode.data.seq
                    : isValidTurnNumber(humanNode.anchorSeq)
                      ? humanNode.anchorSeq
                      : null;
                  expanded.push({
                    turn,
                    navKey: nodeKey ? `node:${nodeKey}` : `seq:${nodeSeq ?? `${turn}-s${h}`}`,
                    isSteering: true,
                    seq: nodeSeq,
                    messageId:
                      humanNode.data?.messageId !== undefined
                        ? String(humanNode.data.messageId)
                        : null,
                    prompt: nodePrompt,
                    response: segResponse,
                    time: nodeTime,
                    anchor: nodeKey
                      ? { kind: 'loaded', key: nodeKey }
                      : { kind: 'unloaded', seq: nodeSeq ?? 0 },
                  });
                }
                continue;
              }

              if (humanIndices.length >= 2) {
                for (let h = 0; h < humanIndices.length; h += 1) {
                  const startIdx = humanIndices[h];
                  const endIdx =
                    h + 1 < humanIndices.length ? humanIndices[h + 1] : turnNodes.length;
                  const humanNode = turnNodes[startIdx];

                  let segResponse = '';
                  for (let j = endIdx - 1; j > startIdx; j -= 1) {
                    const candidate = turnNodes[j];
                    if (candidate.kind === 'assistant-step') {
                      const text = extractAssistantBlocksPreview(
                        candidate.data?.blocks,
                        RESPONSE_PREVIEW_LIMIT,
                      );
                      if (text) {
                        segResponse = text;
                        break;
                      }
                    }
                  }

                  const nodePrompt = extractContentTextPreview(
                    humanNode.data?.content,
                    PROMPT_PREVIEW_LIMIT,
                  );
                  const nodeTime = isValidTimeMs(humanNode.data?.time)
                    ? humanNode.data.time
                    : h === 0
                      ? baseTurnTime
                      : null;
                  const nodeKey =
                    typeof humanNode.key === 'string' && humanNode.key
                      ? humanNode.key
                      : base.anchor?.key ?? '';
                  const nodeSeq = isValidTurnNumber(humanNode.data?.seq)
                    ? humanNode.data.seq
                    : isValidTurnNumber(humanNode.anchorSeq)
                      ? humanNode.anchorSeq
                      : null;

                  if (h === 0) {
                    expanded.push({
                      ...base,
                      navKey: `turn:${turn}`,
                      isSteering: false,
                      seq: nodeSeq,
                      prompt: nodePrompt || base.prompt || '',
                      response: segResponse,
                      time: nodeTime,
                      anchor: nodeKey ? { kind: 'loaded', key: nodeKey } : base.anchor,
                    });
                  } else {
                    expanded.push({
                      turn,
                      navKey: nodeKey ? `node:${nodeKey}` : `seq:${nodeSeq ?? `${turn}-${h}`}`,
                      isSteering: true,
                      seq: nodeSeq,
                      messageId:
                        humanNode.data?.messageId !== undefined
                          ? String(humanNode.data.messageId)
                          : null,
                      prompt: nodePrompt,
                      response: segResponse,
                      time: nodeTime,
                      anchor: nodeKey
                        ? { kind: 'loaded', key: nodeKey }
                        : { kind: 'unloaded', seq: nodeSeq ?? 0 },
                    });
                  }
                }
                continue;
              }

              const humanNode = turnNodes[humanIndices[0]];
              const nodePrompt = extractContentTextPreview(
                humanNode.data?.content,
                PROMPT_PREVIEW_LIMIT,
              );
              let resp = '';
              for (let j = turnNodes.length - 1; j > humanIndices[0]; j -= 1) {
                const candidate = turnNodes[j];
                if (candidate.kind === 'assistant-step') {
                  resp = extractAssistantBlocksPreview(candidate.data?.blocks, RESPONSE_PREVIEW_LIMIT);
                  if (resp) break;
                }
              }
              const nodeTime = isValidTimeMs(humanNode.data?.time)
                ? humanNode.data.time
                : baseTurnTime;
              const nodeKey =
                typeof humanNode.key === 'string' && humanNode.key
                  ? humanNode.key
                  : base.anchor?.key ?? '';
              expanded.push({
                ...base,
                navKey: `turn:${turn}`,
                isSteering: false,
                prompt: base.prompt || nodePrompt || '',
                response: resp || base.response || '',
                time: nodeTime,
                anchor:
                  base.anchor?.kind === 'loaded' && base.anchor.key
                    ? base.anchor
                    : nodeKey
                      ? { kind: 'loaded', key: nodeKey }
                      : base.anchor,
              });
              continue;
            }
          }
        }

        // Unloaded turn or no ChatSnapshot loaded nodes: include any mid-turn
        // steering messages discovered from eventSource / background prefetch.
        expanded.push({
          ...base,
          navKey: getItemKey(base),
          isSteering: false,
          ...(isValidTimeMs(baseTurnTime) ? { time: baseTurnTime } : {}),
        });

        const extraList = midTurnByTurn?.get?.(turn);
        if (Array.isArray(extraList) && extraList.length > 0) {
          for (let i = 0; i < extraList.length; i += 1) {
            const extra = extraList[i];
            const seq = isValidTurnNumber(extra.seq) ? extra.seq : null;
            expanded.push({
              turn,
              navKey:
                seq !== null
                  ? `seq:${seq}`
                  : extra.messageId
                    ? `msg:${extra.messageId}`
                    : `steer:${turn}:${i}`,
              isSteering: true,
              seq,
              messageId: extra.messageId ?? null,
              prompt: extra.prompt ?? '',
              response: extra.response ?? '',
              time: isValidTimeMs(extra.time) ? extra.time : null,
              anchor: { kind: 'unloaded', seq: seq ?? base.anchor?.seq ?? 0 },
            });
          }
        }
      }

      return expanded;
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
        const convSnap = conv?.snapshot?.getSnapshot?.();
        const chatSnap = convSnap?.views?.get?.('chat') ?? conv?.target?.('chat')?.getSnapshot?.();
        const timeline = chatSnap?.timeline ?? convSnap?.timeline;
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

    function isCommittedFiber(fiber) {
      let cur = fiber;
      let hops = 0;
      while (cur && cur.return && hops < 256) {
        cur = cur.return;
        hops += 1;
      }
      if (!cur || !cur.stateNode || typeof cur.stateNode !== 'object') return null;
      if (!('current' in cur.stateNode)) return null;
      return cur.stateNode.current === cur;
    }

    function getReactFiber(element) {
      if (!element || typeof element !== 'object') return null;
      const keys = Object.keys(element);
      for (const key of keys) {
        if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
          const fiber = element[key] ?? null;
          if (!fiber) return null;
          if (fiber.alternate && isCommittedFiber(fiber) === false) {
            return fiber.alternate;
          }
          return fiber;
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

      // Cross-check active/busy turn against committed DOM attributes on nativeNav
      // so double-buffered React fibers can never cause a 1-render-stale activeTurn.
      try {
        const activeDom = navElement?.querySelector?.('button[aria-current="true"]');
        const activeIdx = activeDom ? Number(activeDom.getAttribute?.('data-index')) : NaN;
        if (Number.isSafeInteger(activeIdx) && activeIdx >= 0 && activeIdx < items.length) {
          activeTurn = items[activeIdx].turn;
        }
        const busyDom = navElement?.querySelector?.('button[aria-busy="true"]');
        const busyIdx = busyDom ? Number(busyDom.getAttribute?.('data-index')) : NaN;
        if (Number.isSafeInteger(busyIdx) && busyIdx >= 0 && busyIdx < items.length) {
          busyTurn = items[busyIdx].turn;
        }
      } catch {
        // Ignore DOM cross-check errors in minimal environments.
      }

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

    function preferredScrollBehavior() {
      try {
        if (
          typeof matchMedia === 'function' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return 'auto';
        }
      } catch {
        // Ignore matchMedia errors.
      }
      return 'smooth';
    }

    function readSessionIdFromElement(element, ctx) {
      let fiber = getReactFiber(element);
      let hops = 0;
      while (fiber && hops < 32) {
        const props = fiber.memoizedProps;
        if (props && typeof props === 'object' && typeof props.sessionId === 'string' && props.sessionId) {
          return props.sessionId;
        }
        fiber = fiber.return;
        hops += 1;
      }
      try {
        const byId = ctx?.sessions?.list?.getSnapshot?.()?.byId;
        if (byId && typeof byId === 'object') {
          for (const summary of Object.values(byId)) {
            if (summary && (summary.retainedBy?.mainView ?? 0) > 0) {
              return summary.id;
            }
          }
        }
      } catch {
        // Ignore session list lookup failure.
      }
      return null;
    }

    function findChatRootForAnchor(el) {
      if (!el) return null;
      let cur = el;
      for (let i = 0; i < 6 && cur; i += 1) {
        if (typeof cur.querySelector === 'function' && cur.querySelector('[data-chat-flow]')) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    }

    function findChatScroller(chatRoot) {
      if (!chatRoot) return null;
      const flow = chatRoot.querySelector?.('[data-chat-flow]');
      if (flow && typeof flow.closest === 'function') {
        const outer = flow.closest('[data-conversation-scroll]');
        if (outer) return outer;
      }
      if (typeof chatRoot.closest === 'function') {
        const outer = chatRoot.closest('[data-conversation-scroll]');
        if (outer) return outer;
      }
      if (flow?.parentElement) return flow.parentElement;
      return null;
    }

    function findChatNodeRow(chatRoot, anchorKey) {
      if (!chatRoot || !anchorKey || typeof chatRoot.querySelectorAll !== 'function') return null;
      const rows = chatRoot.querySelectorAll('[data-chat-node-key], [data-chat-anchor-key]');
      let fallback = null;
      for (const row of rows) {
        if (row.hasAttribute?.('hidden')) continue;
        const nodeKey = row.getAttribute?.('data-chat-node-key');
        const aKey = row.getAttribute?.('data-chat-anchor-key');
        if (nodeKey === anchorKey || aKey === anchorKey) return row;
        if (!fallback && nodeKey === anchorKey) fallback = row;
      }
      return fallback;
    }

    function scrollToChatNode(chatRoot, item) {
      const key = item?.anchor?.kind === 'loaded' ? item.anchor.key : null;
      if (!chatRoot || !key) return false;
      const row = findChatNodeRow(chatRoot, key);
      if (!row) return false;
      const scroller = findChatScroller(chatRoot);
      if (!scroller) {
        if (typeof row.scrollIntoView === 'function') {
          row.scrollIntoView({ behavior: preferredScrollBehavior(), block: 'start' });
          return true;
        }
        return false;
      }

      const alignNow = () => {
        try {
          const rowRect = row.getBoundingClientRect?.();
          const scrollerRect = scroller.getBoundingClientRect?.();
          if (!rowRect || !scrollerRect) return false;
          const targetTop = Math.max(
            0,
            (scroller.scrollTop ?? 0) + (rowRect.top - scrollerRect.top) - SCROLL_ALIGN_OFFSET_PX,
          );
          if (typeof scroller.scrollTo === 'function') {
            scroller.scrollTo({ top: targetTop, behavior: preferredScrollBehavior() });
          } else {
            scroller.scrollTop = targetTop;
          }
          return true;
        } catch {
          return false;
        }
      };

      // Defensive: if a mid-turn row were ever folded inside turn-process, expand first.
      if (row.hasAttribute?.('data-turn-process-hidden')) {
        const toggle = chatRoot.querySelector?.(`[data-turn-process="${item.turn}"]`);
        if (toggle && typeof toggle.click === 'function') {
          toggle.click();
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => alignNow());
          } else {
            setTimeout(alignNow, 16);
          }
          return true;
        }
      }

      return alignNow();
    }

    /**
     * Determine which expanded item is currently active in the viewport.
     * - Mirrors DSH's ChatReading near-bottom rule: when scrolled to the bottom
     *   of a scrollable transcript, always highlight the very last item.
     * - When the active turn contains multiple human messages (e.g. steering),
     *   measure their DOM positions against DSH's reading line to highlight the
     *   exact active message instead of lighting up every message in the turn.
     */
    function resolveActiveNavKey(items, activeTurn, chatRoot) {
      if (!Array.isArray(items) || items.length === 0) return null;

      const scroller = findChatScroller(chatRoot);
      const scrollerRect = scroller?.getBoundingClientRect?.();
      const viewH = scroller ? scroller.clientHeight || scrollerRect?.height || 0 : 0;
      const scrollH = scroller?.scrollHeight ?? 0;
      const scrollTop = scroller?.scrollTop ?? 0;
      const maxScroll = Math.max(0, scrollH - viewH);
      const nearBottom =
        maxScroll > 1 && scrollTop > 0 && maxScroll - scrollTop <= NEAR_BOTTOM_PX;

      if (nearBottom) {
        return getItemKey(items[items.length - 1]);
      }

      const candidates =
        activeTurn !== null && activeTurn !== undefined
          ? items.filter((it) => it.turn === activeTurn)
          : items;
      if (candidates.length === 0) return null;
      if (candidates.length === 1 && activeTurn !== null && activeTurn !== undefined) {
        return getItemKey(candidates[0]);
      }

      if (!scroller || !scrollerRect) {
        return getItemKey(candidates[0]);
      }

      const line = scrollerRect.top + Math.min(96, viewH * 0.2) + 2;
      let chosen = candidates[0];
      let sawPositionedRow = false;

      for (const candidate of candidates) {
        if (candidate.anchor?.kind !== 'loaded' || !candidate.anchor.key) continue;
        const row = findChatNodeRow(chatRoot, candidate.anchor.key);
        const rect = row?.getBoundingClientRect?.();
        if (!rect) continue;
        sawPositionedRow = true;
        if (rect.top <= line) {
          chosen = candidate;
        }
      }

      return sawPositionedRow ? getItemKey(chosen) : getItemKey(candidates[0]);
    }

    function findFallbackChatFrames(doc, coveredRoots) {
      if (!doc || typeof doc.querySelectorAll !== 'function') return [];
      const frames = [];
      const seen = new Set();
      const flows = doc.querySelectorAll('[data-chat-flow]');
      for (const flow of flows) {
        // Walk up from [data-chat-flow] (.column) -> .scroll -> .root -> .frame
        const chatFrame = flow.parentElement?.parentElement?.parentElement ?? flow.parentElement;
        if (!chatFrame || seen.has(chatFrame) || coveredRoots.has(chatFrame)) continue;
        seen.add(chatFrame);
        frames.push(chatFrame);
      }
      return frames;
    }

    const RAIL_CSS = `
[data-dsh-turn-rail-native-hidden="1"] {
  visibility: hidden !important;
  pointer-events: none !important;
  opacity: 0 !important;
}

.dtr-slot {
  z-index: 7;
  height: 0;
  padding-inline: calc(var(--dsh-composer-side-clearance, 0px) + 16px);
  pointer-events: none;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  container-type: inline-size;
}

[data-conversation-scroll] .dtr-slot {
  position: sticky;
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
  justify-content: center;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  flex: 0 0 auto;
  outline: none;
}

.dtr-dot {
  height: 12px;
}

.dtr-pill {
  height: 25px;
}

.dtr-glyph {
  display: block;
  background: var(--dsw-alias-border-l4, rgba(128, 128, 128, 0.35));
  transition: background-color 140ms ease, opacity 140ms ease;
}

.dtr-dot .dtr-glyph {
  width: 6px;
  height: 6px;
  mask-image: radial-gradient(circle closest-side, #000 82%, transparent 100%);
}

.dtr-pill .dtr-glyph {
  width: 4px;
  height: 18px;
  border-radius: 999px;
}

.dtr-unloaded .dtr-glyph {
  opacity: 0.6;
}

.dtr-node:hover .dtr-glyph,
.dtr-node[data-hovered="1"] .dtr-glyph {
  background: var(--dsw-alias-label-tertiary, #6b7280);
  opacity: 1;
}

.dtr-busy .dtr-glyph {
  animation: dtr-pulse 1s ease-in-out infinite;
}

.dtr-active .dtr-glyph {
  background: var(--dsw-alias-label-secondary, #737373);
  opacity: 1;
}

.dtr-node:focus-visible .dtr-glyph {
  background: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3a7be0));
  opacity: 1;
}

.dtr-node:focus-visible::after {
  content: '';
  position: absolute;
  inset: 0 4px;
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

.dtr-popover code {
  padding-inline: 2px;
  border-radius: 3px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1));
  font-size: 0.95em;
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
      const midTurnCache = new Map(); // sessionId -> Map<turn, Array<extra>>
      const mountedRails = new Map(); // mountTarget (nativeNav | chatFrame) -> RailInstance
      const prefetching = new Map(); // sessionId -> { baseSeq, controller }
      const sessionUnsubs = new Map(); // sessionId -> () => void

      const mergeMidTurnMessages = (sessionId, discoveredByTurn) => {
        if (!sessionId || !discoveredByTurn || discoveredByTurn.size === 0) return false;
        let byTurn = midTurnCache.get(sessionId);
        if (!byTurn) {
          byTurn = new Map();
          midTurnCache.set(sessionId, byTurn);
        }
        let changed = false;
        for (const [turn, list] of discoveredByTurn.entries()) {
          if (!Array.isArray(list) || list.length === 0) continue;
          const existing = byTurn.get(turn) ?? [];
          const byKey = new Map();
          for (const entry of existing) {
            const k = entry.seq !== null ? `s:${entry.seq}` : `m:${entry.messageId ?? entry.prompt}`;
            byKey.set(k, entry);
          }
          for (const entry of list) {
            const k = entry.seq !== null ? `s:${entry.seq}` : `m:${entry.messageId ?? entry.prompt}`;
            const prev = byKey.get(k);
            if (!prev) {
              byKey.set(k, entry);
              changed = true;
            } else if (
              (!prev.response && entry.response) ||
              (!prev.prompt && entry.prompt) ||
              (!prev.time && entry.time)
            ) {
              byKey.set(k, {
                ...prev,
                prompt: prev.prompt || entry.prompt,
                response: prev.response || entry.response,
                time: prev.time ?? entry.time,
              });
              changed = true;
            }
          }
          const merged = [...byKey.values()].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
          byTurn.set(turn, merged);
        }
        return changed;
      };

      const getSessionTitle = (sessionId) => {
        try {
          return ctx?.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.title ?? '';
        } catch {
          return '';
        }
      };

      const ensureSessionSubscription = (sessionId) => {
        if (!sessionId) return;
        if (typeof ctx?.sessions?.binding !== 'function') return;
        const existing = sessionUnsubs.get(sessionId);
        if (existing && existing.hasConvSub) return;

        let binding;
        try {
          binding = ctx.sessions.binding(sessionId);
        } catch {
          return;
        }
        if (!binding) return;

        const record = existing ?? { unsubs: [], hasBaseSub: false, hasConvSub: false };
        if (!record.hasBaseSub) {
          record.hasBaseSub = true;
          try {
            if (typeof binding.eventSource?.subscribe === 'function') {
              record.unsubs.push(binding.eventSource.subscribe(() => scheduleSync()));
            }
          } catch {
            // Ignore subscribe error.
          }
          try {
            const outlineFace = binding.session?.projections?.faceOf?.('turnOutline');
            if (typeof outlineFace?.subscribe === 'function') {
              record.unsubs.push(outlineFace.subscribe(() => scheduleSync()));
            }
          } catch {
            // Ignore projection subscribe error.
          }
        }
        if (!record.hasConvSub) {
          try {
            const uiConv = ctx?.get?.('uiConversation') ?? ctx?.uiConversation;
            const conv = uiConv?.binding?.(binding);
            if (typeof conv?.snapshot?.subscribe === 'function') {
              record.unsubs.push(conv.snapshot.subscribe(() => scheduleSync()));
              record.hasConvSub = true;
            }
          } catch {
            // Ignore uiConversation subscribe error.
          }
        }
        if (record.unsubs.length > 0 && !existing) {
          sessionUnsubs.set(sessionId, record);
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
            let changed = false;
            if (discovered.size > 0) {
              changed = timeCache.setMany(sessionId, discovered.entries()) || changed;
              for (const turn of discovered.keys()) missingTurns.delete(turn);
            }
            const midTurns = extractMidTurnMessagesFromEvents(records);
            if (midTurns.size > 0) {
              changed = mergeMidTurnMessages(sessionId, midTurns) || changed;
            }
            if (changed) scheduleSync();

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

      const mountRail = (mountTarget, mountOpts = {}) => {
        const isFallback = Boolean(mountOpts.isFallback);
        const nativeNav = isFallback ? null : mountTarget;
        const chatRoot = isFallback ? mountTarget : findChatRootForAnchor(nativeNav);
        if (!doc) return null;

        let slot = null;
        let ownSlot = null;
        let prevHiddenAttr = null;
        let prevAriaHidden = null;
        let prevInert = false;

        if (isFallback) {
          ownSlot = doc.createElement('div');
          ownSlot.className = 'dtr-slot';
          ownSlot.setAttribute('data-dsh-turn-rail', '1');
          ownSlot.setAttribute('data-dsh-turn-rail-slot', '1');
          if (typeof mountTarget.insertBefore === 'function' && mountTarget.firstChild) {
            mountTarget.insertBefore(ownSlot, mountTarget.firstChild);
          } else {
            mountTarget.appendChild(ownSlot);
          }
          slot = ownSlot;
        } else {
          slot = nativeNav.parentElement;
          if (!slot) return null;
          prevHiddenAttr = nativeNav.getAttribute('data-dsh-turn-rail-native-hidden');
          prevAriaHidden = nativeNav.getAttribute('aria-hidden');
          prevInert = nativeNav.hasAttribute('inert');
          nativeNav.setAttribute('data-dsh-turn-rail-native-hidden', '1');
          nativeNav.setAttribute('aria-hidden', 'true');
          nativeNav.setAttribute('inert', '');
        }

        const frame = doc.createElement('nav');
        frame.className = 'dtr-frame';
        frame.setAttribute('data-dsh-turn-rail', '1');

        const scroller = doc.createElement('div');
        scroller.className = 'dtr-scroller';
        frame.appendChild(scroller);

        slot.appendChild(frame);

        let currentNodes = [];
        let currentState = null;
        let currentActiveNavKey = null;
        let currentLocale = resolveLocale(ctx);
        let hoveredNodeId = null;
        let pointerInside = false;
        let closeTimer = null;
        let popoverEl = null;
        let lastActiveNavKey = null;
        let lastNodeSignature = '';
        let pendingScroll = null;
        let chatScrollerEl = null;
        let scrollRaf = null;

        const handleChatScroll = () => {
          if (scrollRaf !== null) return;
          const run = () => {
            scrollRaf = null;
            if (!disposed) render();
          };
          if (typeof requestAnimationFrame === 'function') {
            scrollRaf = requestAnimationFrame(run);
          } else {
            scrollRaf = setTimeout(run, 16);
          }
        };

        const syncChatScrollListener = (needed) => {
          const target = needed ? findChatScroller(chatRoot) : null;
          if (target === chatScrollerEl) return;
          if (chatScrollerEl) {
            chatScrollerEl.removeEventListener('scroll', handleChatScroll);
            chatScrollerEl = null;
          }
          if (target && typeof target.addEventListener === 'function') {
            chatScrollerEl = target;
            chatScrollerEl.addEventListener('scroll', handleChatScroll, { passive: true });
          }
        };

        const navigateToItem = (item) => {
          if (!item) return;
          const root = chatRoot ?? findChatRootForAnchor(frame);

          if (!item.isSteering && typeof currentState?.onNavigate === 'function') {
            pendingScroll = null;
            currentState.onNavigate(item);
            return;
          }

          if (item.anchor?.kind === 'loaded') {
            pendingScroll = null;
            const scrolled = scrollToChatNode(root, item);
            if (scrolled) {
              scheduleSync();
              return;
            }
          }

          if (item.isSteering && item.anchor?.kind === 'unloaded') {
            pendingScroll = {
              turn: item.turn,
              seq: item.seq ?? item.anchor.seq ?? null,
              messageId: item.messageId ?? null,
              expiresAt: nowFn() + PENDING_SCROLL_TTL_MS,
            };
          }

          if (typeof currentState?.onNavigate === 'function') {
            currentState.onNavigate(item);
          }
        };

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
          const activeKey = currentActiveNavKey;

          if (node.kind === 'day') {
            const titleEl = doc.createElement('div');
            titleEl.className = 'dtr-pop-title';
            const sessionTitle = getSessionTitle(currentState?.sessionId);
            renderPreviewMarkdown(titleEl, pickGroupTitle(node, sessionTitle, currentLocale));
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
              const isRowActive = activeKey !== null && getItemKey(entry.item) === activeKey;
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
              renderPreviewMarkdown(textSpan, entry.item.prompt?.trim() || strings.turnFallback(entry.item.turn));
              row.appendChild(textSpan);

              row.addEventListener('click', (ev) => {
                ev.stopPropagation();
                navigateToItem(entry.item);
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
            renderPreviewMarkdown(titleEl, node.item.prompt?.trim() || strings.turnFallback(node.item.turn));
            pop.appendChild(titleEl);

            const responseText = node.item.response?.trim();
            if (responseText) {
              const bodyEl = doc.createElement('div');
              bodyEl.className = 'dtr-pop-body';
              renderPreviewMarkdown(bodyEl, responseText);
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
          let state;
          if (isFallback) {
            const sessionId = readSessionIdFromElement(mountTarget, ctx);
            state = sessionId
              ? { items: [], activeTurn: null, busyTurn: null, onNavigate: null, sessionId }
              : null;
          } else {
            state = readTurnNavigatorState(nativeNav, ctx);
          }

          if (!state) {
            frame.style.display = 'none';
            closePopover();
            syncChatScrollListener(false);
            currentNodes = [];
            currentState = null;
            currentActiveNavKey = null;
            lastNodeSignature = '';
            return;
          }

          let chatSnap = null;
          if (state.sessionId) {
            ensureSessionSubscription(state.sessionId);
            const livePairs = extractTurnTimesFromBinding(ctx, state.sessionId);
            if (livePairs.length > 0) {
              timeCache.setMany(state.sessionId, livePairs);
            }
            try {
              const binding = ctx?.sessions?.binding?.(state.sessionId);
              const evEntries = binding?.eventSource?.getSnapshot?.()?.entries;
              if (Array.isArray(evEntries) && evEntries.length > 0) {
                mergeMidTurnMessages(state.sessionId, extractMidTurnMessagesFromEvents(evEntries));
              }
            } catch {
              // Ignore eventSource mid-turn extraction errors.
            }
            chatSnap = getChatSnapshotFromBinding(ctx, state.sessionId);
            if (state.items.length > 0) {
              maybePrefetchUnloadedTimes(state.sessionId, state.items);
            }
          }

          const turnTimes = state.sessionId ? timeCache.getMap(state.sessionId) : null;
          const midTurnByTurn = state.sessionId ? midTurnCache.get(state.sessionId) : null;
          const expandedItems = expandRailItems(state.items, chatSnap, midTurnByTurn, turnTimes);

          if (expandedItems.length < 2) {
            frame.style.display = 'none';
            closePopover();
            syncChatScrollListener(false);
            currentNodes = [];
            currentState = { ...state, items: expandedItems };
            currentActiveNavKey = null;
            lastNodeSignature = '';
            return;
          }

          const hasSteering = expandedItems.some((it) => it.isSteering);
          syncChatScrollListener(hasSteering || isFallback);

          // Complete deferred steering scroll once unloaded history finishes paging in.
          if (pendingScroll) {
            if (nowFn() > pendingScroll.expiresAt) {
              pendingScroll = null;
            } else {
              const landed = expandedItems.find(
                (it) =>
                  it.isSteering &&
                  it.anchor?.kind === 'loaded' &&
                  it.turn === pendingScroll.turn &&
                  ((pendingScroll.seq !== null && it.seq === pendingScroll.seq) ||
                    (pendingScroll.messageId !== null && it.messageId === pendingScroll.messageId)),
              );
              if (landed) {
                pendingScroll = null;
                scrollToChatNode(chatRoot ?? findChatRootForAnchor(frame), landed);
              }
            }
          }

          frame.style.display = '';
          const effectiveState = { ...state, items: expandedItems };
          currentState = effectiveState;
          currentLocale = resolveLocale(ctx);
          const strings = getStrings(currentLocale);
          frame.setAttribute('aria-label', strings.railLabel);

          const activeNavKey = resolveActiveNavKey(
            expandedItems,
            state.activeTurn,
            chatRoot ?? findChatRootForAnchor(frame),
          );
          const nodes = groupTurnsIntoRailNodes(expandedItems, turnTimes, settings, activeNavKey);
          currentNodes = nodes;
          currentActiveNavKey = activeNavKey;
          const busyTurn = state.busyTurn;

          const sig = `${currentLocale}|${activeNavKey ?? ''}|${busyTurn ?? ''}|${nodes
            .map((n) =>
              n.kind === 'day'
                ? `D:${n.id}:${n.turns.length}:${n.startTime ?? ''}:${n.endTime ?? ''}`
                : `T:${n.id}:${n.item.anchor?.kind ?? ''}:${n.time ?? ''}:${n.item.prompt ?? ''}:${n.item.response ?? ''}`,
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
                activeNavKey !== null &&
                node.turns.some((t) => getItemKey(t.item) === activeNavKey);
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
                  node.turns.find((t) => getItemKey(t.item) === activeNavKey)?.item ??
                  node.turns[0]?.item;
                if (target) navigateToItem(target);
              });
            } else {
              const isActive = activeNavKey !== null && getItemKey(node.item) === activeNavKey;
              const isBusy =
                busyTurn !== null && node.item.turn === busyTurn && !node.item.isSteering;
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
              btn.setAttribute('aria-label', strings.jumpTurn(node.index + 1));
              if (isActive) {
                btn.setAttribute('aria-current', 'true');
                activeBtn = btn;
              }
              if (isBusy) btn.setAttribute('aria-busy', 'true');

              btn.addEventListener('click', () => {
                navigateToItem(node.item);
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

          if (activeBtn && activeNavKey !== lastActiveNavKey && !pointerInside) {
            lastActiveNavKey = activeNavKey;
            const top = activeBtn.offsetTop;
            const bottom = top + activeBtn.offsetHeight;
            if (top < scroller.scrollTop) {
              scroller.scrollTop = top;
            } else if (bottom > scroller.scrollTop + scroller.clientHeight) {
              scroller.scrollTop = bottom - scroller.clientHeight;
            }
          }

          updateScrollerFades();
        };

        let navObserver = null;
        if (!isFallback && typeof MutationObserver === 'function') {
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
          syncChatScrollListener(false);
          if (scrollRaf !== null) {
            if (typeof cancelAnimationFrame === 'function') {
              cancelAnimationFrame(scrollRaf);
            } else {
              clearTimeout(scrollRaf);
            }
            scrollRaf = null;
          }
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
          if (ownSlot && ownSlot.parentNode) ownSlot.parentNode.removeChild(ownSlot);

          if (nativeNav) {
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
          }
        };

        return {
          nativeNav,
          mountTarget,
          isFallback,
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
            activeNavKey: currentActiveNavKey,
            isFallback,
          }),
        };
      };

      const syncNow = () => {
        if (disposed) return;

        if (!settings.enabled) {
          for (const [target, instance] of mountedRails.entries()) {
            instance.unmount();
            mountedRails.delete(target);
          }
          ensureStyleTag(doc, STYLE_ID, '');
          return;
        }

        ensureStyleTag(doc, STYLE_ID, RAIL_CSS);

        const activeNavs = new Set(findNativeTurnNavigators(doc));
        const coveredRoots = new Set();
        for (const nav of activeNavs) {
          const root = findChatRootForAnchor(nav);
          if (root) coveredRoots.add(root);
        }

        // Also detect 1-turn chat frames that have >= 2 human messages via steering
        // (where native TurnNavigator returns null because turn count < 2).
        const activeFallbackFrames = new Set();
        for (const chatFrame of findFallbackChatFrames(doc, coveredRoots)) {
          const sessionId = readSessionIdFromElement(chatFrame, ctx);
          if (!sessionId) continue;
          ensureSessionSubscription(sessionId);
          const chatSnap = getChatSnapshotFromBinding(ctx, sessionId);
          const turnTimes = timeCache.getMap(sessionId);
          const midTurnByTurn = midTurnCache.get(sessionId);
          const expanded = expandRailItems([], chatSnap, midTurnByTurn, turnTimes);
          if (expanded.length >= 2) {
            activeFallbackFrames.add(chatFrame);
          }
        }

        for (const [target, instance] of mountedRails.entries()) {
          const keep = instance.isFallback
            ? activeFallbackFrames.has(target) && target.isConnected
            : activeNavs.has(target) && target.isConnected;
          if (!keep) {
            instance.unmount();
            mountedRails.delete(target);
          }
        }

        for (const nav of activeNavs) {
          let instance = mountedRails.get(nav);
          if (!instance) {
            instance = mountRail(nav, { isFallback: false });
            if (instance) mountedRails.set(nav, instance);
          }
          instance?.render();
        }

        for (const chatFrame of activeFallbackFrames) {
          let instance = mountedRails.get(chatFrame);
          if (!instance) {
            instance = mountRail(chatFrame, { isFallback: true });
            if (instance) mountedRails.set(chatFrame, instance);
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
        for (const record of sessionUnsubs.values()) {
          const list = Array.isArray(record?.unsubs) ? record.unsubs : [record];
          for (const unsub of list) {
            try {
              if (typeof unsub === 'function') unsub();
            } catch {
              // Ignore unsubscribe errors.
            }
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
      groupTurnsIntoRailNodes,
      createTurnTimeCache,
      extractTurnTimesFromEvents,
      extractMidTurnMessagesFromEvents,
      expandRailItems,
      resolveActiveNavKey,
      readTurnNavigatorState,
      findNativeTurnNavigators,
      createController,
    };
  },
});
