/* 星斗抓抓机 · 36 位原创斗士头像（220×220 内联 SVG 片段，由 app.js 包上 <svg>）
 * 全部是圆滚滚的电玩斗士，粗描边 + 高饱和撞色，像机台里待抓的星降盲盒。
 */
(function () {
  'use strict';

  const INK = '#0b1233';
  const CREAM = '#fff8e6';
  const WHITE = '#ffffff';
  const YELLOW = '#ffd21f';
  const RED = '#ff3347';
  const CYAN = '#23ddff';
  const BLUE = '#2f7bff';
  const LIME = '#8cff3c';
  const GREEN = '#35c759';
  const PURPLE = '#a45cff';
  const PINK = '#ff5fb0';
  const ORANGE = '#ff8a1f';
  const GOLD = '#ffb41f';

  function o(w) {
    w = w == null ? 7 : w;
    return 'fill="none" stroke="' + INK + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"';
  }
  function f(c, w) {
    w = w == null ? 7 : w;
    return 'fill="' + c + '" stroke="' + INK + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"';
  }
  function starD(cx, cy, outer, inner, n, rot) {
    n = n || 5;
    inner = inner || outer * 0.46;
    rot = rot == null ? -Math.PI / 2 : rot;
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? inner : outer;
      const a = rot + i * Math.PI / n;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1);
    }
    return d + 'Z';
  }
  function star(cx, cy, outer, fill, sw, n) {
    return '<path d="' + starD(cx, cy, outer, outer * 0.46, n || 5) + '" ' + f(fill, sw == null ? 6 : sw) + '/>';
  }
  function bolt(cx, cy, h, fill, sw) {
    const w = h * 0.56;
    return '<path d="M' + (cx + w * 0.16) + ' ' + (cy - h * 0.55) + ' L' + (cx - w * 0.55) + ' ' + (cy + h * 0.05) +
      ' L' + (cx - w * 0.04) + ' ' + (cy + h * 0.05) + ' L' + (cx - w * 0.14) + ' ' + (cy + h * 0.55) +
      ' L' + (cx + w * 0.55) + ' ' + (cy - h * 0.1) + ' L' + (cx + w * 0.05) + ' ' + (cy - h * 0.1) + ' Z" ' + f(fill || YELLOW, sw == null ? 5 : sw) + '/>';
  }
  function torso(fill, shade, emblem) {
    return '<path d="M28 222 C28 178 58 148 110 148 C162 148 192 178 192 222 Z" ' + f(fill, 8) + '/>' +
      '<path d="M146 158 C170 170 184 192 186 222 L154 222 C158 194 152 172 146 158 Z" fill="' + shade + '" opacity=".58"/>' +
      (emblem || '');
  }
  function emblem(fill) {
    return star(110, 187, 18, fill || YELLOW, 5);
  }

  // 五官统一画在 (110, ~96) 的处理中心，使用 eyePair / mouth。
  function eyeBase(cx, cy, color, pupil, sw) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="15" ry="17" fill="' + (color || CREAM) + '" stroke="' + INK + '" stroke-width="' + (sw || 6) + '"/>' +
      '<circle cx="' + (cx + 2) + '" cy="' + (cy + 2) + '" r="6.2" fill="' + (pupil || INK) + '"/>' +
      '<circle cx="' + (cx - 3) + '" cy="' + (cy - 4) + '" r="2.6" fill="#fff"/>';
  }
  function brows(y, gap, raised) {
    const lx = 110 - gap, rx = 110 + gap;
    if (raised) {
      return '<path d="M' + (lx - 17) + ' ' + (y - 24) + ' Q' + (lx - 2) + ' ' + (y - 36) + ' ' + (lx + 13) + ' ' + (y - 28) + '" ' + o(7) + '/>' +
        '<path d="M' + (rx + 17) + ' ' + (y - 24) + ' Q' + (rx + 2) + ' ' + (y - 36) + ' ' + (rx - 13) + ' ' + (y - 28) + '" ' + o(7) + '/>';
    }
    return '<path d="M' + (lx - 18) + ' ' + (y - 24) + ' L' + (lx + 10) + ' ' + (y - 15) + '" ' + o(7) + '/>' +
      '<path d="M' + (rx + 18) + ' ' + (y - 24) + ' L' + (rx - 10) + ' ' + (y - 15) + '" ' + o(7) + '/>';
  }
  function eyes(style, opts) {
    opts = opts || {};
    const x = 110;
    const y = opts.y == null ? 97 : opts.y;
    const gap = opts.gap == null ? 25 : opts.gap;
    const pupil = opts.pupil;
    if (style === 'happy') {
      return '<path d="M' + (x - gap - 16) + ' ' + (y + 6) + ' Q' + (x - gap) + ' ' + (y - 14) + ' ' + (x - gap + 16) + ' ' + (y + 6) + '" ' + o(8) + '/>' +
        '<path d="M' + (x + gap - 16) + ' ' + (y + 6) + ' Q' + (x + gap) + ' ' + (y - 14) + ' ' + (x + gap + 16) + ' ' + (y + 6) + '" ' + o(8) + '/>';
    }
    if (style === 'dot') {
      return '<ellipse cx="' + (x - gap) + '" cy="' + y + '" rx="8" ry="10" fill="' + INK + '"/><circle cx="' + (x - gap - 3) + '" cy="' + (y - 4) + '" r="2.8" fill="#fff"/>' +
        '<ellipse cx="' + (x + gap) + '" cy="' + y + '" rx="8" ry="10" fill="' + INK + '"/><circle cx="' + (x + gap - 3) + '" cy="' + (y - 4) + '" r="2.8" fill="#fff"/>';
    }
    if (style === 'glow') {
      const glow = opts.glow || '#ffe94a';
      return '<ellipse cx="' + (x - gap) + '" cy="' + y + '" rx="17" ry="19" fill="#0b1028" stroke="' + INK + '" stroke-width="5"/>' +
        '<ellipse cx="' + (x + gap) + '" cy="' + y + '" rx="17" ry="19" fill="#0b1028" stroke="' + INK + '" stroke-width="5"/>' +
        '<circle cx="' + (x - gap + 2) + '" cy="' + (y + 2) + '" r="7" fill="' + glow + '"/><circle cx="' + (x + gap - 2) + '" cy="' + (y + 2) + '" r="7" fill="' + glow + '"/>' +
        '<circle cx="' + (x - gap) + '" cy="' + (y - 1) + '" r="2.2" fill="#fff"/><circle cx="' + (x + gap - 4) + '" cy="' + (y - 1) + '" r="2.2" fill="#fff"/>' +
        (opts.brows ? brows(y, gap) : '');
    }
    if (style === 'angry') {
      return '<ellipse cx="' + (x - gap) + '" cy="' + (y + 3) + '" rx="15" ry="15" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="6"/>' +
        '<ellipse cx="' + (x + gap) + '" cy="' + (y + 3) + '" rx="15" ry="15" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="6"/>' +
        '<circle cx="' + (x - gap + 3) + '" cy="' + (y + 4) + '" r="6" fill="' + (pupil || INK) + '"/><circle cx="' + (x + gap - 3) + '" cy="' + (y + 4) + '" r="6" fill="' + (pupil || INK) + '"/>' +
        '<circle cx="' + (x - gap) + '" cy="' + (y - 1) + '" r="2.4" fill="#fff"/><circle cx="' + (x + gap - 5) + '" cy="' + (y - 1) + '" r="2.4" fill="#fff"/>' +
        '<path d="M' + (x - gap - 20) + ' ' + (y - 16) + ' L' + (x - gap + 14) + ' ' + (y - 6) + '" ' + o(8) + '/>' +
        '<path d="M' + (x + gap + 20) + ' ' + (y - 16) + ' L' + (x + gap - 14) + ' ' + (y - 6) + '" ' + o(8) + '/>';
    }
    if (style === 'visor') {
      const glow = opts.glow || CYAN;
      const band = opts.band || INK;
      return '<rect x="' + (x - 56) + '" y="' + (y - 20) + '" width="112" height="38" rx="19" fill="' + band + '" stroke="' + INK + '" stroke-width="6"/>' +
        '<rect x="' + (x - 44) + '" y="' + (y - 11) + '" width="88" height="20" rx="10" fill="' + glow + '"/>' +
        '<path d="M' + (x - 30) + ' ' + y + ' h18 M' + (x + 12) + ' ' + y + ' h18" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M' + (x - 38) + ' ' + (y - 6) + ' h16" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>';
    }
    if (style === 'alien') {
      return '<g transform="rotate(-14 ' + (x - gap) + ' ' + y + ')"><ellipse cx="' + (x - gap) + '" cy="' + y + '" rx="16" ry="24" fill="' + INK + '" stroke="' + INK + '" stroke-width="4"/><circle cx="' + (x - gap - 3) + '" cy="' + (y - 9) + '" r="4" fill="#fff"/></g>' +
        '<g transform="rotate(14 ' + (x + gap) + ' ' + y + ')"><ellipse cx="' + (x + gap) + '" cy="' + y + '" rx="16" ry="24" fill="' + INK + '" stroke="' + INK + '" stroke-width="4"/><circle cx="' + (x + gap - 3) + '" cy="' + (y - 9) + '" r="4" fill="#fff"/></g>';
    }
    if (style === 'skull') {
      const glow = opts.glow || '#ff3b4e';
      return '<path d="M' + (x - gap - 22) + ' ' + (y - 6) + ' Q' + (x - gap - 4) + ' ' + (y - 22) + ' ' + (x - gap + 16) + ' ' + (y - 8) + ' Q' + (x - gap + 18) + ' ' + (y + 16) + ' ' + (x - gap - 4) + ' ' + (y + 17) + ' Q' + (x - gap - 20) + ' ' + (y + 12) + ' ' + (x - gap - 22) + ' ' + (y - 6) + ' Z" fill="' + INK + '"/>' +
        '<path d="M' + (x + gap + 22) + ' ' + (y - 6) + ' Q' + (x + gap + 4) + ' ' + (y - 22) + ' ' + (x + gap - 16) + ' ' + (y - 8) + ' Q' + (x + gap - 18) + ' ' + (y + 16) + ' ' + (x + gap + 4) + ' ' + (y + 17) + ' Q' + (x + gap + 20) + ' ' + (y + 12) + ' ' + (x + gap + 22) + ' ' + (y - 6) + ' Z" fill="' + INK + '"/>' +
        '<circle cx="' + (x - gap) + '" cy="' + (y + 1) + '" r="6.5" fill="' + glow + '"/><circle cx="' + (x + gap) + '" cy="' + (y + 1) + '" r="6.5" fill="' + glow + '"/>' +
        '<circle cx="' + (x - gap - 2) + '" cy="' + (y - 2) + '" r="2" fill="#fff"/><circle cx="' + (x + gap - 2) + '" cy="' + (y - 2) + '" r="2" fill="#fff"/>';
    }
    if (style === 'one') {
      const glow = opts.glow || YELLOW;
      return '<circle cx="' + x + '" cy="' + y + '" r="27" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="7"/>' +
        '<circle cx="' + (x + 2) + '" cy="' + (y + 2) + '" r="13" fill="' + glow + '" stroke="' + INK + '" stroke-width="5"/>' +
        '<circle cx="' + (x + 3) + '" cy="' + (y + 2) + '" r="5" fill="' + INK + '"/><circle cx="' + (x - 7) + '" cy="' + (y - 8) + '" r="4" fill="#fff"/>';
    }
    if (style === 'starry') {
      return star(x - gap, y, 25, YELLOW, 5) + star(x + gap, y, 25, YELLOW, 5) +
        '<path d="M' + (x - 6) + ' ' + (y - 2) + ' H' + (x + 6) + '" ' + o(6) + '/>' +
        '<path d="M' + (x - gap - 3) + ' ' + (y - 6) + ' l8 0" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M' + (x + gap - 5) + ' ' + (y - 6) + ' l8 0" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';
    }
    // normal
    return eyeBase(x - gap, y, CREAM, pupil) + eyeBase(x + gap, y, CREAM, pupil) + (opts.brows ? brows(y, gap, opts.raised) : '');
  }
  function mouth(style, opts) {
    opts = opts || {};
    const x = opts.x == null ? 110 : opts.x;
    const y = opts.y == null ? 132 : opts.y;
    if (style === 'smile') return '<path d="M' + (x - 18) + ' ' + (y - 3) + ' Q' + x + ' ' + (y + 14) + ' ' + (x + 18) + ' ' + (y - 3) + '" ' + o(7) + '/>';
    if (style === 'smirk') return '<path d="M' + (x - 18) + ' ' + (y + 1) + ' Q' + (x + 2) + ' ' + (y + 15) + ' ' + (x + 22) + ' ' + (y - 6) + '" ' + o(7) + '/>';
    if (style === 'flat') return '<path d="M' + (x - 16) + ' ' + (y + 2) + ' H' + (x + 16) + '" ' + o(7) + '/>';
    if (style === 'tiny') return '<path d="M' + (x - 8) + ' ' + y + ' Q' + x + ' ' + (y + 8) + ' ' + (x + 8) + ' ' + y + '" ' + o(6) + '/>';
    if (style === 'open') {
      return '<path d="M' + (x - 19) + ' ' + (y - 5) + ' Q' + x + ' ' + (y + 25) + ' ' + (x + 19) + ' ' + (y - 5) + ' Z" ' + f('#320b21', 6) + '/>' +
        '<path d="M' + (x - 9) + ' ' + (y + 8) + ' Q' + x + ' ' + (y + 19) + ' ' + (x + 9) + ' ' + (y + 8) + ' Z" fill="' + PINK + '"/>';
    }
    if (style === 'fang') {
      return '<path d="M' + (x - 17) + ' ' + (y - 4) + ' Q' + x + ' ' + (y + 18) + ' ' + (x + 17) + ' ' + (y - 4) + ' Z" ' + f('#320b21', 6) + '/>' +
        '<path d="M' + (x - 10) + ' ' + (y - 2) + ' l4 10 l4 -10 Z M' + (x + 2) + ' ' + (y - 2) + ' l4 10 l4 -10 Z" fill="' + CREAM + '"/>';
    }
    if (style === 'grin') {
      return '<path d="M' + (x - 27) + ' ' + (y - 7) + ' Q' + x + ' ' + (y + 28) + ' ' + (x + 27) + ' ' + (y - 7) + ' Z" ' + f(CREAM, 6) + '/>' +
        '<path d="M' + (x - 19) + ' ' + (y + 3) + ' Q' + x + ' ' + (y + 12) + ' ' + (x + 19) + ' ' + (y + 3) + '" ' + o(4) + '/>' +
        '<path d="M' + (x - 8) + ' ' + (y - 3) + ' V' + (y + 8) + ' M' + (x + 8) + ' ' + (y - 3) + ' V' + (y + 8) + '" ' + o(3.5) + '/>';
    }
    if (style === 'toothy') {
      return '<path d="M' + (x - 28) + ' ' + (y - 7) + ' H' + (x + 28) + ' V' + (y + 14) + ' Q' + x + ' ' + (y + 26) + ' ' + (x - 28) + ' ' + (y + 14) + ' Z" ' + f(CREAM, 6) + '/>' +
        '<path d="M' + (x - 10) + ' ' + (y - 6) + ' V' + (y + 18) + ' M' + (x + 10) + ' ' + (y - 6) + ' V' + (y + 18) + ' M' + (x - 27) + ' ' + (y + 6) + ' H' + (x + 27) + '" ' + o(4) + '/>';
    }
    return '';
  }
  function blush(cy, gap, color) {
    return '<ellipse cx="' + (110 - gap) + '" cy="' + (cy || 118) + '" rx="11" ry="6" fill="' + (color || '#ff8fa6') + '" opacity=".7"/>' +
      '<ellipse cx="' + (110 + gap) + '" cy="' + (cy || 118) + '" rx="11" ry="6" fill="' + (color || '#ff8fa6') + '" opacity=".7"/>';
  }
  function spark(cx, cy, s, color) {
    return '<path d="M' + cx + ' ' + (cy - s) + ' Q' + (cx + s * 0.22) + ' ' + (cy - s * 0.22) + ' ' + (cx + s) + ' ' + cy + ' Q' + (cx + s * 0.22) + ' ' + (cy + s * 0.22) + ' ' + cx + ' ' + (cy + s) + ' Q' + (cx - s * 0.22) + ' ' + (cy + s * 0.22) + ' ' + (cx - s) + ' ' + cy + ' Q' + (cx - s * 0.22) + ' ' + (cy - s * 0.22) + ' ' + cx + ' ' + (cy - s) + ' Z" fill="' + (color || YELLOW) + '"/>';
  }
  function head(cx, cy, r, fill) {
    cx = cx == null ? 110 : cx; cy = cy == null ? 98 : cy; r = r == null ? 52 : r;
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + f(fill, 8) + '/>';
  }
  function ears(fill, y, dx) {
    y = y == null ? 108 : y; dx = dx == null ? 56 : dx;
    return '<circle cx="' + (110 - dx) + '" cy="' + y + '" r="12" ' + f(fill, 7) + '/><circle cx="' + (110 + dx) + '" cy="' + y + '" r="12" ' + f(fill, 7) + '/>';
  }

  const H = {};

  // 01 火花 —— 闪电刺头少年
  H.spark = function () {
    return '<path d="M56 88 L38 34 L76 56 L86 16 L112 48 L140 12 L150 54 L188 32 L164 88 Z" ' + f(YELLOW, 8) + '/>' +
      '<path d="M86 16 L92 40 L112 48 L104 24 Z" fill="' + ORANGE + '"/>' +
      torso(BLUE, '#123fae', emblem(YELLOW)) +
      head(110, 98, 52, '#ffd6a6') + ears('#ffd6a6', 108, 54) +
      eyes('normal', { brows: true, pupil: INK, raised: false }) + mouth('grin', { y: 134 }) +
      '<path d="M63 116 l7 4 M64 127 l7 4 M157 116 l-7 4 M156 127 l-7 4" ' + o(4.5) + '/>' +
      bolt(186, 158, 58, YELLOW, 6) + bolt(32, 166, 46, ORANGE, 6) +
      spark(164, 62, 10, WHITE);
  };

  // 02 铁头 —— 戴安全帽的大块头
  H.tank = function () {
    return torso('#1f4fd8', '#0d2a8f', emblem(YELLOW)) +
      '<path d="M18 220 C16 188 38 166 68 160 L84 190 L52 212 Z" ' + f(YELLOW, 7) + '/>' +
      '<path d="M202 220 C204 188 182 166 152 160 L136 190 L168 212 Z" ' + f(YELLOW, 7) + '/>' +
      ears('#ffd2a0', 108, 60) +
      '<rect x="56" y="50" width="108" height="106" rx="36" ' + f('#ffd2a0', 8) + '/>' +
      eyes('angry', { y: 102 }) + mouth('toothy', { y: 132 }) +
      '<path d="M50 94 C48 50 74 26 110 26 C146 26 172 50 170 94 L152 94 C152 66 136 52 110 52 C84 52 68 66 68 94 Z" ' + f(YELLOW, 8) + '/>' +
      '<path d="M94 26 L110 6 L126 26 Z" ' + f(RED, 7) + '/>' +
      '<circle cx="78" cy="58" r="6" fill="' + INK + '"/><circle cx="142" cy="58" r="6" fill="' + INK + '"/><circle cx="66" cy="82" r="5" fill="' + INK + '"/><circle cx="154" cy="82" r="5" fill="' + INK + '"/>' +
      '<path d="M76 146 l12 5 M144 146 l-12 5" ' + o(5) + '/>';
  };

  // 03 霓虹 —— 紫兜帽霓虹忍者
  H.neon = function () {
    return torso('#2a166b', '#140a3c', emblem(CYAN)) +
      '<path d="M46 146 C32 94 52 36 110 30 C168 36 188 94 174 146 C154 160 66 160 46 146 Z" ' + f('#7b2cff', 8) + '/>' +
      '<circle cx="110" cy="102" r="48" ' + f('#ffd6a6', 8) + '/>' +
      '<path d="M70 132 C46 88 58 36 110 30 C162 36 174 88 150 132 L136 122 C154 88 144 58 110 58 C76 58 66 88 84 122 Z" ' + f('#7b2cff', 8) + '/>' +
      '<path d="M76 66 Q92 46 114 42" ' + o(5) + ' stroke="' + CYAN + '"/>' +
      eyes('visor', { y: 100, glow: CYAN }) +
      '<path d="M64 132 Q110 150 156 132 L168 156 Q110 180 52 156 Z" ' + f(PINK, 8) + '/>' +
      '<path d="M152 152 Q190 156 204 182 Q178 188 158 172 Z" ' + f(PINK, 7) + '/>' +
      spark(42, 78, 9, CYAN) + spark(178, 132, 8, YELLOW);
  };

  // 04 阿飞 —— 反戴帽子的滑板少年
  H.skater = function () {
    return torso('#ff8a1f', '#c25800', emblem(CREAM)) +
      '<path d="M60 94 C48 80 50 60 62 50 L72 84 Z" ' + f('#5b2c1a', 7) + '/>' +
      '<path d="M160 94 C172 80 170 60 158 50 L148 84 Z" ' + f('#5b2c1a', 7) + '/>' +
      head(110, 99, 52, '#ffd2a2') +
      eyes('normal', { pupil: INK, raised: true, brows: false }) + mouth('smirk', { y: 133 }) +
      '<circle cx="70" cy="126" r="3" fill="' + INK + '"/><circle cx="79" cy="132" r="3" fill="' + INK + '"/>' +
      '<circle cx="150" cy="126" r="3" fill="' + INK + '"/><circle cx="141" cy="132" r="3" fill="' + INK + '"/>' +
      '<path d="M56 84 C56 42 82 26 112 26 C144 26 168 46 166 84 Q110 66 56 84 Z" ' + f(BLUE, 8) + '/>' +
      '<path d="M150 74 Q186 76 202 98 Q176 102 148 90 Z" ' + f(RED, 8) + '/>' +
      star(116, 56, 17, YELLOW, 5) +
      '<path d="M166 150 L184 132 L196 142 L178 160 Z" ' + f(RED, 6) + '/>';
  };

  // 05 电波 —— 戴耳机的电音 DJ
  H.wave = function () {
    return '<path d="M44 104 C38 48 72 22 110 22 C148 22 182 48 176 104" fill="none" stroke="' + INK + '" stroke-width="17" stroke-linecap="round"/>' +
      '<path d="M44 104 C38 48 72 22 110 22 C148 22 182 48 176 104" fill="none" stroke="' + YELLOW + '" stroke-width="8" stroke-linecap="round"/>' +
      '<rect x="26" y="84" width="34" height="52" rx="15" ' + f(YELLOW, 8) + '/><rect x="160" y="84" width="34" height="52" rx="15" ' + f(YELLOW, 8) + '/>' +
      '<circle cx="43" cy="110" r="10" fill="' + CYAN + '" stroke="' + INK + '" stroke-width="5"/><circle cx="177" cy="110" r="10" fill="' + CYAN + '" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M60 82 L50 42 L82 58 L94 26 L112 52 L136 24 L146 58 L174 44 L160 86 Z" ' + f(CYAN, 8) + '/>' +
      torso('#1aa9e0', '#08708f', emblem(PINK)) +
      head(110, 100, 52, '#ffd6a6') +
      eyes('normal', { pupil: '#147f9c', raised: true }) + mouth('grin', { y: 133 }) +
      '<path d="M60 128 Q72 142 84 130" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M24 152 q12 16 0 34 M196 152 q-12 16 0 34" ' + o(6) + ' stroke="' + CYAN + '"/>' +
      '<path d="M170 46 l16 8 -4 14 14 5" fill="none" stroke="' + PINK + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  };

  // 06 阿炸 —— 头顶护目镜的爆破小子
  H.boom = function () {
    return torso('#ff8a1f', '#b84f00', emblem(YELLOW)) +
      '<path d="M62 62 L48 38 L76 48 L90 28 L106 50 Z M114 50 L132 28 L146 48 L174 38 L158 64 Z" ' + f('#7a2d12', 7) + '/>' +
      head(110, 100, 52, '#ffd6a6') +
      '<path d="M56 84 Q110 58 164 84 L160 102 Q110 80 60 102 Z" ' + f(RED, 7) + '/>' +
      '<path d="M58 88 Q34 92 26 112 L38 120 Q48 104 64 100 Z" ' + f(RED, 6) + '/>' +
      '<rect x="50" y="52" width="120" height="12" rx="6" fill="#5a2a0a" stroke="' + INK + '" stroke-width="6"/>' +
      '<circle cx="86" cy="58" r="18" fill="' + CYAN + '" stroke="' + INK + '" stroke-width="7"/><path d="M76 50 l10 -5" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="134" cy="58" r="18" fill="' + CYAN + '" stroke="' + INK + '" stroke-width="7"/><path d="M124 50 l10 -5" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
      eyes('normal', { y: 102, brows: true, pupil: INK }) + mouth('grin', { y: 136 }) +
      '<circle cx="190" cy="164" r="30" ' + f('#1a2140', 8) + '/>' +
      '<path d="M172 148 Q180 140 192 138" fill="none" stroke="#5a6aa0" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M182 136 Q184 116 204 118" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' +
      spark(204, 114, 13, YELLOW) + spark(210, 128, 7, RED) +
      blush(124, 34, '#ff9d7c');
  };

  // 07 老K —— 皇冠大胡子国王
  H.king = function () {
    return torso('#e6243c', '#8f0d1d', '<path d="M64 166 L68 222 M156 166 L152 222" stroke="' + GOLD + '" stroke-width="7" stroke-linecap="round"/>' + star(110, 192, 22, YELLOW, 6)) +
      '<circle cx="58" cy="96" r="22" ' + f(CREAM, 8) + '/><circle cx="162" cy="96" r="22" ' + f(CREAM, 8) + '/>' +
      head(110, 98, 52, '#ffd2a2') +
      '<path d="M56 108 C48 158 76 190 110 200 C144 190 172 158 164 108 C150 128 132 136 110 136 C88 136 70 128 56 108 Z" ' + f(CREAM, 8) + '/>' +
      '<path d="M72 146 Q84 162 96 168 M148 146 Q136 162 124 168" ' + o(5) + '/>' +
      eyes('normal', { y: 98, pupil: '#3d2412', raised: true }) + mouth('open', { y: 138 }) +
      '<path d="M66 74 Q82 64 98 74 M122 74 Q138 64 154 74" ' + o(6) + ' stroke="' + CREAM + '"/>' +
      '<path d="M54 58 L54 20 L82 40 L98 10 L110 36 L122 10 L138 40 L166 20 L166 58 Z" ' + f(YELLOW, 8) + '/>' +
      '<rect x="54" y="50" width="112" height="17" rx="5" ' + f(GOLD, 7) + '/>' +
      '<circle cx="82" cy="38" r="7" fill="' + RED + '" stroke="' + INK + '" stroke-width="4"/><circle cx="110" cy="28" r="8" fill="' + CYAN + '" stroke="' + INK + '" stroke-width="4"/><circle cx="138" cy="38" r="7" fill="' + RED + '" stroke="' + INK + '" stroke-width="4"/>' +
      star(32, 144, 12, YELLOW, 4) + star(188, 144, 12, YELLOW, 4);
  };

  // 08 暗影 —— 只露两只发光眼睛的黑兜帽
  H.shadow = function () {
    return torso('#241b4d', '#100a2a', emblem(PURPLE)) +
      '<path d="M44 148 C28 94 48 36 110 28 C172 36 192 94 176 148 C152 166 68 166 44 148 Z" ' + f('#2c1b63', 8) + '/>' +
      '<ellipse cx="110" cy="100" rx="46" ry="48" fill="#090b20" stroke="' + INK + '" stroke-width="7"/>' +
      '<path d="M52 108 Q66 70 92 56" fill="none" stroke="#6a49c9" stroke-width="6" stroke-linecap="round"/>' +
      eyes('glow', { y: 98, gap: 22, glow: '#c18bff' }) +
      mouth('flat', { y: 134 }) +
      '<path d="M64 136 Q110 160 156 136 L166 162 Q110 186 54 162 Z" ' + f('#6d2bd9', 8) + '/>' +
      '<path d="M150 156 Q188 162 204 184 Q178 188 160 176 Z" ' + f('#6d2bd9', 7) + '/>' +
      spark(34, 66, 9, PURPLE) + spark(184, 110, 8, CYAN) + spark(150, 46, 7, '#c18bff');
  };

  // 09 蓝盾 —— 持盾的蓝盔守卫
  H.shield = function () {
    return torso('#274bd0', '#102a8e', emblem(YELLOW)) +
      '<g transform="rotate(-8 52 160)">' +
      '<path d="M24 120 L82 106 L78 162 L52 200 L24 168 Z" ' + f(CYAN, 8) + '/>' +
      '<path d="M36 130 L68 120 L64 160 L52 180 L38 162 Z" fill="#0b4c8a" opacity=".28"/>' +
      star(52, 152, 15, YELLOW, 4) + '</g>' +
      '<path d="M64 104 C62 58 82 30 110 30 C138 30 158 58 156 104 L154 132 L134 124 L132 58 C126 66 118 68 110 68 C102 68 94 66 88 58 L86 124 L66 132 Z" ' + f(BLUE, 8) + '/>' +
      head(110, 98, 48, '#ffd2a2') +
      '<path d="M56 100 L44 140 L66 148 L72 110 Z" ' + f(BLUE, 7) + '/><path d="M164 100 L176 140 L154 148 L148 110 Z" ' + f(BLUE, 7) + '/>' +
      '<path d="M103 32 H117 L120 60 H100 Z" ' + f(YELLOW, 5) + '/>' +
      '<circle cx="70" cy="70" r="5" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/><circle cx="150" cy="70" r="5" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/>' +
      eyes('normal', { y: 100, gap: 23, brow: false, pupil: '#0e2b8a' }) + mouth('grin', { y: 132 }) +
      '<path d="M78 134 Q70 146 74 158" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';
  };

  // 10 冰冰 —— 冰雪水晶女王
  H.frost = function () {
    return torso('#b9f2ff', '#4aa6cf', emblem(CYAN)) +
      '<path d="M56 64 L40 14 L78 44 L88 8 L106 44 L122 6 L138 44 L170 14 L164 64 Z" ' + f('#d7fbff', 8) + '/>' +
      '<path d="M88 8 L98 36 L110 26 L106 44 Z M138 44 L124 26 L136 14 L152 36 Z" fill="#8ee9ff"/>' +
      head(110, 98, 52, '#d9f6ff') +
      '<path d="M60 86 Q84 56 110 60 Q138 56 160 86 Q134 72 110 76 Q86 72 60 86 Z" ' + f('#effdff', 7) + '/>' +
      '<path d="M72 118 l-12 14 M148 118 l12 14" ' + o(6) + ' stroke="' + CYAN + '"/>' +
      eyes('normal', { y: 100, pupil: '#147fb8', raised: true }) + mouth('smirk', { y: 134 }) +
      '<path d="M70 80 l-9 7 M150 80 l9 7" ' + o(5) + '/>' +
      '<g transform="translate(184 152)"><path d="M0 -24 V24 M-21 -12 L21 12 M-21 12 L21 -12 M-13 -21 L13 21 M-13 21 L13 -21" fill="none" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/><path d="M0 -24 V24 M-21 -12 L21 12 M-21 12 L21 -12" fill="none" stroke="' + CYAN + '" stroke-width="4" stroke-linecap="round"/><circle r="6" fill="#fff" stroke="' + INK + '" stroke-width="4"/></g>' +
      spark(34, 130, 10, '#fff') + spark(154, 44, 8, CYAN);
  };

  // 11 火火 —— 火焰头发的火爆斗士
  H.blaze = function () {
    return '<path d="M58 94 C40 68 60 44 76 60 C68 30 100 14 112 46 C124 18 158 30 152 60 C172 44 192 74 168 98 Z" ' + f(ORANGE, 8) + '/>' +
      '<path d="M86 70 C78 52 96 40 104 56 C110 36 134 40 132 60 C144 52 152 66 142 78 Z" ' + f(YELLOW, 6) + '/>' +
      torso('#ff5a2a', '#ad2400', emblem(YELLOW)) +
      head(110, 100, 52, '#ffcb94') +
      eyes('normal', { y: 98, brows: true, pupil: '#c41f1f' }) + mouth('open', { y: 135 }) +
      '<ellipse cx="76" cy="134" rx="10" ry="6" fill="#ff8a6a" opacity=".7"/><ellipse cx="144" cy="134" rx="10" ry="6" fill="#ff8a6a" opacity=".7"/>' +
      '<path d="M148 62 C164 44 186 52 190 70 C176 64 166 74 160 84 Z" ' + f(ORANGE, 6) + '/>' +
      spark(32, 152, 11, ORANGE) + spark(190, 140, 9, YELLOW) + spark(164, 70, 7, RED);
  };

  // 12 雷公 —— 闪电护体的雷神
  H.thunder = function () {
    return '<path d="M54 108 L28 74 L52 78 L40 34 L78 68 L68 96 Z" ' + f(YELLOW, 7) + '/>' +
      '<path d="M168 96 L192 72 L184 104 L204 114 L174 128 L158 150 L162 116 Z" ' + f(CYAN, 7) + '/>' +
      torso('#244bd8', '#0e2a93', emblem(YELLOW)) +
      '<path d="M56 92 L44 54 L74 68 L82 28 L104 58 L122 24 L136 58 L162 38 L168 68 L188 62 L160 96 Z" ' + f(YELLOW, 8) + '/>' +
      head(110, 100, 52, '#ffd2a2') +
      eyes('glow', { y: 98, gap: 25, glow: '#ffe94a', brows: true }) + mouth('toothy', { y: 134 }) +
      '<path d="M68 78 L84 84 M152 78 L136 84" ' + o(6) + '/>' +
      bolt(32, 174, 44, CYAN, 5) + blush(132, 34, '#ff9d7c');
  };

  // 13 摇滚 —— 星光墨镜的吉他手
  H.rock = function () {
    return '<g transform="rotate(20 178 100)"><rect x="170" y="22" width="18" height="152" rx="8" ' + f(PINK, 7) + '/><rect x="160" y="14" width="38" height="32" rx="9" ' + f(YELLOW, 6) + '/><circle cx="158" cy="22" r="5" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="4"/><circle cx="158" cy="36" r="5" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="4"/></g>' +
      torso('#241a49', '#100b27', emblem(PINK)) +
      '<path d="M62 82 C44 42 76 14 112 24 C148 10 184 44 158 84 C148 62 128 54 110 58 C92 54 72 62 62 82 Z" ' + f(PURPLE, 8) + '/>' +
      '<path d="M82 52 C92 32 116 26 130 34" fill="none" stroke="' + PINK + '" stroke-width="6" stroke-linecap="round"/>' +
      head(110, 99, 52, '#e9b88c') +
      eyes('starry', { y: 96, gap: 26 }) + mouth('smirk', { y: 136 }) +
      '<path d="M100 148 Q110 165 120 148 Q110 153 100 148 Z" ' + f('#3a1a0a', 5) + '/>' +
      '<circle cx="58" cy="112" r="6" fill="' + YELLOW + '" stroke="' + INK + '" stroke-width="4"/>' +
      spark(34, 148, 9, PINK) + spark(150, 44, 8, CYAN);
  };

  // 14 神箭 —— 绿帽弓箭手
  H.archer = function () {
    return '<path d="M168 32 C210 82 210 150 168 198" fill="none" stroke="' + INK + '" stroke-width="15" stroke-linecap="round"/>' +
      '<path d="M168 32 C210 82 210 150 168 198" fill="none" stroke="#c97a2b" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M174 42 L174 190" fill="none" stroke="' + CREAM + '" stroke-width="3"/>' +
      '<path d="M150 116 L200 116" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/><path d="M150 116 L200 116" fill="none" stroke="' + YELLOW + '" stroke-width="3" stroke-linecap="butt"/>' +
      torso('#1f9d5b', '#0b5c32', emblem(YELLOW)) +
      '<path d="M44 164 L156 220 L146 222 L34 176 Z" ' + f('#7a4a2b', 6) + '/>' +
      head(110, 99, 52, '#ffd2a2') +
      '<path d="M58 96 C48 82 50 60 64 50 L74 84 Z" ' + f('#7a4a2b', 7) + '/><path d="M162 96 C172 82 170 60 156 50 L146 84 Z" ' + f('#7a4a2b', 7) + '/>' +
      eyes('normal', { y: 100, pupil: INK, brows: true }) + mouth('smirk', { y: 134 }) +
      '<path d="M48 96 C40 54 72 24 112 26 C150 28 172 56 166 94 C146 74 124 66 110 66 C94 66 70 76 48 96 Z" ' + f('#24b26b', 8) + '/>' +
      '<path d="M62 72 Q80 44 118 34" fill="none" stroke="#7be3a5" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M140 42 C154 8 190 8 200 28 C184 26 174 42 162 52 Z" ' + f(PINK, 7) + '/>' +
      '<path d="M146 42 Q174 20 194 26" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      eyeLine() + spark(30, 138, 9, '#fff');
  };
  function eyeLine() { return ''; }

  // 15 小飞 —— 戴护目镜的飞行少年
  H.jet = function () {
    return '<rect x="12" y="150" width="28" height="60" rx="12" ' + f(ORANGE, 8) + '/><rect x="180" y="150" width="28" height="60" rx="12" ' + f(ORANGE, 8) + '/>' +
      '<path d="M18 210 Q26 232 34 216 Q30 228 20 228 Z M186 210 Q194 232 202 216 Q198 228 188 228 Z" ' + f(YELLOW, 5) + '/>' +
      torso(BLUE, '#0c3aad', emblem(YELLOW)) +
      head(110, 100, 52, '#ffd2a2') + ears('#ffd2a2', 110, 54) +
      '<path d="M56 90 C56 48 82 28 110 28 C138 28 164 48 164 90 C152 66 132 54 110 54 C88 54 68 66 56 90 Z" ' + f('#7a4a2b', 8) + '/>' +
      '<path d="M58 92 C46 100 44 120 54 128 C64 122 66 104 64 96 Z" ' + f('#7a4a2b', 7) + '/><path d="M162 92 C174 100 176 120 166 128 C156 122 154 104 156 96 Z" ' + f('#7a4a2b', 7) + '/>' +
      '<rect x="50" y="52" width="120" height="12" rx="6" fill="#4a2a12" stroke="' + INK + '" stroke-width="6"/>' +
      '<circle cx="87" cy="59" r="18" fill="' + CYAN + '" stroke="' + INK + '" stroke-width="7"/><path d="M77 52 l9 -5" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="133" cy="59" r="18" fill="' + CYAN + '" stroke="' + INK + '" stroke-width="7"/><path d="M123 52 l9 -5" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
      eyes('normal', { y: 102, pupil: '#0c3aad', raised: true }) + mouth('grin', { y: 136 }) +
      '<path d="M152 140 Q190 138 208 112 L208 134 Q188 162 150 158 Z" ' + f(RED, 8) + '/>' +
      '<circle cx="152" cy="148" r="12" fill="' + YELLOW + '" stroke="' + INK + '" stroke-width="6"/>';
  };

  // 16 拳套 —— 红头带拳手
  H.fist = function () {
    return torso('#f3ede0', '#b3a68e', star(110, 186, 17, RED, 5)) +
      '<path d="M62 76 L58 46 L82 62 L92 38 L108 58 L126 36 L136 60 L158 48 L164 80 Z" ' + f('#3a1a0a', 8) + '/>' +
      head(110, 100, 52, '#f0b98e') +
      '<path d="M56 84 Q110 64 164 84 L160 100 Q110 80 60 100 Z" ' + f(RED, 7) + '/>' +
      '<path d="M58 90 Q34 94 26 114 L40 122 Q48 106 64 102 Z" ' + f(RED, 6) + '/>' +
      eyes('angry', { y: 102 }) + mouth('grin', { y: 136 }) +
      '<path d="M140 118 l14 9 M154 118 l-14 9" ' + o(5) + ' stroke="' + CREAM + '"/>' +
      '<g><rect x="10" y="132" width="64" height="68" rx="29" ' + f(RED, 8) + '/><path d="M22 146 Q40 136 60 146" fill="none" stroke="#ff8b98" stroke-width="6" stroke-linecap="round"/><rect x="20" y="190" width="44" height="16" rx="8" ' + f(CREAM, 6) + '/></g>' +
      '<g><rect x="146" y="132" width="64" height="68" rx="29" ' + f(RED, 8) + '/><path d="M160 146 Q178 136 198 146" fill="none" stroke="#ff8b98" stroke-width="6" stroke-linecap="round"/><rect x="156" y="190" width="44" height="16" rx="8" ' + f(CREAM, 6) + '/></g>' +
      spark(184, 112, 8, YELLOW);
  };

  // 17 魔术 —— 高礼帽魔术师
  H.magician = function () {
    return torso('#5b27c9', '#301077', emblem(YELLOW)) +
      '<path d="M110 152 L82 138 L82 166 Z M110 152 L138 138 L138 166 Z" ' + f(PINK, 6) + '/>' +
      head(110, 99, 52, '#ffd2a2') + ears('#ffd2a2', 108, 54) +
      eyes('normal', { y: 100, pupil: '#2d176d', raised: true }) + mouth('smile', { y: 136 }) +
      '<path d="M110 124 Q92 112 78 124 Q92 136 110 130 Q128 136 142 124 Q128 112 110 124 Z" ' + f('#2a1a5e', 6) + '/>' +
      '<path d="M68 48 L76 4 Q110 -4 144 4 L152 48 Z" ' + f('#15102f', 8) + '/>' +
      '<path d="M68 40 H152 V56 H68 Z" fill="' + PINK + '" stroke="' + INK + '" stroke-width="6"/>' +
      star(110, 30, 11, YELLOW, 4) +
      '<path d="M42 52 Q110 74 178 52 Q186 62 176 68 Q110 92 44 68 Q34 62 42 52 Z" ' + f('#1b1440', 8) + '/>' +
      '<g transform="rotate(-14 42 152)"><rect x="18" y="126" width="42" height="58" rx="7" ' + f(CREAM, 7) + '/><path d="' + starD(39, 155, 12, 5.5) + '" fill="' + RED + '" stroke="' + INK + '" stroke-width="3"/></g>' +
      spark(184, 124, 12, YELLOW) + spark(196, 150, 7, CYAN);
  };

  // 18 外星客 —— 拿镭射枪的绿外星人
  H.alien = function () {
    return torso('#6b2fe0', '#35118a', emblem(CYAN)) +
      '<path d="M84 60 Q72 24 54 22" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><circle cx="52" cy="20" r="12" ' + f(PINK, 6) + '/>' +
      '<path d="M136 60 Q148 24 166 22" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><circle cx="168" cy="20" r="12" ' + f(CYAN, 6) + '/>' +
      '<ellipse cx="110" cy="102" rx="57" ry="59" ' + f('#7de84f', 8) + '/>' +
      '<ellipse cx="78" cy="138" rx="10" ry="6" fill="#b6ff8a" opacity=".8"/><ellipse cx="142" cy="138" rx="10" ry="6" fill="#b6ff8a" opacity=".8"/>' +
      eyes('alien', { y: 98, gap: 27 }) + mouth('tiny', { y: 140 }) +
      '<path d="M100 146 l4 7 l4 -7 Z M112 146 l4 7 l4 -7 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<g transform="rotate(-18 178 160)"><rect x="152" y="146" width="52" height="26" rx="12" ' + f('#9fb4d8', 7) + '/><rect x="192" y="140" width="22" height="38" rx="10" ' + f(CYAN, 7) + '/><rect x="160" y="154" width="18" height="10" rx="5" fill="' + PINK + '"/></g>' +
      star(32, 132, 11, YELLOW, 4);
  };

  // 19 菇菇 —— 红伞伞蘑菇
  H.shroom = function () {
    return torso('#ffb0be', '#d44f6a', star(110, 190, 15, CREAM, 5)) +
      '<circle cx="110" cy="128" r="43" ' + f('#fff1d6', 8) + '/>' +
      '<path d="M30 110 C28 58 64 22 110 22 C156 22 192 58 190 110 C180 126 40 126 30 110 Z" ' + f(RED, 8) + '/>' +
      '<ellipse cx="70" cy="62" rx="16" ry="15" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="6"/>' +
      '<ellipse cx="130" cy="46" rx="18" ry="16" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="6"/>' +
      '<ellipse cx="158" cy="82" rx="13" ry="12" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="6"/>' +
      '<ellipse cx="94" cy="88" rx="11" ry="10" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="6"/>' +
      '<path d="M36 110 Q110 136 184 110" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/>' +
      eyes('dot', { y: 118, gap: 21 }) + mouth('tiny', { y: 138 }) +
      blush(142, 31, '#ff7e97') +
      star(34, 154, 9, YELLOW, 4) + spark(184, 146, 10, YELLOW);
  };

  // 20 刺刺 —— 开小花的仙人掌
  H.cactus = function () {
    return '<rect x="14" y="140" width="30" height="68" rx="15" ' + f('#4bd46a', 8) + '/><rect x="176" y="140" width="30" height="68" rx="15" ' + f('#4bd46a', 8) + '/>' +
      torso('#2a9a4c', '#11602d', emblem(PINK)) +
      '<rect x="56" y="36" width="108" height="136" rx="50" ' + f('#4bd46a', 8) + '/>' +
      '<path d="M86 60 C80 96 80 126 86 150 M134 60 C140 96 140 126 134 150" fill="none" stroke="#248f42" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M110 30 l-7 16 h14 Z M70 48 l-12 9 l12 5 Z M150 48 l12 9 l-12 5 Z M56 104 l-13 3 l10 9 Z M164 104 l13 3 l-10 9 Z M80 34 l-8 12 l12 2 Z M140 34 l8 12 l-12 2 Z" ' + f(CREAM, 5) + '/>' +
      eyes('angry', { y: 98, gap: 24 }) + mouth('flat', { y: 138 }) +
      blush(130, 34, '#ff7e97') +
      star(110, 22, 23, PINK, 6, 5) + '<circle cx="110" cy="22" r="8" fill="' + YELLOW + '" stroke="' + INK + '" stroke-width="4"/>' +
      spark(30, 116, 8, YELLOW);
  };

  // 21 小幽灵 —— 飘着的白布幽灵
  H.ghost = function () {
    return '<path d="M56 118 C56 58 82 26 110 26 C138 26 164 58 164 118 L166 184 Q152 200 138 182 Q124 164 110 186 Q96 205 82 184 Q70 168 56 182 Z" ' + f('#f3fbff', 8) + '/>' +
      '<path d="M56 145 Q32 144 26 168 Q42 162 56 170 Z" ' + f('#f3fbff', 7) + '/><path d="M164 145 Q188 144 194 168 Q178 162 164 170 Z" ' + f('#f3fbff', 7) + '/>' +
      eyes('glow', { y: 100, gap: 24, glow: CYAN }) + mouth('open', { y: 134 }) +
      blush(122, 33, '#9deaff') +
      '<path d="M78 40 Q94 28 112 30" fill="none" stroke="#bff4ff" stroke-width="7" stroke-linecap="round"/>' +
      spark(34, 96, 10, CYAN) + spark(186, 106, 8, PINK) + spark(160, 58, 7, YELLOW);
  };

  // 22 骷髅 —— 红眼骷髅
  H.skull = function () {
    return '<path d="M50 138 C34 114 38 76 62 58 L48 34 L84 46 C94 34 108 28 110 28 C112 28 126 34 136 46 L172 34 L158 58 C182 76 186 114 170 138 L172 154 C160 172 60 172 48 154 Z" fill="#3a1d76" opacity=".35"/>' +
      torso('#2b1b55', '#120a2f', emblem(RED)) +
      '<path d="M62 98 C62 54 84 28 110 28 C136 28 158 54 158 98 C158 118 150 130 144 138 L146 154 Q110 176 74 154 L76 138 C70 130 62 118 62 98 Z" ' + f(CREAM, 8) + '/>' +
      '<path d="M84 146 Q110 160 136 146" fill="none" stroke="' + INK + '" stroke-width="6"/>' +
      '<path d="M86 150 V162 M98 152 V167 M110 153 V168 M122 152 V167 M134 150 V162" ' + o(4.5) + '/>' +
      eyes('skull', { y: 94, gap: 26, glow: '#ff4a5c' }) +
      '<path d="M110 112 L102 126 H118 Z" fill="' + INK + '"/>' +
      '<path d="M78 60 l-8 12 l10 3 M146 58 l8 12 l-10 3" ' + o(5) + '/>' +
      '<path d="M54 150 Q110 174 166 150 L174 170 Q110 196 46 170 Z" ' + f('#4a2a8f', 7) + '/>' +
      spark(32, 116, 10, RED) + spark(190, 128, 8, YELLOW);
  };

  // 23 石头 —— 长草的大石怪
  H.stone = function () {
    return torso('#6c758c', '#3c4358', emblem(YELLOW)) +
      '<path d="M54 88 L70 44 L104 28 L142 36 L166 74 L164 118 L146 146 L100 158 L64 138 Z" ' + f('#9aa5bb', 8) + '/>' +
      '<path d="M104 32 L112 88 L146 80 L164 50 Z" fill="#7c879e" opacity=".9"/>' +
      '<path d="M70 112 L108 124 L100 154 M146 88 L132 110 L150 126" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M62 72 C50 48 78 26 102 40 C100 54 88 66 66 80 Z" ' + f('#5bd46a', 6) + '/>' +
      '<path d="M80 46 Q88 36 98 40" fill="none" stroke="#9af0a5" stroke-width="5" stroke-linecap="round"/>' +
      eyes('normal', { y: 104, gap: 25, pupil: INK, brows: true }) + mouth('flat', { y: 138 }) +
      '<path d="M82 126 l16 6 M138 126 l-16 6" ' + o(5) + '/>' +
      spark(36, 130, 8, LIME) + spark(184, 92, 8, YELLOW);
  };

  // 24 云朵 —— 带彩虹的软绵绵云
  H.cloud = function () {
    return '<path d="M24 78 C34 42 72 30 102 40" fill="none" stroke="' + INK + '" stroke-width="15" stroke-linecap="round"/><path d="M24 78 C34 42 72 30 102 40" fill="none" stroke="' + RED + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M28 88 C40 54 74 44 104 52" fill="none" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/><path d="M28 88 C40 54 74 44 104 52" fill="none" stroke="' + YELLOW + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M32 98 C46 68 76 58 104 64" fill="none" stroke="' + CYAN + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M40 152 C24 140 24 110 48 102 C42 70 76 50 102 66 C114 36 160 34 172 68 C198 66 208 102 186 120 C204 132 194 158 172 160 L64 160 C54 168 44 162 40 152 Z" ' + f('#e8fbff', 8) + '/>' +
      '<path d="M66 138 Q78 128 92 134 M160 132 Q148 124 136 130" fill="none" stroke="#a4edff" stroke-width="6" stroke-linecap="round"/>' +
      eyes('dot', { y: 108, gap: 23 }) + mouth('smile', { y: 130 }) +
      blush(126, 39, '#ff9dbb') +
      '<path d="M52 182 q-7 14 0 18 q7 -4 0 -18 Z M110 192 q-7 14 0 18 q7 -4 0 -18 Z M160 184 q-7 14 0 18 q7 -4 0 -18 Z" ' + f(CYAN, 5) + '/>' +
      spark(188, 48, 10, YELLOW);
  };

  // 25 天使 —— 带光环和翅膀
  H.angel = function () {
    return '<ellipse cx="110" cy="16" rx="38" ry="10" fill="none" stroke="' + INK + '" stroke-width="15"/><ellipse cx="110" cy="16" rx="38" ry="10" fill="none" stroke="' + YELLOW + '" stroke-width="8"/>' +
      '<path d="M58 128 C20 104 6 140 18 174 C30 162 42 176 46 190 C56 172 68 154 76 142 Z" ' + f('#fffdf5', 7) + '/>' +
      '<path d="M162 128 C200 104 214 140 202 174 C190 162 178 176 174 190 C164 172 152 154 144 142 Z" ' + f('#fffdf5', 7) + '/>' +
      '<path d="M38 160 Q30 144 34 130 M178 160 Q190 144 186 130" fill="none" stroke="' + GOLD + '" stroke-width="5" stroke-linecap="round"/>' +
      torso('#fff8e6', '#d8bd7a', emblem(GOLD)) +
      head(110, 100, 52, '#ffe1c4') +
      '<path d="M56 98 C48 52 78 26 110 26 C142 26 172 52 164 98 C156 70 136 56 110 58 C84 56 64 70 56 98 Z" ' + f('#ffe07a', 8) + '/>' +
      '<path d="M60 104 C48 120 52 142 64 150 C68 136 72 122 72 110 Z M160 104 C172 120 168 142 156 150 C152 136 148 122 148 110 Z" ' + f('#ffe07a', 7) + '/>' +
      eyes('happy', { y: 100 }) + mouth('smile', { y: 134 }) +
      blush(126, 32, '#ffb3b3') +
      star(34, 92, 10, YELLOW, 4) + spark(184, 78, 10, YELLOW);
  };

  // 26 恶魔 —— 小蝙蝠翅膀小恶魔
  H.devil = function () {
    return '<path d="M62 130 C30 104 8 118 12 156 C22 144 34 154 40 170 C52 154 64 144 76 140 Z" ' + f('#5c22c9', 7) + '/>' +
      '<path d="M158 130 C190 104 212 118 208 156 C198 144 186 154 180 170 C168 154 156 144 144 140 Z" ' + f('#5c22c9', 7) + '/>' +
      torso('#8f1231', '#3c0714', emblem(YELLOW)) +
      '<path d="M72 64 C54 42 58 20 78 12 C76 32 86 44 96 54 Z" ' + f(YELLOW, 7) + '/><path d="M148 64 C166 42 162 20 142 12 C144 32 134 44 124 54 Z" ' + f(YELLOW, 7) + '/>' +
      '<path d="M58 94 L36 80 L50 108 Z" ' + f('#ff5c5c', 7) + '/><path d="M162 94 L184 80 L170 108 Z" ' + f('#ff5c5c', 7) + '/>' +
      head(110, 100, 52, '#ff5c5c') +
      '<path d="M86 52 Q110 68 134 52 Q126 72 110 74 Q94 72 86 52 Z" fill="#3a0a18"/>' +
      eyes('glow', { y: 100, gap: 25, glow: '#ffe94a', brows: true }) + mouth('fang', { y: 136 }) +
      '<path d="M102 152 L110 174 L118 152 Q110 158 102 152 Z" ' + f('#3a0a18', 5) + '/>' +
      blush(132, 35, '#ff9d7c') + spark(32, 104, 9, RED) + spark(190, 100, 9, YELLOW);
  };

  // 27 骑士 —— 铁桶头盔 + 红羽饰
  H.knight = function () {
    return '<g transform="rotate(28 178 96)"><rect x="170" y="16" width="18" height="124" rx="7" ' + f('#d6def0', 7) + '/><rect x="152" y="132" width="54" height="14" rx="6" ' + f(YELLOW, 6) + '/><rect x="174" y="146" width="10" height="38" rx="5" ' + f('#5a2a12', 6) + '/></g>' +
      torso('#7a859e', '#434c63', emblem(YELLOW)) +
      '<ellipse cx="44" cy="180" rx="36" ry="28" ' + f('#98a5c0', 8) + '/><ellipse cx="176" cy="180" rx="36" ry="28" ' + f('#98a5c0', 8) + '/>' +
      '<path d="M48 122 L48 84 C48 46 76 24 110 24 C144 24 172 46 172 84 L172 122 C172 144 150 158 110 158 C70 158 48 144 48 122 Z" ' + f('#a7b4cf', 8) + '/>' +
      '<path d="M108 24 C108 4 138 0 154 10 C136 16 132 28 128 40 Z" ' + f(RED, 7) + '/>' +
      '<path d="M64 82 H156 V108 Q110 120 64 108 Z" fill="' + INK + '" stroke="' + INK + '" stroke-width="6"/>' +
      '<rect x="76" y="90" width="26" height="8" rx="4" fill="' + CYAN + '"/><rect x="118" y="90" width="26" height="8" rx="4" fill="' + CYAN + '"/>' +
      '<path d="M110 84 V140 M88 132 V148 M98 134 V151 M110 134 V152 M122 134 V151 M132 132 V148" ' + o(5) + '/>' +
      '<circle cx="60" cy="112" r="5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="3"/><circle cx="160" cy="112" r="5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="3"/>' +
      star(110, 56, 14, YELLOW, 4) + star(30, 148, 9, YELLOW, 3);
  };

  // 28 悠悠 —— 玩悠悠球的帽子少年
  H.yoyo = function () {
    return torso('#ff8a1f', '#b85500', emblem(CYAN)) +
      head(110, 100, 52, '#ffd2a2') + ears('#ffd2a2', 108, 54) +
      '<path d="M58 88 C52 68 58 48 72 40 L78 74 Z" ' + f('#5b2c1a', 7) + '/><path d="M162 88 C168 68 162 48 148 40 L142 74 Z" ' + f('#5b2c1a', 7) + '/>' +
      eyes('normal', { y: 100, pupil: INK, raised: true }) + mouth('smirk', { y: 134 }) +
      '<path d="M56 82 C54 44 82 24 110 24 C140 24 168 46 164 82 Q110 64 56 82 Z" ' + f(YELLOW, 8) + '/>' +
      '<path d="M152 74 Q184 74 198 92 Q176 98 150 88 Z" ' + f(YELLOW, 7) + '/>' +
      star(110, 52, 16, CYAN, 5) +
      '<path d="M170 148 C200 154 204 188 184 200" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="182" cy="190" r="25" ' + f(CYAN, 8) + '/><circle cx="182" cy="190" r="13" ' + f(YELLOW, 6) + '/><circle cx="182" cy="190" r="4" fill="' + INK + '"/>' +
      spark(32, 144, 9, YELLOW);
  };

  // 29 大厨 —— 高帽厨师与煎蛋平底锅
  H.chef = function () {
    return torso('#fff8e6', '#c7bfa8', emblem(RED)) +
      '<path d="M82 150 L110 164 L138 150 L148 170 L110 184 L72 170 Z" ' + f(RED, 6) + '/>' +
      head(110, 100, 52, '#ffd2a2') + ears('#ffd2a2', 110, 54) +
      '<path d="M60 96 C52 110 54 128 66 136 L76 114 Z M160 96 C168 110 166 128 154 136 L144 114 Z" ' + f('#5b2c1a', 7) + '/>' +
      eyes('normal', { y: 100, pupil: '#3d2412', raised: true }) + mouth('smile', { y: 138 }) +
      '<path d="M110 126 C100 114 84 118 76 130 C90 137 102 134 110 130 C118 134 130 137 144 130 C136 118 120 114 110 126 Z" ' + f('#4a2a1a', 6) + '/>' +
      '<path d="M66 66 C44 62 40 34 64 28 C64 8 96 2 110 16 C124 2 156 8 156 28 C180 34 176 62 154 66 Z" ' + f('#fffdf7', 8) + '/>' +
      '<rect x="66" y="58" width="88" height="22" rx="8" ' + f('#fffdf7', 7) + '/>' +
      '<path d="M88 24 Q92 40 88 54 M132 24 Q128 40 132 54" fill="none" stroke="#cfd6e2" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M156 190 L206 164" fill="none" stroke="' + INK + '" stroke-width="15" stroke-linecap="round"/><path d="M156 190 L206 164" fill="none" stroke="#5a647e" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="154" cy="180" r="36" ' + f('#333a52', 8) + '/><circle cx="154" cy="180" r="26" fill="#22283a" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M134 178 C138 162 158 154 172 164 C182 172 182 190 168 198 C154 204 138 194 134 178 Z" ' + f(CREAM, 5) + '/><circle cx="153" cy="178" r="10" ' + f(YELLOW, 4) + '/>' +
      spark(34, 132, 9, YELLOW);
  };

  // 30 侦探 —— 风衣礼帽与放大镜
  H.detective = function () {
    return torso('#8a5a3a', '#4f2f19', '<path d="M110 150 L94 178 L110 210 L126 178 Z" ' + f(CREAM, 6) + '/><path d="M106 168 H114 L118 204 L110 214 L102 204 Z" ' + f(RED, 5) + '/>') +
      head(110, 100, 52, '#e9b98b') + ears('#e9b98b', 108, 54) +
      '<path d="M58 98 C50 82 54 64 66 54 L74 88 Z" ' + f('#4a2a12', 7) + '/><path d="M162 98 C170 82 166 64 154 54 L146 88 Z" ' + f('#4a2a12', 7) + '/>' +
      eyes('normal', { y: 102, pupil: '#3d2412', brows: true }) + mouth('flat', { y: 136 }) +
      '<path d="M62 64 C64 34 86 20 110 20 C134 20 156 34 158 64 Z" ' + f('#6b4226', 8) + '/>' +
      '<path d="M62 56 H158 V72 H62 Z" fill="#2f1b0e" stroke="' + INK + '" stroke-width="6"/>' +
      '<path d="M40 64 Q110 84 180 64 Q190 74 180 82 Q110 104 40 82 Q30 74 40 64 Z" ' + f('#6b4226', 8) + '/>' +
      '<path d="M140 156 L196 188" fill="none" stroke="' + INK + '" stroke-width="15" stroke-linecap="round"/><path d="M140 156 L196 188" fill="none" stroke="#b9772f" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="132" cy="146" r="31" fill="#bff4ff" fill-opacity=".55" stroke="' + INK + '" stroke-width="9"/><circle cx="122" cy="136" r="8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>' +
      spark(34, 144, 9, YELLOW) + spark(184, 76, 8, CYAN);
  };

  // 31 机甲 —— 单眼天线机器人
  H.mecha = function () {
    return '<g><rect x="6" y="148" width="42" height="60" rx="13" ' + f(YELLOW, 8) + '/><rect x="-2" y="138" width="24" height="28" rx="8" ' + f(CYAN, 7) + '/></g>' +
      '<g><rect x="172" y="148" width="42" height="60" rx="13" ' + f(YELLOW, 8) + '/><rect x="198" y="138" width="24" height="28" rx="8" ' + f(CYAN, 7) + '/></g>' +
      torso('#2f4bd8', '#0e248f', emblem(YELLOW)) +
      '<path d="M110 46 V10" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><circle cx="110" cy="8" r="11" ' + f(PINK, 6) + '/>' +
      '<rect x="48" y="34" width="124" height="112" rx="28" ' + f(YELLOW, 8) + '/>' +
      '<rect x="82" y="24" width="56" height="22" rx="10" ' + f(BLUE, 7) + '/>' +
      '<circle cx="50" cy="106" r="14" ' + f(RED, 7) + '/><circle cx="170" cy="106" r="14" ' + f(RED, 7) + '/>' +
      '<rect x="60" y="60" width="100" height="66" rx="18" fill="' + INK + '" stroke="' + INK + '" stroke-width="6"/>' +
      '<rect x="74" y="82" width="28" height="15" rx="7.5" fill="' + CYAN + '"/><rect x="118" y="82" width="28" height="15" rx="7.5" fill="' + CYAN + '"/>' +
      '<circle cx="84" cy="88" r="3" fill="#fff"/><circle cx="128" cy="88" r="3" fill="#fff"/>' +
      '<path d="M90 112 H130" stroke="' + YELLOW + '" stroke-width="8" stroke-linecap="round"/><path d="M98 70 h24" stroke="' + PINK + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M78 40 l8 8 M142 40 l-8 8" ' + o(5) + '/>' +
      spark(36, 116, 9, CYAN) + spark(188, 94, 9, YELLOW);
  };

  // 32 海盗船长 —— 三角帽、眼罩与大胡子
  H.pirate = function () {
    return torso('#2a49b8', '#11277a', emblem(GOLD)) +
      '<path d="M78 156 L70 214 M142 156 L150 214" stroke="' + GOLD + '" stroke-width="6" stroke-linecap="round"/>' +
      head(110, 100, 52, '#f2bd8c') + ears('#f2bd8c', 108, 54) +
      '<path d="M62 118 C58 158 82 184 110 192 C138 184 162 158 158 118 C146 136 130 142 110 142 C90 142 74 136 62 118 Z" ' + f('#a33f1b', 8) + '/>' +
      eyes('normal', { y: 100, gap: 25, pupil: INK, brows: true }) + mouth('toothy', { y: 144 }) +
      '<path d="M110 126 C94 114 78 120 72 132 C88 137 100 135 110 131 C120 135 132 137 148 132 C142 120 126 114 110 126 Z" ' + f('#a33f1b', 6) + '/>' +
      '<path d="M62 82 L158 104" fill="none" stroke="' + INK + '" stroke-width="7"/><rect x="62" y="82" width="38" height="28" rx="10" fill="' + INK + '" transform="rotate(12 81 96)"/>' +
      '<path d="M34 80 C30 64 44 58 58 62 C72 38 88 28 110 36 C132 28 148 38 162 62 C176 58 190 64 186 80 C168 72 150 96 110 82 C70 96 52 72 34 80 Z" ' + f('#241a44', 8) + '/>' +
      '<path d="M40 76 C56 68 72 84 110 78 C148 84 164 68 180 76" fill="none" stroke="' + GOLD + '" stroke-width="6" stroke-linecap="round"/>' +
      star(110, 50, 13, CREAM, 4) +
      '<circle cx="174" cy="124" r="8" fill="none" stroke="' + GOLD + '" stroke-width="6"/><circle cx="174" cy="124" r="8" fill="none" stroke="' + INK + '" stroke-width="2"/>' +
      spark(32, 128, 9, GOLD);
  };

  // 33 女巫 —— 紫色尖帽与魔法球
  H.witch = function () {
    return torso('#3b1a75', '#1c0a40', emblem(GOLD)) +
      '<path d="M56 96 C46 60 74 36 110 36 C146 36 174 60 164 96 L176 140 C160 128 148 140 142 150 L78 150 C72 140 60 128 44 140 Z" ' + f('#d9a7ff', 7) + '/>' +
      head(110, 100, 52, '#ffe1d2') +
      '<path d="M62 82 Q84 60 110 64 Q138 60 158 82 Q136 74 110 78 Q84 74 62 82 Z" ' + f('#d9a7ff', 6) + '/>' +
      eyes('normal', { y: 100, pupil: '#6d2bd9', raised: true }) + mouth('smirk', { y: 134 }) +
      '<circle cx="138" cy="126" r="3" fill="' + INK + '"/>' +
      '<path d="M66 90 l-10 -5 M66 98 l-11 2 M154 90 l10 -5 M154 98 l11 2" ' + o(4.5) + '/>' +
      '<path d="M70 64 Q86 32 134 4 Q140 34 158 64 Z" ' + f('#7b3dff', 8) + '/>' +
      '<path d="M28 68 Q110 44 192 68 Q198 82 182 86 Q110 64 38 86 Q22 82 28 68 Z" ' + f('#5a22c9', 8) + '/>' +
      '<path d="M63 57 Q110 44 157 57" fill="none" stroke="' + PINK + '" stroke-width="7" stroke-linecap="round"/>' +
      star(110, 68, 17, YELLOW, 4) +
      '<circle cx="180" cy="162" r="27" ' + f('#7b3dff', 8) + '/><path d="M166 154 Q176 142 190 150" fill="none" stroke="#e8d9ff" stroke-width="6" stroke-linecap="round"/>' +
      spark(180, 158, 12, CYAN) + spark(32, 150, 9, YELLOW) + spark(160, 44, 8, '#d9a7ff');
  };

  // 34 灯神 —— 头巾、蓝皮肤与烟雾下半身
  H.genie = function () {
    return '<path d="M40 218 C36 190 62 174 74 160 L146 160 C158 174 184 190 180 218 C164 210 150 218 138 214 C122 226 96 226 82 214 C68 218 54 208 40 218 Z" ' + f('#9a6bff', 8) + '/>' +
      '<path d="M46 214 C44 176 74 148 110 148 C146 148 176 176 174 214 Z" ' + f('#3568e8', 8) + '/>' +
      '<path d="M74 156 L110 184 L146 156 L160 182 L110 200 L60 182 Z" ' + f(YELLOW, 7) + '/>' +
      star(110, 190, 15, CYAN, 4) +
      '<path d="M28 196 Q38 176 56 184 Q46 198 34 216 Z" ' + f('#c9b0ff', 6) + '/>' +
      head(110, 100, 52, '#5a8dff') + ears('#5a8dff', 110, 52) +
      '<circle cx="58" cy="126" r="9" fill="none" stroke="' + GOLD + '" stroke-width="6"/><circle cx="162" cy="126" r="9" fill="none" stroke="' + GOLD + '" stroke-width="6"/>' +
      eyes('normal', { y: 102, pupil: '#ffb41f', raised: true }) + mouth('smirk', { y: 136 }) +
      '<path d="M104 140 Q110 162 116 140 Q110 148 104 140 Z" ' + f('#16235e', 5) + '/>' +
      '<path d="M50 78 C42 36 74 18 110 22 C146 18 178 36 170 78 Q110 60 50 78 Z" ' + f(CREAM, 8) + '/>' +
      '<path d="M56 66 Q110 48 164 66 L162 82 Q110 64 58 82 Z" ' + f(GOLD, 7) + '/>' +
      '<circle cx="110" cy="62" r="13" ' + f(CYAN, 6) + '/><circle cx="106" cy="58" r="4" fill="#fff"/>' +
      '<path d="M150 40 Q168 10 190 16 Q174 28 166 48 Z" ' + f(PINK, 6) + '/>' +
      spark(34, 142, 10, YELLOW) + spark(186, 144, 9, CYAN);
  };

  // 35 小丑 —— 红鼻子与彩虹蓬蓬头
  H.clown = function () {
    return '<circle cx="64" cy="68" r="21" ' + f(CYAN, 7) + '/><circle cx="46" cy="96" r="17" ' + f(LIME, 7) + '/>' +
      '<circle cx="156" cy="68" r="21" ' + f(PINK, 7) + '/><circle cx="174" cy="96" r="17" ' + f(YELLOW, 7) + '/>' +
      torso('#7b2cff', '#3a127f', emblem(YELLOW)) +
      '<path d="M68 158 L82 176 L94 156 L106 180 L118 156 L130 180 L142 156 L154 176 L146 190 Q110 206 74 190 Z" ' + f(YELLOW, 7) + '/>' +
      head(110, 100, 52, '#fff8ee') +
      eyes('normal', { y: 95, gap: 26, pupil: INK }) + mouth('toothy', { y: 138 }) +
      '<path d="M70 72 l10 -16 l10 16 Z M130 72 l10 -16 l10 16 Z" ' + f(BLUE, 5) + '/>' +
      '<circle cx="110" cy="117" r="15" ' + f(RED, 6) + '/><circle cx="105" cy="112" r="4" fill="#fff" opacity=".85"/>' +
      '<circle cx="72" cy="130" r="10" fill="#ff9dbb" opacity=".8"/><circle cx="148" cy="130" r="10" fill="#ff9dbb" opacity=".8"/>' +
      '<circle cx="28" cy="126" r="13" ' + f(RED, 6) + '/><circle cx="196" cy="90" r="13" ' + f(YELLOW, 6) + '/><circle cx="190" cy="164" r="13" ' + f(CYAN, 6) + '/>' +
      spark(190, 58, 8, CREAM) + spark(46, 176, 8, CREAM);
  };

  // 36 宇航员 —— 星空头盔
  H.astronaut = function () {
    return '<rect x="14" y="144" width="32" height="72" rx="13" ' + f(ORANGE, 8) + '/><rect x="174" y="144" width="32" height="72" rx="13" ' + f(ORANGE, 8) + '/>' +
      '<path d="M20 198 Q28 218 36 204 M184 198 Q192 218 200 204" fill="none" stroke="' + YELLOW + '" stroke-width="7" stroke-linecap="round"/>' +
      torso(CREAM, '#bcc8dd', emblem(CYAN)) +
      '<path d="M142 36 Q170 10 188 22" fill="none" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/><circle cx="190" cy="22" r="10" ' + f(PINK, 6) + '/>' +
      '<circle cx="110" cy="96" r="64" ' + f('#f7fcff', 8) + '/>' +
      '<circle cx="46" cy="96" r="12" ' + f(YELLOW, 6) + '/><circle cx="174" cy="96" r="12" ' + f(YELLOW, 6) + '/>' +
      '<rect x="66" y="62" width="88" height="66" rx="31" fill="#0c1436" stroke="' + INK + '" stroke-width="6"/>' +
      '<ellipse cx="110" cy="98" rx="35" ry="33" fill="#ffd2a2" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M82 82 Q110 62 138 82 Q122 74 110 78 Q98 74 82 82 Z" fill="#5b2c1a"/>' +
      eyes('normal', { y: 97, gap: 19, pupil: INK, sw: 5 }) + mouth('smile', { y: 124 }) +
      '<path d="M74 82 Q80 68 94 58" fill="none" stroke="#bfefff" stroke-width="8" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M76 154 H144 V166 Q110 180 76 166 Z" ' + f('#c7d2e8', 7) + '/>' +
      '<rect x="82" y="178" width="56" height="26" rx="8" ' + f('#10204f', 6) + '/><circle cx="94" cy="191" r="5" fill="' + CYAN + '"/><circle cx="110" cy="191" r="5" fill="' + RED + '"/><circle cx="126" cy="191" r="5" fill="' + LIME + '"/>' +
      spark(38, 64, 10, YELLOW) + spark(184, 64, 8, CYAN);
  };

  var OUT = {};
  Object.keys(H).forEach(function (k) { OUT[k] = H[k](); });
  window.BRAWL_HEROES = OUT;
})();
