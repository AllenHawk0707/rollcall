/* 星斗抓抓机 · 玩家名单与扭蛋图鉴
 * 名单来自老师提供的 36 人班级名单。
 * 机台里只有扭蛋，没有角色立绘：三批扭蛋 16 / 15 / 15 款，共 46 款。
 * 扭蛋与同学没有固定对应：每次从今天还没被抽到的同学里随机选一位。
 * 抽中不加分，回答正确才 +1 颗星；回答错误不扣分。积分从 0 开始。
 * 旧版存档（roll 事件曾自带 +1）会在加载时自动改写成“回答正确”，积分不丢。
 */
(function () {
  'use strict';

  // 玩家卡主题色循环：6 种电玩配色，按行错开，避免整列同色
  const THEMES = ['volt', 'inferno', 'lime', 'aqua', 'violet', 'gold'];

  // 扭蛋款式：标签、英文与代表色
  const TIERS = {
    common: { label: '普通款', short: '普通', en: 'COMMON', color: '#58d84a' },
    rare: { label: '闪亮款', short: '闪亮', en: 'SHINY', color: '#2f8bff' },
    epic: { label: '限定款', short: '限定', en: 'LIMITED', color: '#b05cff' },
    mythic: { label: '隐藏款', short: '隐藏', en: 'HIDDEN', color: '#ff3b4e' },
    legendary: { label: '星辉款', short: '星辉', en: 'STARR', color: '#ffd21f' }
  };

  /**
   * 46 款原创扭蛋：
   * [key, 名称, 款式, 徽标, 上半壳, 下半壳, 中缝带, 花纹]
   * 徽标引用 index.html 的 SVG sprite（i-heart / i-moon / i-sun / i-flame / i-clover / i-diamond 等）。
   */
  const CAPSULE_DEFS = [
    // ---------- 街头乱斗 · STREET BRAWL（16） ----------
    ['cola', '可乐冰', 'rare', 'bolt', '#ff6b4a', '#8e1b2d', '#ffd21f', 'stripes'],
    ['soda', '苏打星', 'common', 'sparkle', '#7fe8ff', '#1f6bff', '#fff8e6', 'dots'],
    ['peach', '蜜桃弹', 'common', 'heart', '#ffb6cc', '#ff4f8b', '#fff8e6', 'stars'],
    ['mint', '薄荷糖', 'common', 'clover', '#b8ffd8', '#0fb88a', '#fff8e6', 'stripes'],
    ['lemon', '柠檬电', 'rare', 'sun', '#fff36b', '#ffb300', '#0b1233', 'stripes'],
    ['grape', '葡萄波', 'rare', 'sparkle', '#c9a6ff', '#6a2bd9', '#fff8e6', 'dots'],
    ['orange', '橙子汽', 'common', 'sun', '#ffc46b', '#ff7a00', '#fff8e6', 'rings'],
    ['berry', '莓莓冰', 'epic', 'heart', '#ff85bd', '#a8005a', '#ffe45c', 'stars'],
    ['melon', '蜜瓜仔', 'common', 'clover', '#c2ff85', '#31b84a', '#fff8e6', 'stripes'],
    ['cherry', '樱桃炸弹', 'mythic', 'flame', '#ff7585', '#b00024', '#ffe45c', 'stars'],
    ['lime', '青柠闪', 'rare', 'bolt', '#ddff63', '#4fbf00', '#0b1233', 'dots'],
    ['coco', '椰椰奶', 'common', 'moon', '#f2fff9', '#79c9bd', '#0b1233', 'rings'],
    ['mango', '芒果冰', 'rare', 'sun', '#ffd978', '#ff9a1c', '#fff8e6', 'dots'],
    ['lychee', '荔枝露', 'epic', 'star', '#ffd9e8', '#ff5f9f', '#fff8e6', 'rings'],
    ['pop', '波波糖', 'epic', 'dice', '#86e8ff', '#ff5fb0', '#ffe45c', 'checker'],
    ['star', '星辉糖', 'legendary', 'crown', '#ffe867', '#ff9d00', '#b1005c', 'stars'],

    // ---------- 午夜派对 · MIDNIGHT RIOT（15） ----------
    ['cocoa', '可可夜', 'rare', 'moon', '#b17dff', '#3a1c7a', '#ffe45c', 'stripes'],
    ['vanilla', '香草云', 'common', 'sparkle', '#fff6dc', '#c9b8ff', '#0b1233', 'dots'],
    ['caramel', '焦糖布丁', 'rare', 'crown', '#ffd27a', '#9a4b1e', '#fff8e6', 'rings'],
    ['coffee', '浓缩夜', 'common', 'bolt', '#a77a5e', '#2f1b17', '#ffd21f', 'stripes'],
    ['coconut', '椰影', 'common', 'moon', '#c8fff2', '#008f8a', '#fff8e6', 'dots'],
    ['yogurt', '酸奶油', 'common', 'sparkle', '#ffffff', '#bfe1ff', '#ff5fa8', 'stars'],
    ['pear', '雪梨光', 'common', 'clover', '#e8ffa0', '#6fae2a', '#fff8e6', 'stripes'],
    ['grapefruit', '西柚红', 'rare', 'heart', '#ffb0a0', '#d81b60', '#fff8e6', 'dots'],
    ['guava', '番石榴', 'epic', 'star', '#ffbfc5', '#17a673', '#ffe45c', 'rings'],
    ['blackcurrant', '黑加仑', 'epic', 'moon', '#b49cff', '#2b0a4f', '#ffd21f', 'stars'],
    ['kiwi', '奇异果', 'rare', 'clover', '#cfff85', '#3b9c22', '#0b1233', 'dots'],
    ['watermelon', '西瓜夏', 'common', 'sun', '#ff8585', '#1ca35a', '#fff8e6', 'stripes'],
    ['pomelo', '柚子蜜', 'rare', 'sun', '#fff2a8', '#f0a100', '#fff8e6', 'rings'],
    ['passionfruit', '百香弹', 'mythic', 'flame', '#ffdc66', '#a13bff', '#0b1233', 'stars'],
    ['midnight', '午夜星', 'legendary', 'star', '#7773ff', '#0b1233', '#ffd21f', 'stars'],

    // ---------- 星辉限定 · STARR LIMITED（15） ----------
    ['ruby', '红宝石', 'epic', 'diamond', '#ff8595', '#98001f', '#ffe45c', 'checker'],
    ['topaz', '黄玉光', 'rare', 'sun', '#ffec75', '#cc8500', '#fff8e6', 'stripes'],
    ['emerald', '翡翠梦', 'epic', 'clover', '#80ffb6', '#007f4f', '#fff8e6', 'rings'],
    ['sapphire', '蓝宝石', 'epic', 'star', '#83ccff', '#0a3fc4', '#ffe45c', 'dots'],
    ['amethyst', '紫水晶', 'epic', 'moon', '#d9adff', '#591aad', '#ffe45c', 'stars'],
    ['pearl', '珍珠白', 'rare', 'sparkle', '#ffffff', '#b7d6ff', '#ff74b7', 'rings'],
    ['coral', '珊瑚橘', 'rare', 'heart', '#ffc0aa', '#ff4d4f', '#fff8e6', 'stripes'],
    ['onyx', '黑曜星', 'mythic', 'skull', '#6f6f95', '#111126', '#ffd21f', 'stars'],
    ['aurora', '极光带', 'legendary', 'sparkle', '#6affd8', '#7333ff', '#ffe45c', 'rings'],
    ['nebula', '星云糖', 'mythic', 'moon', '#ff91dd', '#352cff', '#ffe45c', 'stars'],
    ['comet', '彗星尾', 'rare', 'bolt', '#fff89a', '#6f45ff', '#fff8e6', 'stripes'],
    ['eclipse', '日蚀环', 'mythic', 'sun', '#ffd21f', '#0b1233', '#ff5a3c', 'rings'],
    ['prism', '棱镜彩', 'legendary', 'diamond', '#ffa6e8', '#2fd9ff', '#0b1233', 'checker'],
    ['starr', '星辉核', 'legendary', 'crown', '#ffe968', '#ff3b4e', '#0b1233', 'stars'],
    ['galaxy', '银河芯', 'mythic', 'star', '#7d7dff', '#a8005a', '#ffe45c', 'dots']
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

  /** 扭蛋只是机台里的随机款，独立于名单存在。 */
  function buildCapsuleMeta() {
    const meta = {};
    CAPSULE_DEFS.forEach(function (row) {
      const tier = TIERS[row[2]] || TIERS.common;
      meta[row[0]] = {
        key: row[0],
        name: row[1],
        tier: row[2],
        tierLabel: tier.label,
        tierShort: tier.short,
        tierEn: tier.en,
        tierColor: tier.color,
        emblem: row[3],
        top: row[4],
        bottom: row[5],
        accent: row[6],
        pattern: row[7]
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

  window.CLAW_DATA = {
    defaultClassName: '高二三班',
    storeKey: 'starr-claw-v2',
    legacyStoreKeys: ['sunny-valley-farm-v2'],
    themes: THEMES,
    tiers: TIERS,
    capsuleKeys: CAPSULE_DEFS.map(function (row) { return row[0]; }),
    capsuleMeta: buildCapsuleMeta(),
    buildRoster: buildRoster,
    buildSeedStudents: buildSeedStudents,
    startOfDay: startOfDay
  };
})();
