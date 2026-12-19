/* 星斗抓抓机 · 课堂开抓（纯扭蛋机台，无角色立绘）
 * 纯原生 JS，无外部依赖。文件结构：
 *   1. 基础工具 / 状态 / 本地存储
 *   2. 音效、彩带、Toast、弹窗
 *   3. 路由 / 扭蛋机台 / 星光榜 / 玩家卡册 / 皮肤库
 *   4. 下爪、开抓、判定、撤销
 *   5. 老师设置（名单、清空、确认）
 *   6. 事件绑定与初始化
 */
(function () {
  'use strict';

  const DATA = window.CLAW_DATA;
  const appEl = document.getElementById('app');
  if (!DATA || !appEl) {
    if (appEl) {
      appEl.innerHTML = '<div class="wrap"><div class="not-found"><span class="not-found-art">!</span><h1>机台的资料走丢了</h1><p>没有找到 data.js，请确认所有文件都在一起后再刷新页面。</p></div></div>';
    }
    return;
  }

  const STORE_KEY = DATA.storeKey;
  const STUDENT_COUNT = 36;
  const CAPSULES = DATA.capsuleMeta || {};

  const modalRoot = document.getElementById('modalRoot');
  const toastRoot = document.getElementById('toastRoot');
  const soundToggle = document.getElementById('soundToggle');
  const confettiCanvas = document.getElementById('confettiCanvas');

  const DAY = 24 * 60 * 60 * 1000;
  const HISTORY_LIMIT = 24;
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const LEGACY_DEFAULT_CLASS_NAMES = ['彩虹班'];

  /**
   * 三批机台扭蛋，共 46 款：街头乱斗 16 款、午夜派对 15 款、星辉限定 15 款。
   * 扭蛋不代表固定同学：每次下爪都从“今天还没被抽到”的同学里随机选一位。
   */
  const CLAW_CASTS = [
    {
      name: '街头乱斗',
      code: 'STREET BRAWL',
      keys: ['cola', 'soda', 'peach', 'mint', 'lemon', 'grape', 'orange', 'berry', 'melon', 'cherry', 'lime', 'coco', 'mango', 'lychee', 'pop', 'star']
    },
    {
      name: '午夜派对',
      code: 'MIDNIGHT RIOT',
      keys: ['cocoa', 'vanilla', 'caramel', 'coffee', 'coconut', 'yogurt', 'pear', 'grapefruit', 'guava', 'blackcurrant', 'kiwi', 'watermelon', 'pomelo', 'passionfruit', 'midnight']
    },
    {
      name: '星辉限定',
      code: 'STARR LIMITED',
      keys: ['ruby', 'topaz', 'emerald', 'sapphire', 'amethyst', 'pearl', 'coral', 'onyx', 'aurora', 'nebula', 'comet', 'eclipse', 'prism', 'starr', 'galaxy']
    }
  ];

  // 16 个扭蛋落点：底层 6 个、二层 5 个、三层 3 个、顶层 2 个
  // 行距与扭蛋直径按场景比例配平，保证四层互不遮挡、名称贴片不压到下一层
  const CAPSULE_SPOTS = [
    { x: 10.5, y: 84.5, tilt: -4, delay: 0 },
    { x: 26.2, y: 84.5, tilt: 3, delay: 1.1 },
    { x: 42, y: 84.5, tilt: -2, delay: 2.2 },
    { x: 58, y: 84.5, tilt: 4, delay: 0.6 },
    { x: 73.8, y: 84.5, tilt: -3, delay: 1.8 },
    { x: 89.5, y: 84.5, tilt: 2, delay: 2.8 },
    { x: 18, y: 64, tilt: 3, delay: 1.5 },
    { x: 34, y: 64, tilt: -3, delay: 0.3 },
    { x: 50, y: 64, tilt: 4, delay: 2.4 },
    { x: 66, y: 64, tilt: -4, delay: 0.9 },
    { x: 82, y: 64, tilt: 2, delay: 1.9 },
    { x: 29, y: 43.5, tilt: -3, delay: 2 },
    { x: 44.5, y: 43.5, tilt: 3, delay: 0.5 },
    { x: 60, y: 43.5, tilt: -2, delay: 1.4 },
    { x: 41.5, y: 23, tilt: 2, delay: 2.6 },
    { x: 58.5, y: 23, tilt: -2, delay: 0.8 }
  ];

  // 皮肤库菜单（本轮只做菜单，暂不开放兑换）
  const SKINS = [
    { name: '黄金壳', cost: 3, tag: 'GOLD', icon: 'crown', a: '#ffe066', b: '#ff9a1f', glow: '#fff1b8', pattern: 'stars' },
    { name: '霓虹壳', cost: 5, tag: 'NEON', icon: 'bolt', a: '#27d9ff', b: '#7b2cff', glow: '#d3f6ff', pattern: 'stripes' },
    { name: '街头壳', cost: 8, tag: 'STREET', icon: 'skull', a: '#ffd21f', b: '#ff3b4e', glow: '#ffe8a3', pattern: 'checker' },
    { name: '像素壳', cost: 10, tag: 'PIXEL', icon: 'dice', a: '#9bff3d', b: '#2f7bff', glow: '#e9ffd1', pattern: 'dots' },
    { name: '熔岩壳', cost: 15, tag: 'LAVA', icon: 'flame', a: '#ffb36b', b: '#ff4d4d', glow: '#ffd9b8', pattern: 'stripes' },
    { name: '星辉壳', cost: 20, tag: 'STARR', icon: 'star', a: '#ffe45c', b: '#a45cff', glow: '#fff1c2', pattern: 'stars' },
    { name: '电玩壳', cost: 25, tag: 'ARCADE', icon: 'claw', a: '#23ddff', b: '#ff5fb0', glow: '#d5f8ff', pattern: 'rings' },
    { name: '暗夜壳', cost: 30, tag: 'NIGHT', icon: 'moon', a: '#b98aff', b: '#2b1b55', glow: '#e8d9ff', pattern: 'stars' }
  ];

  let state = null;
  let pointsUi = { query: '', sort: 'roster' };
  let activeRoute = { name: 'claw', id: null };
  let rollModal = null;      // { studentId, eventIds, trigger, source, capsuleKey, phase }
  let settingsModal = null;  // { trigger, confirm, section }
  let rolling = null;        // 抓娃娃动画状态
  let lastJudgedRoll = null; // 最近一次已判定点名，供底部提示“撤销”
  let lastJudgeAt = 0;       // 判定时刻，挡住双击穿透
  let clawCastIndex = 0;
  let eventSeq = 0;
  let capsulePulseTimer = 0;

  // ============================================================
  // 1. 基础工具 / 状态 / 本地存储
  // ============================================================

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function initialOf(name) {
    const chars = Array.from(String(name == null ? '' : name).trim());
    return chars.length ? chars[0] : '★';
  }

  function icon(name, cls = '') {
    return `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
  }

  const GACHA_INK = '#0b1233';
  const GACHA_CREAM = '#fff8e6';
  const GACHA_EMBLEMS = ['star', 'sparkle', 'bolt', 'heart', 'clover', 'sun', 'flame', 'moon', 'diamond', 'crown', 'skull', 'dice', 'claw', 'gift', 'trophy', 'ticket', 'book', 'clock', 'lock', 'users', 'gear'];

  function gachaPattern(pattern, accent) {
    if (pattern === 'dots') {
      let out = '';
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
          const x = 36 + col * 30 + (row % 2 ? 14 : 0);
          const y = 44 + row * 27;
          out += `<circle cx="${x}" cy="${y}" r="${row % 3 === 0 ? 5 : 3.6}" fill="${accent}" fill-opacity="0.34"/>`;
        }
      }
      return out;
    }
    if (pattern === 'stars') {
      const pts = [[58, 62, 11], [104, 48, 8], [150, 62, 10], [172, 94, 6], [46, 158, 8], [86, 178, 10], [136, 170, 7], [166, 152, 11]];
      return pts.map(([x, y, s]) => `<path d="M0 ${-s} L${s * 0.28} ${-s * 0.28} L${s} 0 L${s * 0.28} ${s * 0.28} L0 ${s} L${-s * 0.28} ${s * 0.28} L${-s} 0 L${-s * 0.28} ${-s * 0.28}Z" transform="translate(${x} ${y})" fill="${accent}" fill-opacity="0.42"/>`).join('');
    }
    if (pattern === 'rings') {
      return `<circle cx="110" cy="112" r="62" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="9"/><circle cx="110" cy="112" r="42" fill="none" stroke="${accent}" stroke-opacity="0.34" stroke-width="6" stroke-dasharray="4 12"/><circle cx="110" cy="112" r="24" fill="none" stroke="${accent}" stroke-opacity="0.36" stroke-width="5"/>`;
    }
    if (pattern === 'checker') {
      let out = '';
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 7; col++) {
          if ((row + col) % 2 === 0) {
            out += `<rect x="${22 + col * 27}" y="${26 + row * 27}" width="27" height="27" fill="${accent}" fill-opacity="0.24"/>`;
          }
        }
      }
      return out;
    }
    return `<path d="M-30 74 L126 -82 M-30 122 L174 -82 M-30 170 L222 -82 M-30 218 L270 -82" stroke="${accent}" stroke-opacity="0.28" stroke-width="22" fill="none"/>`;
  }

  /** 扭蛋本体：圆滚滚的双色扭蛋壳 + 中缝带 + 徽标，没有任何角色立绘。 */
  function gachaSvg(capsule, uid) {
    const meta = capsule || {};
    const top = meta.top || '#ffd21f';
    const bottom = meta.bottom || '#ff9d00';
    const accent = meta.accent || GACHA_CREAM;
    const emblem = GACHA_EMBLEMS.includes(meta.emblem) ? meta.emblem : 'star';
    const clipId = 'gacha-' + String(uid || meta.key || 'x').replace(/[^a-zA-Z0-9_-]/g, '') + '-clip';
    const ink = GACHA_INK;
    return `<svg class="gacha-svg" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
      <defs><clipPath id="${clipId}"><circle cx="110" cy="112" r="82"/></clipPath></defs>
      <ellipse cx="110" cy="207" rx="62" ry="9" fill="rgba(4, 11, 43, 0.3)"/>
      <circle cx="110" cy="27" r="19" fill="${accent}" stroke="${ink}" stroke-width="8"/>
      <circle cx="110" cy="27" r="6" fill="none" stroke="${ink}" stroke-width="5"/>
      <circle cx="110" cy="112" r="82" fill="${top}" stroke="${ink}" stroke-width="9"/>
      <g clip-path="url(#${clipId})">
        <rect x="24" y="112" width="172" height="96" fill="${bottom}"/>
        ${gachaPattern(meta.pattern, accent)}
        <path d="M30 92 C 52 56, 92 41, 128 41" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity="0.6"/>
        <path d="M68 180 C 90 192, 132 192, 154 178" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="0.22"/>
        <circle cx="150" cy="60" r="6" fill="#fff" opacity="0.55"/>
      </g>
      <rect x="29" y="99" width="162" height="26" rx="13" fill="${accent}" stroke="${ink}" stroke-width="8"/>
      <circle cx="110" cy="112" r="29" fill="${GACHA_CREAM}" stroke="${ink}" stroke-width="8"/>
      <svg x="92" y="94" width="36" height="36" viewBox="0 0 24 24" style="color:${ink}"><use href="#i-${emblem}"/></svg>
      <circle cx="110" cy="112" r="82" fill="none" stroke="${ink}" stroke-width="9"/>
    </svg>`;
  }

  function makeEvent(type, delta, note) {
    eventSeq += 1;
    return {
      id: 'ev-' + Date.now().toString(36) + '-' + eventSeq.toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      type,
      delta,
      note,
      ts: Date.now()
    };
  }

  function todayKey(ts = Date.now()) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function formatWhen(ts) {
    const d = new Date(ts);
    const now = new Date();
    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const targetStart = new Date(d);
    targetStart.setHours(0, 0, 0, 0);
    const diffDays = Math.round((dayStart - targetStart) / DAY);
    const hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (diffDays === 0) return '今天 ' + hm;
    if (diffDays === 1) return '昨天 ' + hm;
    if (diffDays > 1 && diffDays < 7) return diffDays + ' 天前 ' + hm;
    return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 ' + hm;
  }

  function createSeedState(soundOn) {
    return {
      version: 2,
      className: DATA.defaultClassName,
      soundOn,
      lastStudentId: '1',
      students: DATA.buildSeedStudents()
    };
  }

  function normalizeLoaded(parsed) {
    if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.students)) return null;
    const meta = DATA.buildRoster();
    if (parsed.students.length !== meta.length) return null;
    const savedById = new Map();
    parsed.students.forEach((item) => {
      if (item && item.id != null) savedById.set(String(item.id), item);
    });
    const students = meta.map((m) => {
      const saved = savedById.get(m.id);
      const rawPoints = saved && Number.isFinite(Number(saved.points)) ? Number(saved.points) : 0;
      const history = saved && Array.isArray(saved.history)
        ? saved.history
            .filter((e) => e && Number.isFinite(Number(e.delta)) && Number.isFinite(Number(e.ts)))
            .map((e, idx) => {
              const rawType = String(e.type || '');
              let type = ['roll', 'correct', 'wrong', 'award', 'task'].includes(rawType) ? rawType : 'award';
              let delta = Math.max(0, Math.round(Number(e.delta) || 0));
              // 旧存档迁移：以前“抽中即自动 +1”，改名成“回答正确”，已到手的星星不收回
              let legacy = e.legacy === true;
              if (type === 'roll' && delta >= 1) { type = 'correct'; delta = 1; legacy = true; }
              if (type === 'roll' || type === 'wrong') delta = 0;
              if (type === 'correct') delta = Math.max(1, Math.min(3, delta));
              const event = {
                id: e.id ? String(e.id) : 'restored-' + m.id + '-' + idx,
                type,
                delta,
                note: String(e.note || ''),
                ts: Number(e.ts)
              };
              if (legacy) event.legacy = true;
              const capsuleKey = e.capsuleKey;
              if (typeof capsuleKey === 'string' && Object.prototype.hasOwnProperty.call(CAPSULES, capsuleKey)) {
                event.capsuleKey = capsuleKey;
              }
              return event;
            })
        : [];
      const name = saved && typeof saved.name === 'string' && saved.name.trim() ? saved.name.trim().slice(0, 12) : m.name;
      return Object.assign({}, m, { name, points: Math.max(0, Math.round(rawPoints)), history });
    });
    // 旧默认班名“彩虹班”迁移到新的默认班名；老师自定义过的班名保持不动
    const classRaw = typeof parsed.className === 'string' ? parsed.className.trim().slice(0, 16) : '';
    const className = !classRaw || LEGACY_DEFAULT_CLASS_NAMES.includes(classRaw) ? DATA.defaultClassName : classRaw;
    const last = savedById.has(String(parsed.lastStudentId)) ? String(parsed.lastStudentId) : '1';
    return {
      version: 2,
      className,
      soundOn: parsed.soundOn !== false,
      lastStudentId: last,
      students
    };
  }

  function loadState() {
    const keys = [STORE_KEY].concat(Array.isArray(DATA.legacyStoreKeys) ? DATA.legacyStoreKeys : []);
    for (let i = 0; i < keys.length; i++) {
      try {
        const raw = localStorage.getItem(keys[i]);
        if (raw) {
          const normalized = normalizeLoaded(JSON.parse(raw));
          if (normalized) return normalized;
        }
      } catch (err) { /* 读取失败时继续尝试下一份存档 */ }
    }
    return createSeedState(true);
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (err) { /* 浏览器禁用存储时，本次会话仍可正常使用 */ }
  }

  function getStudent(id) {
    const key = String(id == null ? '' : id);
    return state.students.find((s) => s.id === key) || null;
  }

  function totalPoints() {
    return state.students.reduce((sum, s) => sum + s.points, 0);
  }

  function totalRecords() {
    return state.students.reduce((sum, s) => sum + s.history.length, 0);
  }

  function isDrawEvent(event) {
    return event.type === 'roll' || event.type === 'correct' || event.type === 'wrong';
  }

  function calledTodaySet() {
    const key = todayKey();
    const set = new Set();
    state.students.forEach((s) => {
      if (s.history.some((e) => isDrawEvent(e) && todayKey(e.ts) === key)) set.add(s.id);
    });
    return set;
  }

  function rollCallCount(student) {
    // 一次点名只计一次：新记录有 roll + 可选判定，旧记录只有迁移后的 correct
    return student.history.filter((e) => e.type === 'roll' || ((e.type === 'correct' || e.type === 'wrong') && e.legacy)).length;
  }

  function sortedByPoints(list = state.students) {
    return list.slice().sort((a, b) => b.points - a.points || a.no - b.no);
  }

  function rankMap() {
    const map = new Map();
    sortedByPoints().forEach((s, i) => map.set(s.id, i + 1));
    return map;
  }

  // ============================================================
  // 2. 音效 / 彩带 / Toast / 弹窗
  // ============================================================

  const sound = (() => {
    let ctx = null;
    function ensureCtx() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (err) { ctx = null; }
      return ctx;
    }
    function tone(freq, start, dur, opts = {}) {
      if (!state || !state.soundOn) return;
      const c = ensureCtx();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(() => {});
      const type = opts.type || 'sine';
      const gain = opts.gain == null ? 0.045 : opts.gain;
      const t0 = c.currentTime + start;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.06, dur));
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + Math.max(0.06, dur) + 0.04);
    }
    function play(name) {
      if (!state || !state.soundOn) return;
      switch (name) {
        case 'tick':
          tone(1180, 0, 0.045, { type: 'triangle', gain: 0.014 });
          break;
        case 'click':
          tone(620, 0, 0.07, { type: 'sine', gain: 0.025 });
          break;
        case 'call':
          tone(523.25, 0, 0.16, { type: 'triangle', gain: 0.045 });
          tone(659.25, 0.085, 0.16, { type: 'triangle', gain: 0.045 });
          tone(783.99, 0.17, 0.18, { type: 'triangle', gain: 0.05 });
          tone(1046.5, 0.28, 0.34, { type: 'sine', gain: 0.055 });
          tone(1318.51, 0.4, 0.3, { type: 'sine', gain: 0.028 });
          break;
        case 'bonus':
          tone(880, 0, 0.12, { type: 'triangle', gain: 0.04 });
          tone(1174.66, 0.08, 0.18, { type: 'sine', gain: 0.045 });
          tone(1567.98, 0.17, 0.22, { type: 'sine', gain: 0.025 });
          break;
        case 'unlock':
          [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, i) => {
            tone(freq, i * 0.09, 0.32, { type: 'triangle', gain: i === 5 ? 0.05 : 0.04 });
          });
          tone(2093, 0.58, 0.42, { type: 'sine', gain: 0.022 });
          break;
        case 'undo':
          tone(660, 0, 0.12, { type: 'sine', gain: 0.035 });
          tone(440, 0.1, 0.2, { type: 'sine', gain: 0.035 });
          break;
        case 'shuffle':
          tone(740, 0, 0.07, { type: 'triangle', gain: 0.02 });
          tone(988, 0.07, 0.07, { type: 'triangle', gain: 0.02 });
          tone(740, 0.14, 0.1, { type: 'triangle', gain: 0.018 });
          break;
        case 'whirr':
          tone(196, 0, 0.08, { type: 'square', gain: 0.012 });
          tone(247, 0.08, 0.08, { type: 'square', gain: 0.012 });
          tone(294, 0.16, 0.1, { type: 'square', gain: 0.012 });
          break;
        case 'drop':
          tone(330, 0, 0.1, { type: 'triangle', gain: 0.025 });
          tone(262, 0.1, 0.12, { type: 'triangle', gain: 0.022 });
          break;
        case 'grab':
          tone(140, 0, 0.08, { type: 'square', gain: 0.022 });
          tone(880, 0.04, 0.08, { type: 'triangle', gain: 0.03 });
          break;
        case 'lift':
          tone(392, 0, 0.08, { type: 'triangle', gain: 0.026 });
          tone(523.25, 0.08, 0.1, { type: 'triangle', gain: 0.03 });
          tone(659.25, 0.18, 0.16, { type: 'triangle', gain: 0.034 });
          break;
        case 'miss':
          tone(392, 0, 0.12, { type: 'sine', gain: 0.03 });
          tone(329.63, 0.1, 0.18, { type: 'sine', gain: 0.03 });
          break;
        case 'error':
          tone(300, 0, 0.12, { type: 'square', gain: 0.018 });
          tone(240, 0.11, 0.16, { type: 'square', gain: 0.018 });
          break;
        default:
          break;
      }
    }
    return { play };
  })();

  const confetti = (() => {
    const COLORS = ['#27D9FF', '#FF4F9A', '#FFD43B', '#9CFF57', '#A98BFF', '#FFF6E0', '#FF8A3D', '#5FD9FF'];
    let ctx = null;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let particles = [];
    let rafId = 0;
    let running = false;

    function resize() {
      if (!confettiCanvas) return;
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      confettiCanvas.width = Math.max(1, Math.floor(W * dpr));
      confettiCanvas.height = Math.max(1, Math.floor(H * dpr));
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ensure() {
      if (!confettiCanvas) return false;
      if (!ctx) {
        try { ctx = confettiCanvas.getContext('2d'); } catch (err) { ctx = null; }
      }
      return !!ctx;
    }

    function spawn(count) {
      for (let i = 0; i < count; i++) {
        const size = 6 + Math.random() * 9;
        particles.push({
          x: Math.random() * W,
          y: -20 - Math.random() * Math.min(180, H * 0.28),
          vx: (Math.random() - 0.5) * 2.4,
          vy: 2.2 + Math.random() * 3.2,
          w: size,
          h: size * (0.42 + Math.random() * 0.42),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.2,
          phase: Math.random() * Math.PI * 2,
          shape: Math.random() < 0.22 ? 'circle' : Math.random() < 0.5 ? 'ribbon' : 'rect'
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const sy = p.shape === 'ribbon' ? 0.35 + Math.abs(Math.sin(p.phase)) * 0.65 : 1;
          ctx.fillRect(-p.w / 2, -p.h * sy / 2, p.w, p.h * sy);
        }
        ctx.restore();
      }
    }

    function tick() {
      if (!ctx) { running = false; return; }
      const next = [];
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += 0.09;
        p.x += p.vx + Math.sin(p.phase) * 0.8;
        p.y += p.vy;
        p.vy += 0.045;
        p.rot += p.vr;
        if (p.y < H + 50) next.push(p);
      }
      particles = next;
      draw();
      if (particles.length) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
        rafId = 0;
        if (confettiCanvas) confettiCanvas.classList.remove('is-active');
        if (ctx) ctx.clearRect(0, 0, W, H);
      }
    }

    function fire(options = {}) {
      if (reducedMotion) return;
      if (!ensure()) return;
      resize();
      if (confettiCanvas) confettiCanvas.classList.add('is-active');
      spawn(Math.max(1, Math.min(160, options.count || 84)));
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      }
    }

    window.addEventListener('resize', () => { if (running) resize(); });

    function stop() {
      particles = [];
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
      if (confettiCanvas) confettiCanvas.classList.remove('is-active');
      if (ctx) ctx.clearRect(0, 0, W, H);
    }

    return { fire, stop };
  })();

  function showToast(message, options = {}) {
    if (!toastRoot) return;
    const tone = options.tone || 'dark';
    const iconName = options.icon || 'sparkle';
    const action = options.action || null;
    if (options.replace) toastRoot.innerHTML = '';
    const toast = document.createElement('div');
    toast.className = 'toast toast--' + tone + (action ? ' toast--action' : '');
    const actionHtml = action
      ? '<button type="button" class="toast-action" data-action="' + esc(action.action) + '">' + icon(action.icon || 'undo') + '<span>' + esc(action.label || '撤销') + '</span></button>'
      : '';
    toast.innerHTML = '<span class="toast-icon">' + icon(iconName) + '</span><span class="toast-text">' + esc(message) + '</span>' + actionHtml;
    toastRoot.appendChild(toast);
    while (toastRoot.children.length > 3) toastRoot.firstElementChild.remove();
    const duration = options.duration == null ? (action ? 5600 : 3200) : options.duration;
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  function forgetLastJudgedRoll() {
    lastJudgedRoll = null;
    if (toastRoot) $$('.toast--action', toastRoot).forEach((toast) => toast.remove());
  }

  function syncSoundButton() {
    if (!soundToggle || !state) return;
    soundToggle.setAttribute('aria-pressed', String(!!state.soundOn));
    soundToggle.setAttribute('aria-label', state.soundOn ? '关闭音效' : '开启音效');
    soundToggle.setAttribute('title', state.soundOn ? '音效：开' : '音效：关');
  }

  function focusElement(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (err) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  function clearClawMarks() {
    $$('.claw-token', appEl).forEach((token) => token.classList.remove('is-target', 'is-grabbed'));
  }

  function clearCapsulePulse() {
    if (capsulePulseTimer) {
      window.clearTimeout(capsulePulseTimer);
      capsulePulseTimer = 0;
    }
    $$('.claw-token.is-pulse', appEl).forEach((token) => token.classList.remove('is-pulse'));
  }

  function focusCapsule(capsuleKey, options = {}) {
    if (!capsuleKey) return;
    clearCapsulePulse();
    const token = appEl.querySelector('.claw-token[data-capsule-key="' + String(capsuleKey).replace(/"/g, '') + '"]');
    if (!token) return;
    if (options.focus) focusElement(token);
    token.classList.add('is-pulse');
    capsulePulseTimer = window.setTimeout(() => {
      token.classList.remove('is-pulse');
      capsulePulseTimer = 0;
    }, 1500);
  }

  function closeModal(options = {}) {
    const hadRoll = rollModal;
    const hadSettings = settingsModal;
    const pendingRoll = hadRoll && hadRoll.phase === 'pending';
    rollModal = null;
    settingsModal = null;
    if (modalRoot) modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (hadRoll) {
      clearClawMarks();
      // 未判定的点名卡被 × / Esc / 遮罩关掉时，等同“撤销这次点名”，不留下孤儿抽中记录
      if (pendingRoll) {
        const student = getStudent(hadRoll.studentId);
        if (student) {
          const ids = new Set(hadRoll.eventIds);
          const before = student.history.length;
          student.history = student.history.filter((e) => !ids.has(e.id));
          if (student.history.length !== before) {
            saveState();
            syncHeaderStats();
          }
        }
      }
    }
    if (options.fromNav || options.silent) return;
    if (hadRoll) {
      const trigger = hadRoll.trigger;
      if (trigger && trigger.isConnected && hadRoll.source !== 'random') {
        focusElement(trigger);
      } else {
        focusCapsule(hadRoll.capsuleKey, { focus: true });
      }
      if (pendingRoll) {
        sound.play('undo');
        showToast('已取消这次点名', { tone: 'dark', icon: 'undo' });
      }
    } else if (hadSettings) {
      const trigger = hadSettings.trigger;
      if (trigger && trigger.isConnected) {
        focusElement(trigger);
      } else {
        focusElement($('.tool-btn'));
      }
    }
  }

  function trapFocus(event) {
    const modal = modalRoot ? modalRoot.querySelector('.modal') : null;
    if (!modal) return;
    const focusables = $$('button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', modal)
      .filter((el) => el.offsetParent !== null);
    if (!focusables.length) {
      event.preventDefault();
      focusElement(modal);
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !modal.contains(active)) {
        event.preventDefault();
        focusElement(last);
      }
    } else if (active === last || !modal.contains(active)) {
      event.preventDefault();
      focusElement(first);
    }
  }

  // ============================================================
  // 3. 路由 / 页面模板
  // ============================================================

  function parseRoute(hash) {
    const clean = String(hash || '').replace(/^#\/?/, '').split('?')[0];
    const parts = clean.split('/').filter(Boolean).map((part) => {
      try { return decodeURIComponent(part); } catch (err) { return part; }
    });
    const name = parts[0] || 'claw';
    if (name === 'student') return { name: 'student', id: parts[1] || null };
    if (name === 'shop') return { name: 'shop', id: parts[1] || null };
    if (name === 'points') return { name: 'points', id: null };
    return { name: 'claw', id: null };
  }

  function routeTitle(route) {
    if (route.name === 'points') return '星光榜 · 星斗抓抓机';
    if (route.name === 'shop') return '皮肤库 · 星斗抓抓机';
    if (route.name === 'student') {
      const s = getStudent(route.id);
      return s ? s.name + '的玩家卡 · 星斗抓抓机' : '没找到这位玩家 · 星斗抓抓机';
    }
    return '星斗抓抓机 · 课堂开抓';
  }

  function updateNav(route) {
    const active = route.name === 'student' ? 'points' : route.name === 'points' ? 'points' : route.name === 'shop' ? 'shop' : 'claw';
    $$('.nav-link').forEach((link) => {
      const on = link.dataset.nav === active;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function currentCast() {
    return CLAW_CASTS[clawCastIndex % CLAW_CASTS.length] || CLAW_CASTS[0];
  }

  function castKeys(cast) {
    return cast.keys.filter((key) => CAPSULES[key]);
  }

  function spotsFor(count) {
    const base = CAPSULE_SPOTS.slice(0, Math.min(count, CAPSULE_SPOTS.length)).map((spot) => Object.assign({ w: 9 }, spot));
    if (count === 15 && base.length === 15) {
      // 15 枚时顶层只留一枚，让它落在正中
      base[14] = Object.assign({}, base[14], { x: 50 });
    }
    return base;
  }

  function capsuleMarkup(key, uid) {
    const meta = CAPSULES[key] || DATA.capsuleMeta[Object.keys(CAPSULES)[0]] || {};
    const tier = meta.tier || 'common';
    return `<span class="gacha-art tier-${esc(tier)}" aria-hidden="true" style="--tier:${meta.tierColor || '#58d84a'};">
      ${gachaSvg(meta, uid || key)}
    </span>`;
  }

  function capsuleTokenHtml(key, spot) {
    const meta = CAPSULES[key] || { name: '神秘扭蛋', tier: 'common', tierLabel: '普通款', tierColor: '#58d84a' };
    return `<button type="button" class="gacha-token claw-token tier-${esc(meta.tier)}" data-action="roll-call" data-capsule-key="${esc(key)}" aria-label="下爪抓取扭蛋：${esc(meta.name)}（${esc(meta.tierLabel)}）" style="--x:${spot.x}%;--y:${spot.y}%;--w:${spot.w}%;--tilt:${spot.tilt}deg;--delay:${spot.delay}s;--tier:${meta.tierColor || '#58d84a'};">
      <span class="gacha-shell" aria-hidden="true">${gachaSvg(meta, 'token-' + key)}</span>
      <span class="gacha-name">${esc(meta.name)}</span>
    </button>`;
  }

  function clawViewHtml() {
    const cast = currentCast();
    const keys = castKeys(cast);
    const spots = spotsFor(keys.length);
    const tokens = keys.map((key, i) => capsuleTokenHtml(key, spots[i])).join('');
    const called = calledTodaySet().size;
    const total = totalPoints();
    const stars = [
      { cls: 'bg-star--1', icon: 'sparkle' },
      { cls: 'bg-star--2', icon: 'star' },
      { cls: 'bg-star--3', icon: 'sparkle' },
      { cls: 'bg-star--4', icon: 'star' },
      { cls: 'bg-star--5', icon: 'sparkle' }
    ].map((s) => `<span class="bg-star ${s.cls}">${icon(s.icon)}</span>`).join('');
    return `<section class="claw-page brawl-page" aria-labelledby="clawTitle">
      <div class="claw-head">
        <div class="claw-head-copy">
          <p class="eyebrow"><span class="eyebrow-bolt">${icon('bolt')}</span> STARR CLAW · CLASS BRAWL</p>
          <h1 id="clawTitle">今天，<span class="title-pop">抓哪颗</span>？</h1>
        </div>
        <div class="claw-hud" aria-label="本班数据">
          <span class="hud-chip hud-chip--class">${icon('users')} ${esc(state.className)}</span>
          <span class="hud-chip">${icon('claw')} 已抓中 <b data-stat="today-called">${called}</b> / ${STUDENT_COUNT}</span>
          <span class="hud-chip hud-chip--star">${icon('star')} <b data-stat="total-points">${total}</b> 颗星</span>
          <button type="button" class="hud-go" data-action="random-call">${icon('claw')} 随机开抓</button>
        </div>
      </div>

      <div class="claw-cabinet">
        <div class="claw-scene" id="clawScene">
          <div class="claw-backdrop" aria-hidden="true">
            <span class="bg-beam bg-beam--a"></span>
            <span class="bg-beam bg-beam--b"></span>
            <span class="bg-beam bg-beam--c"></span>
            <div class="neon-sign">
              <span class="neon-sign-top">STARR</span>
              <span class="neon-sign-main">CLAW</span>
              <span class="neon-sign-sub">★ BRAWL CATCHER ★</span>
            </div>
            ${stars}
            <span class="bg-badge bg-badge--a">★</span>
            <span class="bg-badge bg-badge--b">✦</span>
            <span class="bg-stripe bg-stripe--a"></span>
            <span class="bg-stripe bg-stripe--b"></span>
            <span class="bg-sticker">LET'S<br>BRAWL!</span>
            <span class="bg-comic bg-comic--a">POW!</span>
            <span class="bg-comic bg-comic--b">BAM!</span>
            <span class="bg-skull">${icon('skull')}</span>
            <span class="bg-hazard"></span>
          </div>

          <div class="claw-rail" id="clawRail" aria-hidden="true">
            <span class="rail-bar"></span>
            <div class="claw-carriage">
              <span class="claw-rope"></span>
              <div class="claw-rig">
                <svg class="claw-rig-svg" viewBox="0 0 140 132" aria-hidden="true" focusable="false">
                  <rect x="38" y="4" width="64" height="30" rx="10" fill="#2f7bff" stroke="#0b1233" stroke-width="6"/>
                  <circle cx="53" cy="19" r="5.5" fill="#fff8e6" stroke="#0b1233" stroke-width="3"/>
                  <rect x="60" y="30" width="20" height="22" rx="6" fill="#ffd21f" stroke="#0b1233" stroke-width="6"/>
                  <path class="claw-arm claw-arm--l" d="M58 50 C 36 64, 26 88, 40 112 C 46 120, 58 122, 66 112" fill="none" stroke="#0b1233" stroke-width="11" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--l" d="M58 50 C 36 64, 26 88, 40 112 C 46 120, 58 122, 66 112" fill="none" stroke="#ffd21f" stroke-width="5" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--r" d="M82 50 C 104 64, 114 88, 100 112 C 94 120, 82 122, 74 112" fill="none" stroke="#0b1233" stroke-width="11" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--r" d="M82 50 C 104 64, 114 88, 100 112 C 94 120, 82 122, 74 112" fill="none" stroke="#ffd21f" stroke-width="5" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--c" d="M70 52 V 102" fill="none" stroke="#0b1233" stroke-width="10" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--c" d="M70 52 V 102" fill="none" stroke="#fff8e6" stroke-width="4" stroke-linecap="round"/>
                  <circle cx="70" cy="52" r="7" fill="#ff3347" stroke="#0b1233" stroke-width="4"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="claw-field" id="capsuleField" role="group" aria-label="机台里的扭蛋">${tokens}</div>

          <div class="claw-chute" aria-hidden="true">
            <span class="claw-chute-label">STARR</span>
            <span class="claw-chute-door"></span>
          </div>
          <div class="claw-glass" aria-hidden="true"></div>
          <span class="claw-scene-code" aria-hidden="true">STARR DROP · 1 PLAY · 1 CATCH</span>
        </div>

        <div class="claw-console">
          <div class="console-plate">
            <span class="console-plate-kicker">BATCH ${pad2(clawCastIndex + 1)} · ${esc(cast.code)}</span>
            <strong id="castName">${esc(cast.name)}</strong>
            <span class="console-count"><span id="castCount">${keys.length}</span> 颗扭蛋</span>
          </div>
          <div class="console-joy" aria-hidden="true">
            <span class="joy-base"></span>
            <span class="joy-stick"></span>
            <span class="joy-ball"></span>
            <span class="console-led console-led--a"></span>
            <span class="console-led console-led--b"></span>
            <span class="console-led console-led--c"></span>
          </div>
          <div class="console-actions">
            <button type="button" class="claw-btn claw-btn--go" data-action="random-call">
              ${icon('claw')}<span>下爪开抓</span>
            </button>
            <button type="button" class="claw-btn claw-btn--ghost" data-action="reshuffle-cast">
              ${icon('dice')}<span>换一批</span>
            </button>
          </div>
          <span class="console-credit" aria-hidden="true">STARR CREDIT 01</span>
        </div>
      </div>
    </section>`;
  }

  function historyCleanNote(type, note) {
    const s = String(note || '').trim();
    if (!s) return '';
    if (/(被幸运抽中|等待回答|盲盒已抓出|扭蛋已出壳)/.test(s)) return '';
    if (type === 'wrong' && /不扣分/.test(s)) return '';
    if (type === 'award' && /老师奖励/.test(s)) return '';
    if (type === 'task' && /小任务/.test(s)) return '';
    if (type === 'correct' && /回答正确/.test(s)) return '';
    return s;
  }

  function historyRowHtml(event) {
    const type = event.type;
    const title = { roll: '抓中扭蛋', correct: '回答正确', wrong: '回答错误', award: '老师奖励', task: '小任务' }[type] || '老师奖励';
    const iconName = { roll: 'claw', correct: 'check', wrong: 'close', award: 'gift', task: 'book' }[type] || 'star';
    const capsule = event.capsuleKey ? CAPSULES[event.capsuleKey] : null;
    const note = historyCleanNote(type, event.note);
    const capsuleTag = capsule ? `<span class="history-capsule" style="--top:${capsule.top};--bottom:${capsule.bottom};--accent:${capsule.accent};--tier:${capsule.tierColor};"><i aria-hidden="true"></i>${esc(capsule.name)}</span>` : '';
    let deltaText = '';
    if (type === 'roll') deltaText = '抓中';
    else if (type === 'wrong') deltaText = '不扣分';
    else deltaText = '+' + Math.max(0, Number(event.delta) || 0);
    const deltaClass = type === 'correct' || type === 'award' || type === 'task' ? 'is-plus' : type === 'wrong' ? 'is-zero' : 'is-roll';
    return `<li class="history-row history-row--${type}">
      <span class="history-icon">${icon(iconName)}</span>
      <div class="history-main">
        <div class="history-line"><strong>${title}</strong>${capsuleTag}${note ? `<span class="history-note">${esc(note)}</span>` : ''}</div>
        <time class="history-time">${formatWhen(event.ts)}</time>
      </div>
      <span class="history-delta ${deltaClass}">${deltaText}</span>
    </li>`;
  }

  function historyListHtml(student) {
    const items = student.history.slice(-HISTORY_LIMIT).reverse();
    if (!items.length) {
      return `<div class="empty-state empty-state--panel">
        <span class="empty-art">${icon('gift')}</span>
        <h3>还没开抓记录</h3>
      </div>`;
    }
    return `<ol class="history-list">${items.map(historyRowHtml).join('')}</ol>`;
  }

  function studentCountText(count) {
    return pointsUi.query.trim() ? '找到 ' + count + ' 位玩家' : '共 ' + count + ' 位玩家';
  }

  function filteredStudents() {
    const q = pointsUi.query.trim().toLowerCase();
    const list = state.students.filter((s) => !q || s.name.toLowerCase().includes(q));
    return pointsUi.sort === 'points' ? sortedByPoints(list) : list.slice().sort((a, b) => a.no - b.no);
  }

  function studentCardHtml(student, rank) {
    const podium = rank <= 3 ? ' is-podium rank-' + rank : '';
    const rankHtml = rank <= 3
      ? `${icon('crown')}<span>NO.${pad2(rank)}</span>`
      : `<span>NO.${pad2(rank)}</span>`;
    return `<a class="student-card theme-${student.theme}${podium}" href="#/student/${encodeURIComponent(student.id)}" aria-label="查看 ${esc(student.name)} 的玩家卡">
      <span class="card-ribbon" aria-hidden="true"></span>
      <div class="card-top">
        <span class="card-rank">${rankHtml}</span>
        <span class="card-star">${icon('star')} ${student.points}</span>
      </div>
      <div class="card-main">
        <span class="card-avatar">${esc(initialOf(student.name))}</span>
        <div class="card-info">
          <strong class="card-name">${esc(student.name)}</strong>
          <span class="card-meta">${icon('claw')} 被抓中 ${rollCallCount(student)} 次<span class="dot">·</span>${icon('book')} ${student.history.length} 条记录</span>
        </div>
      </div>
      <div class="card-foot">
        <span class="card-no">PLAYER NO.${pad2(student.no)}</span>
        <span class="card-arrow">${icon('arrow-right')}</span>
      </div>
    </a>`;
  }

  function emptySearchHtml() {
    return `<div class="empty-state empty-state--search">
      <span class="empty-art">${icon('search')}</span>
      <h3>查无此人</h3>
      <button type="button" class="btn btn--primary btn--small" data-action="clear-search">清除搜索</button>
    </div>`;
  }

  function studentGridInnerHtml() {
    const list = filteredStudents();
    if (!list.length) return emptySearchHtml();
    const ranks = rankMap();
    return list.map((s) => studentCardHtml(s, ranks.get(s.id) || 1)).join('');
  }

  function pointsViewHtml() {
    const called = calledTodaySet().size;
    const total = totalPoints();
    const avg = (total / STUDENT_COUNT).toFixed(1);
    const records = totalRecords();
    return `<section class="board-page brawl-page" aria-labelledby="boardTitle">
      <div class="page-head">
        <div class="page-head-copy">
          <p class="eyebrow"><span class="eyebrow-bolt">${icon('bolt')}</span> STARR LEADERBOARD</p>
          <h1 id="boardTitle">星光榜</h1>
        </div>
        <div class="board-tools">
          <label class="search-box" for="studentSearch">
            ${icon('search')}
            <input id="studentSearch" type="search" placeholder="搜索玩家" value="${esc(pointsUi.query)}" autocomplete="off" aria-label="搜索玩家">
            <button type="button" class="search-clear" data-action="clear-search" aria-label="清除搜索" ${pointsUi.query ? '' : 'hidden'}>${icon('close')}</button>
          </label>
          <div class="sort-switch" role="group" aria-label="排序方式">
            <button type="button" class="sort-btn" data-action="sort" data-sort="roster" aria-pressed="${pointsUi.sort === 'roster'}">按名单</button>
            <button type="button" class="sort-btn" data-action="sort" data-sort="points" aria-pressed="${pointsUi.sort === 'points'}">按星光</button>
          </div>
        </div>
      </div>

      <div class="score-strip">
        <div class="score-tile score-tile--gold">
          <span class="score-icon">${icon('star')}</span>
          <div class="score-text"><small>班级总星</small><strong data-stat="total-points">${total}</strong></div>
          <span class="score-deco" aria-hidden="true">★</span>
        </div>
        <div class="score-tile score-tile--cyan">
          <span class="score-icon">${icon('claw')}</span>
          <div class="score-text"><small>今日开抓</small><strong><span data-stat="today-called">${called}</span><span class="score-of"> / 36</span></strong></div>
          <span class="score-deco" aria-hidden="true">✦</span>
        </div>
        <div class="score-tile score-tile--pink">
          <span class="score-icon">${icon('trophy')}</span>
          <div class="score-text"><small>人均星星</small><strong data-stat="avg-points">${avg}</strong></div>
          <span class="score-deco" aria-hidden="true">★</span>
        </div>
        <div class="score-tile score-tile--mint">
          <span class="score-icon">${icon('book')}</span>
          <div class="score-text"><small>开抓记录</small><strong data-stat="records">${records}</strong></div>
          <span class="score-deco" aria-hidden="true">✦</span>
        </div>
      </div>

      <div class="list-head">
        <div class="list-head-copy">
          <h2>玩家卡册</h2>
          <span class="list-sub">PLAYER ROSTER</span>
        </div>
        <p id="studentCount" class="list-count">${studentCountText(filteredStudents().length)}</p>
      </div>
      <div id="studentGrid" class="student-grid">${studentGridInnerHtml()}</div>
    </section>`;
  }

  function renderStudentGrid() {
    const grid = $('#studentGrid');
    if (!grid) return;
    const list = filteredStudents();
    grid.innerHTML = studentGridInnerHtml();
    const countEl = $('#studentCount');
    if (countEl) countEl.textContent = studentCountText(list.length);
    const clearBtn = $('.search-clear');
    if (clearBtn) clearBtn.hidden = !pointsUi.query;
    $$('.sort-btn').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.sort === pointsUi.sort)));
  }

  function studentViewHtml(student) {
    if (!student) return notFoundHtml();
    const rank = rankMap().get(student.id) || 1;
    const all = state.students;
    const idx = all.findIndex((s) => s.id === student.id);
    const prev = all[(idx - 1 + all.length) % all.length];
    const next = all[(idx + 1) % all.length];
    const countText = student.history.length > HISTORY_LIMIT ? '最近 ' + HISTORY_LIMIT + ' 条' : student.history.length + ' 条';
    return `<section class="profile-page brawl-page" aria-labelledby="profileName">
      <div class="profile-bar">
        <a class="back-link" href="#/points">${icon('arrow-left')} <span>星光榜</span></a>
        <div class="profile-nav">
          <a class="round-link" href="#/student/${encodeURIComponent(prev.id)}" aria-label="上一位玩家">${icon('arrow-left')}</a>
          <span class="profile-no">NO.${pad2(student.no)} / 36</span>
          <a class="round-link" href="#/student/${encodeURIComponent(next.id)}" aria-label="下一位玩家">${icon('arrow-right')}</a>
        </div>
      </div>
      <div class="profile-grid">
        <aside class="player-card theme-${student.theme}">
          <span class="player-card-strip" aria-hidden="true"></span>
          <div class="player-card-top">
            <span class="player-kicker">PLAYER CARD</span>
            <span class="player-rank">${icon('crown')} 第 ${rank} 名</span>
          </div>
          <div class="player-avatar-wrap">
            <span class="player-avatar">${esc(initialOf(student.name))}</span>
            <span class="player-avatar-star">${icon('star')}</span>
          </div>
          <h1 class="player-name" id="profileName">${esc(student.name)}</h1>
          <p class="player-class">${esc(state.className)} <span class="dot">·</span> PLAYER NO.${pad2(student.no)}</p>
          <div class="player-stars">
            <span class="player-star-icon">${icon('star')}</span>
            <strong>${student.points}</strong>
            <span class="player-star-label">颗星</span>
          </div>
          <div class="player-stats">
            <div><small>被抓中</small><strong>${rollCallCount(student)}</strong></div>
            <div><small>开抓记录</small><strong>${student.history.length}</strong></div>
            <div><small>班级排名</small><strong>#${rank}</strong></div>
          </div>
          <div class="player-card-foot">
            <span>STARR CLAW</span>
            <span class="player-card-dots" aria-hidden="true">● ● ● ● ●</span>
            <span>STARR BRAWL</span>
          </div>
        </aside>

        <section class="history-panel" aria-labelledby="historyTitle">
          <div class="panel-head">
            <div>
              <p class="eyebrow"><span class="eyebrow-bolt">${icon('bolt')}</span> BATTLE LOG</p>
              <h2 id="historyTitle">开抓记录</h2>
            </div>
            <span class="panel-count">${countText}</span>
          </div>
          ${historyListHtml(student)}
        </section>
      </div>
    </section>`;
  }

  function notFoundHtml() {
    return `<section class="not-found">
      <span class="not-found-art">${icon('search')}</span>
      <h1>没找到这位玩家</h1>
      <a class="btn btn--primary" href="#/points">${icon('arrow-left')} 回到星光榜</a>
    </section>`;
  }

  function resolveShopStudent(id) {
    return getStudent(id) || getStudent(state.lastStudentId) || state.students[0] || null;
  }

  function skinCardHtml(skin) {
    return `<article class="skin-card" style="--skin-a:${skin.a};--skin-b:${skin.b};--skin-glow:${skin.glow};">
      <div class="skin-preview">
        <span class="skin-rays" aria-hidden="true"></span>
        <span class="skin-capsule" aria-hidden="true">${gachaSvg({ key: skin.tag, top: skin.a, bottom: skin.b, accent: skin.glow, emblem: skin.icon, pattern: skin.pattern }, 'skin-' + skin.tag)}</span>
        <span class="skin-tag">${skin.tag}</span>
        <span class="skin-soon">${icon('lock')} COMING SOON</span>
      </div>
      <div class="skin-body">
        <div class="skin-title-row">
          <h2>${skin.name}</h2>
          <span class="skin-price">${icon('star')} ${skin.cost}</span>
        </div>
        <button type="button" class="skin-btn" disabled>${icon('lock')} 未开放</button>
      </div>
    </article>`;
  }

  function shopViewHtml() {
    const student = resolveShopStudent(activeRoute.id);
    if (!student) return notFoundHtml();
    const options = state.students.map((s) => `<option value="${esc(s.id)}" ${s.id === student.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
    return `<section class="shop-page brawl-page" aria-labelledby="shopTitle">
      <div class="page-head">
        <div class="page-head-copy">
          <p class="eyebrow"><span class="eyebrow-bolt">${icon('bolt')}</span> STARR SHELLS · COMING SOON</p>
          <h1 id="shopTitle">皮肤库</h1>
        </div>
        <div class="shop-wallet">
          <div class="wallet-pick">
            <label for="shopStudentSelect">玩家</label>
            <div class="select-wrap">
              <select id="shopStudentSelect" aria-label="选择玩家">${options}</select>
              ${icon('chevron-down')}
            </div>
          </div>
          <div class="wallet-balance">
            <span class="wallet-coin">${icon('star')}</span>
            <div><small>可用星星</small><strong id="shopStars">${student.points}</strong></div>
          </div>
        </div>
      </div>
      <div class="skin-grid">${SKINS.map(skinCardHtml).join('')}</div>
    </section>`;
  }

  function renderApp(options = {}) {
    if (rolling) cancelClawAnimation();
    if (rollModal || settingsModal) closeModal({ fromNav: true, silent: true });
    clearCapsulePulse();
    activeRoute = parseRoute(location.hash);
    updateNav(activeRoute);
    const keepScroll = !!options.keepScroll;
    const scrollY = window.scrollY;

    if (activeRoute.name === 'student' && getStudent(activeRoute.id)) {
      state.lastStudentId = String(activeRoute.id);
      saveState();
    }
    if (activeRoute.name === 'shop' && getStudent(activeRoute.id)) {
      state.lastStudentId = String(activeRoute.id);
      saveState();
    }

    let html = '';
    if (activeRoute.name === 'points') html = pointsViewHtml();
    else if (activeRoute.name === 'shop') html = shopViewHtml();
    else if (activeRoute.name === 'student') html = studentViewHtml(getStudent(activeRoute.id));
    else html = clawViewHtml();

    appEl.innerHTML = `<div class="wrap">${html}</div>`;
    document.title = routeTitle(activeRoute);
    syncHeaderStats();
    if (keepScroll) window.scrollTo(0, scrollY);
    else window.scrollTo(0, 0);
  }

  function syncHeaderStats() {
    if (!state) return;
    const called = calledTodaySet().size;
    const total = totalPoints();
    const avg = (total / STUDENT_COUNT).toFixed(1);
    const records = totalRecords();
    $$('[data-stat="today-called"]').forEach((el) => { el.textContent = String(called); });
    $$('[data-stat="total-points"]').forEach((el) => { el.textContent = String(total); });
    $$('[data-stat="avg-points"]').forEach((el) => { el.textContent = avg; });
    $$('[data-stat="records"]').forEach((el) => { el.textContent = String(records); });
  }

  // ============================================================
  // 4. 抓娃娃 / 点名 / 判定 / 撤销
  // ============================================================

  function resetClawRail() {
    const rail = $('#clawRail', appEl);
    if (!rail) return;
    rail.classList.remove('is-diving', 'is-closed', 'is-lifting');
    rail.style.setProperty('--claw-x', '0px');
    rail.style.setProperty('--claw-y', '0px');
  }

  function cancelClawAnimation() {
    if (!rolling) return;
    rolling.timers.forEach((id) => window.clearTimeout(id));
    rolling = null;
    const page = appEl.querySelector('.claw-page');
    if (page) page.classList.remove('is-busy');
    const scene = $('#clawScene', appEl);
    if (scene) scene.removeAttribute('aria-busy');
    resetClawRail();
    clearClawMarks();
  }

  function pickNextStudent() {
    const called = calledTodaySet();
    const pool = state.students.filter((s) => !called.has(s.id));
    const source = pool.length ? pool : state.students;
    if (!source.length) return null;
    return source[Math.floor(Math.random() * source.length)];
  }

  function startClawCall(trigger, source) {
    if (rolling) return;
    if (Date.now() - lastJudgeAt < 380) return;
    if (activeRoute.name !== 'claw') return;
    const scene = $('#clawScene', appEl);
    const field = $('#capsuleField', appEl);
    if (!scene || !field) return;
    const tokens = $$('.claw-token', field);
    if (!tokens.length) return;
    const student = pickNextStudent();
    if (!student) return;

    let target = null;
    if (source === 'token' && trigger) target = trigger.closest ? trigger.closest('.claw-token') : null;
    if (!target) target = tokens[Math.floor(Math.random() * tokens.length)];
    if (!target) return;
    const capsuleKey = target.dataset.capsuleKey;
    forgetLastJudgedRoll();
    clearCapsulePulse();
    clearClawMarks();
    resetClawRail();

    if (reducedMotion) {
      openRollCall({ studentId: student.id, trigger, source, capsuleKey });
      return;
    }

    const capsule = target.querySelector('.gacha-shell') || target;
    const rect = capsule.getBoundingClientRect();
    const srect = scene.getBoundingClientRect();
    const targetX = rect.left + rect.width / 2 - (srect.left + srect.width / 2);
    const targetY = rect.top + rect.height * 0.52;
    const drop = Math.max(24, Math.round(targetY - srect.top - 200));
    const rail = $('#clawRail', appEl);

    rolling = {
      studentId: student.id,
      trigger,
      source,
      capsuleKey,
      timers: []
    };
    const page = appEl.querySelector('.claw-page');
    if (page) page.classList.add('is-busy');
    scene.setAttribute('aria-busy', 'true');
    target.classList.add('is-target');
    if (rail) rail.style.setProperty('--claw-x', Math.round(targetX) + 'px');
    sound.play('whirr');

    const schedule = (ms, fn) => {
      const id = window.setTimeout(() => {
        if (!rolling) return;
        fn();
      }, ms);
      if (rolling) rolling.timers.push(id);
    };

    schedule(320, () => {
      if (!rail) return;
      rail.style.setProperty('--claw-y', drop + 'px');
      rail.classList.add('is-diving');
      sound.play('drop');
    });
    schedule(670, () => {
      if (rail) rail.classList.add('is-closed');
      target.classList.add('is-grabbed');
      sound.play('grab');
    });
    schedule(940, () => {
      if (!rail) return;
      rail.classList.remove('is-diving');
      rail.style.setProperty('--claw-y', '0px');
      rail.classList.add('is-lifting');
      sound.play('lift');
    });
    schedule(1230, () => {
      const current = rolling;
      if (!current) return;
      rolling = null;
      if (rail) {
        rail.classList.remove('is-diving', 'is-closed', 'is-lifting');
        rail.style.setProperty('--claw-x', '0px');
        rail.style.setProperty('--claw-y', '0px');
      }
      if (page) page.classList.remove('is-busy');
      scene.removeAttribute('aria-busy');
      clearClawMarks();
      openRollCall({
        studentId: current.studentId,
        trigger: current.trigger,
        source: current.source,
        capsuleKey: current.capsuleKey
      });
    });
  }

  function openRollCall(options = {}) {
    if (rollModal) return;
    if (Date.now() - lastJudgeAt < 380) return;
    const student = getStudent(options.studentId);
    if (!student) return;
    const key = options.capsuleKey && CAPSULES[options.capsuleKey] ? options.capsuleKey : castKeys(currentCast())[0];
    forgetLastJudgedRoll();
    const rollEvent = makeEvent('roll', 0, '');
    rollEvent.capsuleKey = key;
    student.history.push(rollEvent);
    saveState();
    syncHeaderStats();
    rollModal = {
      studentId: student.id,
      eventIds: [rollEvent.id],
      trigger: options.trigger || null,
      source: options.source || 'random',
      capsuleKey: key,
      phase: 'pending'
    };
    renderRollModal();
    sound.play('call');
    confetti.fire({ count: 46 });
  }

  function renderRollModal() {
    if (!rollModal || !modalRoot) return;
    modalRoot.innerHTML = rollModalHtml(rollModal);
    document.body.classList.add('modal-open');
    focusElement(modalRoot.querySelector('[data-action="judge-correct"]'));
  }

  function rollModalHtml(modal) {
    const student = getStudent(modal.studentId);
    if (!student) return '';
    const key = modal.capsuleKey && CAPSULES[modal.capsuleKey] ? modal.capsuleKey : castKeys(currentCast())[0];
    const meta = CAPSULES[key] || { name: '神秘扭蛋', tier: 'common', tierLabel: '普通款', tierColor: '#58d84a', top: '#ffd21f', bottom: '#ff9d00', accent: '#fff8e6', emblem: 'star', pattern: 'stars' };
    const nameLen = Array.from(student.name).length;
    const longName = nameLen > 4 ? ' roll-name--long' : '';
    const calledCount = calledTodaySet().size;
    return `<div class="modal-overlay roll-overlay">
      <section class="modal roll-modal brawl-modal" role="dialog" aria-modal="true" aria-labelledby="rollName" tabindex="-1">
        <span class="roll-prize-tag">★ STARR DROP</span>
        <button class="modal-close" type="button" data-action="close-modal" aria-label="关闭点名卡">${icon('close')}</button>
        <div class="roll-grid">
          <div class="roll-stage">
            <span class="roll-stage-kicker">PRIZE · NO.${pad2(student.no)}</span>
            <div class="roll-capsule tier-${esc(meta.tier)}" style="--accent:${meta.top};--accent-deep:${meta.bottom};--accent-soft:${meta.accent};--tier:${meta.tierColor};">
              ${capsuleMarkup(key, 'roll-' + key)}
            </div>
            <div class="roll-stage-foot">
              <span class="roll-stage-name">${esc(meta.name)}</span>
              <span class="roll-stage-cast">${esc(meta.tierLabel)}</span>
            </div>
            <span class="roll-stage-spark roll-stage-spark--a" aria-hidden="true">${icon('sparkle')}</span>
            <span class="roll-stage-spark roll-stage-spark--b" aria-hidden="true">${icon('star')}</span>
            <span class="roll-stage-spark roll-stage-spark--c" aria-hidden="true">${icon('sparkle')}</span>
          </div>
          <div class="roll-info">
            <p class="eyebrow"><span class="eyebrow-bolt">${icon('bolt')}</span> STARR DROP · 扭蛋已出壳</p>
            <h2 class="roll-name${longName}" id="rollName" data-roll-name>${esc(student.name)}</h2>
            <div class="roll-chips">
              <span class="roll-chip">${icon('star')} 当前 <b data-roll-points>${student.points}</b> 颗星</span>
              <span class="roll-chip">${icon('claw')} 今日已抓中 <b>${calledCount}</b> / ${STUDENT_COUNT}</span>
            </div>
            <div class="roll-actions">
              <button class="judge-btn judge-btn--right" type="button" data-action="judge-correct">
                <span class="judge-icon">${icon('check')}</span>
                <span class="judge-copy"><small>回答正确</small><strong>+1 颗星</strong></span>
              </button>
              <button class="judge-btn judge-btn--wrong" type="button" data-action="judge-wrong">
                <span class="judge-icon">${icon('close')}</span>
                <span class="judge-copy"><small>回答错误</small><strong>不扣分</strong></span>
              </button>
            </div>
            <div class="roll-foot">
              <button class="link-btn" type="button" data-action="undo-roll">${icon('undo')} 取消这次开抓</button>
              <span class="roll-foot-code" aria-hidden="true">NO.${pad2(student.no)} / 36</span>
            </div>
          </div>
        </div>
      </section>
    </div>`;
  }

  function judgeRoll(verdictArg) {
    if (!rollModal || rollModal.phase !== 'pending') return;
    if (Date.now() - lastJudgeAt < 250) return;
    const modal = rollModal;
    const student = getStudent(modal.studentId);
    if (!student) return;
    const verdict = verdictArg === 'correct' ? 'correct' : 'wrong';
    const event = makeEvent(verdict, verdict === 'correct' ? 1 : 0, '');
    event.rollId = modal.eventIds[0] || null;
    if (modal.capsuleKey && CAPSULES[modal.capsuleKey]) event.capsuleKey = modal.capsuleKey;
    student.history.push(event);
    if (verdict === 'correct') student.points = Math.max(0, student.points + 1);
    modal.phase = 'judged';
    lastJudgedRoll = {
      studentId: student.id,
      eventIds: modal.eventIds.concat(event.id),
      capsuleKey: modal.capsuleKey,
      verdict
    };
    lastJudgeAt = Date.now();
    saveState();
    closeModal({ silent: true });
    syncHeaderStats();
    focusCapsule(modal.capsuleKey, { focus: true });
    if (verdict === 'correct') {
      sound.play('bonus');
      confetti.fire({ count: 84 });
      showToast(student.name + ' 回答正确 +1 颗星', {
        tone: 'success',
        icon: 'star',
        action: { label: '撤销', action: 'undo-last-roll', icon: 'undo' }
      });
    } else {
      sound.play('miss');
      showToast(student.name + ' 回答错误 不扣分', {
        tone: 'warn',
        icon: 'sparkle',
        action: { label: '撤销', action: 'undo-last-roll', icon: 'undo' }
      });
    }
  }

  function undoRoll() {
    if (!rollModal || rollModal.phase !== 'pending') return;
    const modal = rollModal;
    modal.phase = 'judged';
    const student = getStudent(modal.studentId);
    if (student) {
      const ids = new Set(modal.eventIds);
      student.history = student.history.filter((e) => !ids.has(e.id));
      saveState();
    }
    closeModal({ silent: true });
    lastJudgeAt = 0;
    syncHeaderStats();
    focusCapsule(modal.capsuleKey, { focus: true });
    sound.play('undo');
    showToast('已取消这次点名', { tone: 'dark', icon: 'undo' });
  }

  function undoLastRoll() {
    const record = lastJudgedRoll;
    if (!record) return;
    const student = getStudent(record.studentId);
    if (!student) {
      forgetLastJudgedRoll();
      return;
    }
    const ids = new Set(record.eventIds);
    let removedDelta = 0;
    student.history = student.history.filter((e) => {
      if (ids.has(e.id)) {
        removedDelta += Number(e.delta) || 0;
        return false;
      }
      return true;
    });
    student.points = Math.max(0, student.points - removedDelta);
    lastJudgedRoll = null;
    lastJudgeAt = 0;
    saveState();
    forgetLastJudgedRoll();
    syncHeaderStats();
    focusCapsule(record.capsuleKey, { focus: true });
    sound.play('undo');
    showToast(removedDelta > 0 ? '已撤销，退回 ' + removedDelta + ' 颗星' : '已撤销这次点名', {
      tone: 'dark',
      icon: 'undo'
    });
  }

  function reshuffleCast() {
    if (rolling) return;
    if (activeRoute.name !== 'claw') return;
    clawCastIndex = (clawCastIndex + 1) % CLAW_CASTS.length;
    forgetLastJudgedRoll();
    clearCapsulePulse();
    clearClawMarks();
    resetClawRail();
    sound.play('shuffle');
    renderApp({ keepScroll: true });
    showToast('新一批扭蛋 · ' + currentCast().name, { tone: 'dark', icon: 'dice', duration: 2200 });
  }

  // ============================================================
  // 5. 老师设置（名单、清空、确认）
  // ============================================================

  function parseRoster(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*\d{1,3}\s*[.、:：)）\-]?\s*/, '').trim())
      .filter(Boolean);
  }

  function rosterCount() {
    return parseRoster(state.students.map((s) => s.name).join('\n')).length;
  }

  function confirmBoxHtml() {
    return `<div class="confirm-card">
      <span class="confirm-icon">!</span>
      <div class="confirm-copy">
        <strong>确定清空全部积分吗？</strong>
        <p>积分与成长记录归零，无法撤销。名单和班级保留。</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn--ghost btn--small" data-action="cancel-clear">先不，再想想</button>
          <button type="button" class="btn btn--danger btn--small" data-action="confirm-clear">确定清空</button>
        </div>
      </div>
    </div>`;
  }

  function settingsModalHtml() {
    const modal = settingsModal || {};
    const confirm = modal.confirm === 'clear';
    const names = state.students.map((s) => s.name).join('\n');
    return `<div class="modal-overlay settings-overlay">
      <section class="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settingsTitle" tabindex="-1">
        <header class="settings-head">
          <div>
            <p class="eyebrow"><span class="eyebrow-bolt">✦</span> CONTROL PANEL</p>
            <h2 id="settingsTitle">老师设置</h2>
          </div>
          <button class="modal-close" type="button" data-action="close-modal" aria-label="关闭设置">${icon('close')}</button>
        </header>

        <div class="settings-panels">
          <section class="settings-block">
            <div class="block-head">
              <span class="block-no">01</span>
              <h3>班级名称</h3>
            </div>
            <input id="classNameInput" class="text-input" type="text" maxlength="16" value="${esc(state.className)}" aria-label="班级名称" autocomplete="off" spellcheck="false">
          </section>

          <section class="settings-block">
            <div class="block-head">
              <span class="block-no">02</span>
              <h3>玩家名单</h3>
              <span id="rosterCount" class="roster-count">${rosterCount()} / ${STUDENT_COUNT}</span>
            </div>
            <textarea id="rosterInput" class="roster-input" rows="8" spellcheck="false" aria-label="玩家名单">${esc(names)}</textarea>
            <p id="rosterError" class="field-error" role="alert" hidden></p>
          </section>

          <section class="settings-block settings-block--data">
            <div class="block-head">
              <span class="block-no">03</span>
              <h3>数据管理</h3>
            </div>
            <button type="button" class="danger-btn" data-action="ask-clear">${icon('trash')} 清空全部积分</button>
            <div id="confirmBox" class="confirm-box">${confirm ? confirmBoxHtml() : ''}</div>
          </section>
        </div>

        <footer class="settings-foot" id="settingsFoot" ${confirm ? 'hidden' : ''}>
          <button class="btn btn--ghost" type="button" data-action="close-modal">取消</button>
          <button class="btn btn--primary" type="button" data-action="save-roster">${icon('check')} 保存名单</button>
        </footer>
      </section>
    </div>`;
  }

  function openSettingsModal(options = {}) {
    if (rolling) cancelClawAnimation();
    forgetLastJudgedRoll();
    if (rollModal) rollModal = null;
    settingsModal = {
      trigger: options.trigger || document.activeElement,
      confirm: null,
      section: options.section || null
    };
    if (!modalRoot) return;
    modalRoot.innerHTML = settingsModalHtml();
    document.body.classList.add('modal-open');
    if (options.section === 'data') {
      focusElement(modalRoot.querySelector('[data-action="ask-clear"]'));
    } else {
      focusElement($('#classNameInput'));
    }
    syncSoundButton();
  }

  function setRosterError(message) {
    const errorEl = $('#rosterError');
    const rosterEl = $('#rosterInput');
    if (errorEl) {
      errorEl.textContent = message || '';
      errorEl.hidden = !message;
    }
    if (rosterEl) {
      if (message) rosterEl.setAttribute('aria-invalid', 'true');
      else rosterEl.removeAttribute('aria-invalid');
    }
  }

  function updateRosterCounter() {
    const rosterEl = $('#rosterInput');
    const countEl = $('#rosterCount');
    if (!rosterEl || !countEl) return;
    const count = parseRoster(rosterEl.value).length;
    countEl.textContent = count + ' / ' + STUDENT_COUNT;
    countEl.classList.toggle('is-ok', count === STUDENT_COUNT);
  }

  function setSettingsConfirm(mode) {
    if (!settingsModal) return;
    settingsModal.confirm = mode === 'clear' ? 'clear' : null;
    const box = $('#confirmBox');
    const foot = $('#settingsFoot');
    if (box) box.innerHTML = settingsModal.confirm ? confirmBoxHtml() : '';
    if (foot) foot.hidden = !!settingsModal.confirm;
    if (settingsModal.confirm) {
      focusElement(box ? box.querySelector('[data-action="cancel-clear"]') : null);
    } else {
      focusElement(modalRoot ? modalRoot.querySelector('[data-action="ask-clear"]') : null);
    }
  }

  function saveRoster() {
    const classInput = $('#classNameInput');
    const rosterInput = $('#rosterInput');
    if (!classInput || !rosterInput) return;
    const rawClass = classInput.value.trim();
    const names = parseRoster(rosterInput.value);
    setRosterError('');
    if (!rawClass) {
      setRosterError('班级名称不能为空。');
      focusElement(classInput);
      return;
    }
    if (Array.from(rawClass).length > 16) {
      setRosterError('班级名称最多 16 个字。');
      focusElement(classInput);
      return;
    }
    if (names.length !== STUDENT_COUNT) {
      setRosterError('名单需要正好 ' + STUDENT_COUNT + ' 位，现在是 ' + names.length + ' 位。');
      focusElement(rosterInput);
      return;
    }
    const tooLong = names.find((name) => Array.from(name).length > 12);
    if (tooLong) {
      setRosterError('每位玩家名字最多 12 个字：' + tooLong);
      focusElement(rosterInput);
      return;
    }
    const seen = new Set();
    const duplicate = names.find((name) => {
      if (seen.has(name)) return true;
      seen.add(name);
      return false;
    });
    if (duplicate) {
      setRosterError('名字不能重复：' + duplicate);
      focusElement(rosterInput);
      return;
    }
    state.className = rawClass;
    state.students.forEach((student, i) => { student.name = names[i]; });
    saveState();
    closeModal({ silent: true });
    renderApp({ keepScroll: true });
    sound.play('bonus');
    showToast('名单已保存', { tone: 'success', icon: 'check' });
  }

  function applyClearPoints() {
    if (!settingsModal || settingsModal.confirm !== 'clear') return;
    state.students.forEach((student) => {
      student.points = 0;
      student.history = [];
    });
    lastJudgedRoll = null;
    lastJudgeAt = 0;
    saveState();
    forgetLastJudgedRoll();
    closeModal({ silent: true });
    renderApp({ keepScroll: true });
    sound.play('undo');
    showToast('积分与成长记录已清空', { tone: 'dark', icon: 'undo' });
  }

  // ============================================================
  // 6. 事件绑定与初始化
  // ============================================================

  function setSort(sort) {
    if (sort !== 'roster' && sort !== 'points') return;
    pointsUi.sort = sort;
    renderStudentGrid();
    sound.play('tick');
  }

  function clearSearch() {
    pointsUi.query = '';
    const input = $('#studentSearch');
    if (input) {
      input.value = '';
      renderStudentGrid();
      focusElement(input);
    }
  }

  function handleAction(action, el) {
    switch (action) {
      case 'skip-main': {
        focusElement(appEl);
        appEl.scrollIntoView({ block: 'start' });
        break;
      }
      case 'toggle-sound': {
        state.soundOn = !state.soundOn;
        saveState();
        syncSoundButton();
        if (state.soundOn) sound.play('click');
        showToast(state.soundOn ? '音效已开启' : '音效已关闭', {
          tone: 'dark',
          icon: state.soundOn ? 'sound' : 'sound-off',
          duration: 1800
        });
        break;
      }
      case 'open-settings':
        openSettingsModal({ trigger: el });
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'ask-clear':
        setSettingsConfirm('clear');
        break;
      case 'cancel-clear':
        setSettingsConfirm(null);
        break;
      case 'confirm-clear':
        applyClearPoints();
        break;
      case 'save-roster':
        saveRoster();
        break;
      case 'random-call':
        startClawCall(el, 'random');
        break;
      case 'roll-call':
        startClawCall(el, 'token');
        break;
      case 'reshuffle-cast':
        reshuffleCast();
        break;
      case 'judge-correct':
        judgeRoll('correct');
        break;
      case 'judge-wrong':
        judgeRoll('wrong');
        break;
      case 'undo-roll':
        undoRoll();
        break;
      case 'undo-last-roll':
        undoLastRoll();
        break;
      case 'sort':
        setSort(el ? el.dataset.sort : '');
        break;
      case 'clear-search':
        clearSearch();
        break;
      default:
        break;
    }
  }

  function onRouteChange() {
    if (rolling) cancelClawAnimation();
    if (rollModal || settingsModal) closeModal({ fromNav: true, silent: true });
    forgetLastJudgedRoll();
    renderApp();
  }

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const overlay = event.target && event.target.classList ? event.target.classList.contains('modal-overlay') : false;
      if (overlay) {
        closeModal();
        return;
      }
      const actionEl = event.target.closest ? event.target.closest('[data-action]') : null;
      if (!actionEl) return;
      if (actionEl.disabled) return;
      event.preventDefault();
      handleAction(actionEl.dataset.action, actionEl);
    });

    document.addEventListener('input', (event) => {
      const target = event.target;
      if (!target || !target.id) return;
      if (target.id === 'studentSearch') {
        pointsUi.query = target.value;
        renderStudentGrid();
      } else if (target.id === 'rosterInput') {
        setRosterError('');
        updateRosterCounter();
      }
    });

    document.addEventListener('change', (event) => {
      const target = event.target;
      if (target && target.id === 'shopStudentSelect') {
        const student = getStudent(target.value);
        if (student) location.hash = '#/shop/' + encodeURIComponent(student.id);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (settingsModal && settingsModal.confirm) {
          event.preventDefault();
          setSettingsConfirm(null);
          return;
        }
        if (rollModal || settingsModal) {
          event.preventDefault();
          closeModal();
          return;
        }
        if (rolling) {
          event.preventDefault();
          cancelClawAnimation();
          return;
        }
      }
      if (event.key === 'Tab' && (rollModal || settingsModal)) trapFocus(event);
    });

    window.addEventListener('hashchange', onRouteChange);
  }

  function init() {
    state = loadState();
    saveState();
    syncSoundButton();
    bindEvents();
    renderApp();
  }

  init();
})();
