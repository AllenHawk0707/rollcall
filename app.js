/* 星斗抓抓机 · 课堂开抓（纯扭蛋机台，无角色立绘、无音效、无页面标题）
 * 纯原生 JS，无外部依赖。文件结构：
 *   1. 基础工具 / 状态 / 本地存储
 *   2. 彩带 / Toast / 弹窗
 *   3. 路由 / 扭蛋机台 / 星光榜 / 玩家卡册 / 皮肤库空壳
 *   4. 手动抓爪 / 物理堆叠 / 开抓 / 判定 / 撤销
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
  const confettiCanvas = document.getElementById('confettiCanvas');

  const DAY = 24 * 60 * 60 * 1000;
  const HISTORY_LIMIT = 24;
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const LEGACY_DEFAULT_CLASS_NAMES = ['彩虹班'];

  /** 三批匿名扭蛋：机台里没有名字，只靠壳色、花纹和徽标区分。 */
  const BATCHES = Array.isArray(DATA.batches) ? DATA.batches : [];
  const SKIN_SETS = DATA.skinSets || {};
  const CLAW_CASTS = BATCHES.map((batch) => ({ name: batch.name, keys: batch.keys.slice() }));
  const PILE_SIZE = 40;

  let state = null;
  let pointsUi = { query: '', sort: 'roster' };
  let shopUi = { studentId: null, key: null };
  let activeRoute = { name: 'claw', id: null };
  let rollModal = null;      // { studentId, eventIds, trigger, source, capsuleKey, phase }
  let settingsModal = null;  // { trigger, confirm, section }
  let developerMode = false;
  let developerStudentId = null;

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

  /** 扭蛋本体：圆滚滚的双色扭蛋壳 + 中缝带 + 徽标；穿上套装后换成套装涂装与配饰。 */
  function gachaSvg(capsule, uid, skinId) {
    const meta = capsule || {};
    const xmas = skinId === 'xmas';
    const top = xmas ? '#d6322b' : (meta.top || '#ffd21f');
    const bottom = xmas ? '#1f6b4a' : (meta.bottom || '#ff9d00');
    const accent = meta.accent || GACHA_CREAM;
    const emblem = GACHA_EMBLEMS.includes(meta.emblem) ? meta.emblem : 'star';
    const clipId = 'gacha-' + String(uid || meta.key || 'x').replace(/[^a-zA-Z0-9_-]/g, '') + '-clip';
    const shadeId = clipId + '-shade';
    const rimId = clipId + '-rim';
    const ink = GACHA_INK;
    const loop = xmas
      ? ''
      : `<circle cx="110" cy="27" r="19" fill="${accent}" stroke="${ink}" stroke-width="8"/><circle cx="110" cy="27" r="6" fill="none" stroke="${ink}" stroke-width="5"/>`;
    const pattern = xmas
      ? `<g fill="${GACHA_CREAM}"><circle cx="62" cy="88" r="4"/><circle cx="86" cy="80" r="3"/><circle cx="110" cy="89" r="4.5"/><circle cx="135" cy="80" r="3"/><circle cx="158" cy="89" r="4"/></g>` +
        `<g fill="none" stroke="${GACHA_CREAM}" stroke-width="4" stroke-linecap="round"><path d="M53 150h18M58 141.3l9 17.4M58 158.7l9-17.4"/><path d="M149 150h18M154 141.3l9 17.4M154 158.7l9-17.4"/><path d="M101 168h18M106 159.3l9 17.4M106 176.7l9-17.4"/></g>` +
        `<g fill="${GACHA_CREAM}"><circle cx="84" cy="160" r="3"/><circle cx="136" cy="160" r="3"/></g>`
      : gachaPattern(meta.pattern, accent);
    const band = xmas
      ? `<rect x="29" y="99" width="162" height="26" rx="13" fill="#2a2f3d" stroke="${ink}" stroke-width="8"/>` +
        `<rect x="84" y="92" width="52" height="40" rx="9" fill="#f2b134" stroke="${ink}" stroke-width="8"/>` +
        `<rect x="98" y="104" width="24" height="16" rx="4" fill="#2a2f3d"/>` +
        `<path d="M110 104v16" stroke="#f2b134" stroke-width="5" stroke-linecap="round"/>`
      : `<rect x="29" y="99" width="162" height="26" rx="13" fill="${accent}" stroke="${ink}" stroke-width="8"/>`;
    const badge = xmas
      ? ''
      : `<circle cx="110" cy="112" r="29" fill="${GACHA_CREAM}" stroke="${ink}" stroke-width="8"/><svg x="92" y="94" width="36" height="36" viewBox="0 0 24 24" style="color:${ink}"><use href="#i-${emblem}"/></svg>`;
    const shine = xmas
      ? `<path d="M40 96 C 48 84, 56 78, 66 76" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity="0.5"/>`
      : `<path d="M30 92 C 52 56, 92 41, 128 41" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity="0.72"/>`;
    const hat = xmas
      ? `<g class="gacha-hat">` +
        `<path d="M58 58C62 24 100 6 136 6C165 6 186 28 196 62L174 62Z" fill="#d6322b" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/>` +
        `<path d="M80 36C92 24 108 17 126 15" fill="none" stroke="#ff8f85" stroke-width="7" stroke-linecap="round"/>` +
        `<rect x="48" y="42" width="124" height="30" rx="15" fill="${GACHA_CREAM}" stroke="${ink}" stroke-width="9"/>` +
        `<circle cx="198" cy="66" r="15" fill="${GACHA_CREAM}" stroke="${ink}" stroke-width="9"/>` +
        `<g transform="translate(76 58) scale(0.85)">` +
        `<path d="M0 0C-14-16-34-12-40-2C-28 8-12 10 0 0Z" fill="#2d8a5e" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>` +
        `<path d="M0 0C10-20 28-24 40-16C36-2 20 8 0 0Z" fill="#2d8a5e" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>` +
        `<circle cx="-8" cy="5" r="8" fill="#d6322b" stroke="${ink}" stroke-width="4.5"/>` +
        `<circle cx="9" cy="4" r="8" fill="#d6322b" stroke="${ink}" stroke-width="4.5"/>` +
        `<circle cx="0" cy="-9" r="8" fill="#d6322b" stroke="${ink}" stroke-width="4.5"/>` +
        `</g></g>`
      : '';
    return `<svg class="gacha-svg" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="${clipId}"><circle cx="110" cy="112" r="82"/></clipPath>
        <radialGradient id="${shadeId}" cx="34%" cy="25%" r="88%">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.3"/>
          <stop offset="0.34" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="0.58" stop-color="#030a24" stop-opacity="0"/>
          <stop offset="1" stop-color="#030a24" stop-opacity="0.48"/>
        </radialGradient>
        <radialGradient id="${rimId}" cx="68%" cy="86%" r="62%">
          <stop offset="0" stop-color="#8cecff" stop-opacity="0.34"/>
          <stop offset="1" stop-color="#8cecff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${loop}
      <circle cx="110" cy="112" r="82" fill="${top}" stroke="${ink}" stroke-width="9"/>
      <g clip-path="url(#${clipId})">
        <g class="gacha-face">
          <rect x="24" y="112" width="172" height="96" fill="${bottom}"/>
          ${pattern}
          ${band}
          ${badge}
        </g>
        ${shine}
        <path d="M68 180 C 90 192, 132 192, 154 178" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="0.22"/>
        <circle cx="150" cy="60" r="6" fill="#fff" opacity="0.55"/>
      </g>
      <circle cx="110" cy="112" r="81" fill="url(#${shadeId})" pointer-events="none"/>
      <circle cx="110" cy="112" r="81" fill="url(#${rimId})" pointer-events="none"/>
      <circle cx="110" cy="112" r="82" fill="none" stroke="${ink}" stroke-width="9"/>
      ${hat}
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

  function createSeedState() {
    return {
      version: 2,
      className: DATA.defaultClassName,
      lastStudentId: '1',
      skins: {},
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
              let type = ['roll', 'correct', 'wrong', 'award', 'task', 'skin'].includes(rawType) ? rawType : 'award';
              let delta = Math.round(Number(e.delta) || 0);
              // 兑换皮肤是唯一会扣星的事件，保留负数；其余事件只会加星
              delta = type === 'skin' ? -Math.max(0, delta) : Math.max(0, delta);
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
    // 装扮记录：按同学保存套装；兼容旧版按扭蛋 key 保存的数据
    const skins = {};
    if (parsed.skins && typeof parsed.skins === 'object') {
      Object.keys(parsed.skins).forEach((key) => {
        const item = parsed.skins[key];
        if (!item || typeof item !== 'object') return;
        const setId = String(item.setId || '');
        const ownerId = String(item.ownerId || '');
        if (!SKIN_SETS[setId] || !savedById.has(ownerId)) return;
        if (!skins[ownerId]) skins[ownerId] = { setId, ownerId, at: Number(item.at) || 0 };
      });
    }
    return {
      version: 2,
      className,
      lastStudentId: last,
      skins,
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
    return createSeedState();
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
  // 2. 彩带 / Toast / 弹窗
  // ============================================================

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
    toast.setAttribute('role', tone === 'warn' ? 'alert' : 'status');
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

  function focusElement(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (err) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  function closeModal(options = {}) {
    const hadRoll = rollModal;
    const hadSettings = settingsModal;
    const pending = hadRoll && hadRoll.phase === 'pending';
    rollModal = null;
    settingsModal = null;
    if (hadSettings) developerMode = false;
    if (modalRoot) modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (machine) {
      machine.paused = false;
      machine.keys.clear();
      machine.hold = 0;
    }
    if (hadRoll) {
      if (pending) {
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
      if (!options.fromNav) returnCapsule(hadRoll.capsuleKey);
      if (options.fromNav || options.silent) return;
      if (hadRoll.trigger && hadRoll.trigger.isConnected) focusElement(hadRoll.trigger);
      else focusElement($('#dropClawBtn', appEl));
      if (pending) showToast('已取消这次点名', { tone: 'dark', icon: 'undo' });
    } else if (hadSettings) {
      if (options.fromNav || options.silent) return;
      if (hadSettings.trigger && hadSettings.trigger.isConnected) focusElement(hadSettings.trigger);
      else focusElement($('.settings-trigger'));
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
      return s ? s.name + ' 的积分卡 · 星斗抓抓机' : '没找到这位同学 · 星斗抓抓机';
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

  function capsuleMarkup(key, uid, skinId) {
    const meta = CAPSULES[key] || DATA.capsuleMeta[Object.keys(CAPSULES)[0]] || {};
    const set = skinId === undefined ? skinOf(key) : (skinId ? { setId: skinId } : null);
    return `<span class="gacha-art${set ? ' gacha-art--skinned' : ''}" aria-hidden="true">${gachaSvg(meta, uid || key, set ? set.setId : '')}</span>`;
  }

  function glassLightsHtml() {
    const colors = ['#ffd76a', '#ff8f7d', '#8fd6cf', '#ffd76a', '#f5b3c4'];
    let bulbs = '';
    for (let i = 0; i < 15; i++) {
      const t = 0.07 + (i / 14) * 0.86;
      const x = 26 + 1148 * t;
      const y = 8 + 176 * t * (1 - t);
      const c = colors[i % colors.length];
      const d = ((i * 0.37) % 2.4).toFixed(2);
      bulbs += `<g class="glass-bulb" style="--c:${c};--d:${d}s">` +
        `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 16).toFixed(1)}" stroke="#1b2540" stroke-width="4" stroke-linecap="round"/>` +
        `<circle class="glass-bulb-glow" cx="${x.toFixed(1)}" cy="${(y + 26).toFixed(1)}" r="16" fill="${c}"/>` +
        `<circle cx="${x.toFixed(1)}" cy="${(y + 26).toFixed(1)}" r="7.5" fill="${c}" stroke="#1b2540" stroke-width="3.6"/>` +
        `<circle cx="${(x - 2.1).toFixed(1)}" cy="${(y + 23.7).toFixed(1)}" r="2" fill="#fff8e6" opacity="0.9"/>` +
        '</g>';
    }
    return `<svg class="glass-lights" viewBox="0 0 1200 105" preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false">` +
      `<path d="M26 8 Q600 96 1174 8" fill="none" stroke="#1b2540" stroke-width="6" stroke-linecap="round"/>` +
      bulbs + '</svg>';
  }

  function clawViewHtml() {
    const cast = currentCast();
    const keys = castKeys(cast);
    const called = calledTodaySet().size;
    const total = totalPoints();
    const stars = [
      { cls: 'bg-star--1', icon: 'sparkle' },
      { cls: 'bg-star--2', icon: 'star' },
      { cls: 'bg-star--3', icon: 'sparkle' },
      { cls: 'bg-star--4', icon: 'star' },
      { cls: 'bg-star--5', icon: 'sparkle' }
    ].map((s) => `<span class="bg-star ${s.cls}">${icon(s.icon)}</span>`).join('');
    return `<section class="claw-page" aria-label="星斗抓抓机">
      <div class="claw-cabinet">
        <div class="claw-scene" id="clawScene" data-drop="ready" role="group" tabindex="-1" aria-label="扭蛋机台：拖动玻璃或按方向键移动抓爪，按空格或点击下爪抓取" aria-keyshortcuts="ArrowLeft ArrowRight Space">
          <div class="claw-backdrop" aria-hidden="true">
            ${glassLightsHtml()}
            <div class="wall-sign"><b>抓中扭蛋</b><i>就是点名</i></div>
            ${stars}
          </div>

          <div class="claw-rail" id="clawRail" aria-hidden="true">
            <span class="rail-bar"></span>
            <span class="claw-spot"><span class="claw-spot-cone"></span><span class="claw-spot-ring"></span></span>
            <div class="claw-carriage">
              <span class="claw-rope"></span>
              <div class="claw-rig">
                <svg class="claw-rig-svg" viewBox="0 0 140 132" aria-hidden="true" focusable="false">
                  <rect x="38" y="4" width="64" height="30" rx="10" fill="#fff8e6" stroke="#1b2540" stroke-width="6"/>
                  <circle cx="53" cy="19" r="5.5" fill="#e9ac2e" stroke="#1b2540" stroke-width="3"/>
                  <rect x="60" y="30" width="20" height="22" rx="6" fill="#d9482b" stroke="#1b2540" stroke-width="6"/>
                  <path class="claw-arm claw-arm--l" d="M58 50 C 36 64, 26 88, 40 112 C 46 120, 58 122, 66 112" fill="none" stroke="#1b2540" stroke-width="11" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--l" d="M58 50 C 36 64, 26 88, 40 112 C 46 120, 58 122, 66 112" fill="none" stroke="#e9ac2e" stroke-width="5" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--r" d="M82 50 C 104 64, 114 88, 100 112 C 94 120, 82 122, 74 112" fill="none" stroke="#1b2540" stroke-width="11" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--r" d="M82 50 C 104 64, 114 88, 100 112 C 94 120, 82 122, 74 112" fill="none" stroke="#e9ac2e" stroke-width="5" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--c" d="M70 52 V 102" fill="none" stroke="#1b2540" stroke-width="10" stroke-linecap="round"/>
                  <path class="claw-arm claw-arm--c" d="M70 52 V 102" fill="none" stroke="#fff8e6" stroke-width="4" stroke-linecap="round"/>
                  <circle cx="70" cy="52" r="7" fill="#d9482b" stroke="#1b2540" stroke-width="4"/>
                </svg>
                <span class="claw-holding" data-claw-holding aria-hidden="true"></span>
              </div>
            </div>
          </div>

          <div class="claw-field" id="capsuleField" aria-hidden="true"></div>

          <div class="claw-chute" aria-hidden="true">
            <span class="claw-chute-label">出蛋口</span>
            <span class="claw-chute-door"></span>
          </div>
          <div class="claw-glass" aria-hidden="true"></div>
        </div>

        <div class="claw-console">
          <div class="console-plate">
            <p class="console-kicker" id="castKicker">第 ${clawCastIndex + 1} 批 · ${esc(cast.name || '')} · ${keys.length} 款</p>
            <p class="console-count">${esc(state.className)}<span class="dot">·</span>今日已点 <b data-stat="today-called">${called}</b> / ${STUDENT_COUNT} 人<span class="dot">·</span>全班共 <b data-stat="total-points">${total}</b> 颗星</p>
          </div>
          <div class="claw-controls" role="group" aria-label="抓爪操控">
            <button type="button" class="claw-key" data-claw-move="-1" aria-label="按住向左移动抓爪">${icon('arrow-left')}</button>
            <button type="button" class="claw-key claw-key--drop" id="dropClawBtn" data-action="drop-claw" aria-label="下爪抓取（空格）">${icon('claw')}<span>下爪</span></button>
            <button type="button" class="claw-key" data-claw-move="1" aria-label="按住向右移动抓爪">${icon('arrow-right')}</button>
          </div>
          <button type="button" class="console-refill" data-action="reshuffle-cast">${icon('dice')}<span>换一批</span></button>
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
    const title = { roll: '抓中扭蛋', correct: '回答正确', wrong: '回答错误', award: '老师奖励', task: '小任务', skin: '兑换圣诞套装' }[type] || '老师奖励';
    const iconName = { roll: 'claw', correct: 'check', wrong: 'close', award: 'gift', task: 'book', skin: 'gift' }[type] || 'star';
    const capsule = event.capsuleKey ? CAPSULES[event.capsuleKey] : null;
    const note = historyCleanNote(type, event.note);
    const capsuleTag = capsule
      ? `<span class="history-capsule" title="${esc(capsuleLabel(event.capsuleKey))}">${capsuleMarkup(event.capsuleKey, 'hist-' + event.id)}</span>`
      : '';
    let deltaText = '';
    if (type === 'roll') deltaText = '抓中';
    else if (type === 'wrong') deltaText = '不扣分';
    else if (type === 'skin') deltaText = String(Number(event.delta) || 0);
    else deltaText = '+' + Math.max(0, Number(event.delta) || 0);
    const deltaClass = type === 'correct' || type === 'award' || type === 'task'
      ? 'is-plus'
      : type === 'skin' ? 'is-minus' : type === 'wrong' ? 'is-zero' : 'is-roll';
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
    return pointsUi.query.trim() ? '找到 ' + count + ' 位同学' : '共 ' + count + ' 位同学';
  }

  function filteredStudents() {
    const q = pointsUi.query.trim().toLowerCase();
    const list = state.students.filter((s) => !q || s.name.toLowerCase().includes(q));
    return pointsUi.sort === 'points' ? sortedByPoints(list) : list.slice().sort((a, b) => a.no - b.no);
  }

  function studentCardHtml(student, rank) {
    const podium = rank <= 3 ? ' is-podium rank-' + rank : '';
    const rankHtml = rank <= 3 ? `${icon('crown')}<span>第 ${rank} 名</span>` : `<span>第 ${rank} 名</span>`;
    const skins = ownedSkins(student.id).length;
    return `<a class="student-card theme-${student.theme}${podium}" href="#/student/${encodeURIComponent(student.id)}" aria-label="查看 ${esc(student.name)} 的积分卡">
      <span class="card-ribbon" aria-hidden="true"></span>
      <div class="card-top">
        <span class="card-rank">${rankHtml}</span>
        <span class="card-star">${icon('star')} ${student.points}</span>
      </div>
      <div class="card-main">
        <span class="card-avatar">${esc(initialOf(student.name))}</span>
        <div class="card-info">
          <strong class="card-name">${esc(student.name)}</strong>
          <span class="card-meta">被点 ${rollCallCount(student)} 次<span class="dot">·</span>${student.history.length} 条记录${skins ? `<span class="dot">·</span>装扮 ${skins} 颗` : ''}</span>
        </div>
      </div>
      <div class="card-foot">
        <span class="card-no">No.${pad2(student.no)}</span>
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
    return `<section class="board-page" aria-label="星光榜">
      <header class="page-head">
        <div class="page-head-copy">
          <p class="eyebrow">${esc(state.className)}</p>
          <h1>星光榜</h1>
        </div>
        <div class="board-tools">
          <label class="search-box" for="studentSearch">
            ${icon('search')}
            <input id="studentSearch" type="search" placeholder="搜索同学" value="${esc(pointsUi.query)}" autocomplete="off" aria-label="搜索同学">
            <button type="button" class="search-clear" data-action="clear-search" aria-label="清除搜索" ${pointsUi.query ? '' : 'hidden'}>${icon('close')}</button>
          </label>
          <div class="sort-switch" role="group" aria-label="排序方式">
            <button type="button" class="sort-btn" data-action="sort" data-sort="roster" aria-pressed="${pointsUi.sort === 'roster'}">按名单</button>
            <button type="button" class="sort-btn" data-action="sort" data-sort="points" aria-pressed="${pointsUi.sort === 'points'}">按星星</button>
          </div>
        </div>
      </header>
      <p id="studentCount" class="list-count" role="status" aria-live="polite" aria-atomic="true">${studentCountText(filteredStudents().length)}</p>
      <div id="studentGrid" class="student-grid" aria-live="polite" aria-relevant="additions removals">${studentGridInnerHtml()}</div>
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
    const set = SKIN_SETS.xmas;
    const owned = ownedSkins(student.id);
    const skinsHtml = owned.length
      ? `<div class="player-skins">
          <span class="player-skins-label">已换 ${owned.length} 套装扮</span>
          <div class="player-skins-list"><span class="player-skin" title="${esc(set.name)}">${capsuleMarkup('cola', 'profile-' + student.id, set.id)}</span></div>
        </div>`
      : `<div class="player-skins player-skins--empty">
          <span class="player-skins-label">${student.points >= set.price ? '星星够换装扮了' : '攒够 ' + set.price + ' 颗星可以换装扮'}</span>
          ${student.points >= set.price ? '<a class="player-skins-link" href="#/shop">去皮肤库</a>' : ''}
        </div>`;
    return `<section class="profile-page" aria-labelledby="profileName">
      <div class="profile-bar">
        <a class="back-link" href="#/points">${icon('arrow-left')} <span>星光榜</span></a>
        <div class="profile-nav">
          <a class="round-link" href="#/student/${encodeURIComponent(prev.id)}" aria-label="上一位同学">${icon('arrow-left')}</a>
          <span class="profile-no">${idx + 1} / ${all.length}</span>
          <a class="round-link" href="#/student/${encodeURIComponent(next.id)}" aria-label="下一位同学">${icon('arrow-right')}</a>
        </div>
      </div>
      <div class="profile-grid">
        <aside class="player-card theme-${student.theme}">
          <span class="player-card-strip" aria-hidden="true"></span>
          <div class="player-card-top">
            <span class="player-kicker">积分卡</span>
            <span class="player-rank">第 ${rank} 名</span>
          </div>
          <div class="player-avatar-wrap">
            <span class="player-avatar">${esc(initialOf(student.name))}</span>
            <span class="player-avatar-star">${icon('star')}</span>
          </div>
          <h1 class="player-name" id="profileName">${esc(student.name)}</h1>
          <p class="player-class">${esc(state.className)} <span class="dot">·</span> 名单第 ${student.no} 位</p>
          <div class="player-stars">
            <span class="player-star-icon">${icon('star')}</span>
            <strong>${student.points}</strong>
            <span class="player-star-label">颗星</span>
          </div>
          <div class="player-stats">
            <div><small>被点名</small><strong>${rollCallCount(student)}</strong></div>
            <div><small>答对</small><strong>${correctCount(student)}</strong></div>
            <div><small>记录</small><strong>${student.history.length}</strong></div>
          </div>
          ${skinsHtml}
        </aside>

        <section class="history-panel" aria-labelledby="historyTitle">
          <div class="panel-head">
            <h2 id="historyTitle">点名记录</h2>
            <span class="panel-count">${countText}</span>
          </div>
          ${historyListHtml(student)}
        </section>
      </div>
    </section>`;
  }

  // ---------- 皮肤：装扮查询与兑换 ----------
  function skinOf(key) {
    return null;
  }

  function ownedSkins(studentId) {
    const id = String(studentId);
    return state.skins && state.skins[id] ? [id] : [];
  }

  function studentSkin(studentId) {
    const id = String(studentId || '');
    return (state.skins && state.skins[id]) || null;
  }

  function capsuleLabel(key) {
    for (let i = 0; i < BATCHES.length; i++) {
      const idx = BATCHES[i].keys.indexOf(key);
      if (idx >= 0) return BATCHES[i].name + '第 ' + (idx + 1) + ' 颗';
    }
    return '扭蛋';
  }

  function shopStudent() {
    return getStudent(shopUi.studentId) || sortedByPoints()[0] || null;
  }

  function correctCount(student) {
    return student.history.filter((e) => e.type === 'correct').length;
  }

  function redeemSkin() {
    const set = SKIN_SETS.xmas;
    const student = shopStudent();
    if (!student) return;
    if (state.skins[student.id]) {
      showToast(student.name + ' 已经有一套装扮了', { tone: 'warn', icon: 'gift' });
      return;
    }
    if (student.points < set.price) {
      showToast('还差 ' + (set.price - student.points) + ' 颗星', { tone: 'warn', icon: 'star' });
      return;
    }
    student.points -= set.price;
    const event = makeEvent('skin', -set.price, '');
    student.history.push(event);
    state.skins[student.id] = { setId: set.id, ownerId: student.id, at: Date.now() };
    lastJudgedRoll = null;
    lastJudgeAt = 0;
    saveState();
    renderApp({ keepScroll: true });
    confetti.fire({ count: 70 });
    showToast(student.name + ' 换上了' + set.name, { tone: 'success', icon: 'gift' });
  }

  function notFoundHtml() {
    return `<section class="not-found">
      <span class="not-found-art">${icon('search')}</span>
      <h1>没找到这位同学</h1>
      <a class="btn btn--primary" href="#/points">${icon('arrow-left')} 回到星光榜</a>
    </section>`;
  }

  function shopViewHtml() {
    const set = SKIN_SETS.xmas;
    const student = shopStudent();
    const hasSkin = !!(student && state.skins[student.id]);
    const order = state.students.slice().sort((a, b) =>
      (b.points >= set.price ? 1 : 0) - (a.points >= set.price ? 1 : 0) || b.points - a.points || a.no - b.no);
    const eligible = order.filter((s) => s.points >= set.price).length;

    const studentsHtml = order.map((s) => {
      const on = !!student && s.id === student.id;
      const ok = s.points >= set.price;
      return `<button type="button" class="shop-student${on ? ' is-selected' : ''}${ok ? '' : ' is-short'}" data-action="shop-pick-student" data-student="${s.id}" aria-pressed="${on}">
        <span class="shop-student-avatar theme-${s.theme}">${esc(initialOf(s.name))}</span>
        <span class="shop-student-name">${esc(s.name)}</span>
        <span class="shop-student-stars">${icon('star')} ${s.points}</span>
      </button>`;
    }).join('');

    const balance = student ? student.points : 0;
    const short = Math.max(0, set.price - balance);
    const canPay = !!student && !hasSkin && short === 0;
    let summaryLine = '';
    let balanceLine = '';
    if (!student) summaryLine = '还没有同学可以兑换';
    else if (hasSkin) summaryLine = `<b>${esc(student.name)}</b> 已经换过${esc(set.name)}`;
    else {
      summaryLine = `<b>${esc(student.name)}</b> 用 <b>${set.price}</b> 颗星换上${esc(set.name)}`;
      balanceLine = short > 0 ? `还差 ${short} 颗星` : `现有 ${balance} 颗星，换完还剩 ${balance - set.price} 颗`;
    }

    return `<section class="shop-page" aria-label="皮肤库">
      <header class="page-head">
        <div class="page-head-copy">
          <p class="eyebrow">积分兑换</p>
          <h1>皮肤库</h1>
        </div>
        <p class="page-note">攒够星星就能给同学换一套装扮。<br>装扮只是好看，不影响点名。</p>
      </header>

      <div class="shop-grid">
        <aside class="skin-card">
          <div class="skin-preview">
            <span class="skin-preview-disc" aria-hidden="true"></span>
            <div class="skin-preview-capsule">${capsuleMarkup('cola', 'shop-preview', set.id)}</div>
            <span class="skin-preview-tag">装扮后</span>
          </div>
          <div class="skin-body">
            <h2>${esc(set.name)}</h2>
            <ul class="skin-parts">${set.parts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            <p class="skin-price">${icon('star')}<strong>${set.price}</strong><span>颗星 / 每位同学</span></p>
            <p class="skin-note">每位同学最多换一套装扮。</p>
          </div>
        </aside>

        <div class="shop-steps">
          <section class="shop-step">
            <h3><span class="step-no">1</span>谁来兑换<small>${eligible} 位同学够星</small></h3>
            <div class="shop-students" role="group" aria-label="选择兑换同学">${studentsHtml}</div>
          </section>
          <section class="shop-step">
            <h3><span class="step-no">2</span>确认装扮对象<small>装扮属于选中的同学，不对应具体花色</small></h3>
            <div class="shop-owner-note">${student ? esc(student.name) + ' 会拥有这套圣诞装扮' : '先在上面选择一位同学'}</div>
          </section>
          <section class="shop-step shop-step--pay">
            <h3><span class="step-no">3</span>确认兑换</h3>
            <div class="shop-summary">
              <span class="shop-summary-capsule">${capsuleMarkup('cola', 'shop-summary', set.id)}</span>
              <div class="shop-summary-copy">
                <p class="shop-summary-line">${summaryLine}</p>
                <p class="shop-summary-balance">${balanceLine}</p>
              </div>
              <button type="button" class="btn btn--primary" data-action="redeem-skin" ${canPay ? '' : 'disabled'}>${icon('gift')} 兑换</button>
            </div>
          </section>
        </div>
      </div>
    </section>`;
  }

  function renderApp(options = {}) {
    if (rollModal || (settingsModal && !options.keepSettings)) closeModal({ fromNav: true, silent: true });
    cleanupMachine();
    activeRoute = parseRoute(location.hash);
    updateNav(activeRoute);
    const keepScroll = !!options.keepScroll;
    const scrollY = window.scrollY;

    if (activeRoute.name === 'student' && getStudent(activeRoute.id)) {
      state.lastStudentId = String(activeRoute.id);
      saveState();
    }

    let html = '';
    if (activeRoute.name === 'points') html = pointsViewHtml();
    else if (activeRoute.name === 'shop') html = shopViewHtml();
    else if (activeRoute.name === 'student') html = studentViewHtml(getStudent(activeRoute.id));
    else html = clawViewHtml();

    appEl.innerHTML = `<div class="wrap">${html}</div>`;
    if (!keepScroll && document.activeElement === appEl) {
    }
    document.title = routeTitle(activeRoute);
    syncHeaderStats();
    if (activeRoute.name === 'claw') initMachine();
    if (keepScroll) window.scrollTo(0, scrollY);
    else window.scrollTo(0, 0);
  }

  function syncHeaderStats() {
    if (!state) return;
    const called = calledTodaySet().size;
    const total = totalPoints();
    $$('[data-stat="today-called"]').forEach((el) => { el.textContent = String(called); });
    $$('[data-stat="total-points"]').forEach((el) => { el.textContent = String(total); });
  }

  // ============================================================
  // 4. 抓娃娃 / 点名 / 判定 / 撤销
  // ============================================================

  // ============================================================
  // 4. 手动抓爪 / 物理堆叠 / 开抓 / 判定 / 撤销
  // ============================================================

  const CAPSULE_FILL = 0.7455; // 扭蛋圆壳占 SVG 宽度比例
  const CLAW_GRAB_OFFSET = 1.1167; // 抓取偏移 = 9 + 该系数 × 抓爪宽度（136px 宽时约 161px）
  const PILE_GRAVITY = 2300;
  const PILE_STEPS = 4;
  const PILE_SOLVER_ITERS = 9;
  const PILE_FREEZE_MS = 3000;
  const DROP_LEAD_MS = 90; // 开场先让霓虹灯/抓爪亮个相，再落第一颗
  const DROP_STAGGER_MS = 24; // 每颗扭蛋依次落下的间隔
  const DROP_JITTER_MS = 16;
  const DROP_QUIET_SPEED = 62; // 全场速度低于它并持续一小会儿，就算落稳了
  const DROP_QUIET_MS = 180;
  const DROP_MAX_MS = 4200; // 兜底：无论如何不让操作等超过这个时间
  let machine = null;
  let lastJudgedRoll = null;
  let lastJudgeAt = 0;
  let clawCastIndex = 0;
  let eventSeq = 0;

  function clampValue(value, lo, hi) {
    return Math.max(lo, Math.min(hi, value));
  }

  function pickNextStudent() {
    const called = calledTodaySet();
    const pool = state.students.filter((s) => !called.has(s.id));
    const source = pool.length ? pool : state.students;
    if (!source.length) return null;
    return source[Math.floor(Math.random() * source.length)];
  }

  function cleanupMachine() {
    if (!machine) return;
    const m = machine;
    machine = null;
    m.active = false;
    m.dead = true;
    if (m.raf) cancelAnimationFrame(m.raf);
    if (m.abort) m.abort.abort();
    (m.timers || []).forEach((id) => window.clearTimeout(id));
    m.bodies = [];
    m.holding = null;
  }

  function buildPileKeys(cast, size) {
    const keys = castKeys(cast);
    const list = [];
    const count = size || PILE_SIZE;
    for (let i = 0; i < count; i++) list.push(keys[i % keys.length]);
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }

  // 3D 球堆：x 横向，y 离地高度（向上为正），z 景深（0 = 靠后玻璃，D = 靠前玻璃）。
  // 渲染时按 z 做透视缩放、纵向垫高与 z-index 排序，形成真正的前后堆叠与遮挡。
  function depthScale(z, m) {
    return 0.8 + 0.32 * clampValue(z / m.D, 0, 1);
  }

  function depthFloorScreen(z, m) {
    return m.floorFront - m.floorGap * (1 - clampValue(z / m.D, 0, 1));
  }

  function screenOfBody(body, m) {
    const scale = depthScale(body.z, m);
    return { scale, x: body.x, y: depthFloorScreen(body.z, m) - body.y * scale };
  }

  function topSpawnY(m, z) {
    return (depthFloorScreen(z, m) + m.r * 2.2) / depthScale(z, m);
  }

  function spawnBody(key, x, y, z, vx, vy, vz) {
    const m = machine;
    if (!m) return null;
    const meta = CAPSULES[key];
    if (!meta) return null;
    const node = document.createElement('span');
    const skin = m.poolSkinId ? { setId: m.poolSkinId } : skinOf(key);
    node.className = 'pile-capsule';
    node.style.width = ((m.r * 2) / CAPSULE_FILL).toFixed(1) + 'px';
    node.dataset.key = key;
    node.innerHTML = gachaSvg(meta, 'pile-' + (++eventSeq) + '-' + key, skin ? skin.setId : '');
    m.field.appendChild(node);
    const body = {
      key, node,
      x, y, z,
      vx: vx == null ? 0 : vx,
      vy: vy == null ? 0 : vy,
      vz: vz == null ? 0 : vz,
      asleep: false,
      sleepHits: 0,
      shownDim: -1,
      fxPrevVy: null,
      fxAt: 0
    };
    m.bodies.push(body);
    return body;
  }

  function wakePile() {
    const m = machine;
    if (!m) return;
    m.idleSince = performance.now();
    m.idleSim = 0;
    for (let i = 0; i < m.bodies.length; i++) {
      const b = m.bodies[i];
      if (!b.asleep && b.sleepHits === 0) continue;
      b.asleep = false;
      b.sleepHits = 0;
    }
  }

  function freezePile() {
    const m = machine;
    if (!m) return;
    let changed = false;
    for (let i = 0; i < m.bodies.length; i++) {
      const b = m.bodies[i];
      if (b.asleep) continue;
      b.asleep = true;
      b.sleepHits = 0;
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
      changed = true;
    }
    if (changed) renderMachine();
  }

  function setDropBusy(m, on) {
    m.busy = on;
    const page = m.scene.closest('.claw-page');
    if (page) page.classList.toggle('is-busy', on);
    if (on) m.scene.setAttribute('aria-busy', 'true');
    else m.scene.removeAttribute('aria-busy');
    m.scene.dataset.drop = on ? 'dropping' : 'ready';
  }

  function initPile(keys, options = {}) {
    const m = machine;
    if (!m) return;
    m.bodies = [];
    m.dropIn = null;
    m.field.innerHTML = '';
    const r = m.r;
    const xMin = m.bounds.left + r;
    const xMax = m.bounds.right - r;
    const span = Math.max(1, xMax - xMin);
    const cols = Math.max(3, Math.min(11, Math.round(span / (r * 1.9))));
    const zLo = m.D * 0.08;
    const zHi = m.D * 0.92;
    const plan = keys.map((key, i) => {
      const col = i % cols;
      const jitterX = (Math.random() - 0.5) * r * 0.86;
      const x = clampValue(xMin + ((col + 0.5) / cols) * span + jitterX, xMin, xMax);
      const z = clampValue(zLo + Math.random() * (zHi - zLo), 0, m.D);
      return { key, x, z };
    });
    if (options.instant || reducedMotion) {
      plan.forEach((p, i) => {
        const y = topSpawnY(m, p.z) + (i % 6) * r * 1.05 + Math.random() * r * 1.8;
        spawnBody(p.key, p.x, y, p.z, (Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 46);
      });
      for (let i = 0; i < 190; i++) stepPhysics(1 / 60);
      freezePile();
      setDropBusy(m, false);
      return;
    }
    // 开场/换批：先定好每一颗的相对出场时刻；等第一帧真正画出机台后再起算，
    // 这样即使首屏渲染较慢，也总能看到扭蛋逐颗从机台上沿落下，而不是一口气全砸出来。
    const queue = plan.map((p, i) => ({
      key: p.key,
      x: p.x,
      z: p.z,
      y: (depthFloorScreen(p.z, m) + m.r * (0.55 + Math.random() * 0.5)) / depthScale(p.z, m),
      vx: (Math.random() - 0.5) * 90,
      vy: -(70 + Math.random() * 85),
      vz: (Math.random() - 0.5) * 44,
      at: DROP_LEAD_MS + i * DROP_STAGGER_MS + Math.random() * DROP_JITTER_MS
    })).sort((a, b) => a.at - b.at);
    m.dropIn = { queue, startedAt: 0, quietMs: 0, active: true };
    setDropBusy(m, true);
  }

  function maxBodySpeed(m) {
    let maxSpeed = 0;
    for (let i = 0; i < m.bodies.length; i++) {
      const b = m.bodies[i];
      const speed = Math.hypot(b.vx, b.vy, b.vz);
      if (speed > maxSpeed) maxSpeed = speed;
    }
    return maxSpeed;
  }

  function updateDropIn(now, dt) {
    const m = machine;
    const d = m && m.dropIn;
    if (!m || !d || !d.active) return;
    if (!d.startedAt) {
      d.startedAt = now;
      for (let i = 0; i < d.queue.length; i++) d.queue[i].at += now;
    }
    while (d.queue.length && d.queue[0].at <= now) {
      const e = d.queue.shift();
      spawnBody(e.key, e.x, e.y, e.z, e.vx, e.vy, e.vz);
    }
    if (d.queue.length) { d.quietMs = 0; return; }
    if (maxBodySpeed(m) < DROP_QUIET_SPEED) d.quietMs += dt * 1000;
    else d.quietMs = 0;
    if (d.quietMs >= DROP_QUIET_MS) finishDropIn(m);
    else if (now - d.startedAt > DROP_MAX_MS) finishDropIn(m, { quiet: false });
  }

  function finishDropIn(m, options = {}) {
    const d = m && m.dropIn;
    if (!m || !d || !d.active) return;
    const quiet = options.quiet !== false;
    d.active = false;
    m.dropIn = null;
    // 只有真正落稳才冻结整池；超时只是先放开操作，没落完的继续按物理落，绝不停在半空。
    if (quiet) freezePile();
    else m.sparkPendingUntil = performance.now() + 2600;
    m.idleSim = 0;
    setDropBusy(m, false);
    if (reducedMotion) return;
    const page = m.scene.closest('.claw-page');
    if (page) {
      page.classList.remove('is-revealing');
      void page.offsetWidth;
      page.classList.add('is-revealing');
      machineLater(1350, () => {
        if (machine === m) page.classList.remove('is-revealing');
      });
    }
    if (quiet) spawnSparkBurst(m.W * 0.5, m.H * 0.58, 14);
  }

  function impactColorFor(meta) {
    const hex = String((meta && meta.accent) || '').replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hex)) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (r * 0.299 + g * 0.587 + b * 0.114 > 120) return meta.accent;
    }
    return '#ffe45c';
  }

  function spawnImpactFx(body, delta) {
    const m = machine;
    if (!m || reducedMotion || m.dead) return;
    if (m.field.childElementCount > 110) return;
    const s = depthScale(body.z, m);
    const top = Math.min(m.H - 8, Math.max(10, depthFloorScreen(body.z, m) - body.y * s + m.r * s * 0.62));
    const power = clampValue((delta - 260) / 1100, 0, 1);
    const node = document.createElement('span');
    node.className = 'impact-fx' + (power > 0.72 ? ' is-strong' : '');
    node.style.left = body.x.toFixed(1) + 'px';
    node.style.top = top.toFixed(1) + 'px';
    node.style.setProperty('--fx-color', impactColorFor(CAPSULES[body.key] || {}));
    node.style.setProperty('--fx-w', ((48 + power * 28) * (0.82 + 0.18 * s)).toFixed(1) + 'px');
    m.field.appendChild(node);
    machineLater(760, () => node.remove());
  }

  function updateImpactFx(now) {
    const m = machine;
    if (!m || reducedMotion) return;
    const list = m.bodies;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const prev = b.fxPrevVy;
      b.fxPrevVy = b.vy;
      if (prev == null || b.asleep) continue;
      const delta = b.vy - prev;
      if (prev > -360 || delta < 320) continue;
      if (now - b.fxAt < 260 || now - (m.lastFxAt || 0) < 55) continue;
      b.fxAt = now;
      m.lastFxAt = now;
      spawnImpactFx(b, delta);
    }
  }

  function spawnSparkBurst(cx, cy, count) {
    const m = machine;
    if (!m || reducedMotion || m.dead) return;
    const wrap = document.createElement('span');
    wrap.className = 'spark-burst';
    wrap.style.left = cx.toFixed(1) + 'px';
    wrap.style.top = cy.toFixed(1) + 'px';
    const colors = ['#ffe45c', '#7df3ff', '#ff8ac4', '#fff8e6', '#b8ff6a', '#ffb347'];
    let html = '';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const dist = 44 + Math.random() * 92;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist * 0.72 - 14;
      const size = 7 + Math.random() * 9;
      html += '<i style="--dx:' + dx.toFixed(1) + 'px;--dy:' + dy.toFixed(1) + 'px;--sz:' +
        size.toFixed(1) + 'px;--c:' + colors[i % colors.length] + ';--d:' +
        (Math.random() * 0.09).toFixed(2) + 's;--rot:' + Math.round(90 + Math.random() * 140) + 'deg"></i>';
    }
    wrap.innerHTML = html;
    m.field.appendChild(wrap);
    machineLater(1100, () => wrap.remove());
  }

  function updateCastKicker() {
    const kicker = $('#castKicker', appEl);
    if (!kicker) return;
    kicker.textContent = '第 ' + (clawCastIndex + 1) + ' 批 · ' + (currentCast().name || '') + ' · ' + castKeys(currentCast()).length + ' 款';
  }

  function resetClawState(full) {
    const m = machine;
    if (!m) return;
    m.rail.classList.remove('is-diving', 'is-closed', 'is-lifting', 'is-holding');
    m.rail.style.setProperty('--claw-y', '0px');
    const hold = $('[data-claw-holding]', m.rail);
    if (hold) hold.innerHTML = '';
    m.holding = null;
    if (full) {
      m.keys.clear();
      m.hold = 0;
      m.dragging = false;
      m.dragId = null;
      $$('.pile-capsule.is-target', m.field).forEach((node) => {
        node.classList.remove('is-target');
        node.style.removeProperty('z-index');
      });
    }
  }

  function renderHolding(key) {
    const m = machine;
    if (!m) return;
    const hold = $('[data-claw-holding]', m.rail);
    if (!hold) return;
    const skin = skinOf(key);
    hold.innerHTML = gachaSvg(CAPSULES[key] || {}, 'hold-' + key, skin ? skin.setId : '');
  }

  function machineLater(ms, fn) {
    const m = machine;
    if (!m) return;
    const id = window.setTimeout(() => {
      if (machine !== m || !m.active || m.dead) return;
      fn();
    }, ms);
    m.timers.push(id);
  }

  function initMachine(options = {}) {
    cleanupMachine();
    if (activeRoute.name !== 'claw') return;
    const scene = $('#clawScene', appEl);
    const field = $('#capsuleField', appEl);
    const rail = $('#clawRail', appEl);
    if (!scene || !field || !rail) return;
    const W = Math.max(280, Math.round(scene.clientWidth || 1280));
    const H = Math.max(200, Math.round(scene.clientHeight || W * 0.58));
    const r = Math.round(clampValue(W * 0.038, 26, 54));
    const chute = Math.round(clampValue(W * 0.077, 74, 108));
    const clawW = Math.round(clampValue(W * 0.0919, 60, 136));
    const grabOffset = Math.round(9 + CLAW_GRAB_OFFSET * clawW);
    const pileSize = clampValue(Math.round(PILE_SIZE * Math.pow(W / 1400, 1.3)), 10, PILE_SIZE);
    const floorFront = H - 14;
    const floorGap = Math.round(r * 1.02);
    const D = Math.round(clampValue(r * 1.9, 86, 112));
    const m = {
      scene, field, rail, W, H, r, D, floorFront, floorGap,
      clawW, grabOffset, pileSize,
      bounds: { left: 16, right: W - chute - 4, floor: floorFront },
      bodies: [],
      clawX: W / 2,
      minX: 0,
      maxX: 0,
      holding: null,
      busy: false,
      paused: false,
      dragging: false,
      dragId: null,
      dragX: 0,
      hold: 0,
      holdId: null,
      keys: new Set(),
      timers: [],
      active: true,
      dead: false,
      idleSince: performance.now(),
      idleSim: 0,
      dropIn: null,
      sparkPendingUntil: 0,
      lastFxAt: 0,
      lastTs: 0,
      raf: 0,
      drop: null,
      abort: new AbortController()
    };
    const poolStudent = getStudent(pickNextStudent()?.id);
    m.pendingStudentId = poolStudent ? poolStudent.id : null;
    m.poolSkinId = poolStudent ? (studentSkin(poolStudent.id)?.setId || '') : '';
    m.minX = m.bounds.left + r + 10;
    m.maxX = m.bounds.right - r - 10;
    m.clawX = clampValue(m.clawX, m.minX, m.maxX);
    m.dragX = m.clawX;
    machine = m;
    scene.style.setProperty('--claw-w', clawW + 'px');
    initPile(buildPileKeys(currentCast(), pileSize), { instant: !!options.instant });
    updateCastKicker();
    bindMachine(m);
    renderMachine();
    m.lastTs = performance.now();
    m.raf = requestAnimationFrame(machineTick);
  }

  function resetCapsulePool() {
    if (!machine || machine.dead) return;
    const poolStudent = pickNextStudent();
    machine.pendingStudentId = poolStudent ? poolStudent.id : null;
    machine.poolSkinId = poolStudent ? (studentSkin(poolStudent.id)?.setId || '') : '';
    initPile(buildPileKeys(currentCast(), machine.pileSize), { instant: true });
    renderMachine();
  }

  function bindMachine(m) {
    const scene = m.scene;
    const signal = m.abort.signal;
    const pointToClaw = (event) => {
      const rect = scene.getBoundingClientRect();
      if (!rect.width) return;
      m.dragX = clampValue(((event.clientX - rect.left) / rect.width) * m.W, m.minX, m.maxX);
    };
    scene.addEventListener('pointerdown', (event) => {
      if (machine !== m || m.busy || m.paused || rollModal || settingsModal) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pointToClaw(event);
      m.dragging = true;
      m.dragId = event.pointerId;
      m.clawX = m.dragX;
      try { scene.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      // Preserve the focused control while dragging with pointer/touch.
      event.preventDefault();
    }, { signal });
    scene.addEventListener('pointermove', (event) => {
      if (machine !== m || !m.dragging || event.pointerId !== m.dragId) return;
      pointToClaw(event);
    }, { signal });
    const endDrag = (event) => {
      if (!m.dragging) return;
      if (event && m.dragId != null && event.pointerId !== m.dragId) return;
      if (event && Number.isFinite(event.clientX)) pointToClaw(event);
      m.dragging = false;
      m.dragId = null;
      m.clawX = clampValue(m.dragX, m.minX, m.maxX);
    };
    scene.addEventListener('pointerup', endDrag, { signal });
    scene.addEventListener('pointercancel', endDrag, { signal });
    scene.addEventListener('lostpointercapture', () => { m.dragging = false; m.dragId = null; }, { signal });
  }

  function findDropTarget() {
    const m = machine;
    let best = null;
    let bestScore = Infinity;
    const reach = m.r * 1.38;
    for (let i = 0; i < m.bodies.length; i++) {
      const b = m.bodies[i];
      const scr = screenOfBody(b, m);
      if (scr.y < m.H * 0.34) continue;
      const dx = Math.abs(b.x - m.clawX);
      if (dx > reach) continue;
      // 优先爪心正下方、靠上、靠前的扭蛋；越贴近堆顶越容易先夹到。
      const score = dx * 1.35 + (m.D - b.z) * 0.16 - Math.max(0, b.y - m.r) * 0.08;
      if (score < bestScore) {
        best = b;
        bestScore = score;
      }
    }
    return best;
  }

  function dropClaw() {
    const m = machine;
    if (!m || !m.active || m.busy || m.paused) return;
    if (rollModal || settingsModal || activeRoute.name !== 'claw') return;
    if (Date.now() - lastJudgeAt < 380) return;
    m.busy = true;
    const pendingStudentId = m.pendingStudentId || pickNextStudent()?.id || null;
    m.hold = 0;
    m.keys.clear();
    m.dragging = false;
    const page = appEl.querySelector('.claw-page');
    if (page) page.classList.add('is-busy');
    m.scene.setAttribute('aria-busy', 'true');
    const target = findDropTarget();
    const targetScr = target ? screenOfBody(target, m) : null;
    const dropMax = Math.max(12, m.H + 21 - m.grabOffset);
    const dropY = targetScr
      ? clampValue(targetScr.y - m.grabOffset, 12, dropMax)
      : clampValue(m.H - 110 - m.grabOffset, 12, dropMax);
    m.drop = { target, dropY, key: target ? target.key : null };
    resetClawState(true);
    if (target) {
      target.node.classList.add('is-target');
      target.node.style.zIndex = '900';
    }
    m.clawX = clampValue(m.clawX, m.minX, m.maxX);
    m.rail.classList.add('is-diving');
    m.rail.style.setProperty('--claw-y', Math.round(dropY) + 'px');

    if (reducedMotion) {
      if (target) {
        const idx = m.bodies.indexOf(target);
        if (idx >= 0) m.bodies.splice(idx, 1);
        target.node.remove();
        wakePile();
        const gotKey = target.key;
        m.busy = false;
        if (page) page.classList.remove('is-busy');
        m.scene.removeAttribute('aria-busy');
        resetClawState(true);
        openRollCall({ studentId: pendingStudentId, trigger: $('#dropClawBtn', appEl), source: 'claw', capsuleKey: gotKey });
      } else {
        m.busy = false;
        if (page) page.classList.remove('is-busy');
        m.scene.removeAttribute('aria-busy');
        resetClawState(true);
        showToast('抓空了，再挪一下爪', { tone: 'dark', icon: 'claw', duration: 2200 });
      }
      return;
    }

    machineLater(450, () => {
      m.rail.classList.add('is-closed');
      const t = m.drop && m.drop.target;
      if (!t) return;
      const idx = m.bodies.indexOf(t);
      if (idx >= 0) m.bodies.splice(idx, 1);
      t.node.remove();
      wakePile();
      const radius = m.r * 3.6;
      m.bodies.forEach((b) => {
        const dx = b.x - t.x;
        const dy = b.y - t.y;
        const dz = b.z - t.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        if (dist >= radius) return;
        const force = (1 - dist / radius) * 215;
        b.vx += (dx / dist) * force * 0.72;
        b.vz += (dz / dist) * force * 0.5;
        b.vy += (1 - dist / radius) * 34 + (dy > 0 ? dy / dist : 0) * force * 0.22;
      });
      m.holding = t.key;
      renderHolding(t.key);
      m.rail.classList.add('is-holding');
    });

    machineLater(760, () => {
      m.rail.classList.remove('is-diving');
      m.rail.classList.add('is-lifting');
      m.rail.style.setProperty('--claw-y', '0px');
    });

    machineLater(1100, () => {
      const gotKey = m.holding;
      m.busy = false;
      resetClawState(true);
      if (page) page.classList.remove('is-busy');
      m.scene.removeAttribute('aria-busy');
      if (!gotKey) {
        showToast('抓空了，再挪一下爪', { tone: 'dark', icon: 'claw', duration: 2200 });
        focusElement($('#dropClawBtn', appEl));
        return;
      }
       openRollCall({ studentId: pendingStudentId, trigger: $('#dropClawBtn', appEl), source: 'claw', capsuleKey: gotKey });
    });
  }

  function returnCapsule(key) {
    const m = machine;
    if (!m || !m.active || m.dead) return;
    const keys = castKeys(currentCast());
    const k = key && CAPSULES[key] ? key : keys[Math.floor(Math.random() * keys.length)];
    const minX = m.bounds.left + m.r + 2;
    const maxX = m.bounds.right - m.r - 2;
    const x = minX + Math.random() * Math.max(1, maxX - minX);
    const z = clampValue(m.D * (0.1 + Math.random() * 0.8), 0, m.D);
    spawnBody(k, x, topSpawnY(m, z) + m.r * 0.4, z, (Math.random() - 0.5) * 70, 0, (Math.random() - 0.5) * 36);
    wakePile();
  }

  function stepPhysics(dt) {
    const m = machine;
    if (!m) return;
    const bodies = m.bodies;
    const count = bodies.length;
    if (!count) return;
    const steps = Math.max(PILE_STEPS, Math.ceil(dt / 0.008));
    const h = dt / steps;
    const r = m.r;
    const minDist = r * 2;
    const xMin = m.bounds.left + r;
    const xMax = m.bounds.right - r;
    const zMax = m.D;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        if (b.asleep) continue;
        b.vy -= PILE_GRAVITY * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.z += b.vz * h;
        b.vx *= 0.9995;
        b.vz *= 0.9985;
        b.vy = clampValue(b.vy, -2600, 2500);
        b.vx = clampValue(b.vx, -1700, 1700);
        b.vz = clampValue(b.vz, -900, 900);
      }

      for (let iter = 0; iter < PILE_SOLVER_ITERS; iter++) {
        for (let i = 0; i < count; i++) {
          const a = bodies[i];
          for (let j = i + 1; j < count; j++) {
            const b = bodies[j];
            if (a.asleep && b.asleep) continue;
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dz = b.z - a.z;
            let d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= minDist * minDist) continue;
            if (a.asleep) { a.asleep = false; a.sleepHits = 0; }
            if (b.asleep) { b.asleep = false; b.sleepHits = 0; }
            if (d2 < 0.0001) {
              dx = (i % 2 ? 1 : -1) * 0.12;
              dy = 0.08;
              dz = ((i + j) % 2 ? 1 : -1) * 0.08;
              d2 = dx * dx + dy * dy + dz * dz;
            }
            const dist = Math.sqrt(d2);
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;
            const overlap = minDist - dist;
            const push = overlap * 0.5;
            a.x -= nx * push;
            a.y -= ny * push;
            a.z -= nz * push;
            b.x += nx * push;
            b.y += ny * push;
            b.z += nz * push;
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const rvz = b.vz - a.vz;
            const vn = rvx * nx + rvy * ny + rvz * nz;
            if (vn < 0) {
              const jimp = -(1 + 0.07) * vn * 0.5;
              a.vx -= jimp * nx;
              a.vy -= jimp * ny;
              a.vz -= jimp * nz;
              b.vx += jimp * nx;
              b.vy += jimp * ny;
              b.vz += jimp * nz;
              // 切向摩擦：只做推挤减速，不带自转。
              const tx = rvx - vn * nx;
              const ty = rvy - vn * ny;
              const tz = rvz - vn * nz;
              const vt = Math.hypot(tx, ty, tz);
              if (vt > 0.01) {
                const f = Math.min(vt * 0.34, Math.abs(jimp) * 0.5);
                const ux = tx / vt;
                const uy = ty / vt;
                const uz = tz / vt;
                a.vx += f * ux;
                a.vy += f * uy;
                a.vz += f * uz;
                b.vx -= f * ux;
                b.vy -= f * uy;
                b.vz -= f * uz;
              }
            }
          }
        }

      }

      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        if (b.asleep) continue;
        if (b.x < xMin) {
          b.x = xMin;
          if (b.vx < 0) b.vx = -b.vx * 0.3;
        } else if (b.x > xMax) {
          b.x = xMax;
          if (b.vx > 0) b.vx = -b.vx * 0.3;
        }
        if (b.z < 0) {
          b.z = 0;
          if (b.vz < 0) b.vz = -b.vz * 0.24;
        } else if (b.z > zMax) {
          b.z = zMax;
          if (b.vz > 0) b.vz = -b.vz * 0.24;
        }
        if (b.y < r) {
          b.y = r;
          const impact = Math.max(0, -b.vy);
          if (impact > 90) {
            b.vy = impact * 0.24;
            b.vx *= 0.9;
            b.vz *= 0.84;
          } else {
            b.vy = 0;
          }
          // 地板摩擦：落下的扭蛋慢慢停稳，不自转也不翻滚。
          b.vx *= 0.992;
          b.vz *= 0.985;
          if (Math.abs(b.vx) < 3.5) b.vx = 0;
          if (Math.abs(b.vz) < 3.5) b.vz = 0;
        }
        if (Math.abs(b.vx) < 18) b.vx *= 0.94;
        if (Math.abs(b.vy) < 28) b.vy *= 0.94;
        if (Math.abs(b.vz) < 14) b.vz *= 0.93;
        b.vx = clampValue(b.vx, -1700, 1700);
        b.vy = clampValue(b.vy, -2600, 2500);
        b.vz = clampValue(b.vz, -900, 900);
      }


      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        if (b.asleep) continue;
        if (Math.hypot(b.vx, b.vy, b.vz) < 14) {
          b.sleepHits += 1;
          if (b.sleepHits >= 34) {
            b.asleep = true;
            b.vx = 0;
            b.vy = 0;
            b.vz = 0;
          }
        } else {
          b.sleepHits = 0;
        }
      }
    }
  }

  function renderMachine() {
    const m = machine;
    if (!m) return;
    const half = (m.r * 2) / CAPSULE_FILL / 2;
    for (let i = 0; i < m.bodies.length; i++) {
      const b = m.bodies[i];
      const s = depthScale(b.z, m);
      const sy = depthFloorScreen(b.z, m) - b.y * s;
      b.node.style.transform =
        'translate3d(' + (b.x - half).toFixed(1) + 'px,' + (sy - half).toFixed(1) + 'px,0) ' +
        'scale(' + s.toFixed(3) + ')';
      b.node.style.zIndex = String(100 + Math.round(clampValue(b.z / m.D, 0, 1) * 780));
      const dim = Number((0.76 + 0.24 * clampValue(b.z / m.D, 0, 1)).toFixed(2));
      if (b.shownDim !== dim) {
        b.shownDim = dim;
        b.node.style.setProperty('--dim', String(dim));
      }
      const lift = clampValue((b.y - m.r) / (m.r * 3.2), 0, 1);
      const shA = (0.52 - lift * 0.32).toFixed(2);
      const shY = (7 + lift * 7).toFixed(1);
      const shB = (5 + lift * 8).toFixed(1);
      const shTag = shA + '|' + shY + '|' + shB;
      if (b.shownShadow !== shTag) {
        b.shownShadow = shTag;
        b.node.style.setProperty('--sh-a', shA);
        b.node.style.setProperty('--sh-y', shY + 'px');
        b.node.style.setProperty('--sh-b', shB + 'px');
      }
    }
    m.rail.style.setProperty('--claw-x', (m.clawX - m.W / 2).toFixed(1) + 'px');
  }

  function machineTick(ts) {
    const m = machine;
    if (!m || m.dead) return;
    const elapsed = (ts - m.lastTs) / 1000;
    m.lastTs = ts;
    const dt = clampValue(Number.isFinite(elapsed) ? elapsed : 0.016, 0, 0.1);
    if (!m.paused) updateDropIn(performance.now(), dt);
    if (!m.paused && !m.busy && !rollModal && !settingsModal) {
      let dir = 0;
      if (m.keys.has(-1) || m.hold === -1) dir -= 1;
      if (m.keys.has(1) || m.hold === 1) dir += 1;
      if (m.dragging) {
        m.clawX += (m.dragX - m.clawX) * Math.min(1, dt * 22);
        m.clawX = clampValue(m.clawX, m.minX, m.maxX);
      } else if (dir !== 0) {
        m.clawX = clampValue(m.clawX + dir * m.W * 0.62 * dt, m.minX, m.maxX);
      }
    }
    if (!m.paused) stepPhysics(dt);
    if (!m.paused) updateImpactFx(performance.now());
    if (!m.paused && m.sparkPendingUntil) {
      const now = performance.now();
      if (maxBodySpeed(m) < DROP_QUIET_SPEED * 1.15 || now >= m.sparkPendingUntil) {
        m.sparkPendingUntil = 0;
        spawnSparkBurst(m.W * 0.5, m.H * 0.58, 14);
      }
    }
    if (!m.paused && !m.busy) {
      m.idleSim += dt * 1000;
      if (m.idleSim > PILE_FREEZE_MS && maxBodySpeed(m) < DROP_QUIET_SPEED) freezePile();
    }
    renderMachine();
    m.raf = requestAnimationFrame(machineTick);
  }

  function openRollCall(options = {}) {
    if (rollModal) return;
    if (Date.now() - lastJudgeAt < 380) return;
    const student = getStudent(options.studentId) || pickNextStudent();
    if (!student) return;
    const keys = castKeys(currentCast());
    const key = options.capsuleKey && CAPSULES[options.capsuleKey] ? options.capsuleKey : keys[Math.floor(Math.random() * keys.length)];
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
      source: options.source || 'claw',
      capsuleKey: key,
      phase: 'pending'
    };
    renderRollModal();
    confetti.fire({ count: 46 });
  }

  function renderRollModal() {
    if (!rollModal || !modalRoot) return;
    modalRoot.innerHTML = rollModalHtml(rollModal);
    document.body.classList.add('modal-open');
    focusElement(modalRoot.querySelector('[data-action="judge-correct"]'));
  }

  function rollModalHtml() {
    const roll = rollModal;
    const student = getStudent(roll.studentId);
    const isPending = roll.phase === 'pending';
    const phase = isPending ? 'pending' : roll.phase === 'correct' ? 'correct' : 'wrong';
    const kicker = isPending ? '抓中扭蛋 · 请起立' : phase === 'correct' ? '回答正确' : '回答错误';
    const nameLen = Array.from(student.name).length;
    const longCls = nameLen > 8 ? ' roll-title--xlong' : nameLen > 4 ? ' roll-title--long' : '';
    const studentSkinSet = studentSkin(student.id);
    const hasStudentSkin = !!studentSkinSet;
    const sub = isPending
      ? '老师来判定'
      : phase === 'correct' ? '星星 +1' : '不扣分，下次再来';
    const capsuleHtml = `<div class="roll-capsule roll-capsule--${phase}${hasStudentSkin ? ' is-skinned' : ''}">${capsuleMarkup(roll.capsuleKey, 'roll-' + roll.capsuleKey, studentSkinSet ? studentSkinSet.setId : '')}${hasStudentSkin ? '<span class="roll-skin-badge">圣诞套装</span>' : ''}</div>`;
    const avatarHtml = isPending ? '' : `<span class="roll-avatar theme-${student.theme}">${esc(initialOf(student.name))}</span>`;
    const actionsHtml = isPending
      ? `<button type="button" class="btn btn--primary btn--wide" data-action="judge-correct">${icon('check')} 回答正确</button>
         <button type="button" class="btn btn--ghost btn--wide" data-action="judge-wrong">${icon('close')} 回答错误</button>`
      : `<button type="button" class="btn btn--primary btn--wide" data-action="close-modal">${icon('check')} 好的</button>`;
    return `<div class="modal-overlay roll-overlay is-${phase}">
      <div class="modal roll-modal is-${phase}" role="dialog" aria-modal="true" aria-labelledby="rollTitle" aria-describedby="rollSub" tabindex="-1">
        <div class="roll-capsule-slot">${capsuleHtml}${avatarHtml}</div>
        <p class="roll-kicker">${kicker}</p>
      <h2 class="roll-title${longCls}" id="rollTitle">${esc(student.name)}</h2>
        <p class="roll-sub" id="rollSub">${sub}</p>
        <div class="roll-actions">${actionsHtml}</div>
        <button type="button" class="roll-undo" data-action="undo-roll">${icon('undo')} 抓错了，撤销这次点名</button>
      </div>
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
    lastJudgedRoll = {
      studentId: student.id,
      eventIds: modal.eventIds.concat(event.id),
      capsuleKey: modal.capsuleKey,
      verdict
    };
    modal.phase = 'judged';
    lastJudgeAt = Date.now();
    saveState();
    closeModal({ silent: true });
    resetCapsulePool();
    syncHeaderStats();
    focusElement($('#dropClawBtn', appEl));
    if (verdict === 'correct') {
      confetti.fire({ count: 84 });
      showToast(student.name + ' 回答正确 +1 颗星', {
        tone: 'success',
        icon: 'star',
        action: { label: '撤销', action: 'undo-last-roll', icon: 'undo' }
      });
    } else {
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
    const student = getStudent(modal.studentId);
    if (student) {
      const ids = new Set(modal.eventIds);
      student.history = student.history.filter((e) => !ids.has(e.id));
    }
    modal.phase = 'judged';
    closeModal({ silent: true });
    lastJudgeAt = 0;
    saveState();
    syncHeaderStats();
    focusElement($('#dropClawBtn', appEl));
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
    focusElement($('#dropClawBtn', appEl));
    showToast(removedDelta > 0 ? '已撤销，退回 ' + removedDelta + ' 颗星' : '已撤销这次点名', {
      tone: 'dark',
      icon: 'undo'
    });
  }

  function reshuffleCast() {
    if (activeRoute.name !== 'claw' || rollModal || settingsModal) return;
    if (machine && (machine.busy || machine.paused)) return;
    clawCastIndex = (clawCastIndex + 1) % CLAW_CASTS.length;
    forgetLastJudgedRoll();
    lastJudgeAt = 0;
    if (machine) {
      resetClawState(true);
      mAfterReshuffle();
      showToast('换了一批扭蛋', { tone: 'dark', icon: 'dice', duration: 2200 });
    } else {
      renderApp({ keepScroll: true });
    }
  }

  function mAfterReshuffle() {
    if (!machine) return;
    machine.bodies = [];
    machine.field.innerHTML = '';
    machine.clawX = clampValue(machine.W / 2, machine.minX, machine.maxX);
    updateCastKicker();
    initPile(buildPileKeys(currentCast(), machine.pileSize));
    machine.idleSince = performance.now();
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
    return `<div class="confirm-card" role="alertdialog" aria-labelledby="confirmTitle" aria-describedby="confirmText" tabindex="-1">
      <span class="confirm-icon">${icon('trash')}</span>
      <h4 id="confirmTitle">清空全部积分？</h4>
      <p id="confirmText">所有同学的星星、记录和已兑换的装扮都会清零，无法撤销。名单和班级保留。</p>
      <div class="confirm-actions">
        <button type="button" class="btn btn--ghost btn--small" data-action="cancel-clear">先不了</button>
        <button type="button" class="btn btn--danger btn--small" data-action="confirm-clear">清空积分</button>
      </div>
    </div>`;
  }

  function developerPanelHtml() {
    const devStudent = getStudent(developerStudentId || (state.students[0] && state.students[0].id));
    if (!devStudent) return '';
    const skinSetId = Object.keys(SKIN_SETS)[0] || 'xmas';
    const skinOwned = !!state.skins[devStudent.id];
    return `<section class="dev-panel" aria-labelledby="devTitle">
      <div class="dev-toolbar">
        <h3 id="devTitle">开发者模式</h3>
        <button type="button" class="btn btn--ghost btn--small" data-action="close-developer">关闭</button>
      </div>
      <div class="dev-student-row">
        <label class="dev-field">选择同学
          <select id="devStudentSelect">${state.students.map((s) => `<option value="${esc(s.id)}" ${s.id === devStudent.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
        </label>
        <label class="dev-field">积分数
          <input class="dev-points-input" type="number" id="devPointsInput" min="0" step="1" value="${devStudent.points}">
        </label>
        <label class="dev-skin-toggle"><input type="checkbox" id="devSkinInput" ${skinOwned ? 'checked' : ''}>拥有皮肤（${esc((SKIN_SETS[skinSetId] && SKIN_SETS[skinSetId].name) || skinSetId)}）</label>
        <button type="button" class="btn btn--primary btn--small" data-action="save-dev-student">保存修改</button>
      </div>
    </section>`;
  }

  function settingsModalHtml() {
    return `<div class="modal-overlay settings-overlay">
      <div class="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settingsTitle" tabindex="-1">
        <div class="modal-head">
          <h2 id="settingsTitle" tabindex="0">老师设置</h2>
          <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭设置">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <label class="field">
            <span>班级名称</span>
            <input type="text" id="classNameInput" maxlength="16" value="${esc(state.className)}" autocomplete="off">
          </label>
          <div id="devPanelSlot" hidden></div>
          <label class="field">
            <span class="field-label-row"><span>学生名单</span><span id="rosterCount" class="field-counter">${rosterCount()} / ${STUDENT_COUNT}</span></span>
            <textarea id="rosterInput" rows="9" spellcheck="false">${esc(state.students.map((s) => s.name).join('\n'))}</textarea>
            <span class="field-hint">每行一个名字，顺序就是名单顺序。必须是 ${STUDENT_COUNT} 位。</span>
            <span id="rosterError" class="field-error" hidden></span>
          </label>
        </div>
        <div id="confirmBox"></div>
        <div class="modal-foot" id="settingsFoot">
          <button type="button" class="btn btn--danger-ghost" data-action="ask-clear">${icon('trash')} 清空全部积分</button>
          <div class="modal-foot-right">
            <button type="button" class="btn btn--ghost" data-action="close-modal">取消</button>
            <button type="button" class="btn btn--primary" data-action="save-roster">${icon('check')} 保存</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function unlockDeveloperMode() {
    const password = window.prompt('请输入开发者密码');
    if (password !== 'Ql100310') {
      if (password !== null) showToast('密码错误', { tone: 'dark' });
      return;
    }
    developerMode = true;
    developerStudentId = developerStudentId || (state.students[0] && state.students[0].id);
    const panel = $('#devPanelSlot');
    panel.innerHTML = developerPanelHtml();
    panel.hidden = false;
    $('#devStudentSelect')?.focus();
    showToast('开发者模式已开启', { tone: 'success', icon: 'check' });
  }

  function closeDeveloperMode() {
    developerMode = false;
    const panel = $('#devPanelSlot');
    panel.hidden = true;
    panel.replaceChildren();
    $('#settingsTitle')?.focus();
  }

  function saveDevStudent() {
    if (!developerMode) return;
    const select = $('#devStudentSelect');
    const pointsInput = $('#devPointsInput');
    const skinInput = $('#devSkinInput');
    const student = getStudent(select ? select.value : developerStudentId);
    if (!student) return;
    const points = Math.max(0, Math.round(Number(pointsInput && pointsInput.value) || 0));
    student.points = points;
    const setId = Object.keys(SKIN_SETS)[0] || 'xmas';
    if (skinInput && skinInput.checked) state.skins[student.id] = { setId, ownerId: student.id, at: Date.now() };
    else if (state.skins) delete state.skins[student.id];
    developerStudentId = student.id;
    saveState();
    pointsInput.value = points;
    if (activeRoute.name === 'claw') syncHeaderStats();
    else renderApp({ keepScroll: true, keepSettings: true });
    showToast('开发者修改已保存', { tone: 'success', icon: 'check' });
  }

  function openSettingsModal(options = {}) {
    forgetLastJudgedRoll();
    if (machine) {
      machine.paused = true;
      machine.keys.clear();
      machine.hold = 0;
      machine.holdId = null;
      machine.dragging = false;
      machine.dragId = null;
    }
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
    showToast('名单已保存', { tone: 'success', icon: 'check' });
  }

  function applyClearPoints() {
    if (!settingsModal || settingsModal.confirm !== 'clear') return;
    state.students.forEach((student) => {
      student.points = 0;
      student.history = [];
    });
    state.skins = {};
    lastJudgedRoll = null;
    lastJudgeAt = 0;
    saveState();
    forgetLastJudgedRoll();
    closeModal({ silent: true });
    renderApp({ keepScroll: true });
    showToast('星星、记录和装扮都已清空', { tone: 'dark', icon: 'undo' });
  }

  // ============================================================
  // 6. 事件绑定与初始化
  // ============================================================

  function setSort(sort) {
    if (sort !== 'roster' && sort !== 'points') return;
    pointsUi.sort = sort;
    renderStudentGrid();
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
      case 'close-developer':
        closeDeveloperMode();
        break;
      case 'save-dev-student':
        saveDevStudent();
        break;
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
      case 'drop-claw':
        dropClaw();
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
      case 'shop-pick-student':
        shopUi.studentId = el ? el.dataset.student : null;
        renderApp({ keepScroll: true });
        focusElement($(`[data-action="shop-pick-student"][data-student="${shopUi.studentId}"]`));
        break;
      case 'redeem-skin':
        redeemSkin();
        break;
      default:
        break;
    }
  }

  function onRouteChange() {
    if (rollModal || settingsModal) closeModal({ fromNav: true, silent: true });
    forgetLastJudgedRoll();
    renderApp();
  }

  function bindEvents() {
    let settingsTitleClicks = 0;
    let settingsTitleTimer = 0;
    document.addEventListener('click', (event) => {
      const overlay = event.target && event.target.classList ? event.target.classList.contains('modal-overlay') : false;
      if (overlay) {
        closeModal();
        return;
      }
      const actionEl = event.target.closest ? event.target.closest('[data-action]') : null;
      const titleEl = event.target.closest ? event.target.closest('#settingsTitle') : null;
      if (titleEl && !developerMode) {
        settingsTitleClicks += 1;
        window.clearTimeout(settingsTitleTimer);
        settingsTitleTimer = window.setTimeout(() => { settingsTitleClicks = 0; }, 1200);
        if (settingsTitleClicks >= 5) {
          settingsTitleClicks = 0;
          unlockDeveloperMode();
        }
      }
      if (!actionEl) return;
      if (actionEl.disabled) return;
      event.preventDefault();
      handleAction(actionEl.dataset.action, actionEl);
    });

    document.addEventListener('change', (event) => {
      if (event.target.id !== 'devStudentSelect' || !developerMode) return;
      const student = getStudent(event.target.value);
      if (!student) return;
      developerStudentId = student.id;
      $('#devPointsInput').value = student.points;
      $('#devSkinInput').checked = !!state.skins[student.id];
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

    document.addEventListener('pointerdown', (event) => {
      const btn = event.target && event.target.closest ? event.target.closest('[data-claw-move]') : null;
      if (!btn || !machine || machine.busy || machine.paused || rollModal || settingsModal) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      machine.hold = Number(btn.dataset.clawMove) || 0;
      machine.holdId = event.pointerId;
      btn.classList.add('is-held');
      try { btn.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
    });

    const releaseHold = (event) => {
      if (!machine) return;
      if (event && machine.holdId != null && event.pointerId != null && event.pointerId !== machine.holdId) return;
      machine.hold = 0;
      machine.holdId = null;
      $$('.claw-key.is-held').forEach((el) => el.classList.remove('is-held'));
    };
    window.addEventListener('pointerup', releaseHold);
    window.addEventListener('pointercancel', releaseHold);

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
      }
      if (event.key === 'Tab' && (rollModal || settingsModal)) {
        trapFocus(event);
        return;
      }
      if (!machine || rollModal || settingsModal || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      const tag = target && target.tagName ? target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) return;
      const key = event.key;
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        event.preventDefault();
        if (!machine.busy && !machine.paused) machine.keys.add(-1);
        return;
      }
      if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        event.preventDefault();
        if (!machine.busy && !machine.paused) machine.keys.add(1);
        return;
      }
      if (key === ' ' || key === 'Spacebar' || key === 'Enter') {
        if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return;
        event.preventDefault();
        if (!event.repeat && !machine.busy && !machine.paused) dropClaw();
      }
    });

    document.addEventListener('keyup', (event) => {
      if (!machine) return;
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') machine.keys.delete(-1);
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') machine.keys.delete(1);
    });

    window.addEventListener('blur', () => {
      if (!machine) return;
      machine.keys.clear();
      machine.hold = 0;
      machine.holdId = null;
      $$('.claw-key.is-held').forEach((el) => el.classList.remove('is-held'));
      machine.dragging = false;
      machine.dragId = null;
    });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      if (!machine || rollModal || settingsModal) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!machine || rollModal || settingsModal || activeRoute.name !== 'claw' || machine.busy) return;
        initMachine({ instant: true });
      }, 180);
    });

    window.addEventListener('hashchange', onRouteChange);
  }

  function init() {
    state = loadState();
    saveState();
    bindEvents();
    renderApp();
  }

  init();
})();
