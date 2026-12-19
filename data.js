/* 星斗抓抓机 · 玩家名单与斗士图鉴
 * 名单来自老师提供的 36 人班级名单。
 * 36 位斗士是机台里的“星降盲盒”，与同学没有固定对应：每次从今天还没被抽到的同学里随机选一位。
 * 抽中不加分，回答正确才 +1 颗星；回答错误不扣分。积分从 0 开始。
 * 旧版存档（roll 事件曾自带 +1）会在加载时自动改写成“回答正确”，积分不丢。
 */
(function () {
  'use strict';

  // 玩家卡主题色循环：6 种电玩配色，按行错开，避免整列同色
  const THEMES = ['volt', 'inferno', 'lime', 'aqua', 'violet', 'gold'];

  // 稀有度：星星数量、标签与代表色
  const RARITY = {
    rare: { label: '稀有', en: 'RARE', stars: 1, color: '#58d84a' },
    superRare: { label: '超稀有', en: 'SUPER RARE', stars: 2, color: '#2f8bff' },
    epic: { label: '史诗', en: 'EPIC', stars: 3, color: '#b05cff' },
    mythic: { label: '神话', en: 'MYTHIC', stars: 4, color: '#ff3b4e' },
    legendary: { label: '传奇', en: 'LEGENDARY', stars: 5, color: '#ffd21f' }
  };

  // 斗士职业
  const CLASS_LABELS = {
    tank: '坦克',
    assassin: '刺客',
    marksman: '射手',
    artillery: '投弹手',
    controller: '控场',
    support: '辅助',
    fighter: '格斗',
    assault: '火力手',
    speedster: '机动'
  };

  // 36 位原创斗士：[key, 名字, 稀有度, 职业]
  const HERO_DEFS = [
    ['spark', '火花', 'epic', 'assassin'],
    ['tank', '铁头', 'superRare', 'tank'],
    ['neon', '霓虹', 'epic', 'assassin'],
    ['skater', '阿飞', 'rare', 'speedster'],
    ['wave', '电波', 'epic', 'controller'],
    ['boom', '阿炸', 'superRare', 'artillery'],
    ['king', '老K', 'legendary', 'tank'],
    ['shadow', '暗影', 'epic', 'assassin'],
    ['shield', '蓝盾', 'superRare', 'tank'],
    ['frost', '冰冰', 'epic', 'controller'],
    ['blaze', '火火', 'mythic', 'assault'],
    ['thunder', '雷公', 'legendary', 'assault'],
    ['rock', '摇滚', 'epic', 'support'],
    ['archer', '神箭', 'rare', 'marksman'],
    ['jet', '小飞', 'rare', 'speedster'],
    ['fist', '拳套', 'rare', 'fighter'],
    ['magician', '魔术', 'epic', 'controller'],
    ['alien', '外星客', 'mythic', 'marksman'],
    ['shroom', '菇菇', 'superRare', 'support'],
    ['cactus', '刺刺', 'superRare', 'tank'],
    ['ghost', '小幽灵', 'epic', 'assassin'],
    ['skull', '骷髅', 'superRare', 'assault'],
    ['stone', '石头', 'superRare', 'tank'],
    ['cloud', '云朵', 'rare', 'support'],
    ['angel', '天使', 'mythic', 'support'],
    ['devil', '恶魔', 'mythic', 'assassin'],
    ['knight', '骑士', 'epic', 'tank'],
    ['yoyo', '悠悠', 'rare', 'fighter'],
    ['chef', '大厨', 'rare', 'support'],
    ['detective', '侦探', 'epic', 'marksman'],
    ['mecha', '机甲', 'legendary', 'tank'],
    ['pirate', '船长', 'epic', 'assault'],
    ['witch', '女巫', 'mythic', 'controller'],
    ['genie', '灯神', 'legendary', 'support'],
    ['clown', '小丑', 'mythic', 'artillery'],
    ['astronaut', '宇航员', 'epic', 'controller']
  ];

  // 老师提供的 36 人班级名单
  const ROSTER_NAMES = [
    '杜伊依', '顾妙竹', '黄如斯', '刘静宜', '刘思怡', '卢允雯',
    '钱辰祎', '沈玥', '施雁琳', '唐睿琦', '陶佳琪', '薛涵钰',
    '张嘉怡', '张羽乔', '陈玮玮', '陈之阳', '董名轩', '龚屹',
    '顾智俊', '韩琰青', '江宗衡', '李润文', '秦朗', '沈奕辰',
    '施嘉杰', '王嘉翎', '魏诣', '奚王之', '肖晨希', '徐甦逸',
    '薛文昊', '杨徐豪', '张家睿', '章厚君', '查焕鸿', '赵翊廷'
  ];

  function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  /** 只包含基础信息的名单（不含积分/记录） */
  function buildRoster() {
    return ROSTER_NAMES.map(function (name, i) {
      return {
        id: String(i + 1),
        no: i + 1,
        name: name,
        theme: THEMES[(i + Math.floor(i / 6) * 2) % THEMES.length]
      };
    });
  }

  /** 斗士只是机台里的星降盲盒，独立于名单存在。 */
  function buildHeroMeta() {
    const meta = {};
    HERO_DEFS.forEach(function (row, i) {
      const rarity = RARITY[row[2]] || RARITY.epic;
      meta[row[0]] = {
        key: row[0],
        name: row[1],
        rarity: row[2],
        rarityLabel: rarity.label,
        rarityEn: rarity.en,
        rarityColor: rarity.color,
        stars: rarity.stars,
        cls: row[3],
        clsLabel: CLASS_LABELS[row[3]] || row[3],
        theme: THEMES[(i + Math.floor(i / 6) * 2) % THEMES.length]
      };
    });
    return meta;
  }

  /** 每位同学都从 0 颗星开始。 */
  function buildSeedStudents() {
    return buildRoster().map(function (base) {
      return Object.assign({}, base, { points: 0, history: [] });
    });
  }

  window.BRAWL_DATA = {
    defaultClassName: '高二三班',
    storeKey: 'starr-claw-v2',
    legacyStoreKeys: ['sunny-valley-farm-v2'],
    themes: THEMES,
    rarity: RARITY,
    classLabels: CLASS_LABELS,
    heroKeys: HERO_DEFS.map(function (row) { return row[0]; }),
    heroMeta: buildHeroMeta(),
    buildRoster: buildRoster,
    buildSeedStudents: buildSeedStudents,
    startOfDay: startOfDay
  };
})();
