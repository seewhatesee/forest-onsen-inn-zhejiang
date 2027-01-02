/* 《森林温泉旅馆 · 夏日海岛篇》主控制器与玩法逻辑
 * 经典脚本，无 import/export，兼容 file:// 直接打开。
 * 依赖：FSI.CONFIG / FSI.World / FSI.Assets / FSI.UI / FSI.Audio
 */
(function (global) {
  'use strict';

  var FSI = global.FSI = global.FSI || {};
  var CFG = FSI.CONFIG;
  if (!CFG) {
    if (global.console) console.warn('[FSI] CONFIG missing, game cannot start.');
    return;
  }

  var SEAT_COUNT = 2;
  var STORAGE_KEY = CFG.storageKey || 'forest_onsen_summer_v1';
  var DEBUG = String(global.location && global.location.search || '').indexOf(CFG.debugQuery || 'debug=1') !== -1;

  var ITEM_ICONS = {
    taro: '🥟', wuyang: '🍵', wonton: '🍜', sandwich: '🥪', steamedbun: '🥟', orangejuice: '🧃', milk: '🥛', soymilk: '🥛',
    towel: '🧺', bathbucket: '🪣', sponge: '🧽', pizza: '🍕', noodles: '🍜',
    rice: '🍚', warmsoup: '🍲', greentea: '🍵', blacktea: '🫖', lemonade: '🍋',
    watermelon: '🍉', riceball: '🍙', dango: '🍡', icedmatcha: '🍵', bathbrush: '🪮'
  };
  var CATEGORY_ICONS = { food: '🥪', drink: '🧃', towel: '🧺', bath: '🪣' };
  var SEGMENT_ZH = { morning: '清晨', afternoon: '午后', dusk: '黄昏', night: '夜晚' };
  var ANIMAL_ZH = {
    egret:'白鹭', kingfisher:'普通翠鸟', treefrog: '大树蛙', tanuki: '貉', bunny: '小白兔', hedgehog: '小刺猬', fox: '小狐狸', deer: '小鹿',
    squirrel: '小角鼠', duck: '小白鸭', seagull: '小海鸥'
  };

  /* ---------- 通用防御性工具 ---------- */
  function safeCall(obj, method, args) {
    try {
      if (obj && typeof obj[method] === 'function') {
        return obj[method].apply(obj, args || []);
      }
    } catch (e) {
      if (DEBUG && global.console) console.warn('[FSI] call ' + method + ' failed:', e);
    }
    return undefined;
  }
  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }
  function copyObj(o) {
    var out = {}, k;
    if (!o || typeof o !== 'object') return out;
    for (k in o) {
      if (Object.prototype.hasOwnProperty.call(o, k)) out[k] = o[k];
    }
    return out;
  }
  function cloneData(v) {
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
  }
  function shuffle(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ---------- 持久化状态 ---------- */
  function defaultState() {
    return {
      day: 1,
      segmentIndex: 0,
      servedInSegment: 0,
      coins: 0,
      keeper: FSI.Keeper?.restore(),
      stickers: [],
      bathGuests: [],
      stats: {
        byCategory: { food: 0, drink: 0, towel: 0, bath: 0 },
        bySpecies: {},
        words: {},
        greetings: 0
      },
      wrongAttempts: [0, 0],
      restEndsAt: 0
    };
  }

  var state = defaultState();

  function loadState() {
    var raw = null, parsed = null;
    try {
      raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
    } catch (e) { raw = null; }
    if (!raw) return;
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
    if (!parsed || typeof parsed !== 'object') return;

    var base = defaultState();
    state.day = Math.max(1, Math.floor(num(parsed.day, base.day)));
    state.segmentIndex = clamp(Math.floor(num(parsed.segmentIndex, 0)), 0, CFG.segments.length - 1);
    state.servedInSegment = clamp(Math.floor(num(parsed.servedInSegment, 0)), 0, num(CFG.guestsPerSegment, 10) - 1);
    state.keeper = FSI.Keeper?.restore(parsed.keeper);
    state.coins = Math.max(0, Math.floor(num(parsed.coins, 0)));
    state.stickers = Array.isArray(parsed.stickers) ? parsed.stickers.filter(function (s) { return typeof s === 'string'; }) : [];
    var allowed = CFG.animals.concat(CFG.wanderers,CFG.zhujiGuests);
    state.bathGuests = Array.isArray(parsed.bathGuests) ? parsed.bathGuests.filter(function (id) {
      return allowed.indexOf(id) !== -1;
    }).slice(-3) : [];
    state.restEndsAt = Math.max(0, num(parsed.restEndsAt, 0));
    muted = !!parsed.muted;

    var st = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {};
    var cats = st.byCategory && typeof st.byCategory === 'object' ? st.byCategory : {};
    state.stats.byCategory = {
      food: Math.max(0, num(cats.food, 0)),
      drink: Math.max(0, num(cats.drink, 0)),
      towel: Math.max(0, num(cats.towel, 0)),
      bath: Math.max(0, num(cats.bath, 0))
    };
    state.stats.bySpecies = st.bySpecies && typeof st.bySpecies === 'object' ? copyObj(st.bySpecies) : {};
    state.stats.words = st.words && typeof st.words === 'object' ? copyObj(st.words) : {};
    state.stats.greetings = Math.max(0, num(st.greetings, 0));

    var wrong = parsed.wrongAttempts;
    if (Array.isArray(wrong)) {
      state.wrongAttempts = [Math.max(0, num(wrong[0], 0)), Math.max(0, num(wrong[1], 0))];
    } else if (wrong && typeof wrong === 'object') {
      state.wrongAttempts = [Math.max(0, num(wrong[0], 0)), Math.max(0, num(wrong[1], 0))];
    } else {
      state.wrongAttempts = [0, 0];
    }
  }

  function saveState() {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        day: state.day,
        segmentIndex: state.segmentIndex,
        servedInSegment: state.servedInSegment,
        coins: state.coins,
        keeper: state.keeper,
        stickers: state.stickers.slice(),
        bathGuests: state.bathGuests.slice(),
        stats: {
          byCategory: copyObj(state.stats.byCategory),
          bySpecies: copyObj(state.stats.bySpecies),
          words: copyObj(state.stats.words),
          greetings: num(state.stats.greetings, 0)
        },
        wrongAttempts: state.wrongAttempts.slice(),
        restEndsAt: num(state.restEndsAt, 0),
        muted: !!muted
      }));
      return true;
    } catch (e) { /* 隐私模式或 file:// 限制时静默跳过 */ }
  }

  function totalServedCount() {
    var n = 0, k;
    for (k in state.stats.bySpecies) {
      if (Object.prototype.hasOwnProperty.call(state.stats.bySpecies, k)) {
        n += Math.max(0, num(state.stats.bySpecies[k], 0));
      }
    }
    return n;
  }
  function wordTotal() {
    var n = 0, k;
    for (k in state.stats.words) {
      if (Object.prototype.hasOwnProperty.call(state.stats.words, k)) {
        n += Math.max(0, num(state.stats.words[k], 0));
      }
    }
    return n;
  }

  /* ---------- 运行时变量 ---------- */
  var world = null;
  var UI = FSI.UI || null;
  var audio = FSI.Audio || null;
  var seats = [null, null];          // { index, species, order, phrase, patience, patienceMax, wrongAttempts, guestObj }
  var activeIndex = 0;
  var tray = [];                     // 长度严格等于当前订单件数，元素为 item.id 或 null
  var trayIds = [];                  // 最近一次传给 world.setTrayItems 的紧凑 id 列表
  var wandererList = (CFG.wanderers || ['squirrel', 'duck', 'seagull']).slice();
  var promotionQueue = [];
  var promotionTimer = 18;
  var servicesSincePromotion = 0;
  var spawnCount = 0;
  var greetingFlip = false;
  var restActive = false;
  var birdUpdate = null, observingBird = false;
  var stickerBookOpen = false;
  var muted = false;
  var highlightSlot = -1;
  var hintSlot = -1;
  var pauseReasons = { speech: false, spell: false, hint: false };
  var speechWatchdog = null;
  var spellWatchdog = null;
  var hintTimer = null;
  var restTimer = null;
  var pendingRemoval = [null, null];
  var lastPointerDownAt = 0;
  var lastUIRefresh = 0;
  var sheetItemMode = 'objects';

  /* ---------- 物品与订单生成 ---------- */
  function itemById(id) {
    return unlockedItems().find(d=>d.id===id)||null;
  }
  function unlockedItems() {
    return FSI.menuAt(currentStop,state.day);
  }
  function itemsByCategory() {
    var by = {}, list = unlockedItems(), i, cat, maxPer = 4;
    (CFG.categories || []).forEach(function (c) { by[c.id] = []; });
    for (i = 0; i < list.length; i++) {
      cat = list[i].category;
      if (!by[cat]) by[cat] = [];
      if (by[cat].length < maxPer) by[cat].push(list[i]);
    }
    return by;
  }

  function detectShelfItemMode() {
    var fn = world && world.setShelfItems;
    var src = '';
    try { src = typeof fn === 'function' ? String(fn) : ''; } catch (e) { src = ''; }
    // 若世界模块按对象字段读取（.id/.en/.category），则传物品对象；否则传 id 字符串。
    sheetItemMode = /\.id\b|\.en\b|\.category\b|\.unlockDay\b/.test(src) ? 'objects' : 'ids';
  }
  function shelfPayload() {
    var by = itemsByCategory(), out = {}, k;
    for (k in by) {
      if (!Object.prototype.hasOwnProperty.call(by, k)) continue;
      out[k] = sheetItemMode === 'ids'
        ? by[k].map(function (it) { return it.id; })
        : by[k].map(function (it) { return copyObj(it); });
    }
    return out;
  }
  function updateShelf() {
    if (!world) return;
    detectShelfItemMode();
    safeCall(world, 'setShelfItems', [shelfPayload()]);
  }

  function orderSize() {
    var n = totalServedCount();
    if (state.day <= 1) {
      if (n < 6) return 2;
      return Math.random() < 0.55 ? 2 : 3;
    }
    if (state.day === 2) return 3;
    return Math.random() < 0.5 ? 3 : 4;
  }

  function mandarinItem(item) {
    var units = {taro:'一盘', wonton:'一碗', towel:'一条', sponge:'一块', bathbucket:'一个'};
    return (item.unit || units[item.id] || (item.category === 'drink' ? '一杯' : '一个')) + item.zh;
  }
  function mandarinOrder(items) {
    var parts = items.map(mandarinItem);
    var last = parts.pop();
    return pick(['你好，我想要', '麻烦给我', '请给我']) +
      (parts.length ? parts.join('、') + '和' : '') + last + '，谢谢！';
  }
  function phraseForItem(item) {
    if (item.phrase) return item.phrase;
    var en = String(item.en || '').toLowerCase();
    if (item.category === 'drink' || en === 'warm soup') {
      return 'some ' + en;
    }
    return (/^[aeiou]/.test(en) ? 'an ' : 'a ') + en;
  }
  // 开场白轮换，避免每单都是同一句"复读机"；关键词与冠词/量词保持不变
  var ORDER_OPENERS = [
    'Hello! I\'d like ',
    'Hi there! Could I have ',
    'Hi! I\'d like '
  ];
  function buildOrderPhrase(items) {
    var parts = items.map(phraseForItem), sentence, last;
    if (parts.length === 0) return 'Hello! Something nice, please.';
    if (parts.length === 1) sentence = parts[0];
    else {
      last = parts.pop();
      sentence = parts.join(', ') + ' and ' + last;
    }
    return pick(ORDER_OPENERS) + sentence + ', please.';
  }

  // 逐件复述文本：完整短句代替裸词，冠词/量词与订单句一致，既有语调又保留关键词
  function lowerFirst(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function spellTextFor(item, i, total) {
    var p = phraseForItem(item);
    p = p.charAt(0).toUpperCase() + p.slice(1);
    if (i === 0) return p + '.';
    if (i === total - 1) return 'And ' + lowerFirst(p) + ', please.';
    return 'And ' + lowerFirst(p) + '.';
  }

  function generateOrder() {
    return FSI.orderFrom(unlockedItems(),orderSize(),state.stats.words);
  }

  function speechRate() {
    var n = totalServedCount();
    // 仍慢于常速便于听懂，但不再低到"一字一顿"；自然度主要交给音色与韵律
    if (state.day <= 1 && n < 6) return 0.86;
    if (state.day <= 2) return 0.90;
    return state.day === 3 ? 0.92 : 0.93;
  }
  function patienceFor() {
    var n = totalServedCount();
    if (state.day <= 1 && n < 6) return num(CFG.patience && CFG.patience.early, 75);
    if (state.day <= 2) return num(CFG.patience && CFG.patience.mid, 68);
    return num(CFG.patience && CFG.patience.late, 60);
  }

  /* ---------- 语音与暂停耐心 ---------- */
  var wardrobe, fitting=false;
  var sceneryOnly = false, atlasOpen = false;
  function bathingView() {
    return !!(world && world.lens && world.lens.mode() >= 2);
  }
  function isPaused() {
    return !!(pauseReasons.stock || pauseReasons.voice || fitting || atlasOpen || sceneryOnly || bathingView() || stickerBookOpen || observingBird || pauseReasons.speech || pauseReasons.spell || pauseReasons.hint);
  }
  function speechAvailable() {
    return safeCall(audio, 'isSpeechAvailable', []) !== false;
  }
  function stopAllSpeech() {
    clearTimeout(speechWatchdog);
    clearTimeout(spellWatchdog);
    speechWatchdog = null;
    spellWatchdog = null;
    pauseReasons.speech = false;
    pauseReasons.spell = false;
    highlightSlot = -1;
    safeCall(audio, 'stopSpeech', []);
  }
  function clearHintPause() {
    clearTimeout(hintTimer);
    hintTimer = null;
    pauseReasons.hint = false;
    hintSlot = -1;
    refreshUI(true);
  }
  function speakGuarded(text, opts) {
    if (!text) return;
    opts = opts || {};
    clearTimeout(speechWatchdog);
    var shouldPause = speechAvailable();
    if (shouldPause) pauseReasons.speech = true;
    var wrapped = copyObj(opts);
    var userEnd = opts.onEnd;
    var userDone = opts.onDone;
    wrapped.onEnd = function () {
      pauseReasons.speech = false;
      clearTimeout(speechWatchdog);
      if (typeof userEnd === 'function') userEnd();
      if (typeof userDone === 'function') userDone();
      refreshUI(true);
    };
    wrapped.onDone = wrapped.onEnd;
    wrapped.onend = wrapped.onEnd;
    // style 决定语境韵律（rate/pitch）；仅在显式给出时覆盖，避免把 pitch 一律钳成 1.05 的卡通音
    wrapped.style = opts.style || 'plain';
    if (opts.rate !== undefined && opts.rate !== null) wrapped.rate = num(opts.rate, speechRate());
    if (opts.pitch !== undefined && opts.pitch !== null) wrapped.pitch = num(opts.pitch, 1.0);
    wrapped.lang = opts.lang || 'en-AU';
    if (shouldPause) {
      speechWatchdog = setTimeout(function () {
        pauseReasons.speech = false;
        speechWatchdog = null;
        refreshUI(true);
      }, clamp(text.length * 115 + 1600, 2600, 14000));
    }
    safeCall(audio, 'speak', [text, wrapped]);
  }

  function beginSpellOut() {
    clearTimeout(spellWatchdog);
    pauseReasons.spell = true;
    highlightSlot = -1;
    refreshUI(true);
  }
  function endSpellOut(onDone) {
    clearTimeout(spellWatchdog);
    spellWatchdog = null;
    pauseReasons.spell = false;
    highlightSlot = -1;
    refreshUI(true);
    if (typeof onDone === 'function') onDone();
  }
  function highlightSpellItem(i, items) {
    var it = items && items[i];
    if (!it) return;
    highlightSlot = i;
    safeCall(world, 'highlightItem', [it.id, 2.6]);
    refreshUI(true);
  }
  function spellOut(onDone) {
    var guest = activeGuest();
    if (!guest) return;
    var items = guest.order;
    // 传对象给音频模块，可逐件微调语速/音高；en 保留裸词便于调试与兜底
    var phrases = items.map(function (it, i) {
      return { text: guest.lang === 'zh-CN' ? mandarinItem(it) + '。' : spellTextFor(it, i, items.length), lang: guest.lang, en: it.en };
    });
    var phraseTexts = phrases.map(function (p) { return p.text; });
    beginSpellOut();
    var onItem = function (idxOrPhrase) {
      var idx;
      if (typeof idxOrPhrase === 'number') idx = idxOrPhrase;
      else if (idxOrPhrase && typeof idxOrPhrase === 'object') idx = phrases.indexOf(idxOrPhrase);
      else idx = phraseTexts.indexOf(idxOrPhrase);
      if (idx < 0) idx = 0;
      highlightSpellItem(idx, items);
    };
    var finished = function () { endSpellOut(onDone); };
    var completed = false;
    var onceFinished = function () {
      if (completed) return;
      completed = true;
      finished();
    };
    spellWatchdog = setTimeout(onceFinished, Math.max(6000, phrases.length * 4500 + 2500));

    if (audio && typeof audio.speakSequence === 'function') {
      safeCall(audio, 'speakSequence', [phrases, onItem, onceFinished]);
    } else {
      // 音频模块未提供 speakSequence 时的逐件兜底
      clearTimeout(spellWatchdog);
      phrases.forEach(function (p, i) {
        setTimeout(function () {
          if (pauseReasons.spell) {
            onItem(i);
            speakGuarded(phraseTexts[i], { lang: guest.lang, style: 'repeat' });
          }
        }, i * 1700);
      });
      spellWatchdog = setTimeout(onceFinished, phrases.length * 1700 + 900);
    }
  }
  function replayOrder() {
    var guest = activeGuest();
    if (!guest) return;
    clearHintPause();
    speakGuarded(guest.phrase, { lang: guest.lang, rate: speechRate(), style: 'order' });
  }

  /* ---------- 座位、客人与补位 ---------- */
  function segmentKey() {
    return CFG.segments[clamp(state.segmentIndex, 0, CFG.segments.length - 1)] || 'morning';
  }
  function activeGuest() { return seats[activeIndex]; }

  function guestObjAt(index) {
    var s = seats[index];
    return s && s.guestObj ? s.guestObj : null;
  }
  function poseGuest(index, pose) {
    var obj = guestObjAt(index);
    if (obj) {
      safeCall(obj, 'setPose', [pose]);
      if (obj.group && typeof obj.group.userData === 'object' && obj.group.userData.setPose) {
        safeCall(obj.group.userData, 'setPose', [pose]);
      }
    }
  }
  function clearPendingRemoval(index) {
    if (index === undefined) {
      clearTimeout(pendingRemoval[0]); clearTimeout(pendingRemoval[1]);
      pendingRemoval = [null, null];
    } else {
      clearTimeout(pendingRemoval[index]);
      pendingRemoval[index] = null;
    }
  }
  function dismissGuest(index, pose, delay, toastText) {
    var s = seats[index];
    if (!s) return;
    clearPendingRemoval(index);
    poseGuest(index, pose);
    if (toastText) safeCall(UI, 'showToast', [toastText, { tone: 'gentle', seat: index }]);
    seats[index] = null;
    state.wrongAttempts[index] = 0;
    if (activeIndex === index) {
      if (seats[1 - index]) {
        activeIndex = 1 - index;
        speakGuarded(seats[activeIndex].phrase, { lang: seats[activeIndex].lang, rate: speechRate(), style: 'order' });
      }
      tray = [];
      if (activeGuest()) ensureTrayForActive();
      else syncTray();
    }
    pendingRemoval[index] = setTimeout(function () {
      pendingRemoval[index] = null;
      safeCall(world, 'removeGuest', [index]);
      if (!restActive) fillSeats();
    }, delay || 900);
    saveState();
    refreshUI(true);
  }

  function validSpecies(sp) {
    var known = (CFG.animals || []).concat(CFG.wanderers || [],CFG.zhujiGuests);
    return known.indexOf(sp) !== -1 ? sp : pick(CFG.animals || ['tanuki']);
  }
  function spawnGuest(index, species) {
    if (seats[index] || pendingRemoval[index] !== null || restActive) return null;
    // 两位并排客人尽量不同物种，避免画面重复（漫步动物入座时尊重指定物种）
    var pool = (CFG.animals || ['tanuki']).slice();
    if(currentStop===6){
      // The welcome pair returns on each fresh visit, then both join normal rotation.
      if(welcome[index]){species=welcome[index];welcome[index]=null}
      pool=pool.concat(CFG.zhujiGuests,CFG.zhujiGuests);
    }
    var other = seats[1 - index];
    if (!species && other && pool.length > 1) {
      pool = pool.filter(function (s) { return s !== other.species; });
    }
    var sp = validSpecies(species || pick(pool.length ? pool : (CFG.animals || ['tanuki'])));
    var order = generateOrder();
    var lang = Math.random() < CFG.mandarinChance ? 'zh-CN' : 'en-AU';
    var pMax = patienceFor();
    var returned = safeCall(world, 'setGuest', [index, sp]);
    var obj = safeCall(world, 'getGuest', [index]) || returned || null;
    if (obj && typeof obj.setPose !== 'function' && obj.group && typeof obj.group.userData === 'object') {
      obj = obj.group.userData;
    }
    var seat = {
      index: index,
      species: sp,
      order: order,
      lang: lang,
      phrase: lang === 'zh-CN' ? mandarinOrder(order) : buildOrderPhrase(order),
      patience: pMax,
      patienceMax: pMax,
      wrongAttempts: 0,
      guestObj: obj
    };
    seats[index] = seat;
    if (index === activeIndex) ensureTrayForActive();
    spawnCount += 1;
    safeCall(world, 'highlightItem', [order[0] ? order[0].id : '', 1.0]);
    // 仅播报当前选中客人的订单，避免双客人同时入座时 TTS 互相 cancel
    if (index === activeIndex) speakGuarded(seat.phrase, { lang: seat.lang, rate: speechRate(), style: 'order' });
    refreshUI(true);
    return seat;
  }

  function guideSingleSeat() {
    // 双客人并行：从第一刻起两位客人同时候位，契合概念图 01
    return false;
  }
  function promotionReady() {
    return promotionTimer <= 0 && (promotionQueue.length > 0 || servicesSincePromotion >= 4);
  }
  function fillSeats() {
    if (restActive) return;
    if (guideSingleSeat()) {
      if (!seats[0]) spawnGuest(0);
      return;
    }
    var i, promoted = false;
    for (i = 0; i < SEAT_COUNT; i++) {
      // Each departing visitor owns their stool until their own timeout finishes.
      if (seats[i] || pendingRemoval[i] !== null) continue;
      if (!welcome[i] && !promoted && promotionReady() && wandererList.length > 0) {
        promoteWanderer(i);
        promoted = true;
        continue;
      }
      spawnGuest(i);
    }
  }

  /* ---------- 庭院漫步动物 ---------- */
  function syncWanderers() {
    safeCall(world, 'setWanderers', [wandererList.slice()]);
  }
  function getWandererObj(identifier) {
    var obj = null, idx = -1, i;
    if (typeof identifier === 'number') idx = identifier;
    else if (identifier && typeof identifier === 'object') {
      obj = identifier;
      if (typeof identifier.index === 'number') idx = identifier.index;
    } else if (typeof identifier === 'string') {
      for (i = 0; i < wandererList.length; i++) if (wandererList[i] === identifier) { idx = i; break; }
    }
    if (!obj && safeCall(world, 'getWanderer', [idx >= 0 ? idx : 0])) {
      obj = safeCall(world, 'getWanderer', [idx >= 0 ? idx : 0]);
    }
    if (!obj && world && Array.isArray(world.wanderers)) {
      obj = world.wanderers[idx >= 0 ? idx : 0] || null;
    }
    if (obj && typeof obj.setPose !== 'function' && obj.group && typeof obj.group.userData === 'object') {
      obj = obj.group.userData;
    }
    return obj;
  }
  function greetWanderer(hit) {
    var species = hit && (hit.species || hit.wandererSpecies || hit.name);
    var idx = hit && (hit.index !== undefined ? hit.index : hit.wandererIndex);
    if (!species && typeof idx === 'number') species = wandererList[idx];
    if (!species) species = wandererList[0] || pick(CFG.wanderers || ['squirrel']);

    var obj = getWandererObj(hit && hit.obj ? hit.obj : (typeof idx === 'number' ? idx : species));
    safeCall(obj, 'setPose', ['pet']);
    var isBye = greetingFlip;
    var greeting = isBye ? 'Bye-bye!' : 'Hello!';
    greetingFlip = !greetingFlip;
    speakGuarded(greeting, { style: isBye ? 'farewell' : 'greeting' });
    safeCall(audio, 'sfx', ['greeting']);
    state.stats.greetings = num(state.stats.greetings, 0) + 1;
    if (promotionQueue.indexOf(species) === -1 && wandererList.indexOf(species) !== -1) {
      promotionQueue.push(species);
    }
    promotionTimer = Math.min(promotionTimer, 6);
    evaluateStickers();
    saveState();
    safeCall(UI, 'showToast', [
      greeting + ' ' + (ANIMAL_ZH[species] || '小伙伴') + '，你好呀 💌',
      { tone: 'gentle', icon: '💌', species: species }
    ]);
    refreshUI(true);
  }

  function promoteWanderer(seatIndex) {
    var species = promotionQueue.shift();
    if (!species) species = wandererList.shift();
    else {
      var pos = wandererList.indexOf(species);
      if (pos !== -1) wandererList.splice(pos, 1);
    }
    if (!species) species = pick(CFG.wanderers || ['squirrel']);
    var repl = (CFG.wanderers || ['squirrel', 'duck', 'seagull']).filter(function (sp) {
      return wandererList.indexOf(sp) === -1;
    });
    wandererList.push(repl.length ? pick(repl) : pick(CFG.wanderers || ['squirrel']));
    syncWanderers();
    promotionTimer = 22;
    servicesSincePromotion = 0;
    spawnGuest(seatIndex, species);
    safeCall(UI, 'showToast', [
      'A little friend came to visit! ' + (ANIMAL_ZH[species] || '小伙伴') + '来坐坐啦',
      { tone: 'gentle', seat: seatIndex, species: species }
    ]);
  }

  /* ---------- 托盘交互 ---------- */
  function syncTray() {
    trayIds = tray.filter(function (id) { return !!id; });
    safeCall(world, 'setTrayItems', [trayIds.slice()]);
    refreshUI(true);
  }
  function ensureTrayForActive() {
    var g = activeGuest();
    var need = g ? g.order.length : 0;
    if (tray.length !== need) {
      tray = new Array(need);
      for (var i = 0; i < need; i++) tray[i] = null;
      syncTray();
    }
  }
  function trayFull() {
    for (var i = 0; i < tray.length; i++) if (!tray[i]) return false;
    return tray.length > 0;
  }
  function trayHas(id) { return tray.indexOf(id) !== -1; }
  function removeTraySlot(slot) {
    var i = num(slot, -1);
    if (i < 0 || i >= tray.length || !tray[i]) return;
    tray[i] = null;
    safeCall(audio, 'sfx', ['pick']);
    syncTray();
  }
  function clearTray() {
    for (var i = 0; i < tray.length; i++) tray[i] = null;
    syncTray();
  }
  function addOrToggleItem(id) {
    var item = itemById(id);
    if (!item || restActive || stickerBookOpen) return;
    var g = activeGuest();
    if (!g) return;
    ensureTrayForActive();

    speakGuarded(g.lang === 'zh-CN' ? mandarinItem(item) : spellTextFor(item, 0, 1), { lang: g.lang, style: 'pick' });
    safeCall(world, 'highlightItem', [item.id, 2.2]);
    safeCall(audio, 'sfx', ['pick']);

    var existing = tray.indexOf(item.id);
    if (existing !== -1) {
      tray[existing] = null;
      safeCall(UI, 'showToast', ['Back on the shelf / 放回货架啦', { tone: 'gentle', icon: item.icon || ITEM_ICONS[item.id] || '🌿' }]);
      syncTray();
      return;
    }
    if (trayFull()) {
      safeCall(UI, 'showToast', ['The tray is full / 托盘满啦，先递送或退回一件吧', { tone: 'gentle' }]);
      syncTray();
      return;
    }
    for (var i = 0; i < tray.length; i++) {
      if (!tray[i]) { tray[i] = item.id; break; }
    }
    syncTray();
  }
  function trayMatchesOrder() {
    var g = activeGuest();
    if (!g || tray.length !== g.order.length) return false;
    var sortedTray = tray.slice().sort();
    var sortedOrder = g.order.map(function (it) { return it.id; }).sort();
    for (var i = 0; i < sortedTray.length; i++) {
      if (sortedTray[i] !== sortedOrder[i]) return false;
    }
    return true;
  }
  function selectSeat(index) {
    var i = num(index, -1);
    if (i < 0 || i >= SEAT_COUNT || !seats[i] || restActive) return;
    if (i === activeIndex) return;
    stopAllSpeech();
    clearHintPause();
    activeIndex = i;
    ensureTrayForActive();
    speakGuarded(seats[i].phrase, { lang: seats[i].lang, rate: speechRate(), style: 'order' });
    refreshUI(true);
  }

  /* ---------- 提示与递送 ---------- */
  function firstMissingItem() {
    var g = activeGuest();
    if (!g) return null;
    var remaining = g.order.filter(function (it) { return !trayHas(it.id); });
    return remaining.length ? remaining[0] : g.order[0];
  }
  function showHint() {
    var g = activeGuest();
    if (!g || restActive) return;
    var it = firstMissingItem();
    if (!it) return;
    hintSlot = g.order.indexOf(it);
    pauseReasons.hint = true;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(clearHintPause, 5000);
    safeCall(world, 'highlightItem', [it.id, 5]);
    safeCall(audio, 'sfx', ['hint']);
    var payload = {
      id: it.id, en: it.en, zh: it.zh, category: it.category,
      icon: it.icon || ITEM_ICONS[it.id] || CATEGORY_ICONS[it.category] || '🌿',
      text: it.en + ' · ' + it.zh,
      slot: hintSlot,
      duration: 5000
    };
    safeCall(UI, 'showHint', [payload, payload]);
    refreshUI(true);
  }

  function deliver() {
    var index = activeIndex;
    var g = seats[index];
    if (!g || restActive || g.leaving) return;
    ensureTrayForActive();

    if (trayMatchesOrder()) {
      // 递送前逐件高亮英文复述（"Sandwich… Orange juice… Towel…"），再温和结算
      spellOut(function () {
        if (seats[index] === g && !g.leaving) handleSuccess(index, g);
      });
    } else {
      handleMismatch(index, g);
    }
  }
  function handleMismatch(index, g) {
    if (g.leaving) return;
    if (trayIds.length === 0) {
      safeCall(UI, 'showToast', ['Let\'s try again / 再试一次吧，听听客人想要什么', { tone: 'gentle' }]);
      spellOut();
      return;
    }
    clearTray();
    var maxWrong = num(CFG.maxWrongAttempts, 3);
    g.wrongAttempts = Math.min(maxWrong, (g.wrongAttempts || 0) + 1);
    state.wrongAttempts[index] = g.wrongAttempts;
    safeCall(audio, 'sfx', ['hint']);
    saveState();
    safeCall(UI, 'showToast', ['Let\'s try again / 再试一次吧', { tone: 'gentle', seat: index }]);
    var giveUp = g.wrongAttempts >= maxWrong;
    if (giveUp) g.leaving = true;
    spellOut(function () {
      if (giveUp && seats[index] === g) {
        dismissGuest(index, 'sad', 1100, 'See you next time / 客人先去别处玩啦，下次见 🌿');
      }
    });
    refreshUI(true);
  }
  function handleSuccess(index, g) {
    stopAllSpeech();
    clearHintPause();
    // Persist at settlement. Move the guest after the counter farewell completes.
    state.bathGuests = state.bathGuests.concat(g.species).slice(-3);
    var latestBath = state.bathGuests.slice();
    setTimeout(function () { safeCall(world, 'setBathGuests', [latestBath]); }, 970);
    state.coins += 1;
    state.stats.bySpecies[g.species] = num(state.stats.bySpecies[g.species], 0) + 1;
    g.order.forEach(function (it) {
      state.stats.byCategory[it.category] = num(state.stats.byCategory[it.category], 0) + 1;
      if (g.lang !== 'zh-CN') state.stats.words[it.id] = num(state.stats.words[it.id], 0) + 1;
    });
    state.wrongAttempts[index] = 0;
    state.servedInSegment += 1;
    servicesSincePromotion += 1;

    safeCall(audio, 'sfx', ['deliver']);
    safeCall(audio, 'sfx', ['coin']);
    evaluateStickers();
    var tastes=g.order.map(it=>CFG.stickers.find(d=>d.id==='taste_'+it.id))
      .filter(d=>d&&unlockSticker(d.id,true));
    safeCall(UI, 'showToast', [
      tastes.length ? {zh:'收集到地方味道　'+tastes.map(d=>d.zh).join('、'),en:'Order delivered · +1'} : 'Wonderful! 送好啦，金币 +1 🌊',
      { tone: 'success', icon: '🪙', coins: 1, seat: index }
    ]);

    // 客人开心离场并补位
    dismissGuest(index, 'happy', 950, null);
    checkSegmentProgress();
    saveState();
    refreshUI(true);
  }

  function checkSegmentProgress() {
    var per = num(CFG.guestsPerSegment, 10);
    if (state.servedInSegment < per) return;
    state.servedInSegment = 0;
    if (state.segmentIndex < CFG.segments.length - 1) {
      state.segmentIndex += 1;
      var key = segmentKey();
      safeCall(world, 'setTimeOfDay', [key]);
      safeCall(UI, 'showToast', [
        (SEGMENT_ZH[key] || key) + ' · ' + key + ' to come / 时光悄悄流转 ☀️',
        { tone: 'gentle', segment: key }
      ]);
    } else {
      enterNightRest(true);
    }
    saveState();
  }

  /* ---------- 贴纸判定 ---------- */
  var currentStop=0, welcome=[];
  function collectVisit(index){
    if(index!==currentStop){
      currentStop=index;welcome=index===6?CFG.zhujiGuests.slice():[];
      stopAllSpeech();
      clearPendingRemoval();
      clearTimeout(hintTimer);pauseReasons.hint=false;hintSlot=-1;
      for(let i=0;i<SEAT_COUNT;i++){
        seats[i]=null;
        safeCall(world,'removeGuest',[i]);
      }
      activeIndex=0;tray=[];trayIds=[];state.wrongAttempts=[0,0];
      safeCall(world,'setTrayItems',[[]]);
      updateShelf();
      fillSeats();
      refreshUI(true);
    }
    if(!restActive && FSI.landmarks && unlockSticker('visit_'+FSI.landmarks[index]))refreshUI(true);
  }
  FSI.collectSeason=function(index){
    if(!restActive && FSI.seasonAt && FSI.seasonAt[index] && unlockSticker('season_'+FSI.seasonAt[index]))refreshUI(true);
  };
  function unlockSticker(id,quiet) {
    if (!id || state.stickers.indexOf(id) !== -1) return false;
    var def = null, list = CFG.stickers || [], i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) { def = list[i]; break; }
    if(!def)return false;
    state.stickers.push(id);
    safeCall(audio, 'sfx', ['sticker']);
    if (!quiet) {
      safeCall(UI, 'showToast', [
        def.art?{zh:'收集到了'+(def.section==='名胜'?'著名景点':def.section)+'　'+def.zh,en:def.en}:'New sticker! ' + def.zh + ' · ' + def.en + ' ' + (def.icon || '✨'),
        { tone: 'sticker', icon: def.icon, sticker: def.id, zh: def.zh, en: def.en }
      ]);
    }
    saveState();
    return true;
  }
  function evaluateStickers() {
    var bc = state.stats.byCategory;
    var sp = state.stats.bySpecies;
    var cond = {
      first_delivery: totalServedCount() >= 1,
      food_master: num(bc.food, 0) >= 3,
      drink_master: num(bc.drink, 0) >= 3,
      towel_master: num(bc.towel, 0) >= 3,
      bath_master: num(bc.bath, 0) >= 3,
      all_four: num(bc.food, 0) >= 1 && num(bc.drink, 0) >= 1 && num(bc.towel, 0) >= 1 && num(bc.bath, 0) >= 1,
      word_collector: wordTotal() >= 8,
      day_two: state.day >= 2,
      gentle_friend: num(state.stats.greetings, 0) >= 3
    };
    CFG.animals.concat(CFG.zhujiGuests).forEach(function (a) { cond[a + '_friend'] = num(sp[a], 0) >= 1; });
    (CFG.stickers || []).forEach(function (s) {
      if (cond[s.id] && state.stickers.indexOf(s.id) === -1) unlockSticker(s.id);
    });
  }

  function stickerBookPayload() {
    var list = (CFG.stickers || []).map(function (s) {
      var item = copyObj(s);
      item.unlocked = state.stickers.indexOf(s.id) !== -1;
      return item;
    });
    list.stickers = list;
    list.unlocked = state.stickers.slice();
    list.total = list.length;
    list.count = state.stickers.length;
    return list;
  }
  function openStickerBook() {
    stickerBookOpen = true;
    safeCall(UI, 'showStickerBook', [stickerBookPayload(),function(id){
      if(!stickerBookOpen || restActive || !state.stickers.includes('visit_wuyi') || !id.startsWith('wuyi_'))return false;
      if(!unlockSticker(id,true))return false;
      refreshUI(true);
      return true;
    }]);
  }
  function closeStickerBook() {
    stickerBookOpen = false;
    safeCall(UI, 'hideStickerBook', []);
  }
  function toggleStickerBook() {
    if (stickerBookOpen) closeStickerBook(); else openStickerBook();
  }

  /* ---------- 夜晚休息与 45 分钟强制等待 ---------- */
  function restSecondsLeft() {
    return Math.max(0, Math.ceil((num(state.restEndsAt, 0) - Date.now()) / 1000));
  }
  function restPayload() {
    var sec = restSecondsLeft();
    return {
      restEndsAt: num(state.restEndsAt, 0),
      secondsRemaining: sec,
      remainingSeconds: sec,
      minutesRemaining: Math.ceil(sec / 60),
      day: state.day,
      debug: DEBUG,
      canSkip: DEBUG,
      onSkip: DEBUG ? skipRest : null,
      text: 'Good night / 晚安，明天清晨见 🌙'
    };
  }
  function startRestInterval() {
    clearInterval(restTimer);
    restTimer = setInterval(function () {
      if (!restActive) { clearInterval(restTimer); restTimer = null; return; }
      if (num(state.restEndsAt, 0) - Date.now() <= 0) {
        finishRest();
        return;
      }
      if (typeof UI.setRestCountdown === 'function') {
        safeCall(UI, 'setRestCountdown', [restPayload()]);
      } else if (typeof UI.updateNightRest === 'function') {
        safeCall(UI, 'updateNightRest', [restPayload()]);
      } else {
        safeCall(UI, 'showNightRest', [restPayload(), restSecondsLeft()]);
      }
    }, 250);
  }
  function enterNightRest(fresh) {
    if(wardrobe?.open)wardrobe.close();
    if(atlasOpen) global.document.getElementById('journey').close();
    restActive = true;
    if (world && world.lens) world.lens.select(0);
    if (fresh) state.restEndsAt = Date.now() + num(CFG.restMinutes, 45) * 60 * 1000;
    stopAllSpeech();
    clearHintPause();
    clearPendingRemoval();
    seats[0] = null; seats[1] = null;
    clearTray();
    safeCall(world, 'removeGuest', [0]);
    safeCall(world, 'removeGuest', [1]);
    safeCall(world, 'setTimeOfDay', ['night']);
    safeCall(UI, 'showNightRest', [restPayload(), restSecondsLeft()]);
    saveState();
    refreshUI(true);
    startRestInterval();
  }
  function finishRest() {
    if (!restActive) return;
    restActive = false;
    if(currentStop!=null)collectVisit(currentStop);
    clearInterval(restTimer);
    restTimer = null;
    state.restEndsAt = 0;
    state.day += 1;
    state.segmentIndex = 0;
    state.servedInSegment = 0;
    safeCall(UI, 'hideNightRest', []);
    safeCall(world, 'setTimeOfDay', ['morning']);
    updateShelf();
    evaluateStickers();
    spawnCount = 0;
    promotionTimer = 12;
    fillSeats();
    safeCall(UI, 'showToast', [
      {zh:CFG.shop.locality+' · 新的一天开始啦 🌅',en:'Good morning!'},
      { tone: 'gentle', icon: '🌅', day: state.day }
    ]);
    saveState();
    refreshUI(true);
  }
  function skipRest() {
    if (!DEBUG || !restActive) return false;
    finishRest();
    return true;
  }

  /* ---------- UI 状态刷新 ---------- */
  function hudPayload() {
    var key = restActive ? 'night' : segmentKey();
    return {
      day: state.day,
      segmentIndex: state.segmentIndex,
      segmentKey: key,
      segment: key,
      segmentZh: SEGMENT_ZH[key] || key,
      coins: state.coins,
      coin: state.coins,
      stickerCount: state.stickers.length,
      stickerTotal: (CFG.stickers || []).length,
      stickers: state.stickers.slice(),
      muted: muted,
      debug: DEBUG,
      restActive: restActive,
      servedInSegment: state.servedInSegment,
      guestsPerSegment: num(CFG.guestsPerSegment, 10),
      totalServed: totalServedCount(),
      activeIndex: activeIndex,
      patienceRatio: activeGuest() ? clamp(activeGuest().patience / activeGuest().patienceMax, 0, 1) : 1,
      paused: isPaused()
    };
  }
  function ordersPayload() {
    var list = seats.map(function (s, i) {
      if (!s) return null;
      return {
        index: i,
        seat: i,
        species: s.species,
        speciesZh: ANIMAL_ZH[s.species] || s.species,
        active: i === activeIndex,
        lang: s.lang, orderText: s.phrase,
        items: s.order.map(function (it) { return copyObj(it); }),
        en: s.phrase,
        phrase: s.phrase,
        text: s.phrase,
        zh: s.order.map(function (it) { return it.zh; }).join(' · '),
        patienceRatio: clamp(s.patience / s.patienceMax, 0, 1),
        wrongAttempts: s.wrongAttempts || 0,
        rate: speechRate(),
        highlightSlot: i === activeIndex ? highlightSlot : -1,
        hintSlot: i === activeIndex ? hintSlot : -1
      };
    });
    var active = list[activeIndex] || null;
    list.orders = list;
    list.activeIndex = activeIndex;
    list.activeOrder = active;
    list.patienceRatio = active ? active.patienceRatio : 1;
    list.patienceRatios = list.map(function (o) { return o ? o.patienceRatio : 1; });
    list.highlightSlot = highlightSlot;
    list.hintSlot = hintSlot;
    list.paused = isPaused();
    list.canRepeat = true;
    list.debug = DEBUG;
    return list;
  }
  function trayPayload() {
    var g = activeGuest();
    var ids = tray.slice();
    var filled = ids.filter(function (x) { return !!x; }).length;
    return {
      slots: ids,
      ids: ids,
      capacity: tray.length,
      filled: filled,
      activeIndex: activeIndex,
      canDeliver: !!g && filled === tray.length && tray.length > 0,
      orderItems: g ? g.order.map(function (it) { return copyObj(it); }) : [],
      highlightSlot: highlightSlot,
      hintSlot: hintSlot
    };
  }
  function refreshUI(force) {
    var now = Date.now();
    if (!force && now - lastUIRefresh < 160) return;
    lastUIRefresh = now;
    var orders = ordersPayload();
    safeCall(UI, 'setHUD', [hudPayload()]);
    safeCall(UI, 'setOrders', [orders, activeIndex, orders.orders]);
    safeCall(UI, 'setTray', [trayPayload()]);
  }

  function toggleMute() {
    muted = !muted;
    safeCall(audio, 'setMuted', [muted]);
    safeCall(UI, 'setMuted', [muted]);
    saveState();
    refreshUI(true);
  }

  /* ---------- UI 回调 ---------- */
  var callbacks = {
    getStock: unlockedItems,
    onStockOpen: function(open){ pauseReasons.stock=open; },
    onStockPick: addOrToggleItem,
    onVoicePanel: function(open){
      if(open && pauseReasons.spell){
        safeCall(UI,'showToast',['请等逐件复述结束后再切换音色',{tone:'gentle'}]);return false;
      }
      pauseReasons.voice=open;
      if(open)stopAllSpeech();
      refreshUI(true);
    },
    onScenery: function (hidden) {
      sceneryOnly = hidden;
      if (hidden) {
        stopAllSpeech();
        clearHintPause();
      }
    },
    onSelectGuest: selectSeat,
    onSelectSeat: selectSeat,
    onGuestClick: selectSeat,
    onSeatClick: selectSeat,
    onActiveGuest: selectSeat,
    onReplay: replayOrder,
    onRepeat: replayOrder,
    onListen: replayOrder,
    onReplayOrder: replayOrder,
    onListenAgain: replayOrder,
    onSpellOut: spellOut,
    onRepeatEach: spellOut,
    onSpell: spellOut,
    onSequence: spellOut,
    onReadOneByOne: spellOut,
    onRepeatOneByOne: spellOut,
    onSpellSequence: spellOut,
    onHint: showHint,
    onShowHint: showHint,
    onDeliver: deliver,
    onServe: deliver,
    onClearTray: clearTray,
    onReturnTray: clearTray,
    onTraySlot: removeTraySlot,
    onTraySlotClick: removeTraySlot,
    onTrayItem: removeTraySlot,
    onTrayItemClick: removeTraySlot,
    onRemoveTrayItem: removeTraySlot,
    onReturnItem: removeTraySlot,
    onOpenStickers: openStickerBook,
    onCloseStickers: closeStickerBook,
    onStickerBook: toggleStickerBook,
    onToggleStickerBook: toggleStickerBook,
    onOpenStickerBook: openStickerBook,
    onCloseStickerBook: closeStickerBook,
    onToggleMute: toggleMute,
    onMute: toggleMute,
    onSoundToggle: toggleMute,
    onSkipRest: skipRest,
    onDebugSkipRest: skipRest,
    onNextDay: skipRest
  };

  // 严格回调表：禁止模糊关键词兜底，避免契约错误被静默掩盖
  var REQUIRED_CALLBACKS = [
    'onSelectGuest', 'onListen', 'onRepeatEach', 'onHint', 'onDeliver',
    'onReturnItem', 'onOpenStickers', 'onCloseStickers', 'onToggleMute', 'onDebugSkipRest'
  ];
  for (var ci = 0; ci < REQUIRED_CALLBACKS.length; ci++) {
    if (typeof callbacks[REQUIRED_CALLBACKS[ci]] !== 'function' && DEBUG && global.console) {
      console.warn('[FSI] missing UI callback:', REQUIRED_CALLBACKS[ci]);
    }
  }

  /* ---------- Canvas 交互 ---------- */
  function hitId(hit) {
    return hit && (hit.id || hit.itemId || hit.item || (typeof hit.item === 'string' ? hit.item : null));
  }
  function hitSeatIndex(hit) {
    if (!hit) return -1;
    var v = hit.index !== undefined ? hit.index : (hit.seat !== undefined ? hit.seat : hit.seatIndex);
    return typeof v === 'number' ? v : -1;
  }
  function hitSlotIndex(hit) {
    if (!hit) return -1;
    var v = hit.slot !== undefined ? hit.slot : (hit.trayIndex !== undefined ? hit.trayIndex : hit.index);
    return typeof v === 'number' ? v : -1;
  }
  var nameTimer;
  FSI.inspectScenery=onCanvasPointer;
  function onCanvasPointer(clientX, clientY) {
    if (atlasOpen || restActive || stickerBookOpen || observingBird || !world) return;
    var hit = safeCall(world, 'raycast', [clientX, clientY]);
    if (!hit || typeof hit !== 'object') return;
    if(hit.type==='landmark'){
      const label=document.getElementById('sight-name');
      const fresh=hit.stamp&&unlockSticker(hit.stamp,true);
      if(fresh)refreshUI(true);
      label.firstElementChild.textContent=hit.zh;
      label.lastElementChild.textContent=(fresh?'已收集 · ':'')+hit.en;
      label.hidden=false;
      const half=label.offsetWidth/2+6;
      label.style.left=Math.max(half,Math.min(innerWidth-half,clientX))+'px';
      label.style.top=(clientY>label.offsetHeight+18?clientY-label.offsetHeight-14:clientY+14)+'px';
      clearTimeout(nameTimer);nameTimer=setTimeout(()=>label.hidden=true,3000);
      return;
    }
    if(sceneryOnly || bathingView())return;
    var type = hit.type;
    if (!type) {
      if (hitId(hit)) type = 'item';
      else if (hit.species || hit.wandererIndex !== undefined) type = 'wanderer';
      else if (hit.slot !== undefined || hit.trayIndex !== undefined) type = 'trayItem';
      else if (hitSeatIndex(hit) >= 0) type = 'guest';
      else if (hit.category) type = 'shelf';
    }
    if (type === 'item') {
      addOrToggleItem(hitId(hit));
    } else if (type === 'trayItem') {
      removeTraySlot(hitSlotIndex(hit));
    } else if (type === 'guest') {
      var si = hitSeatIndex(hit);
      if (si >= 0 && si < SEAT_COUNT && seats[si]) selectSeat(si);
    } else if (type === 'wanderer') {
      greetWanderer(hit);
    } else if (type === 'shelf') {
      var cat = null, cats = CFG.categories || [], i;
      for (i = 0; i < cats.length; i++) if (cats[i].id === hit.category) { cat = cats[i]; break; }
      if (cat) {
        safeCall(world, 'highlightItem', [(itemsByCategory()[cat.id] || [])[0] ? itemsByCategory()[cat.id][0].id : '', 1.5]);
        safeCall(UI, 'openStock', [cat.id]);
      }
    }
  }
  function handlePointerDown(e) {
    lastPointerDownAt = Date.now();
    if (e && typeof e.clientX === 'number') onCanvasPointer(e.clientX, e.clientY);
  }
  function handleClick() {
    // pointerdown 已统一处理鼠标/触控/手写笔，避免慢帧率下重复触发导致物品被二次退回
  }
  function attachEvents() {
    var canvas = world && world.renderer && world.renderer.domElement;
    if (!canvas) {
      var container = global.document && global.document.getElementById('app');
      canvas = container && container.querySelector ? container.querySelector('canvas') : null;
    }
    if (canvas && canvas.addEventListener) {
      canvas.addEventListener('pointerdown', handlePointerDown, false);
      canvas.addEventListener('click', handleClick, false);
    }
    if (global.addEventListener) {
      global.addEventListener('resize', function () { safeCall(world, 'resize', []); }, false);
    }
    if (global.document && global.document.addEventListener) {
      global.document.addEventListener('visibilitychange', function () {
        if (global.document.hidden) saveState();
      }, false);
    }
  }

  /* ---------- 动画循环与耐心 tick ---------- */
  function tick(dt) {
    if (restActive) return;
    var i, s;
    if (!isPaused()) {
      for (i = 0; i < SEAT_COUNT; i++) {
        s = seats[i];
        if (!s || s.leaving) continue;
        s.patience -= dt;
        if (s.patience <= 0) {
          s.patience = 0;
          dismissGuest(i, 'wave', 950, 'See you soon! / 客人挥挥手先去玩啦 👋');
        }
      }
      promotionTimer = Math.max(0, promotionTimer - dt);
    }
    refreshUI(false);
  }
  var lastFrameAt = 0;
  function frame(now) {
    global.requestAnimationFrame(frame);
    var dt = lastFrameAt ? clamp((now - lastFrameAt) / 1000, 0, 0.1) : 0.016;
    lastFrameAt = now;
    if (birdUpdate) {
      try { birdUpdate(dt); } catch (err) { console.warn('Bird update', err); birdUpdate = null; }
    }
    if (!atlasOpen && !observingBird) safeCall(world, 'update', [dt, now / 1000]);
    tick(dt);
  }

  /* ---------- 对外只读状态与 debug 测试辅助 ---------- */
  function getState() {
    return cloneData({
      state: state,
      activeIndex: activeIndex,
      segmentKey: restActive ? 'night' : segmentKey(),
      restActive: restActive,
      restSecondsLeft: restSecondsLeft(),
      debug: DEBUG,
      paused: isPaused(),
      patienceRatio: activeGuest() ? clamp(activeGuest().patience / activeGuest().patienceMax, 0, 1) : 1,
      seats: seats.map(function (s) {
        return s ? {
          index: s.index,
          species: s.species,
          order: s.order.map(function (it) { return it.id; }),
          lang: s.lang, phrase: s.phrase,
          patience: s.patience,
          patienceMax: s.patienceMax,
          patienceRatio: clamp(s.patience / s.patienceMax, 0, 1),
          wrongAttempts: s.wrongAttempts
        } : null;
      }),
      tray: tray.slice(),
      trayIds: trayIds.slice(),
      wanderers: wandererList.slice(),
      promotionQueue: promotionQueue.slice(),
      stickerBookOpen: stickerBookOpen,
      muted: muted,
      unlockedItems: unlockedItems().map(function (it) { return it.id; })
    });
  }

  function debugSetPatience(sec) {
    if (!DEBUG) return false;
    var v = Math.max(0.05, num(sec, 1));
    for (var i = 0; i < SEAT_COUNT; i++) {
      if (seats[i]) {
        seats[i].patienceMax = Math.max(seats[i].patienceMax, v);
        seats[i].patience = v;
      }
    }
    refreshUI(true);
    return true;
  }
  function debugForceSegment(key) {
    if (!DEBUG) return false;
    var k = String(key || 'morning');
    var idx = CFG.segments.indexOf(k);
    if (idx !== -1) {
      state.segmentIndex = idx;
      state.servedInSegment = 0;
    }
    state.restEndsAt = 0;
    if (restActive) {
      restActive = false;
      clearInterval(restTimer);
      restTimer = null;
      safeCall(UI, 'hideNightRest', []);
      fillSeats();
    }
    safeCall(world, 'setTimeOfDay', [k]);
    saveState();
    refreshUI(true);
    return true;
  }
  function debugFillTray() {
    if (!DEBUG) return false;
    var g = activeGuest();
    if (!g) return false;
    ensureTrayForActive();
    tray = g.order.map(function (it) { return it.id; });
    syncTray();
    return true;
  }
  function debugStartRest() {
    if (!DEBUG || restActive) return false;
    state.segmentIndex = CFG.segments.length - 1;
    enterNightRest(true);
    return true;
  }

  FSI.game = {
    getState: getState
  };
  if (DEBUG) {
    FSI.game.setPatience = debugSetPatience;
    FSI.game.forceSegment = debugForceSegment;
    FSI.game.skipRest = skipRest;
    FSI.game.startRest = debugStartRest;
    FSI.game.fillTray = debugFillTray;
    FSI.game.deliver = deliver;
    FSI.game.spellOut = spellOut;
    FSI.game.replay = replayOrder;
    FSI.game.hint = showHint;
    FSI.game.selectSeat = selectSeat;
    FSI.game.evaluateStickers = evaluateStickers;
    FSI.game.greetWanderers = function () {
      greetWanderer({ species: wandererList[0] || 'squirrel' });
    };
    // 音色诊断 / 家长可选：voiceInfo() 查看当前音色，setVoice('Karen') 指定偏好
    FSI.game.voiceInfo = function () { return safeCall(audio, 'getVoiceInfo', []) || null; };
    FSI.game.setVoice = function (name) {
      safeCall(audio, 'setVoicePreference', [name]);
      return FSI.game.voiceInfo();
    };
  }

  /* ---------- 启动 ---------- */
  function boot() {
    loadState();
    // Resolve a direct link before the first order is spoken.
    if(FSI.landmarks&&FSI.openAtlas){
      currentStop=FSI.startStop(state.day,state.stickers);if(currentStop===6)welcome=CFG.zhujiGuests.slice();
    }
    var container = global.document && (global.document.getElementById('app') || global.document.body);
    try {
      world = FSI.World && typeof FSI.World.create === 'function' ? FSI.World.create(container) : null;
    } catch (error) {
      if (!/creating WebGL context/i.test(error.message) || !FSI.openAtlas) throw error;
      global.document.body.classList.add('paper-view');
      global.document.getElementById('retry-game').onclick=function(){global.location.reload();};
      FSI.openAtlas(null,function(){},null,()=>state.day,()=>state.stickers);
      return;
    }
    safeCall(world, 'setBathGuests', [state.bathGuests.slice()]);
    audio = FSI.Audio || null;
    var uiInit = safeCall(FSI.UI, 'init', [callbacks]);
    UI = (uiInit && (typeof uiInit === 'object' || typeof uiInit === 'function')) ? uiInit : (FSI.UI || null);

    safeCall(audio, 'setMuted', [muted]);
    safeCall(UI, 'setMuted', [muted]);
    updateShelf();
    syncWanderers();

    if (num(state.restEndsAt, 0) > 0) {
      if (state.restEndsAt > Date.now()) {
        enterNightRest(false);
      } else {
        restActive = true;
        finishRest();
      }
    } else {
      safeCall(world, 'setTimeOfDay', [segmentKey()]);
      fillSeats();
    }
    attachEvents();
    try {
      wardrobe=FSI.Keeper?.mount(world,state,saveState,function(open){
        fitting=open;
        if(open)stopAllSpeech();
        refreshUI(true);
      });
    } catch(error){console.warn('Wardrobe unavailable',error)}
    if (FSI.openAtlas && world && world.visit) {
      FSI.openAtlas(world,function(open){
        atlasOpen=open;
        if(open)stopAllSpeech();
      },collectVisit,()=>state.day,()=>state.stickers);
    }
    if (FSI.Birds) {
      try {
        birdUpdate = FSI.Birds(world, function (open) {
          observingBird = open;
          if (open) stopAllSpeech();
        }, function () { return atlasOpen || restActive || stickerBookOpen; });
      } catch (err) { console.warn('Birds unavailable', err); }
    }
    refreshUI(true);
    global.requestAnimationFrame(frame);
  }

  if (global.document && (global.document.readyState === 'loading' || global.document.readyState === 'interactive')) {
    global.document.addEventListener('DOMContentLoaded', boot, false);
  } else {
    boot();
  }
})(window);
