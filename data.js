/* 太阳谷农场 · 名单与基础数据
 * 名单来自老师提供的 36 人班级名单。
 * 小动物并不固定属于某位同学：农场分“晨间牧场 / 林边来客 / 午后时光”三组
 * 轮换出场，36 只小动物各有自己的合理岗位和日常动作；它们只是
 * “随机抽一位同学”的幸运按钮。抽中不加分，回答正确才 +1 颗星；
 * 积分从 0 开始，全部来自勇敢回答。
 * 旧版存档（roll 事件曾自带 +1）会在加载时自动改写成“回答正确”，积分不丢。
 */
(function () {
  'use strict';

  // 主题色循环：6 种 Pastel 色，按行错开，避免整列同色
  const THEMES = ['butter', 'rose', 'peach', 'lilac', 'sky', 'mint'];

  // 农场里的 36 只小动物：三组轮换、各有合理岗位，和名单没有固定对应关系
  // [动物 key, 物种]
  const ANIMAL_DEFS = [
    ['cow', '奶牛'],
    ['rabbit', '小兔'],
    ['pig', '小猪'],
    ['sheep', '绵羊'],
    ['duck', '小鸭'],
    ['horse', '小马'],
    ['hen', '母鸡'],
    ['cat', '小猫'],
    ['dog', '小狗'],
    ['goat', '山羊'],
    ['goose', '大白鹅'],
    ['donkey', '小毛驴'],
    ['alpaca', '羊驼'],
    ['turkey', '火鸡'],
    ['buffalo', '小水牛'],
    ['rooster', '小公鸡'],
    ['calf', '小牛犊'],
    ['foal', '小马驹'],
    ['hamster', '小仓鼠'],
    ['guineaPig', '小豚鼠'],
    ['pigeon', '小鸽子'],
    ['peacock', '小孔雀'],
    ['squirrel', '小松鼠'],
    ['fox', '小狐狸'],
    ['hedgehog', '小刺猬'],
    ['raccoon', '小浣熊'],
    ['deer', '小鹿'],
    ['bear', '小熊'],
    ['frog', '小青蛙'],
    ['turtle', '小乌龟'],
    ['bee', '小蜜蜂'],
    ['snail', '小蜗牛'],
    ['koi', '小锦鲤'],
    ['owl', '猫头鹰'],
    ['lamb', '小羊羔'],
    ['piglet', '小乳猪']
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

  /** 动物只是农场里的幸运按钮，独立于名单存在；三组轮换、各有岗位。 */
  function buildAnimalMeta() {
    const meta = {};
    ANIMAL_DEFS.forEach(function (row, i) {
      meta[row[0]] = {
        key: row[0],
        type: row[1],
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

  window.FARM_DATA = {
    defaultClassName: '高二三班',
    storeKey: 'sunny-valley-farm-v2',
    animalKeys: ANIMAL_DEFS.map(function (row) { return row[0]; }),
    animalMeta: buildAnimalMeta(),
    buildRoster: buildRoster,
    buildSeedStudents: buildSeedStudents,
    startOfDay: startOfDay
  };
})();
