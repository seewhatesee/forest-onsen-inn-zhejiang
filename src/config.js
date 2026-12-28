/* 《森林温泉旅馆 · 夏日海岛篇》共享配置与接口契约 */
(function (global) {
  'use strict';

  var FSI = global.FSI = global.FSI || {};

  FSI.CONFIG = {
    storageKey: 'forest_onsen_zhejiang_v1',
    debugQuery: 'debug=1',

    camera: {
      position: [14.0, 9.0, 17.4],
      target: [0, 1.2, -0.5],
      fov: 34,
      near: 0.1,
      far: 140
    },

    palette: {
      whitewash: 0xF7F1E3,
      honeyWood: 0xCE9C60,
      lightWood: 0xDFB989,
      darkWood: 0x9C6B44,
      skyBlue: 0x5EC2E8,
      seafoam: 0x47C9C6,
      seaDeep: 0x249FB8,
      leafGreen: 0x86C46A,
      deepGreen: 0x5C9A55,
      lemon: 0xFFD35C,
      coral: 0xFF8B6B,
      stone: 0xB8C2C0,
      roofBlue: 0x7FA8BA,
      towelBlue: 0x8FD3E8,
      duskPink: 0xF5A38B,
      duskIndigo: 0x2E3A6B
    },

    // 世界坐标契约（所有模块必须遵守）
    layout: {
      islandRadius: 8.9,
      courtRotY: 0.30,
      counter: { x: 0, z: 1.0, width: 5.8, depth: 1.0, height: 1.05 },
      shelfStandX: [-1.95, -0.65, 0.65, 1.95],
      shelfStandZ: -0.35,
      guestSeats: [
        { x: -1.15, z: 2.08, rotY: 0.10 },
        { x: 1.15, z: 2.08, rotY: -0.10 }
      ],
      tray: { x: 0, y: 1.08, z: 0.95 },
      inn: { x: -5.1, z: -3.45 },
      onsen: { x: 4.7, z: -1.5, radius: 2.1 },
      pier: { x: 7.8, z: -3.9 },
      stoneLantern: { x: -4.4, z: 2.35 }
    },

    // 时段推进：每 10 位客人切一段，黄昏结束强制真实 45 分钟休息
    guestsPerSegment: 10,
    segments: ['morning', 'afternoon', 'dusk'],
    restMinutes: 45,

    // 耐心（秒）：温柔宽裕，仅用于挥手离开判定，不显示数字
    patience: { early: 75, mid: 68, late: 60 },
    maxWrongAttempts: 3,

    // 核心 8 件物品（食物 2 + 饮品 3 + 毛巾 1 + 浴具 2）
    items: [
      { id: 'sandwich',   en: 'Sandwich',      zh: '三明治',   category: 'food',   unlockDay: 1, culture: 'AU', color: 0xF2D28B },
      { id: 'steamedbun', en: 'Steamed bun',   zh: '馒头',     category: 'food',   unlockDay: 2, culture: 'CN', color: 0xF7F0DD },
      { id: 'orangejuice',en: 'Orange juice',  zh: '橙汁',     category: 'drink',  unlockDay: 1, culture: 'AU', color: 0xFFA93B },
      { id: 'milk',       en: 'Milk',          zh: '牛奶',     category: 'drink',  unlockDay: 2, culture: 'AU', color: 0xF8F6EE },
      { id: 'soymilk',    en: 'Soy milk',      zh: '豆浆',     category: 'drink',  unlockDay: 3, culture: 'CN', color: 0xEFE2C2 },
      { id: 'towel',      en: 'Towel',         zh: '毛巾',     category: 'towel',  unlockDay: 1, culture: 'ALL', color: 0x8FD3E8 },
      { id: 'bathbucket', en: 'Bath bucket',   zh: '木浴桶',   category: 'bath',   unlockDay: 1, culture: 'ALL', color: 0xC7915A },
      { id: 'sponge',     en: 'Sponge',        zh: '海绵',     category: 'bath',   unlockDay: 2, culture: 'ALL', color: 0xF7DA7B }
    ],

    // 扩展词库（M6 可选开启，默认关闭）
    extensionItems: [
      { id: 'pizza',      en: 'Pizza',          zh: '披萨',     category: 'food',  unlockDay: 4, culture: 'AU', color: 0xE8835A },
      { id: 'noodles',    en: 'Noodles',        zh: '面条',     category: 'food',  unlockDay: 4, culture: 'CN', color: 0xF0D89E },
      { id: 'rice',       en: 'Rice',           zh: '米饭',     category: 'food',  unlockDay: 5, culture: 'CN', color: 0xF8F5EC },
      { id: 'warmsoup',   en: 'Warm soup',      zh: '暖汤',     category: 'drink', unlockDay: 4, culture: 'CN', color: 0xD89B5B },
      { id: 'greentea',   en: 'Green tea',      zh: '绿茶',     category: 'drink', unlockDay: 4, culture: 'CN', color: 0x8DBE72 },
      { id: 'blacktea',   en: 'Black tea',      zh: '红茶',     category: 'drink', unlockDay: 5, culture: 'CN', color: 0xA95C3C },
      { id: 'lemonade',   en: 'Lemonade',       zh: '柠檬水',   category: 'drink', unlockDay: 5, culture: 'SUMMER', color: 0xFFE066 },
      { id: 'watermelon', en: 'Watermelon juice', zh: '西瓜汁', category: 'drink', unlockDay: 6, culture: 'SUMMER', color: 0xF46E6E },
      { id: 'riceball',   en: 'Rice ball',      zh: '饭团',     category: 'food',  unlockDay: 6, culture: 'SUMMER', color: 0xF7F3E6 },
      { id: 'dango',      en: 'Dango',          zh: '团子',     category: 'food',  unlockDay: 6, culture: 'SUMMER', color: 0xF3B6C6 },
      { id: 'icedmatcha', en: 'Iced matcha',    zh: '冰抹茶',   category: 'drink', unlockDay: 6, culture: 'SUMMER', color: 0x88C478 },
      { id: 'bathbrush',  en: 'Bath brush',     zh: '浴刷',     category: 'bath',  unlockDay: 6, culture: 'ALL', color: 0xC99A64 }
    ],

    categories: [
      { id: 'food',  en: 'Food',  zh: '食物', x: -1.95, icon: 'triangle' },
      { id: 'drink', en: 'Drink', zh: '饮品', x: -0.65, icon: 'cup' },
      { id: 'towel', en: 'Towel', zh: '毛巾', x:  0.65, icon: 'towel' },
      { id: 'bath',  en: 'Bath',  zh: '浴具', x:  1.95, icon: 'bucket' }
    ],

    animals: ['tanuki', 'bunny', 'hedgehog', 'fox', 'deer'],
    wanderers: ['squirrel', 'duck', 'seagull'],

    stickers: [
      { id: 'first_delivery', zh: '第一份心意', en: 'First Delivery', desc: '首次正确递送整单', icon: '🌊' },
      { id: 'food_master',    zh: '美味小达人', en: 'Yummy Listener', desc: '听懂并递送 3 次食物', icon: '🥪' },
      { id: 'drink_master',   zh: '清凉饮品师', en: 'Cool Sipper',    desc: '听懂并递送 3 次饮品', icon: '🧃' },
      { id: 'towel_master',   zh: '柔软小管家', en: 'Cozy Keeper',    desc: '听懂并递送 3 次毛巾', icon: '🧺' },
      { id: 'bath_master',    zh: '泡汤小帮手', en: 'Spa Helper',     desc: '听懂并递送 3 次浴具', icon: '🪣' },
      { id: 'all_four',       zh: '四样全齐',   en: 'Full Set',       desc: '单局集齐四类物品各一次', icon: '✨' },
      { id: 'tanuki_friend',  zh: '狸猫好朋友', en: 'Tanuki Pal',     desc: '服务过小狸猫', icon: '🦝' },
      { id: 'bunny_friend',   zh: '白兔好朋友', en: 'Bunny Pal',      desc: '服务过小白兔', icon: '🐰' },
      { id: 'fox_friend',     zh: '红狐好朋友', en: 'Fox Pal',        desc: '服务过小狐狸', icon: '🦊' },
      { id: 'deer_friend',    zh: '小鹿好朋友', en: 'Deer Pal',       desc: '服务过小鹿', icon: '🦌' },
      { id: 'hedgehog_friend',zh: '刺猬好朋友', en: 'Hedgehog Pal',   desc: '服务过小刺猬', icon: '🦔' },
      { id: 'word_collector', zh: '词汇收藏家', en: 'Word Collector', desc: '累计听懂 8 个英文物品词', icon: '📖' },
      { id: 'day_two',        zh: '海岛第二天', en: 'Day Two',        desc: '迎来第二天清晨', icon: '🌅' },
      { id: 'gentle_friend',  zh: '温柔的问候', en: 'Kind Greeting',  desc: '和庭院小动物打招呼 3 次', icon: '💌' }
    ]
  };

  // 光照预设（M0/M1 三时段同几何）
  FSI.LIGHTING = {
    morning: {
      skyTop: 0x8CC6E6, skyBottom: 0xDFEFF5, fogColor: 0xCFE4EE, fogNear: 24, fogFar: 70,
      hemiSky: 0xDCEEFF, hemiGround: 0x9FB8B0, hemiIntensity: 0.46,
      sunColor: 0xF2F8FF, sunIntensity: 0.66, sunPosition: [-9, 11, -5],
      ambientIntensity: 0.06, seaColor: 0x5EB6C8, lanternIntensity: 0.0,
      fireflies: false, exposure: 1.02
    },
    afternoon: {
      skyTop: 0x35A9E2, skyBottom: 0xB9E8F6, fogColor: 0xAEDDEB, fogNear: 40, fogFar: 95,
      hemiSky: 0xD6EEFF, hemiGround: 0x9FA976, hemiIntensity: 0.36,
      sunColor: 0xFFE0A8, sunIntensity: 0.95, sunPosition: [12, 13, -4],
      ambientIntensity: 0.05, seaColor: 0x22BAC9, lanternIntensity: 0.0,
      fireflies: false, exposure: 0.96
    },
    dusk: {
      skyTop: 0x39457E, skyBottom: 0xF4A38B, fogColor: 0xD9948C, fogNear: 34, fogFar: 86,
      hemiSky: 0xAA8CC6, hemiGround: 0x6B5752, hemiIntensity: 0.40,
      sunColor: 0xFF9C58, sunIntensity: 0.95, sunPosition: [-6, 5.0, -22],
      ambientIntensity: 0.06, seaColor: 0x2C7694, lanternIntensity: 1.65,
      fireflies: true, exposure: 1.05
    },
    night: {
      skyTop: 0x111C3E, skyBottom: 0x2C3C6E, fogColor: 0x1D2B50, fogNear: 28, fogFar: 78,
      hemiSky: 0x5A72AC, hemiGround: 0x283744, hemiIntensity: 0.30,
      sunColor: 0x9AB3E4, sunIntensity: 0.30, sunPosition: [-8, 12, -8],
      ambientIntensity: 0.05, seaColor: 0x174663, lanternIntensity: 2.35,
      fireflies: true, exposure: 1.05
    }
  };

  // 模块接口契约
  // FSI.Assets.buildItem(id) -> THREE.Group (userData.itemId, 底部中心为原点, 尺寸约 0.45~0.65)
  // FSI.Assets.buildAnimal(species) -> { group, setPose(name), update(dt, time), species }
  // FSI.World.create(canvasContainer) -> { scene, camera, renderer, setTimeOfDay(key), update(dt, time), interactables, seatTransform(index), shelfTransform(category), trayAnchor() }
  // FSI.UI.init(callbacks) -> 控制 DOM 覆盖层
  // FSI.Audio.speak(text, opts), FSI.Audio.sfx(name), FSI.Audio.setMuted(bool)
})(window);
