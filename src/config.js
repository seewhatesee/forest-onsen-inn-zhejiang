/* 《森林温泉旅馆 · 夏日海岛篇》共享配置与接口契约 */
(function (global) {
  'use strict';

  var FSI = global.FSI = global.FSI || {};

  FSI.CONFIG = {
    shop: { name: '山居小店', locality: '武义', province: '浙江' },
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

    // 每次入座选定一种语言，整单保持一致
    mandarinChance: 0.30,
    items: [
      { id: 'taro', en: 'Wǔyì yùjiǎo', zh: '武义芋饺', phrase: 'a plate of Wǔyì yùjiǎo', category: 'food', unlockDay: 1, culture: 'CN' },
      { id: 'wuyang', en: 'Wǔyáng Chūnyǔ chá', zh: '武阳春雨茶', phrase: 'a cup of Wǔyáng Chūnyǔ chá', category: 'drink', unlockDay: 1, culture: 'CN' },
      { id: 'wonton', en: 'Xuānpíng húntun', zh: '宣平馄饨', phrase: 'a bowl of Xuānpíng húntun', category: 'food', unlockDay: 2, culture: 'CN' },
      { id: 'sandwich',   en: 'Sandwich',      zh: '三明治',   category: 'food',   unlockDay: 1, culture: 'AU', color: 0xF2D28B },
      { id: 'steamedbun', en: 'mántou', zh: '馒头', phrase: 'a mántou', category: 'food',   unlockDay: 2, culture: 'CN', color: 0xF7F0DD },
      { id: 'orangejuice',en: 'Orange juice',  zh: '橙汁',     category: 'drink',  unlockDay: 1, culture: 'AU', color: 0xFFA93B },
      { id: 'milk',       en: 'Milk',          zh: '牛奶',     category: 'drink',  unlockDay: 2, culture: 'AU', color: 0xF8F6EE },
      { id: 'soymilk', en: 'dòujiāng', zh: '豆浆', phrase: 'a cup of dòujiāng', category: 'drink',  unlockDay: 3, culture: 'CN', color: 0xEFE2C2 },
      { id: 'towel',      en: 'Towel',         zh: '毛巾',     category: 'towel',  unlockDay: 1, culture: 'ALL', color: 0x8FD3E8 },
      { id: 'bathbucket', en: 'Bath bucket',   zh: '木浴桶',   category: 'bath',   unlockDay: 1, culture: 'ALL', color: 0xC7915A },
      { id: 'sponge',     en: 'Sponge',        zh: '海绵',     category: 'bath',   unlockDay: 2, culture: 'ALL', color: 0xF7DA7B }
    ],

    // 扩展词库（M6 可选开启，默认关闭）
    extensionItems: [
      { id: 'pizza',      en: 'Pizza',          zh: '披萨',     category: 'food',  unlockDay: 4, culture: 'AU', color: 0xE8835A },
      { id: 'noodles', en: 'miàntiáo', zh: '面条', phrase: 'a bowl of miàntiáo', category: 'food',  unlockDay: 4, culture: 'CN', color: 0xF0D89E },
      { id: 'rice', en: 'mǐfàn', zh: '米饭', phrase: 'a bowl of mǐfàn', category: 'food',  unlockDay: 5, culture: 'CN', color: 0xF8F5EC },
      { id: 'warmsoup', en: 'nuǎntāng', zh: '暖汤', phrase: 'a bowl of nuǎntāng', category: 'drink', unlockDay: 4, culture: 'CN', color: 0xD89B5B },
      { id: 'greentea', en: 'lǜchá', zh: '绿茶', phrase: 'a cup of lǜchá', category: 'drink', unlockDay: 4, culture: 'CN', color: 0x8DBE72 },
      { id: 'blacktea', en: 'hóngchá', zh: '红茶', phrase: 'a cup of hóngchá', category: 'drink', unlockDay: 5, culture: 'CN', color: 0xA95C3C },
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

    zhujiGuests: ['egret','kingfisher'],
    animals: ['tanuki', 'bunny', 'hedgehog', 'fox', 'deer', 'treefrog'],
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
      { id: 'day_two',        zh: '小店第二天', en: 'Day Two',        desc: '迎来第二天清晨', icon: '🌅' },
      { id: 'gentle_friend',  zh: '温柔的问候', en: 'Kind Greeting',  desc: '和庭院小动物打招呼 3 次', icon: '💌' }
    ]
  };

  // 光照预设（M0/M1 三时段同几何）
  FSI.LIGHTING = {
    // Phase 2.4: keep the miniature foreground clear, with a warm directional key and cooler fill.
    morning: {
      skyTop: 0x719FBA, skyBottom: 0xC3D8DB, fogColor: 0xBDD5D9, fogNear: 44, fogFar: 98,
      hemiSky: 0xD6E6F4, hemiGround: 0x8F9276, hemiIntensity: 0.30,
      sunColor: 0xFFF0D9, sunIntensity: 1.42, sunPosition: [-9, 12, 11],
      ambientIntensity: 0.07, seaColor: 0x398D92, lanternIntensity: 0.0,
      fireflies: false, exposure: 0.94
    },
    afternoon: {
      skyTop: 0x3D90C3, skyBottom: 0xB3D9E5, fogColor: 0xADD0D8, fogNear: 46, fogFar: 105,
      hemiSky: 0xD4E9FF, hemiGround: 0x929B76, hemiIntensity: 0.28,
      sunColor: 0xFFE8C7, sunIntensity: 1.52, sunPosition: [11, 14, 9],
      ambientIntensity: 0.06, seaColor: 0x2795A0, lanternIntensity: 0.0,
      fireflies: false, exposure: 0.92
    },
    dusk: {
      skyTop: 0x39457E, skyBottom: 0xDCA18C, fogColor: 0xC3948D, fogNear: 42, fogFar: 95,
      hemiSky: 0x9EAAC5, hemiGround: 0x79645B, hemiIntensity: 0.30,
      sunColor: 0xFFC08A, sunIntensity: 1.18, sunPosition: [-12, 7, 5],
      ambientIntensity: 0.07, seaColor: 0x286B83, lanternIntensity: 1.65,
      fireflies: true, exposure: 0.99
    },
    night: {
      skyTop: 0x111C3E, skyBottom: 0x2C3C6E, fogColor: 0x1D2B50, fogNear: 40, fogFar: 86,
      hemiSky: 0x7790BA, hemiGround: 0x354653, hemiIntensity: 0.32,
      sunColor: 0xAABFE9, sunIntensity: 0.43, sunPosition: [-8, 12, 10],
      ambientIntensity: 0.07, seaColor: 0x174663, lanternIntensity: 2.35,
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
