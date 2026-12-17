/* 太阳谷农场 · 老师点名小农场
 * 纯原生 JS，无外部依赖。文件结构：
 *   1. 基础工具 / 状态 / 本地存储
 *   2. 音效、彩带、Toast、弹窗基础
 *   3. 各页面模板渲染（农场 / 积分档案 / 个人积分页 / 换肤小铺）
 *   4. 点名弹窗、加分、撤销、随机点名
 *   5. 老师设置（名单、清空）
 *   6. 事件绑定与初始化
 */
(function () {
  'use strict';

  const DATA = window.FARM_DATA;
  const appEl = document.getElementById('app');
  if (!DATA) {
    if (appEl) {
      appEl.innerHTML = '<div class="wrap"><div class="not-found"><span class="not-found-icon">!</span><h1>农场的数据走丢了…</h1><p>没有找到 data.js，请确认所有文件都在一起后再刷新页面。</p></div></div>';
    }
    return;
  }

  const STORE_KEY = DATA.storeKey;
  const STUDENT_COUNT = 36;
  const ANIMALS = window.FARM_ANIMALS || {};
  const ANIMAL_META = DATA.animalMeta || {};
  const ANIMAL_KEYS = (DATA.animalKeys || []).filter((key) => ANIMALS[key]);
  const FARM_ART = window.FARM_SCENE_ART || '';

  const modalRoot = document.getElementById('modalRoot');
  const toastRoot = document.getElementById('toastRoot');
  const soundToggle = document.getElementById('soundToggle');
  const confettiCanvas = document.getElementById('confettiCanvas');

  const DAY = 24 * 60 * 60 * 1000;
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const HISTORY_LIMIT = 24;
  const LEGACY_DEFAULT_CLASS_NAMES = ['彩虹班'];

  let state = null;
  let pointsUi = { query: '', sort: 'roster' };
  let activeRoute = { name: 'farm', id: null };
  let rollModal = null;     // { studentId, eventIds, trigger, source, animalKey, phase }
  let settingsModal = null; // { trigger, confirm }
  let rolling = null;       // 随机点名滚动动画状态
  let lastJudgedRoll = null; // 最近一次已判定点名 { studentId, eventIds, animalKey, verdict }，供底部提示“撤销”
  let lastJudgeAt = 0;       // 判定时刻，用于挡住双击穿透到农场
  let pendingFarmFocus = false;
  let farmCastIndex = 0;    // 当前农场日常分组：0 晨间牧场 / 1 林边来客 / 2 午后时光
  let eventSeq = 0;

  /** 打乱一个数组的副本（Fisher–Yates） */
  function shuffled(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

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

  /** 姓名首字，用作不绑定动物形象的中性头像 */
  function initialOf(name) {
    const chars = Array.from(String(name == null ? '' : name).trim());
    return chars.length ? chars[0] : '★';
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('zh-CN');
  }

  function icon(name, cls = '') {
    return `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
  }

  /** 兼容插画文件：只取内部标记；若误带外层 <svg> 自动去掉 */
  function unwrapSvg(markup) {
    return String(markup || '')
      .replace(/^\s*<svg[^>]*>/i, '')
      .replace(/<\/svg>\s*$/i, '');
  }

  function animalSvg(key, cls = '') {
    const raw = ANIMALS[key];
    const markup = raw ? unwrapSvg(raw) : '';
    if (!markup) {
      return `<svg class="animal-svg animal-svg--fallback ${cls}" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
        <circle cx="110" cy="120" r="62" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6"/>
        <path d="M66 72 C 58 54 78 44 90 62 M154 72 C 162 54 142 44 130 62" fill="#FFF3D8" stroke="#3E2C21" stroke-width="6" stroke-linecap="round"/>
        <circle cx="88" cy="112" r="6" fill="#3E2C21"/><circle cx="132" cy="112" r="6" fill="#3E2C21"/>
        <path d="M94 134 Q 110 148 126 134" fill="none" stroke="#3E2C21" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="106" cy="130" rx="12" ry="8" fill="#F8C7C2" stroke="#3E2C21" stroke-width="4"/>
      </svg>`;
    }
    return `<svg class="animal-svg ${cls}" viewBox="0 0 220 220" aria-hidden="true" focusable="false">${markup}</svg>`;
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
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const normalized = normalizeLoaded(JSON.parse(raw));
        if (normalized) return normalized;
      }
    } catch (err) { /* 读取失败时回退到初始数据 */ }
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

  /** 抽中 / 答对 / 答错都算“今天被抽到过” */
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

  // ============================================================
  // 2. 音效 / 彩带 / Toast / 弹窗基础
  // ============================================================

  const sound = (() => {
    let ctx = null;
    function ensureCtx() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (err) {
        ctx = null;
      }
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
    const COLORS = ['#E85A44', '#F7C948', '#7DB362', '#8ED1E0', '#B69BE3', '#F4A7B9', '#FFF3D8', '#E9A93A'];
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
        try {
          ctx = confettiCanvas.getContext('2d');
        } catch (err) {
          ctx = null;
        }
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
      if (!ctx) {
        running = false;
        return;
      }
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

    window.addEventListener('resize', () => {
      if (running) resize();
    });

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
    const duration = options.duration == null ? (action ? 5600 : 3600) : options.duration;
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 320);
    }, duration);
  }

  /** 新一轮点名/切页/改数据时，作废旧的结果提示与“撤销”入口 */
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

  function closeModal(options = {}) {
    const hadRoll = rollModal;
    const hadSettings = settingsModal;
    rollModal = null;
    settingsModal = null;
    modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (options.fromNav) return;
    if (options.silent) return;
    if (hadRoll) {
      const trigger = hadRoll.trigger;
      if (trigger && trigger.isConnected && hadRoll.source !== 'random') {
        try { trigger.focus({ preventScroll: true }); } catch (err) { trigger.focus(); }
      } else {
        focusAnimalToken(hadRoll.animalKey, { focus: true, scroll: false });
      }
    } else if (hadSettings) {
      const trigger = hadSettings.trigger;
      if (trigger && trigger.isConnected) {
        try { trigger.focus({ preventScroll: true }); } catch (err) { trigger.focus(); }
      } else {
        const fallback = document.querySelector('.tool-btn');
        if (fallback) fallback.focus({ preventScroll: true });
      }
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
    const name = parts[0] || 'farm';
    if (name === 'student') return { name: 'student', id: parts[1] || null };
    if (name === 'shop') return { name: 'shop', id: parts[1] || null };
    if (name === 'points') return { name: 'points', id: null };
    return { name: 'farm', id: null };
  }

  function routeTitle(route) {
    if (route.name === 'points') return '积分档案 · 太阳谷农场';
    if (route.name === 'shop') return '换肤小铺 · 太阳谷农场';
    if (route.name === 'student') {
      const s = getStudent(route.id);
      return s ? s.name + '的积分档案 · 太阳谷农场' : '没找到这位小农夫 · 太阳谷农场';
    }
    return '太阳谷农场 · 幸运点名小农场';
  }

  function updateNav(route) {
    const active = route.name === 'student' ? 'points' : route.name === 'points' ? 'points' : route.name === 'shop' ? 'shop' : 'farm';
    $$('.nav-link').forEach((link) => {
      const on = link.dataset.nav === active;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  // ---------- 3.1 农场点名页 ----------

  // 三组“农场日常”轮换出场：每只动物都有自己该待的地方、该干的事。
  // 保留“换一批动物”的新鲜感，但不再让动物满场乱走，也不随机丢在奇怪的位置。
  const FARM_CASTS = [
    {
      name: '晨间牧场',
      animals: ['cow', 'sheep', 'horse', 'foal', 'hen', 'rooster', 'duck', 'koi', 'rabbit', 'guineaPig', 'pig', 'cat', 'dog', 'bee', 'squirrel', 'deer']
    },
    {
      name: '林边来客',
      animals: ['calf', 'lamb', 'donkey', 'turkey', 'peacock', 'goose', 'frog', 'hamster', 'hedgehog', 'piglet', 'owl', 'cat', 'bee', 'fox', 'raccoon']
    },
    {
      name: '午后时光',
      animals: ['buffalo', 'goat', 'alpaca', 'pigeon', 'rooster', 'duck', 'turtle', 'rabbit', 'snail', 'pig', 'cat', 'dog', 'bee', 'squirrel', 'bear']
    }
  ];

  // 位置是相对 1800×1120 新底图的百分比：x 为脚底中心横坐标，y 为脚底纵坐标，w 为相对场景宽度的 token 宽度。
  const FARM_HOMES = {
    // 牧场草地
    cow: { x: 18.5, y: 74.5, w: 12.4, flip: 1 },
    calf: { x: 19, y: 75.5, w: 9.6, flip: -1 },
    buffalo: { x: 18.5, y: 75, w: 12.0, flip: 1 },
    sheep: { x: 27.5, y: 69.5, w: 10.2, flip: 1 },
    lamb: { x: 28.5, y: 70, w: 8.6, flip: -1 },
    goat: { x: 27.5, y: 70.5, w: 9.6, flip: 1 },
    alpaca: { x: 35.5, y: 73, w: 10.2, flip: -1 },
    horse: { x: 34.5, y: 74.5, w: 12.0, flip: -1 },
    foal: { x: 40.5, y: 81, w: 8.2, flip: 1 },
    donkey: { x: 35, y: 74, w: 10.2, flip: 1 },
    // 鸡舍与院子
    hen: { x: 66.5, y: 79, w: 8.8, flip: -1 },
    rooster: { x: 73.5, y: 81, w: 9.2, flip: 1 },
    turkey: { x: 66, y: 80, w: 9.8, flip: 1 },
    peacock: { x: 73, y: 82, w: 10.6, flip: -1 },
    pigeon: { x: 73, y: 52.5, w: 7.6, flip: 1 },
    // 池塘
    duck: { x: 84.5, y: 88.4, w: 9.0, flip: -1 },
    goose: { x: 85, y: 89, w: 10.2, flip: 1 },
    koi: { x: 92, y: 91, w: 8.6, flip: 1 },
    frog: { x: 93.5, y: 84.5, w: 7.4, flip: 1 },
    turtle: { x: 80.8, y: 94.6, w: 7.0, flip: 1 },
    // 菜园
    rabbit: { x: 7.5, y: 92, w: 8.4, flip: 1 },
    guineaPig: { x: 15, y: 94.5, w: 8.0, flip: -1 },
    hamster: { x: 15, y: 94.5, w: 7.4, flip: 1 },
    hedgehog: { x: 8, y: 92, w: 7.8, flip: 1 },
    snail: { x: 15, y: 94.5, w: 7.2, flip: -1 },
    // 泥坑
    pig: { x: 31, y: 93, w: 10.0, flip: 1 },
    piglet: { x: 30, y: 92.5, w: 7.8, flip: -1 },
    // 谷仓、阁楼与门口
    cat: { x: 43, y: 57.5, w: 8.2, flip: 1 },
    dog: { x: 59.5, y: 80.5, w: 9.4, flip: -1 },
    owl: { x: 51.8, y: 43, w: 7.2, flip: 1 },
    // 花丛
    bee: { x: 60.5, y: 89, w: 7.2, flip: 1 },
    // 林边与树桩
    squirrel: { x: 88.2, y: 73.2, w: 7.6, flip: -1 },
    fox: { x: 94.5, y: 72.5, w: 9.2, flip: -1 },
    raccoon: { x: 86.4, y: 73.6, w: 8.4, flip: 1 },
    deer: { x: 94.5, y: 72.5, w: 10.0, flip: -1 },
    bear: { x: 94.5, y: 72.5, w: 10.4, flip: 1 }
  };

  // 每只动物拿手的事：吃草、啄米、游水、打盹……对应 CSS 里的行为动画。
  const FARM_BEHAVIORS = {
    cow: 'graze', calf: 'graze', buffalo: 'graze', sheep: 'graze', lamb: 'graze', goat: 'graze', alpaca: 'graze', deer: 'graze',
    horse: 'stand', foal: 'stand', donkey: 'stand',
    hen: 'peck', turkey: 'peck', pigeon: 'coo', rooster: 'crow', peacock: 'strut',
    duck: 'swim', goose: 'swim', koi: 'leap', frog: 'sit', turtle: 'crawl',
    rabbit: 'nibble', guineaPig: 'nibble', hamster: 'nibble', hedgehog: 'nibble', snail: 'crawl',
    pig: 'wallow', piglet: 'wallow',
    cat: 'sleep', dog: 'guard', owl: 'perch',
    bee: 'fly',
    squirrel: 'tree', fox: 'peek', raccoon: 'peek', bear: 'peek'
  };

  const WATER_TOKENS = ['duck', 'goose', 'koi', 'frog', 'turtle'];

  function currentFarmCast() {
    return FARM_CASTS[farmCastIndex % FARM_CASTS.length];
  }

  function ensureFarmCast() {
    return currentFarmCast();
  }

  function refreshFarmCast() {
    farmCastIndex = (farmCastIndex + 1) % FARM_CASTS.length;
    return currentFarmCast();
  }

  function animalMetaOf(animalKey) {
    const meta = ANIMAL_META[animalKey];
    return { type: meta ? meta.type : '小动物', theme: meta ? meta.theme : 'butter' };
  }

  function farmFxHtml(behavior) {
    if (behavior === 'sleep') return '<span class="token-fx token-fx--zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>';
    if (behavior === 'guard') return '<span class="token-fx token-fx--bark" aria-hidden="true">汪!</span>';
    if (behavior === 'crow') return '<span class="token-fx token-fx--crow" aria-hidden="true">喔!</span>';
    if (behavior === 'coo') return '<span class="token-fx token-fx--coo" aria-hidden="true">咕咕</span>';
    if (behavior === 'leap') return '<span class="token-fx token-fx--splash" aria-hidden="true"><i></i><i></i><i></i></span>';
    if (behavior === 'wallow') return '<span class="token-fx token-fx--mud" aria-hidden="true"><i></i><i></i><i></i></span>';
    if (behavior === 'fly') return '<span class="token-fx token-fx--nectar" aria-hidden="true"><i></i><i></i><i></i></span>';
    return '';
  }

  /** 一只动物站在自己的“工位”上，按天性做自己的事；它们都是随机点名的幸运按钮 */
  function farmTokenHtml(animalKey, index) {
    const meta = animalMetaOf(animalKey);
    const home = FARM_HOMES[animalKey] || { x: 50, y: 80, w: 9, flip: 1 };
    const behavior = FARM_BEHAVIORS[animalKey] || 'graze';
    const flip = home.flip || 1;
    const enterDelay = (index * 0.045).toFixed(2) + 's';
    const delay = (-(index % 9) * 0.55 - (index % 3) * 0.2).toFixed(2) + 's';
    const ripple = WATER_TOKENS.includes(animalKey) ? '<span class="token-ripple" aria-hidden="true"></span>' : '';
    const aria = '点这只' + meta.type + '，随机抽一位同学';
    return `<button type="button" class="animal-token tone-${meta.theme} animal-token--${behavior}" data-action="roll-call" data-animal-key="${animalKey}" data-behavior="${behavior}" style="--x:${home.x}%;--y:${home.y}%;--w:${home.w}%;--flip:${flip};--delay:${delay};--enter-delay:${enterDelay}" aria-label="${esc(aria)}">
      <span class="token-mover">
        ${ripple}
        <span class="token-shadow" aria-hidden="true"></span>
        <span class="token-bob"><span class="token-animal">${animalSvg(animalKey)}</span></span>
        ${farmFxHtml(behavior)}
      </span>
    </button>`;
  }

  function farmTokensHtml() {
    return ensureFarmCast().animals.map((animalKey, index) => farmTokenHtml(animalKey, index)).join('');
  }

  function farmArtMarkup() {
    if (FARM_ART && String(FARM_ART).trim()) {
      return `<div class="farm-art-layer" aria-hidden="true">${FARM_ART}</div>`;
    }
    return `<div class="farm-art-layer farm-art-layer--fallback" aria-hidden="true">
      <span class="fa-sun"></span>
      <span class="fa-cloud fa-cloud--a"></span>
      <span class="fa-cloud fa-cloud--b"></span>
      <span class="fa-cloud fa-cloud--c"></span>
      <span class="fa-hill fa-hill--a"></span>
      <span class="fa-hill fa-hill--b"></span>
      <span class="fa-ground"></span>
    </div>`;
  }

  function farmViewHtml() {
    const calledCount = calledTodaySet().size;
    return `<div class="view view--farm">
      <section class="pasture" id="pasture" aria-labelledby="pastureTitle">
        <div class="pasture-head">
          <div class="pasture-title-wrap">
            <span class="eyebrow eyebrow--plain">ROLL CALL PASTURE · 点名牧场</span>
            <h2 id="pastureTitle">${esc(state.className)}的点名牧场</h2>
            <p>点任意一只小动物，就会随机抽一位同学。今天已经被抽中 <strong data-stat="today-called">${calledCount}</strong> / ${STUDENT_COUNT} 位啦，<span data-called-tail>${calledCount >= STUDENT_COUNT ? '全班都被抽到过啦，太棒了！' : '还有 ' + (STUDENT_COUNT - calledCount) + ' 位在等你哦。'}</span></p>
          </div>
          <div class="pasture-tools">
            <button type="button" class="btn btn-primary" data-action="random-call">${icon('dice')} 随机抽一位</button>
            <button type="button" class="btn btn-secondary" data-action="reshuffle-farm" title="在 3 组农场日常之间轮换">${icon('sparkle')} 换一批动物</button>
            <span class="pasture-hint">${icon('pointer')} 点动物 = 随机抽人 · 答对才加星</span>
          </div>
        </div>
        <div class="pasture-board pasture-board--scene">
          <div class="farm-scene farm-scene--v3" id="farmScene" aria-label="点名牧场：小动物们在各自的窝里忙活着，点任意一只都会随机抽一位同学">
            ${farmArtMarkup()}
            <div class="animal-field farm-animals" id="animalField">${farmTokensHtml()}</div>
          </div>
        </div>
        <p class="pasture-footnote">${icon('seedling')} 每只小动物都有自己的小窝和拿手好戏，也都不固定属于哪位同学；点谁都能抽人，答对才加星。换一批动物，还能看到另外几组农场日常～</p>
      </section>
    </div>`;
  }

  // ---------- 3.2 积分档案页 ----------

  function filteredStudents() {
    const q = pointsUi.query.trim().toLowerCase();
    let list = state.students.slice();
    if (q) {
      list = list.filter((s) => String(s.name).toLowerCase().includes(q));
    }
    if (pointsUi.sort === 'points') list.sort((a, b) => b.points - a.points || a.no - b.no);
    else list.sort((a, b) => a.no - b.no);
    return list;
  }

  function studentCountText() {
    const q = pointsUi.query.trim();
    if (q) return '找到 ' + filteredStudents().length + ' 位小农夫';
    return '共 ' + state.students.length + ' 位小农夫 · ' + (pointsUi.sort === 'points' ? '按星星从多到少' : '按名单顺序');
  }

  function studentCardHtml(s) {
    const called = calledTodaySet().has(s.id);
    const aria = s.name + '的积分档案，当前 ' + s.points + ' 颗星' + (called ? '，今日已被抽中' : '');
    return `<a class="student-card tone-${s.theme}" href="#/student/${s.id}" aria-label="${esc(aria)}">
      <span class="sc-top">
        <span class="sc-no">No.${pad2(s.no)}</span>
        <span class="sc-badge${called ? ' is-on' : ''}">${icon(called ? 'check' : 'megaphone')} ${called ? '今日已被抽中' : '还没被抽中'}</span>
      </span>
      <span class="sc-main">
        <span class="sc-avatar sc-avatar--initial" aria-hidden="true">
          <span class="sc-initial">${esc(initialOf(s.name))}</span>
          <span class="sc-avatar-star">${icon('star')}</span>
        </span>
        <span class="sc-info">
          <span class="sc-name">${esc(s.name)}</span>
          <span class="sc-meta">${esc(state.className)} · 小农夫</span>
          <span class="sc-points"><strong>${fmtNum(s.points)}</strong><span class="sc-points-unit">${icon('star')} 颗星</span></span>
        </span>
        <span class="sc-arrow" aria-hidden="true">${icon('arrow-right')}</span>
      </span>
    </a>`;
  }

  function studentGridHtml() {
    const list = filteredStudents();
    if (!list.length) {
      return `<div class="empty-state">
        <span class="empty-state-icon">${icon('search')}</span>
        <strong>没有找到匹配的小农夫</strong>
        <p>试试别的名字，或者把搜索词清空。</p>
        <button type="button" class="btn btn-primary btn--small" data-action="clear-search">${icon('close')} 清空搜索</button>
      </div>`;
    }
    return list.map(studentCardHtml).join('');
  }

  function renderStudentGrid() {
    const grid = document.getElementById('studentGrid');
    if (!grid) return;
    grid.innerHTML = studentGridHtml();
    const count = document.getElementById('studentCount');
    if (count) count.textContent = studentCountText();
    const clearBtn = document.querySelector('.search-clear');
    if (clearBtn) clearBtn.hidden = !pointsUi.query.trim();
    $$('.sort-btn').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.sort === pointsUi.sort));
    });
  }

  function pointsArtSvg() {
    return `<svg class="banner-illustration" viewBox="0 0 360 280" role="img" aria-label="一本写着成长存折的星星笔记本和一支铅笔">
      <ellipse cx="190" cy="248" rx="138" ry="20" fill="#3E2C21" opacity=".12"/>
      <g transform="rotate(-7 180 140)">
        <rect x="100" y="52" width="160" height="176" rx="18" fill="#E85A44" stroke="#3E2C21" stroke-width="6"/>
        <rect x="108" y="44" width="160" height="176" rx="18" fill="#FFF7E6" stroke="#3E2C21" stroke-width="6"/>
        <rect x="100" y="52" width="160" height="176" rx="18" fill="#5F8F4D" stroke="#3E2C21" stroke-width="6"/>
        <path d="M126 52 V228" stroke="#3E2C21" stroke-width="5" opacity=".5" stroke-dasharray="2 12" stroke-linecap="round"/>
        <rect x="142" y="82" width="100" height="76" rx="12" fill="#FFF7E6" stroke="#3E2C21" stroke-width="5"/>
        <text x="192" y="114" text-anchor="middle" font-size="19" font-weight="800" fill="#3E2C21" font-family="YouYuan, 'Microsoft YaHei', sans-serif">成长存折</text>
        <path d="M160 132 H 224 M160 144 H 210" stroke="#3E2C21" stroke-width="4" stroke-linecap="round" opacity=".55"/>
        <circle cx="230" cy="188" r="27" fill="#F7C948" stroke="#3E2C21" stroke-width="5"/>
        <path d="M230 173 l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3-9.3-4.9-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5Z" fill="#FFF7E6" stroke="#3E2C21" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M233 52 V 92 l 8 -7 l 8 7 V 52 Z" fill="#E85A44" stroke="#3E2C21" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="118" cy="196" r="4" fill="#FFF7E6" opacity=".8"/><circle cx="126" cy="206" r="2.5" fill="#FFF7E6" opacity=".8"/>
      </g>
      <g transform="rotate(26 294 142)">
        <rect x="286" y="70" width="18" height="112" rx="7" fill="#F7C948" stroke="#3E2C21" stroke-width="5"/>
        <rect x="286" y="70" width="18" height="20" rx="7" fill="#F4A7B9" stroke="#3E2C21" stroke-width="5"/>
        <path d="M287 181 H 303 L 295 208 Z" fill="#F2D7A2" stroke="#3E2C21" stroke-width="5" stroke-linejoin="round"/>
        <path d="M292 198 L 295 208 L 298 198 Z" fill="#3E2C21"/>
      </g>
      <g fill="#F7C948" stroke="#3E2C21" stroke-width="4" stroke-linejoin="round">
        <path d="M54 86 l5.4 11 12.2 1.8-8.8 8.6 2.1 12.1-10.9-5.7-10.9 5.7 2.1-12.1-8.8-8.6 12.2-1.8Z"/>
        <path d="M312 38 l3.8 7.8 8.6 1.3-6.2 6 1.4 8.6-7.6-4-7.6 4 1.4-8.6-6.2-6 8.6-1.3Z"/>
      </g>
      <g fill="none" stroke="#3E2C21" stroke-width="4" stroke-linecap="round">
        <path d="M58 160 q 8 -10 16 0"/><path d="M68 174 q 6 -8 12 0"/>
        <path d="M330 218 q 7 -9 14 0"/>
      </g>
      <circle cx="34" cy="222" r="6" fill="#F4A7B9" stroke="#3E2C21" stroke-width="4"/>
      <circle cx="336" cy="96" r="5" fill="#8ED1E0" stroke="#3E2C21" stroke-width="3.5"/>
    </svg>`;
  }

  function pointsViewHtml() {
    const total = totalPoints();
    const avg = Math.round(total / Math.max(1, state.students.length));
    const calledCount = calledTodaySet().size;
    return `<div class="view view--points">
      <section class="stats-row" aria-label="班级积分概览">
        <div class="stat-card stat-card--butter">
          <span class="stat-icon">${icon('star')}</span>
          <span class="stat-label">全班总星星</span>
          <strong class="stat-value">${fmtNum(total)}</strong>
          <span class="stat-sub">累计获得，全部来自回答正确 +1</span>
        </div>
        <div class="stat-card stat-card--mint">
          <span class="stat-icon">${icon('users')}</span>
          <span class="stat-label">人均星星</span>
          <strong class="stat-value">${fmtNum(avg)}</strong>
          <span class="stat-sub">${state.students.length} 位小农夫的平均数</span>
        </div>
        <div class="stat-card stat-card--sky">
          <span class="stat-icon">${icon('megaphone')}</span>
          <span class="stat-label">今日已被抽中</span>
          <strong class="stat-value">${calledCount}<small> / ${state.students.length}</small></strong>
          <span class="stat-sub">今天已经被抽中的小农夫</span>
        </div>
        <div class="stat-card stat-card--peach">
          <span class="stat-icon">${icon('book')}</span>
          <span class="stat-label">成长记录</span>
          <strong class="stat-value">${fmtNum(totalRecords())}</strong>
          <span class="stat-sub">全班累计的成长记录条数</span>
        </div>
      </section>

      <section class="archive-section" aria-labelledby="archiveTitle">
        <div class="section-head section-head--archive">
          <div class="section-head-copy">
            <span class="eyebrow eyebrow--plain">ALL FARMERS · 全班档案</span>
            <h2 id="archiveTitle">小农夫成长档案</h2>
            <p>按名单顺序排好啦，也可以搜索名字，或者按星星多少排一排。</p>
          </div>
          <div class="archive-tools">
            <div class="search-box" role="search">
              ${icon('search')}
              <input id="studentSearch" type="search" placeholder="找名字…" value="${esc(pointsUi.query)}" autocomplete="off" aria-label="搜索小农夫" maxlength="20" enterkeyhint="search">
              <button type="button" class="search-clear" data-action="clear-search" aria-label="清空搜索"${pointsUi.query ? '' : ' hidden'}>${icon('close')}</button>
            </div>
            <div class="sort-toggle" role="group" aria-label="排序方式">
              <button type="button" class="sort-btn" data-action="sort" data-sort="roster" aria-pressed="${pointsUi.sort === 'roster'}">${icon('users')} 按名单</button>
              <button type="button" class="sort-btn" data-action="sort" data-sort="points" aria-pressed="${pointsUi.sort === 'points'}">${icon('star')} 按星星</button>
            </div>
          </div>
        </div>
        <div class="archive-meta">
          <span id="studentCount" aria-live="polite">${studentCountText()}</span>
          <span class="archive-hint">${icon('pointer')} 点开卡片，查看 TA 的积分页与成长记录</span>
        </div>
        <div class="student-grid" id="studentGrid">${studentGridHtml()}</div>
      </section>

      <div class="page-end-nav">
        <a class="btn btn-secondary btn--small" href="#/farm">${icon('megaphone')} 回农场抽人</a>
        <a class="btn btn-secondary btn--small" href="#/shop">${icon('shirt')} 逛换肤小铺</a>
      </div>
    </div>`;
  }

  // ---------- 3.3 换肤小铺（菜单） ----------

  function resolveShopStudent(routeId) {
    return (routeId && getStudent(routeId)) || getStudent(state.lastStudentId) || state.students[0];
  }

  function shopViewHtml(routeId) {
    const s = resolveShopStudent(routeId);
    const options = state.students.map((st) => `<option value="${st.id}"${st.id === s.id ? ' selected' : ''}>${pad2(st.no)} 号 · ${esc(st.name)}（${fmtNum(st.points)} 星）</option>`).join('');
    return `<div class="view view--shop">
      <section class="shop-picker" aria-label="选择要查看的小农夫">
        <div class="picker-profile">
          <span class="picker-avatar picker-avatar--initial tone-${s.theme}" aria-hidden="true"><span class="picker-initial">${esc(initialOf(s.name))}</span></span>
          <div class="picker-text">
            <span class="picker-kicker">SHOPPING FOR · 正在为 TA 挑皮肤</span>
            <h2 class="picker-name">${esc(s.name)}</h2>
          </div>
        </div>
        <div class="picker-points">
          <span class="picker-points-label">现有星星</span>
          <span class="picker-points-value">${icon('star')} <strong>${fmtNum(s.points)}</strong></span>
          <span class="picker-next">换肤功能开放后，这里会显示可解锁的皮肤</span>
        </div>
        <div class="picker-controls">
          <label class="select-field" for="shopStudentSelect">
            <span class="select-label">切换同学</span>
            <span class="select-wrap">
              <select id="shopStudentSelect" aria-label="切换要查看的小农夫">${options}</select>
              ${icon('chevron-down')}
            </span>
          </label>
          <a class="picker-link" href="#/student/${s.id}">查看 TA 的积分档案 ${icon('arrow-right')}</a>
        </div>
      </section>

      <section class="skin-section skin-section--empty" aria-labelledby="shopMenuTitle">
        <div class="section-head section-head--skins">
          <div class="section-head-copy">
            <span class="eyebrow eyebrow--plain">TODAY'S MENU · 今日菜单</span>
            <h2 id="shopMenuTitle">${esc(s.name)}的换肤菜单</h2>
            <p>菜单先留空。皮肤上架后会一款款挂到这里，到时再来挑。</p>
          </div>
          <div class="menu-badge">
            <span class="menu-badge-icon">${icon('shirt')}</span>
            <div><strong>0<small> 款</small></strong><span>已上架皮肤</span></div>
          </div>
        </div>
        <div class="empty-shelf">
          <span class="empty-shelf-icon">${icon('shirt')}</span>
          <strong>货架空空如也</strong>
          <p>换肤功能还在路上，先留个位置给未来的新皮肤吧。</p>
          <a class="btn btn-secondary btn--small" href="#/student/${s.id}">${icon('book')} 先看 TA 的积分档案</a>
        </div>
      </section>

      <div class="page-end-nav">
        <a class="btn btn-secondary btn--small" href="#/points">${icon('arrow-left')} 回积分档案</a>
        <a class="btn btn-secondary btn--small" href="#/student/${s.id}">${icon('book')} 看 ${esc(s.name)} 的成长记录</a>
      </div>
    </div>`;
  }

  // ---------- 3.4 个人积分页 ----------

  function historyRowHtml(event, student) {
    let title = '老师奖励';
    let iconName = 'star';
    let cls = 'award';
    let note = event.note || '老师奖励';
    if (event.type === 'roll') {
      title = '农场抽人';
      iconName = 'megaphone';
      cls = 'roll';
      note = event.note || '被幸运抽中，等待回答';
      if (note === title) note = '被幸运抽中，等待回答';
    } else if (event.type === 'correct') {
      title = '回答正确';
      iconName = 'check';
      cls = 'correct';
      note = event.note || '星星 +1';
      if (note === title) note = '星星 +1';
    } else if (event.type === 'wrong') {
      title = '回答错误';
      iconName = 'close';
      cls = 'wrong';
      note = event.note || '这次不扣分';
      if (note === title) note = '这次不扣分';
    } else if (event.type === 'task') {
      title = '农场小任务';
      iconName = 'seedling';
      cls = 'task';
      note = event.note || '完成农场小任务';
      if (note === title) note = '完成农场小任务';
    } else if (event.type === 'award') {
      title = '老师奖励';
      iconName = 'star';
      cls = 'award';
      note = event.note || '老师奖励入账';
      if (note === title) note = '老师奖励入账';
    }
    const deltaText = event.type === 'roll'
      ? '待判定'
      : event.type === 'wrong'
        ? '未加分'
        : event.delta > 0
          ? '+' + event.delta
          : '未加分';
    const deltaAria = event.type === 'roll'
      ? '等待老师判定'
      : event.type === 'wrong'
        ? '没有加星，也不扣分'
        : event.delta > 0
          ? '加 ' + event.delta + ' 颗星'
          : '没有加星';
    const deltaCls = event.delta > 0 ? ' history-delta--plus' : ' history-delta--zero';
    const aria = title + '，' + note + '，' + deltaAria + '，' + formatWhen(event.ts);
    return `<li class="history-row history-row--${cls}" aria-label="${esc(aria)}">
      <span class="history-icon">${icon(iconName)}</span>
      <div class="history-main">
        <div class="history-title-line">
          <strong class="history-title">${title}</strong>
          <span class="history-note">${esc(note)}</span>
        </div>
        <span class="history-time">${formatWhen(event.ts)}</span>
      </div>
      <span class="history-delta${deltaCls}">${deltaText}</span>
    </li>`;
  }

  function studentViewHtml(id) {
    const s = getStudent(id);
    if (!s) {
      return `<div class="view view--notfound">${notFoundHtml(
        '这位小农夫好像躲进谷仓里了…',
        '没有找到编号为「' + (id || '?') + '」的小农夫，回积分档案重新找找吧。',
        '#/points',
        '回积分档案'
      )}</div>`;
    }
    const index = state.students.findIndex((x) => x.id === s.id);
    const prev = state.students[(index - 1 + state.students.length) % state.students.length];
    const nextStudent = state.students[(index + 1) % state.students.length];
    const rollCalls = rollCallCount(s);
    const history = s.history.slice().sort((a, b) => b.ts - a.ts);
    const shown = history.slice(0, HISTORY_LIMIT);
    const line = s.points > 0
      ? '“每一颗星星都算数！” 我的星星口袋里，已经攒了 ' + fmtNum(s.points) + ' 颗星星啦！'
      : '“每一颗星星都算数！” 我的星星口袋还是空的，快抽中我、让我回答正确吧！';
    const scoreNote = s.points === 0
      ? (history.length ? '还没有星星入账，回答正确就能开张' : '还没有星星入账，被抽中后回答正确就能开张')
      : '一共 ' + fmtNum(s.points) + ' 颗星，累计 ' + history.length + ' 条成长记录';

    return `<div class="view view--student">
      <div class="subnav">
        <a class="back-link" href="#/points">${icon('arrow-left')} 返回积分档案</a>
        <div class="student-switcher" aria-label="切换同学">
          <a class="mini-nav" href="#/student/${prev.id}" aria-label="上一位：${esc(prev.name)}">${icon('arrow-left')} <span>${esc(prev.name)}</span></a>
          <span class="switcher-count">${pad2(s.no)} / ${state.students.length}</span>
          <a class="mini-nav" href="#/student/${nextStudent.id}" aria-label="下一位：${esc(nextStudent.name)}"><span>${esc(nextStudent.name)}</span> ${icon('arrow-right')}</a>
        </div>
      </div>

      <section class="profile-card tone-${s.theme}" aria-labelledby="profileName">
        <div class="profile-copy">
          <span class="eyebrow eyebrow--plain">GROWTH PROFILE · 小农夫档案</span>
          <div class="profile-name-row">
            <h1 class="profile-name" id="profileName">${esc(s.name)}</h1>
            <span class="profile-rollno">No.${pad2(s.no)}</span>
          </div>
          <p class="profile-role">来自 ${esc(state.className)} 的小农夫</p>
          <p class="profile-line">${esc(line)}</p>

          <div class="score-card">
            <div class="score-main">
              <span class="score-label">当前积分</span>
              <div class="score-number">
                <strong>${fmtNum(s.points)}</strong>
                <span class="score-unit">${icon('star')} 颗星星</span>
              </div>
            </div>
            <div class="score-note">${scoreNote}</div>
          </div>

          <div class="profile-actions">
            <button type="button" class="btn btn-primary" data-action="go-farm-student" data-student-id="${s.id}">${icon('megaphone')} 回农场抽人</button>
            <a class="btn btn-secondary" href="#/points">${icon('book')} 回积分档案</a>
          </div>
        </div>

        <div class="profile-side">
          <div class="profile-stage" aria-hidden="true">
            <span class="profile-stage-sun"></span>
            <span class="profile-stage-cloud profile-stage-cloud--a"></span>
            <span class="profile-stage-cloud profile-stage-cloud--b"></span>
            <span class="profile-stage-hill"></span>
            <span class="profile-stage-grass"></span>
            <span class="profile-no">NO.${pad2(s.no)}</span>
            <span class="profile-voice">“每一颗星星，都算数。”</span>
            <div class="profile-avatar">
              <span class="profile-avatar-ring" aria-hidden="true"></span>
              <span class="profile-avatar-initial">${esc(initialOf(s.name))}</span>
              <span class="profile-avatar-star">${icon('star')}</span>
              <span class="profile-avatar-tag">小农夫</span>
            </div>
          </div>
          <div class="profile-stand" aria-label="小农夫数据">
            <div class="standing-item"><span class="standing-label">今日抽中</span><strong>${calledTodaySet().has(s.id) ? '已抽中' : '未抽中'}</strong></div>
            <div class="standing-item"><span class="standing-label">被抽中</span><strong>${rollCalls}<small> 次</small></strong></div>
            <div class="standing-item"><span class="standing-label">成长记录</span><strong>${history.length}<small> 条</small></strong></div>
          </div>
        </div>
      </section>

      <section class="growth-section" aria-labelledby="growthTitle">
        <div class="section-head section-head--growth">
          <div class="section-head-copy">
            <span class="eyebrow eyebrow--plain">GROWTH NOTES · 成长记录</span>
            <h2 id="growthTitle">${esc(s.name)}的星星账本</h2>
            <p>每一次答到、每一份认真，都记在这里。最近的记录排在最上面。</p>
          </div>
          <div class="record-count">
            <span class="record-count-icon">${icon('book')}</span>
            <div><strong>${history.length}</strong><span>条记录</span></div>
          </div>
        </div>
        ${shown.length ? '<ol class="history-list">' + shown.map((event) => historyRowHtml(event, s)).join('') + '</ol>' : `<div class="history-empty">
          <span class="history-empty-icon">${icon('seedling')}</span>
          <div><strong>${esc(s.name)} 的星星账本还是空白的</strong><p>去农场点一只小动物，让 TA 被幸运抽中；回答正确，第一颗星星就会落进小口袋啦。</p></div>
          <button type="button" class="btn btn-primary btn--small" data-action="go-farm-student" data-student-id="${s.id}">${icon('megaphone')} 去农场点动物</button>
        </div>`}
        ${history.length > shown.length ? `<p class="history-more">${icon('sparkle')} 这里只展示最近 ${HISTORY_LIMIT} 条记录，更早的星星已经收进小账本里啦。</p>` : ''}
      </section>

      <div class="page-end-nav">
        <a class="btn btn-secondary btn--small" href="#/points">${icon('arrow-left')} 返回积分档案</a>
        <a class="btn btn-secondary btn--small" href="#/farm">${icon('megaphone')} 去农场点动物</a>
      </div>
    </div>`;
  }

  function notFoundHtml(title, text, href, cta) {
    return `<div class="not-found">
      <span class="not-found-icon">${icon('seedling')}</span>
      <span class="eyebrow eyebrow--plain">OOPS · 走错田埂啦</span>
      <h1>${esc(title)}</h1>
      <p>${esc(text)}</p>
      <a class="btn btn-primary" href="${esc(href)}">${icon('arrow-left')} ${esc(cta)}</a>
    </div>`;
  }

  function renderApp(options = {}) {
    const keepY = options.keepScroll ? window.scrollY : 0;
    cancelRolling();
    const route = parseRoute(location.hash);
    activeRoute = route;
    updateNav(route);
    let html = '';
    if (route.name === 'points') html = pointsViewHtml();
    else if (route.name === 'student') html = studentViewHtml(route.id);
    else if (route.name === 'shop') html = shopViewHtml(route.id);
    else html = farmViewHtml();
    appEl.innerHTML = `<div class="wrap">${html}</div>`;
    document.title = routeTitle(route);
    window.scrollTo(0, keepY);
    afterRender(route);
  }

  function afterRender(route) {
    if (route.name === 'student' && getStudent(route.id)) {
      state.lastStudentId = String(route.id);
      saveState();
    }
    if (route.name === 'shop') {
      const chosen = resolveShopStudent(route.id);
      if (chosen && state.lastStudentId !== chosen.id) {
        state.lastStudentId = chosen.id;
        saveState();
      }
      const select = document.getElementById('shopStudentSelect');
      if (select && chosen) select.value = chosen.id;
    }
    if (route.name === 'farm' && pendingFarmFocus) {
      pendingFarmFocus = false;
      window.setTimeout(() => scrollToPasture(), 70);
    }
  }

  // ============================================================
  // 4. 点名弹窗 / 加分 / 撤销 / 随机点名
  // ============================================================

  function syncFarmStats() {
    if (!document.getElementById('animalField')) return;
    const calledCount = calledTodaySet().size;
    $$('[data-stat="today-called"]').forEach((el) => { el.textContent = String(calledCount); });
    $$('[data-stat="total-points"]').forEach((el) => { el.textContent = fmtNum(totalPoints()); });
    $$('[data-called-tail]').forEach((el) => {
      el.textContent = calledCount >= STUDENT_COUNT ? '全班都被抽到过啦，太棒了！' : '还有 ' + (STUDENT_COUNT - calledCount) + ' 位在等你哦。';
    });
  }

  function focusAnimalToken(animalKey, options = {}) {
    const safeKey = String(animalKey == null ? '' : animalKey).replace(/["\\]/g, '');
    if (!safeKey) return;
    const token = document.querySelector('.animal-token[data-animal-key="' + safeKey + '"]');
    if (!token) return;
    if (options.scroll !== false) {
      token.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    }
    if (options.pulse !== false) {
      token.classList.remove('is-pulse');
      void token.offsetWidth;
      token.classList.add('is-pulse');
      window.setTimeout(() => token.classList.remove('is-pulse'), 1500);
    }
    if (options.focus !== false) {
      try { token.focus({ preventScroll: true }); } catch (err) { token.focus(); }
    }
  }

  function cancelRolling() {
    if (!rolling) return;
    clearTimeout(rolling.timer);
    rolling.cards.forEach((card) => card.classList.remove('is-drawing'));
    if (rolling.btn && rolling.btn.isConnected) {
      rolling.btn.disabled = false;
      rolling.btn.classList.remove('is-rolling');
      rolling.btn.innerHTML = rolling.originalHtml;
    }
    rolling = null;
  }

  /** 从今天还没被抽中的同学里随机抽一位；全班都抽过就从全班随机 */
  function pickNextStudent() {
    const calledSet = calledTodaySet();
    const candidates = state.students.filter((s) => !calledSet.has(s.id));
    const pool = candidates.length ? candidates : state.students;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function sampleFarmAnimalKey() {
    const cast = ensureFarmCast().animals;
    return cast[Math.floor(Math.random() * cast.length)] || ANIMAL_KEYS[0] || Object.keys(ANIMALS)[0] || '';
  }

  function startRandomCall(btn) {
    if (rolling || rollModal || settingsModal) return;
    if (Date.now() - lastJudgeAt < 380) return;
    forgetLastJudgedRoll();
    const cards = $$('.animal-token');
    if (!cards.length) return;
    const chosen = pickNextStudent();
    if (!chosen) return;
    const chosenIndex = Math.floor(Math.random() * cards.length);
    const chosenCard = cards[chosenIndex];
    const chosenAnimalKey = chosenCard ? chosenCard.dataset.animalKey : '';

    if (reducedMotion) {
      openRollCall({ studentId: chosen.id, trigger: btn, source: 'random', animalKey: chosenAnimalKey });
      return;
    }

    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('is-rolling');
    btn.innerHTML = icon('dice') + ' <span>正在挑人…</span>';
    cards.forEach((card) => card.classList.remove('is-drawing'));
    rolling = {
      step: 0,
      total: 13,
      timer: 0,
      btn,
      originalHtml,
      cards,
      lastIndex: -1,
      chosenIndex,
      chosenAnimalKey,
      idx: Math.floor(Math.random() * cards.length)
    };

    const tick = () => {
      if (!rolling) return;
      const current = rolling;
      if (current.lastIndex >= 0) {
        const prevCard = current.cards[current.lastIndex];
        if (prevCard) prevCard.classList.remove('is-drawing');
      }
      let nextIndex;
      if (current.step >= current.total - 1) {
        nextIndex = current.chosenIndex;
      } else {
        const jump = 1 + (current.step % 3 === 0 ? 1 : 0);
        nextIndex = (current.idx + jump) % current.cards.length;
      }
      current.idx = nextIndex;
      current.lastIndex = nextIndex;
      const card = current.cards[nextIndex];
      if (card) card.classList.add('is-drawing');
      sound.play('tick');
      current.step += 1;

      if (current.step >= current.total) {
        current.timer = window.setTimeout(() => {
          if (rolling !== current) return;
          rolling = null;
          if (current.btn && current.btn.isConnected) {
            current.btn.disabled = false;
            current.btn.classList.remove('is-rolling');
            current.btn.innerHTML = current.originalHtml;
          }
          current.cards.forEach((c) => c.classList.remove('is-drawing'));
          const chosenCardNow = current.cards[current.chosenIndex] || null;
          if (!rollModal && !settingsModal) {
            openRollCall({
              studentId: chosen.id,
              trigger: chosenCardNow || current.btn || null,
              source: 'random',
              animalKey: current.chosenAnimalKey
            });
          }
        }, 260);
        return;
      }
      current.timer = window.setTimeout(tick, 60 + current.step * 5);
    };
    tick();
  }

  /** 动物对应的物种名（动物只是农场里的幸运按钮，和名单没有固定对应） */
  function animalTypeOf(animalKey) {
    return animalMetaOf(animalKey).type;
  }

  function rollModalHtml(student, animalKey, phase) {
    const shownAnimal = animalKey || sampleFarmAnimalKey();
    const nameLength = Array.from(String(student.name || '')).length;
    const nameClass = nameLength > 4 ? 'roll-name roll-name--long' : 'roll-name';
    const stage = phase === 'correct' ? 'correct' : phase === 'wrong' ? 'wrong' : 'pending';
    const isPending = stage === 'pending';
    const isCorrect = stage === 'correct';
    const isWrong = stage === 'wrong';
    const calledCount = calledTodaySet().size;
    const species = animalTypeOf(shownAnimal);
    const stageSuccess = isPending ? icon('sparkle') + ' 幸运抽中！' : isCorrect ? icon('check') + ' 回答正确！' : icon('close') + ' 回答错误';
    const stageBubble = isPending ? '到——！' : isCorrect ? '太棒啦！' : '下次再来～';
    const rollLine = isPending ? '“到！请回答老师的问题～”' : isCorrect ? '“答对啦！这颗星是你应得的。”' : '“没关系，下次继续加油！”';
    const statusText = isPending ? '等待老师判定' : isCorrect ? '已选：回答正确' : '已选：回答错误';
    const resultTitle = isPending ? '等老师来判定' : isCorrect ? '回答正确，星星 +1！' : '回答错误，不扣分';
    const resultText = isPending
      ? '答对点「回答正确」+1 颗星，答错点「回答错误」不扣分。选完按钮，卡片会自动收起。'
      : isCorrect
        ? '+1 颗星星已经装进 ' + esc(student.name) + ' 的小口袋啦。点错了可以在底部提示里点「撤销」。'
        : '这次回答不扣分，也没有加星，' + esc(student.name) + ' 下次继续加油。点错了可以在底部提示里点「撤销」。';
    return `<div class="modal-overlay" data-modal-overlay>
      <div class="roll-modal tone-${student.theme} modal" role="dialog" aria-modal="true" aria-labelledby="rollName" tabindex="-1" data-roll-phase="${stage}">
        <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭点名卡">${icon('close')}</button>
        <div class="roll-grid">
          <div class="roll-stage">
            <div class="stage-top">
              <span class="stage-success">${stageSuccess}</span>
              <span class="stage-bubble">${stageBubble}</span>
            </div>
            <div class="stage-arch">
              <span class="stage-arch-dots" aria-hidden="true"></span>
              <span class="stage-arch-sun" aria-hidden="true"></span>
              <span class="stage-arch-cloud stage-arch-cloud--a" aria-hidden="true"></span>
              <span class="stage-arch-cloud stage-arch-cloud--b" aria-hidden="true"></span>
              <div class="stage-animal">${animalSvg(shownAnimal)}</div>
              <span class="stage-arch-grass" aria-hidden="true"></span>
            </div>
            <div class="stage-bottom">
              <span class="stage-caption">SUNNY VALLEY FARM · ${esc(species)} · 幸运按钮</span>
              <span class="stage-today">${icon('check')} 今日已被抽中 ${calledCount} / ${STUDENT_COUNT}</span>
            </div>
          </div>
          <div class="roll-info">
            <div class="roll-head">
              <span class="mini-kicker">LUCKY ROLL CALL · 幸运点名卡</span>
              <span class="roll-chip">${esc(species)} · 幸运按钮</span>
            </div>
            <h2 class="${nameClass}" id="rollName">${esc(student.name)}</h2>
            <p class="roll-line">${rollLine}</p>
            <div class="roll-points-card">
              <div class="rp-main">
                <span class="rp-label">当前星星</span>
                <div class="rp-number"><strong data-roll-points>${fmtNum(student.points)}</strong><span>颗</span></div>
              </div>
              <div class="rp-next">
                <div class="rp-next-row"><span>今天已被抽中 ${calledCount} / ${STUDENT_COUNT}</span><span>回答正确 +1 颗星</span></div>
                <div class="progress-track progress-track--roll"><span data-roll-bar style="width:${Math.round(calledCount / STUDENT_COUNT * 100)}%"></span></div>
              </div>
            </div>
            <div class="roll-judge">
              <div class="judge-head">
                <span class="mini-kicker">${icon('megaphone')} 老师判定</span>
                <span class="judge-selected-tag${isPending ? ' is-pending' : isCorrect ? ' is-correct' : ' is-wrong'}">${statusText}</span>
              </div>
              <div class="judge-buttons" role="group" aria-label="选择回答结果">
                <button type="button" class="judge-btn judge-btn--correct${isCorrect ? ' is-selected' : ''}" data-action="judge-correct" aria-pressed="${isCorrect}">
                  <span class="judge-icon">${icon('check')}</span>
                  <span class="judge-copy"><strong>回答正确</strong><small>+1 颗星星</small></span>
                  ${isCorrect ? '<span class="judge-mark">已选</span>' : ''}
                </button>
                <button type="button" class="judge-btn judge-btn--wrong${isWrong ? ' is-selected' : ''}" data-action="judge-wrong" aria-pressed="${isWrong}">
                  <span class="judge-icon">${icon('close')}</span>
                  <span class="judge-copy"><strong>回答错误</strong><small>不扣分</small></span>
                  ${isWrong ? '<span class="judge-mark">已选</span>' : ''}
                </button>
              </div>
              <div class="judge-result ${isPending ? 'is-pending' : isCorrect ? 'is-correct' : 'is-wrong'}" role="status" aria-live="polite">
                <span class="judge-result-icon">${isPending ? icon('clock') : isCorrect ? icon('star') : icon('seedling')}</span>
                <div class="judge-result-copy">
                  <strong>${resultTitle}</strong>
                  <span>${resultText}</span>
                </div>
              </div>
            </div>
            <div class="roll-actions">
              <button type="button" class="btn btn-primary btn--small" data-action="roll-next" data-roll-advance>${icon('dice')} 再抽一位</button>
              <button type="button" class="btn btn-secondary btn--small" data-action="close-modal">${icon('pointer')} 继续点名</button>
              <a class="btn btn-secondary btn--small" href="#/student/${student.id}">${icon('book')} TA 的积分页</a>
            </div>
            <div class="roll-foot">
              <span class="roll-arrival-note">${isPending ? icon('clock') + ' 还没有判定，等待老师选择' : isCorrect ? icon('check') + ' 回答正确，星星 +1 已到账' : icon('close') + ' 回答错误，不扣分'}</span>
              <button type="button" class="link-btn" data-action="undo-roll">${icon('undo')} 点错了？撤销这次点名</button>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  function renderRollModal(options = {}) {
    if (!rollModal) return;
    const student = getStudent(rollModal.studentId);
    if (!student) return;
    modalRoot.innerHTML = rollModalHtml(student, rollModal.animalKey, rollModal.phase);
    document.body.classList.add('modal-open');
    const modal = modalRoot.querySelector('.roll-modal');
    if (!modal) return;
    window.setTimeout(() => {
      if (!modal.isConnected) return;
      let target = modal;
      if (options.focus && options.focus !== '.roll-modal') {
        const focusEl = modal.querySelector(options.focus);
        if (focusEl) target = focusEl;
      }
      try { target.focus({ preventScroll: true }); } catch (err) { try { target.focus(); } catch (e) { /* ignore */ } }
      if (options.bump) {
        const pointsEl = modal.querySelector('[data-roll-points]');
        if (pointsEl) {
          pointsEl.classList.add('is-bumped');
          window.setTimeout(() => pointsEl.classList.remove('is-bumped'), 700);
        }
        const rpMain = modal.querySelector('.rp-main');
        if (rpMain) {
          const floatEl = document.createElement('span');
          floatEl.className = 'float-point';
          floatEl.textContent = '+' + options.bump;
          floatEl.setAttribute('aria-hidden', 'true');
          rpMain.appendChild(floatEl);
          window.setTimeout(() => floatEl.remove(), 900);
        }
      }
    }, 30);
  }

  function openRollCall(options = {}) {
    if (rollModal || settingsModal) return;
    if (Date.now() - lastJudgeAt < 380) return;
    forgetLastJudgedRoll();
    const chosen = options.studentId ? getStudent(options.studentId) : pickNextStudent();
    if (!chosen) return;
    const animalKey = options.animalKey || sampleFarmAnimalKey();
    cancelRolling();
    confetti.stop();
    const trigger = options.trigger || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const event = makeEvent('roll', 0, '被幸运抽中，等待回答');
    chosen.history.unshift(event);
    saveState();
    rollModal = {
      studentId: chosen.id,
      eventIds: [event.id],
      trigger,
      source: options.source || 'click',
      animalKey,
      phase: 'pending'
    };
    if (document.getElementById('animalField')) syncFarmStats();
    renderRollModal({ focus: '.roll-modal' });
    sound.play('call');
    if (!reducedMotion) confetti.fire({ count: 42 });
  }

  function judgeRoll(verdict) {
    if (!rollModal || rollModal.phase !== 'pending') return;
    const target = verdict === 'correct' ? 'correct' : verdict === 'wrong' ? 'wrong' : null;
    if (!target) return;
    const student = getStudent(rollModal.studentId);
    if (!student) return;
    const event = target === 'correct'
      ? makeEvent('correct', 1, '星星 +1')
      : makeEvent('wrong', 0, '这次不扣分');
    if (target === 'correct') student.points += 1;
    student.history.unshift(event);
    rollModal.eventIds.push(event.id);
    const judged = {
      studentId: student.id,
      eventIds: rollModal.eventIds.slice(),
      animalKey: rollModal.animalKey,
      verdict: target
    };
    saveState();
    lastJudgedRoll = judged;
    lastJudgeAt = Date.now();
    closeModal();
    if (document.getElementById('animalField')) syncFarmStats();
    else renderApp({ keepScroll: true });
    if (target === 'correct') {
      sound.play('bonus');
      if (!reducedMotion) confetti.fire({ count: 72 });
      showToast(student.name + ' 回答正确，+1 颗星！', {
        icon: 'star',
        replace: true,
        duration: 5600,
        action: { label: '撤销', action: 'undo-last-roll', icon: 'undo' }
      });
    } else {
      confetti.stop();
      sound.play('click');
      showToast(student.name + ' 回答错误，不扣分～', {
        icon: 'seedling',
        replace: true,
        duration: 5600,
        action: { label: '撤销', action: 'undo-last-roll', icon: 'undo' }
      });
    }
  }

  function undoRoll() {
    if (!rollModal) return;
    const student = getStudent(rollModal.studentId);
    if (!student) return;
    const ids = rollModal.eventIds.slice();
    const animalKey = rollModal.animalKey;
    let removed = 0;
    ids.forEach((id) => {
      const index = student.history.findIndex((event) => event.id === id);
      if (index >= 0) {
        const event = student.history[index];
        student.history.splice(index, 1);
        student.points = Math.max(0, student.points - event.delta);
        removed += event.delta;
      }
    });
    saveState();
    closeModal({ silent: true });
    confetti.stop();
    if (document.getElementById('animalField')) {
      syncFarmStats();
    } else {
      renderApp({ keepScroll: true });
    }
    sound.play('undo');
    if (removed > 0) {
      showToast('已撤销这次点名，' + student.name + ' 的 ' + removed + ' 颗星星原路退回。', { icon: 'undo', replace: true });
    } else {
      showToast('已撤销这次点名，' + student.name + ' 这次没有加星，不用退分。', { icon: 'undo', replace: true });
    }
    focusAnimalToken(animalKey, { scroll: false });
  }

  /** 撤销刚判定并自动收起的那一轮点名（底部结果提示里的“撤销”） */
  function undoLastRoll() {
    if (!lastJudgedRoll) return;
    const judged = lastJudgedRoll;
    forgetLastJudgedRoll();
    const student = getStudent(judged.studentId);
    if (!student) return;
    let removed = 0;
    judged.eventIds.forEach((id) => {
      const index = student.history.findIndex((event) => event.id === id);
      if (index >= 0) {
        const event = student.history[index];
        student.history.splice(index, 1);
        student.points = Math.max(0, student.points - event.delta);
        removed += event.delta;
      }
    });
    saveState();
    confetti.stop();
    if (document.getElementById('animalField')) {
      syncFarmStats();
    } else {
      renderApp({ keepScroll: true });
    }
    sound.play('undo');
    if (removed > 0) {
      showToast('已撤销这次点名，' + student.name + ' 的 ' + removed + ' 颗星星原路退回。', { icon: 'undo', replace: true });
    } else {
      showToast('已撤销这次点名，' + student.name + ' 已经恢复原样。', { icon: 'undo', replace: true });
    }
    focusAnimalToken(judged.animalKey, { scroll: false });
  }

  function scrollToPasture() {
    const pasture = document.getElementById('pasture');
    if (!pasture) return;
    pasture.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    const firstToken = pasture.querySelector('.animal-token');
    if (firstToken) {
      window.setTimeout(() => {
        if (!firstToken.isConnected) return;
        try { firstToken.focus({ preventScroll: true }); } catch (err) { firstToken.focus(); }
      }, reducedMotion ? 0 : 480);
    }
  }

  // ============================================================
  // 5. 老师设置（名单 / 清空）
  // ============================================================

  function parseRoster(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*\d+\s*[.、．:：)）]\s*/, '').trim())
      .filter(Boolean);
  }

  function updateRosterCounter() {
    const input = document.getElementById('rosterInput');
    const count = document.getElementById('rosterCount');
    if (!input || !count) return;
    const names = parseRoster(input.value);
    count.textContent = '已输入 ' + names.length + ' / ' + STUDENT_COUNT + ' 个名字';
    count.classList.toggle('is-bad', names.length !== STUDENT_COUNT);
    count.classList.toggle('is-good', names.length === STUDENT_COUNT);
  }

  function scrollSettingsTo(element) {
    const modal = modalRoot.querySelector('.settings-modal');
    if (!modal || !element) return;
    const top = element.getBoundingClientRect().top - modal.getBoundingClientRect().top + modal.scrollTop - 18;
    modal.scrollTop = Math.max(0, top);
  }

  function setSettingsConfirm(open) {
    if (!settingsModal) return;
    settingsModal.confirm = open ? 'clear' : null;
    const box = document.getElementById('confirmBox');
    if (!box) return;
    if (!open) {
      box.innerHTML = '';
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.innerHTML = `<div class="confirm-panel" role="alertdialog" aria-labelledby="confirmTitle" aria-describedby="confirmDesc">
      <div class="confirm-copy">
        <span class="confirm-icon">${icon('lock')}</span>
        <div>
          <strong id="confirmTitle">确定清空全部积分吗？</strong>
          <p id="confirmDesc">36 位小农夫的所有积分和成长记录都会归零，而且无法撤销。名字和班级会保留。</p>
        </div>
      </div>
      <div class="confirm-actions">
        <button type="button" class="btn btn-secondary btn--small" data-action="cancel-confirm">先不，再想想</button>
        <button type="button" class="btn btn-danger btn--small" data-action="confirm-clear">确定清空</button>
      </div>
    </div>`;
    scrollSettingsTo(box);
    const cancelBtn = box.querySelector('[data-action="cancel-confirm"]');
    if (cancelBtn) {
      window.setTimeout(() => {
        if (cancelBtn.isConnected) {
          try { cancelBtn.focus({ preventScroll: true }); } catch (err) { cancelBtn.focus(); }
        }
      }, 20);
    }
  }

  function saveRoster() {
    if (!settingsModal) return;
    const classInput = document.getElementById('classNameInput');
    const rosterInput = document.getElementById('rosterInput');
    const errorEl = document.getElementById('rosterError');
    const className = (classInput ? classInput.value : '').trim();
    const names = parseRoster(rosterInput ? rosterInput.value : '');
    let error = '';
    if (names.length !== STUDENT_COUNT) {
      error = '名字数量是 ' + names.length + ' 个，需要正好 ' + STUDENT_COUNT + ' 个（一位同学一行，按名单顺序）。';
    } else if (names.some((name) => name.length > 12)) {
      error = '有名字超过了 12 个字，请检查一下是不是多填了内容。';
    } else if (className.length > 16) {
      error = '班级名称最多 16 个字。';
    }
    if (!error) {
      const seen = new Set();
      for (let i = 0; i < names.length; i++) {
        if (seen.has(names[i])) {
          error = '名单里有重复的名字「' + names[i] + '」，请检查一下。';
          break;
        }
        seen.add(names[i]);
      }
    }
    if (error) {
      if (errorEl) {
        errorEl.textContent = error;
        errorEl.hidden = false;
        scrollSettingsTo(errorEl);
      }
      sound.play('error');
      return;
    }
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
    forgetLastJudgedRoll();
    const trigger = settingsModal.trigger;
    state.className = className || DATA.defaultClassName;
    state.students.forEach((student, i) => { student.name = names[i]; });
    saveState();
    closeModal({ silent: true });
    renderApp({ keepScroll: true });
    if (trigger && trigger.isConnected) {
      try { trigger.focus({ preventScroll: true }); } catch (err) { trigger.focus(); }
    }
    showToast('名单已保存，' + STUDENT_COUNT + ' 位小农夫就位！已有积分按位置保留。', { tone: 'unlock', icon: 'check' });
  }

  function applyClearPoints() {
    if (!settingsModal) return;
    forgetLastJudgedRoll();
    const trigger = settingsModal.trigger;
    state.students.forEach((student) => {
      student.points = 0;
      student.history = [];
    });
    saveState();
    closeModal({ silent: true });
    renderApp({ keepScroll: true });
    if (trigger && trigger.isConnected) {
      try { trigger.focus({ preventScroll: true }); } catch (err) { trigger.focus(); }
    }
    showToast('积分与成长记录已清空，全班从 0 颗星重新出发！', { tone: 'unlock', icon: 'seedling' });
  }

  function openSettingsModal(options = {}) {
    if (rollModal) closeModal({ silent: true });
    if (settingsModal) return;
    forgetLastJudgedRoll();
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    settingsModal = { trigger, confirm: null };
    const rosterText = state.students.map((student) => student.name).join('\n');
    modalRoot.innerHTML = `<div class="modal-overlay" data-modal-overlay>
      <div class="settings-modal modal" role="dialog" aria-modal="true" aria-labelledby="settingsTitle" tabindex="-1">
        <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭老师设置">${icon('close')}</button>
        <div class="settings-head">
          <span class="eyebrow eyebrow--plain">TEACHER'S DESK · 老师的小抽屉</span>
          <h2 id="settingsTitle">老师设置</h2>
          <p>名单、积分和班级设置都收在这里。修改后会自动保存在这台设备的浏览器里，刷新也不会丢。</p>
        </div>
        <div class="settings-body">
          <section class="settings-block" aria-labelledby="rosterBlockTitle">
            <div class="settings-block-head"><h3 id="rosterBlockTitle"><span class="settings-step">1</span> 名单与班级</h3><span class="settings-saved">${icon('check')} 自动保存</span></div>
            <div class="field-row">
              <label class="field field--classname" for="classNameInput"><span class="field-label">班级名称</span><input id="classNameInput" type="text" value="${esc(state.className)}" maxlength="16" placeholder="例如：高二三班" autocomplete="off"></label>
              <div class="field-hint">会显示在点名牧场和积分页上，最多 16 个字。</div>
            </div>
            <label class="field" for="rosterInput">
              <span class="field-label">小农夫名单 <small>按名单顺序，一位同学一行，正好 36 位</small></span>
              <textarea id="rosterInput" rows="10" spellcheck="false" autocomplete="off" placeholder="一行一个名字，例如：&#10;杜伊依&#10;顾妙竹&#10;…">${esc(rosterText)}</textarea>
            </label>
            <div class="roster-meta"><span id="rosterCount" class="roster-count">已输入 36 / 36 个名字</span><span class="field-hint">修改名字后，积分会按位置保留给同一位同学；主题颜色也会跟着位置走。</span></div>
            <p id="rosterError" class="roster-error" role="alert" hidden></p>
          </section>

          <section class="settings-block settings-block--data" aria-labelledby="dataBlockTitle">
            <div class="settings-block-head"><h3 id="dataBlockTitle"><span class="settings-step">2</span> 数据管理</h3><span class="settings-saved">${icon('check')} 自动保存</span></div>
            <div class="data-row">
              <div class="data-copy"><strong>清空全部积分</strong><p>把 36 位小农夫的积分和成长记录归零，名单和班级名称会保留。适合正式上课前使用。</p></div>
              <button type="button" class="btn btn-secondary btn--small" data-action="ask-clear">${icon('undo')} 清空积分</button>
            </div>
            <div id="confirmBox" class="confirm-box" hidden></div>
            <p class="settings-footnote">${icon('seedling')} 数据只保存在当前浏览器（localStorage），不会上传到任何地方；换设备或清理浏览器数据后需要重新设置。</p>
          </section>
        </div>
        <div class="settings-foot">
          <span class="settings-foot-note">${icon('sparkle')} 保存名单后立即生效，无需刷新。</span>
          <div class="settings-foot-actions">
            <button type="button" class="btn btn-secondary btn--small" data-action="close-modal">关闭</button>
            <button type="button" class="btn btn-primary btn--small" data-action="save-roster">${icon('check')} 保存名单</button>
          </div>
        </div>
      </div>
    </div>`;
    document.body.classList.add('modal-open');
    updateRosterCounter();
    const modal = modalRoot.querySelector('.settings-modal');
    window.setTimeout(() => {
      if (!modal || !modal.isConnected) return;
      if (options.section === 'data') {
        const block = modal.querySelector('.settings-block--data');
        if (block) scrollSettingsTo(block);
        const askBtn = modal.querySelector('[data-action="ask-clear"]');
        if (askBtn) { try { askBtn.focus({ preventScroll: true }); } catch (err) { askBtn.focus(); } }
      } else {
        try { modal.focus({ preventScroll: true }); } catch (err) { modal.focus(); }
      }
    }, 40);
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    syncSoundButton();
    saveState();
    if (state.soundOn) {
      sound.play('click');
      showToast('音效已开启，点名会有小提示音。', { icon: 'sound', duration: 1800 });
    } else {
      showToast('音效已关闭，农场安静下来啦。', { icon: 'sound-off', duration: 1800 });
    }
  }

  // ============================================================
  // 6. 事件绑定与初始化
  // ============================================================

  function handleAction(action, el) {
    switch (action) {
      case 'skip-main':
        appEl.focus({ preventScroll: true });
        window.scrollTo(0, 0);
        break;
      case 'random-call':
        startRandomCall(el);
        break;
      case 'roll-call':
        openRollCall({ trigger: el, source: 'click', animalKey: el.dataset.animalKey || '' });
        break;
      case 'judge-correct':
        judgeRoll('correct');
        break;
      case 'judge-wrong':
        judgeRoll('wrong');
        break;
      case 'roll-next': {
        const trigger = document.querySelector('.pasture-tools [data-action="random-call"]');
        closeModal({ silent: true });
        window.setTimeout(() => startRandomCall(trigger || el), reducedMotion ? 0 : 30);
        break;
      }
      case 'undo-roll':
        undoRoll();
        break;
      case 'undo-last-roll':
        undoLastRoll();
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'open-settings':
        openSettingsModal({ section: el.dataset.section || null });
        break;
      case 'toggle-sound':
        toggleSound();
        break;
      case 'sort':
        pointsUi.sort = el.dataset.sort === 'points' ? 'points' : 'roster';
        sound.play('click');
        renderStudentGrid();
        break;
      case 'clear-search': {
        pointsUi.query = '';
        const input = document.getElementById('studentSearch');
        if (input) {
          input.value = '';
          input.focus();
        }
        renderStudentGrid();
        break;
      }
      case 'reshuffle-farm': {
        const field = document.getElementById('animalField');
        if (!field || rolling || rollModal || settingsModal) break;
        forgetLastJudgedRoll();
        const cast = refreshFarmCast();
        field.innerHTML = farmTokensHtml();
        sound.play('shuffle');
        showToast('换了一批动物：「' + cast.name + '」上线啦，点谁都能抽人～', { icon: 'sparkle', duration: 1800 });
        break;
      }
      case 'go-farm-student': {
        if (document.getElementById('animalField')) {
          scrollToPasture();
        } else {
          pendingFarmFocus = true;
          location.hash = '#/farm';
        }
        break;
      }
      case 'ask-clear':
        sound.play('click');
        setSettingsConfirm('clear');
        break;
      case 'cancel-confirm': {
        const hadConfirm = settingsModal ? settingsModal.confirm : null;
        setSettingsConfirm(null);
        sound.play('click');
        if (hadConfirm) {
          const askBtn = modalRoot.querySelector('[data-action="ask-clear"]');
          if (askBtn) {
            try { askBtn.focus({ preventScroll: true }); } catch (err) { askBtn.focus(); }
          }
        }
        break;
      }
      case 'confirm-clear':
        applyClearPoints();
        break;
      case 'save-roster':
        saveRoster();
        break;
      default:
        break;
    }
  }

  function onHashChange() {
    forgetLastJudgedRoll();
    cancelRolling();
    if (rollModal || settingsModal) closeModal({ fromNav: true });
    renderApp();
  }

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target.matches('[data-modal-overlay]')) {
        closeModal();
        return;
      }
      const actionEl = target.closest('[data-action]');
      if (actionEl) {
        event.preventDefault();
        handleAction(actionEl.dataset.action, actionEl);
        return;
      }
      const anchor = target.closest('a[href^="#/"]');
      if (anchor) {
        const href = anchor.getAttribute('href');
        if (href === location.hash) {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      }
    });

    document.addEventListener('input', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.id === 'studentSearch') {
        pointsUi.query = target.value;
        renderStudentGrid();
      } else if (target.id === 'rosterInput') {
        updateRosterCounter();
        const errorEl = document.getElementById('rosterError');
        if (errorEl && !errorEl.hidden) {
          errorEl.hidden = true;
          errorEl.textContent = '';
        }
      }
    });

    document.addEventListener('change', (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.id === 'shopStudentSelect') {
        const id = target.value;
        if (getStudent(id)) location.hash = '#/shop/' + encodeURIComponent(id);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (settingsModal && settingsModal.confirm) {
          event.preventDefault();
          setSettingsConfirm(null);
          const askBtn = modalRoot.querySelector('[data-action="ask-clear"]');
          if (askBtn) {
            try { askBtn.focus({ preventScroll: true }); } catch (err) { askBtn.focus(); }
          }
          return;
        }
        if (rollModal || settingsModal) {
          event.preventDefault();
          closeModal();
        } else if (rolling) {
          event.preventDefault();
          cancelRolling();
        }
        return;
      }
      if (event.key === 'Tab') {
        const modal = modalRoot.querySelector('.modal');
        if (!modal) return;
        const focusables = Array.from(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((node) => node.offsetParent !== null);
        if (!focusables.length) {
          event.preventDefault();
          modal.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || active === modal || !modal.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !modal.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener('hashchange', onHashChange);
  }

  function init() {
    state = loadState();
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      history.replaceState(null, '', '#/farm');
    }
    syncSoundButton();
    bindEvents();
    renderApp();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
