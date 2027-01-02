/* 《森林温泉旅馆 · 夏日海岛篇》UI 覆盖层
   全部 DOM 由 FSI.UI.init() 创建到 #ui-root，不依赖 index.html 写死的元素 ID
   零惩罚视觉：无红叉 / 无扣分 / 无失败弹窗 / 无压迫式数字倒计时
*/
(function (global) {
  'use strict';

  var FSI = global.FSI = global.FSI || {};
  var doc = global.document;

  var cb = {};
  var layer = null;
  var refs = {};
  var initialized = false;
  var toastTimer = null;
  var hintTimer = null;
  var restTimer = null;
  var restEndAt = 0;
  var currentGuests = [];
  var currentActive = 0;
  var currentMuted = false;

  var ITEM_ICONS = {
    taro: '🥟', wuyang: '🍵', wonton: '🍜', sandwich: '🥪', steamedbun: '🥟', orangejuice: '🧃', milk: '🥛',
    soymilk: '🥛', towel: '🧺', bathbucket: '🪣', sponge: '🧽',
    pizza: '🍕', noodles: '🍜', rice: '🍚', warmsoup: '🍲',
    greentea: '🍵', blacktea: '🍵', lemonade: '🍋', watermelon: '🍉',
    riceball: '🍙', dango: '🍡', icedmatcha: '🍵', bathbrush: '🧼'
  };
  var CATEGORY_ICONS = { food: '🍽️', drink: '🥤', towel: '🧺', bath: '🪣' };
  var SPECIES_ZH = {
    egret:'白鹭',kingfisher:'普通翠鸟',treefrog: '大树蛙', tanuki: '貉', bunny: '小白兔', hedgehog: '小刺猬', fox: '小狐狸',
    deer: '小鹿', squirrel: '小角鼠', duck: '小白鸭', seagull: '小海鸥'
  };
  var SPECIES_EN = {
    egret:'Little Egret',kingfisher:'Common Kingfisher',treefrog: 'Tree Frog', tanuki: 'Raccoon Dog', bunny: 'Bunny', hedgehog: 'Hedgehog', fox: 'Fox',
    deer: 'Deer', squirrel: 'Squirrel', duck: 'Duck', seagull: 'Seagull'
  };
  var SPECIES_EMOJI = {
    egret:'🪶',kingfisher:'🐦',treefrog: '🐸', tanuki: '🦝', bunny: '🐰', hedgehog: '🦔', fox: '🦊',
    deer: '🦌', squirrel: '🐿️', duck: '🐥', seagull: '🕊️'
  };
  var SEGMENT_LABEL = {
    morning: '🌅 清晨', afternoon: '☀️ 午后',
    dusk: '🌇 黄昏', night: '🌙 夜晚'
  };

  function config() { return FSI.CONFIG || {}; }

  function allItems() {
    var c = config();
    return (c.items || []).concat(c.extensionItems || []);
  }

  function findItem(id) {
    var list = allItems();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function iconForItem(item) {
    if (!item) return '✨';
    return item.icon || ITEM_ICONS[item.id] || CATEGORY_ICONS[item.category] || '✨';
  }

  function call(name, args) {
    if (typeof cb[name] === 'function') {
      try { cb[name].apply(null, args || []); } catch (e) { /* 游戏回调异常不影响 UI */ }
    }
  }

  function make(tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  // Keep the configured item id as the sole key for both the shelf and album.
  function drawItem(node,item) {
    node.textContent = '';
    var img = make('img','order-art');
    img.alt = item.zh;
    img.draggable = false;
    img.onerror = function () {
      if (img.parentNode === node) node.textContent = iconForItem(item);
    };
    img.src = 'assets/orders/' + item.id + '.webp';
    node.appendChild(img);
  }

  function openStock(category) {
    var dialog = refs.stockDialog, stock = cb.getStock();
    if (!stock.length || dialog.open) return;
    refs.stockTitle.textContent = config().shop.locality + ' · 今日货架';
    refs.stockList.innerHTML = '';
    refs.stockOrder.textContent=refs.orderText.textContent;
    refs.stockWanted.replaceChildren(...Array.from(refs.requestItems.children,node=>node.cloneNode(true)));
    stock.forEach(function (it) {

      var button = make('button','stock-choice');
      button.type = 'button';
      button.setAttribute('data-item',it.id);

      var icon = make('span','stock-art');
      drawItem(icon,it);
      button.appendChild(icon);
      button.appendChild(make('strong','',it.zh));
      button.appendChild(make('small','',it.en));
      button.onclick = function () {
        call('onStockPick',[it.id]);
      };
      refs.stockList.appendChild(button);
    });
    syncStock();
    dialog.showModal();
    refs.stockList.scrollTop=0;
    call('onStockOpen',[true]);
    var first = stock.find(function(it){return it.category===category});
    if (first) refs.stockList.querySelector('[data-item="'+first.id+'"]').focus();
  }

  function syncStock(){
    const count=traySelection.filter(Boolean).length;
    const full=count>0 && count===traySelection.length;
    for(const button of refs.stockList.children){
      const chosen=traySelection.includes(button.dataset.item);
      button.setAttribute('aria-pressed',String(chosen));
      button.disabled=full && !chosen;
    }
    refs.stockNote.textContent='已选 '+count+'/'+traySelection.length;
    refs.stockChosen.replaceChildren();
    traySelection.forEach((id,i)=>{
      const item=findItem(id);
      const slot=make(item?'button':'span','stock-mini');
      if(item){
        slot.type='button';
        slot.dataset.returnIndex=String(i);
        slot.setAttribute('aria-label','放回'+item.zh);
        drawItem(slot,item);
      }else slot.textContent='＋';
      refs.stockChosen.appendChild(slot);
    });
    refs.stockSend.disabled=refs.deliverBtn.disabled;
  }

  var traySelection = [], trayKey = '', orderKey = '';
  function renderRequest(active) {
    var items = active.items || [];
    var key = items.map(function(it){return it.id}).join(',') + '/' + active.highlightSlot + '/' + active.hintSlot;
    if (orderKey === key) return;
    orderKey = key;
    refs.requestItems.innerHTML = '';
    items.forEach(function (it,i) {
      var tile = make('span','request-item' + (i===active.highlightSlot || i===active.hintSlot ? ' emphasized':''));
      tile.title = it.zh + ' · ' + it.en;
      drawItem(tile,it);
      refs.requestItems.appendChild(tile);
    });
  }

  function buildDOM() {
    var host = doc.getElementById('ui-root') || doc.body;
    layer = doc.createElement('div');
    layer.className = 'fsi-ui';
    layer.innerHTML =
      '<header class="fsi-hud liquid-glass" role="status">' +
        '<span class="fsi-hud-chip fsi-hud-day">Day <b data-ref="day">1</b></span>' +
        '<span class="fsi-hud-sep"></span>' +
        '<span class="fsi-hud-segment" data-ref="segment">☀️ 午后</span>' +
        '<span class="fsi-hud-sep"></span>' +
        '<span class="fsi-hud-chip fsi-hud-coins">🪙 <b data-ref="coins">0</b></span>' +
        '<button type="button" class="fsi-btn fsi-btn-sticker" data-action="stickers">' +
          '📖 贴纸册 <span data-ref="stickerCount">(0/—)</span>' +
        '</button>' +
        '<button type="button" class="fsi-btn fsi-btn-mute" data-action="mute" aria-pressed="false">' +
          '<span data-ref="muteIcon">🔊</span><span class="fsi-mute-label" data-ref="muteLabel">声音开</span>' +
        '</button>' +
      '</header>' +

      '<div class="fsi-toast" data-kind="gentle" role="status" aria-live="polite">' +
        '<div class="fsi-toast-en" data-ref="toastEn"></div>' +
        '<div class="fsi-toast-zh" data-ref="toastZh"></div>' +
      '</div>' +

      '<div class="fsi-hint" role="status" aria-live="polite">' +
        '<span class="fsi-hint-icon" data-ref="hintIcon">✨</span>' +
        '<span class="fsi-hint-text">' +
          '<b data-ref="hintZh"></b><span data-ref="hintSep"> · </span><span class="fsi-hint-en" data-ref="hintEn"></span>' +
        '</span>' +
      '</div>' +

      '<div class="fsi-bottom">' +
        '<button type="button" class="fsi-scenery" data-ref="scenery" data-action="scenery" aria-expanded="true" aria-controls="order-card tray-wrap">⌄ 收起订单</button>' +
        '<section id="order-card" class="fsi-order-card liquid-glass" aria-label="客人订单">' +
          '<div class="fsi-guest-tabs" data-ref="guestTabs"></div>' +
          '<div class="fsi-guest-head">' +
            '<span class="fsi-guest-emoji" data-ref="guestEmoji">🦝</span>' +
            '<div class="fsi-guest-meta">' +
              '<div class="fsi-guest-name" data-ref="guestName">小狸猫</div>' +
              '<div class="fsi-guest-sub" data-ref="guestSub">Guest order · 请听一听</div>' +
            '</div>' +
            '<span class="fsi-wait-badge" data-ref="waitBadge">☁️</span>' +
          '</div>' +
          '<div class="fsi-order-quote">' +
            '<span class="fsi-quote-mark" aria-hidden="true">“</span>' +
            '<p class="fsi-order-text" data-ref="orderText">Hello! Listen carefully~</p>' +
          '</div>' +
          '<div class="request-row"><div data-ref="requestItems" class="request-items"></div>' +
            '<button type="button" data-action="stock" aria-haspopup="dialog">图文清单</button></div>' +
          '<div class="fsi-order-actions">' +
            '<button type="button" class="fsi-btn fsi-action-btn fsi-btn-listen" data-action="listen">' +
              '<span class="fsi-action-icon">🔊</span><span>重听</span><small>Listen again</small>' +
            '</button>' +
            '<button type="button" class="fsi-btn fsi-action-btn fsi-btn-repeat" data-action="repeat">' +
              '<span class="fsi-action-icon">🗣️</span><span>逐件复述</span><small>Say each</small>' +
            '</button>' +
            '<button type="button" class="fsi-btn fsi-action-btn fsi-btn-hint" data-action="hint">' +
              '<span class="fsi-action-icon">💡</span><span>提示</span><small>Hint</small>' +
            '</button>' +
          '</div>' +
        '</section>' +

        '<div id="tray-wrap" class="fsi-tray-wrap">' +
          '<section class="fsi-tray-panel liquid-glass" aria-label="托盘">' +
            '<div class="fsi-tray-top">' +
              '<span class="fsi-tray-title">🧺 我的托盘 <small>My Tray</small></span>' +
              '<span class="fsi-tray-status" data-ref="trayStatus">0/3 件</span>' +
            '</div>' +
            '<div class="fsi-tray-slots" data-ref="traySlots"></div>' +
            '<div class="fsi-tray-actions">' +
              '<button type="button" class="fsi-btn fsi-btn-clear" data-action="clear-tray" title="把托盘物品放回货架">↩ 放回货架</button>' +
              '<button type="button" class="fsi-btn fsi-btn-deliver" data-action="deliver" disabled>' +
                '递送 <small>Deliver</small> <span class="fsi-deliver-arrow">➜</span>' +
              '</button>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>' +

      '<dialog class="stock-dialog" data-ref="stockDialog" aria-labelledby="stock-title">' +
        '<header><h2 id="stock-title" data-ref="stockTitle"></h2><button type="button" data-action="close-stock">返回</button></header>' +
        '<div class="stock-order"><p data-ref="stockOrder"></p><div class="request-items" data-ref="stockWanted"></div></div>' +
      '<div class="stock-list" data-ref="stockList"></div>' +
      '<footer><div><strong data-ref="stockNote" aria-live="polite"></strong><small>点已选可放回</small></div><div data-ref="stockChosen" class="stock-chosen"></div><button type="button" data-ref="stockSend" data-action="stock-send" disabled>递送 →</button></footer>' +
      '</dialog>' +
      '<div class="fsi-overlay fsi-sticker-overlay" data-ref="stickerOverlay" aria-hidden="true">' +
        '<div class="fsi-sticker-book liquid-glass" role="dialog" aria-label="贴纸册">' +
          '<div class="fsi-sticker-head">' +
            '<div><h2>📖 贴纸册</h2><p>Sticker Book · 浙地四时</p></div>' +
            '<div class="fsi-sticker-head-right">' +
              '<span class="fsi-sticker-progress" data-ref="stickerProgress">0/—</span>' +
              '<button type="button" class="fsi-btn fsi-btn-close" data-action="close-stickers">← 返回游戏</button>' +
            '</div>' +
          '</div>' +
          '<div class="stamp-tabs" data-ref="stampTabs"></div>' +
          '<div class="fsi-sticker-grid" data-ref="stickerGrid"></div>' +
        '</div>' +
      '</div>' +

      '<div class="fsi-overlay fsi-night-overlay" data-ref="nightOverlay" aria-hidden="true">' +
        '<div class="fsi-night-card liquid-glass" role="dialog" aria-label="夜晚休息" data-ref="nightCard">' +
          '<div class="fsi-night-moon">🌙</div>' +
          '<div class="fsi-night-day" data-ref="nightDay">Day 1 · 夜晚</div>' +
          '<h2 data-ref="nightTitle"></h2>' +
          '<div class="fsi-night-clock" data-ref="nightClock">45:00</div>' +
          '<p class="fsi-night-msg">森林和小动物们都睡着啦，休息 45 分钟后再见 🌙</p>' +
          '<button type="button" class="fsi-btn fsi-btn-debug-skip" data-action="debug-skip">开发用 · 跳过休息</button>' +
        '</div>' +
      '</div>';

    host.appendChild(layer);

    var nodes = layer.querySelectorAll('[data-ref]');
    for (var i = 0; i < nodes.length; i++) {
      refs[nodes[i].getAttribute('data-ref')] = nodes[i];
    }

    refs.stockDialog.onclose = function(){call('onStockOpen',[false]);};
    layer.addEventListener('click', handleClick);
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && refs.stickerOverlay.classList.contains('is-open')) {
        closeStickers();
      }
    });
  }

  function closestButton(node) {
    while (node && node !== layer && node !== doc) {
      if (node.tagName && node.tagName.toLowerCase() === 'button') return node;
      node = node.parentNode;
    }
    return null;
  }

  function closeStickers() {
    call('onCloseStickers');
    hideStickerBook();
  }

  function handleClick(e) {
    var btn = closestButton(e.target);
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    switch (action) {
      case 'stock': openStock(); break;
      case 'stock-send':
        if(refs.stockDialog.open && !btn.disabled){
          refs.stockDialog.close();
          call('onDeliver');
        }
        break;
      case 'close-stock': refs.stockDialog.close(); break;
      case 'scenery':
        var hidden = refs.scenery.getAttribute('aria-expanded') !== 'false';
        refs.scenery.setAttribute('aria-expanded', String(!hidden));
        refs.scenery.textContent = hidden ? '⌃ 展开订单' : '⌄ 收起订单';
        call('onScenery', [hidden]);
        break;
      case 'listen':
        call('onListen');
        break;
      case 'repeat':
        call('onRepeatEach');
        break;
      case 'hint':
        call('onHint');
        if (typeof cb.onHint !== 'function') showFallbackHint();
        break;
      case 'deliver':
        if (!btn.disabled) call('onDeliver');
        break;
      case 'clear-tray':
        call('onClearTray');
        break;
      case 'stickers':
        if (typeof cb.onOpenStickers === 'function') call('onOpenStickers');
        else showStickerBook([]);
        break;
      case 'close-stickers':
        closeStickers();
        break;
      case 'mute':
        if (typeof cb.onToggleMute === 'function') call('onToggleMute', [!currentMuted]);
        else setMuted(!currentMuted);
        break;
      case 'debug-skip':
        call('onDebugSkipRest');
        break;
      default:
        break;
    }
    var returnIdx = btn.getAttribute('data-return-index');
    if (returnIdx !== null && returnIdx !== undefined) {
      call('onReturnItem', [Number(returnIdx)]);
      return;
    }
    var guestIdx = btn.getAttribute('data-guest-index');
    if (guestIdx !== null && guestIdx !== undefined) {
      call('onSelectGuest', [Number(guestIdx)]);
    }
  }

  function showFallbackHint() {
    var guest = currentGuests[currentActive];
    var text = guest ? guest.orderText : '';
    var items = allItems();
    for (var i = 0; i < items.length; i++) {
      if (text && text.toLowerCase().indexOf(items[i].en.toLowerCase()) !== -1) {
        showHint({ en: items[i].en, zh: items[i].zh, icon: iconForItem(items[i]) });
        return;
      }
    }
    showHint({ en: 'Listen again', zh: '再听一听', icon: '💡' });
  }

  function setHUD(data) {
    if (!initialized || !data) return;
    if (data.day !== undefined && data.day !== null) refs.day.textContent = String(data.day);
    if (data.segment !== undefined && data.segment !== null) {
      refs.segment.textContent = SEGMENT_LABEL[data.segment] || String(data.segment);
    }
    if (data.coins !== undefined && data.coins !== null) refs.coins.textContent = String(data.coins);
    var total = data.stickerTotal !== undefined && data.stickerTotal !== null
      ? Number(data.stickerTotal) : (config().stickers || []).length;
    var count = data.stickerCount !== undefined && data.stickerCount !== null ? Number(data.stickerCount) : 0;
    refs.stickerCount.textContent = '(' + count + '/' + total + ')';
    if (typeof data.muted === 'boolean') setMuted(data.muted);
  }

  function setMuted(m) {
    if (!initialized) return;
    currentMuted = !!m;
    refs.muteIcon.textContent = currentMuted ? '🔇' : '🔊';
    refs.muteLabel.textContent = currentMuted ? '已静音' : '声音开';
    refs.muteBtn.setAttribute('aria-pressed', currentMuted ? 'true' : 'false');
  }

  function waitStyle(ratio) {
    var r = Math.max(0, Math.min(1, Number(ratio) === Number(ratio) ? Number(ratio) : 1));
    if (r > 0.6) {
      return { color: '#86C46A', halo: 'rgba(134, 196, 106, 0.28)', badge: '☁️', longing: false };
    }
    if (r > 0.3) {
      return { color: '#FFD35C', halo: 'rgba(255, 211, 92, 0.34)', badge: '🐚', longing: false };
    }
    return { color: '#FFB79E', halo: 'rgba(255, 183, 158, 0.36)', badge: '🐚', longing: true };
  }

  function setOrders(guests, activeIndex) {
    if (!initialized) return;
    currentGuests = Array.isArray(guests) ? guests.slice() : [];
    currentActive = Math.max(0, Math.min(currentGuests.length - 1, Number(activeIndex) || 0));

    var tabs = refs.guestTabs;
    tabs.innerHTML = '';
    for (var i = 0; i < currentGuests.length; i++) {
      var g = currentGuests[i] || {};
      var ws = waitStyle(g.patienceRatio);
      var isActive = i === currentActive;
      var tab = make('button', 'fsi-guest-tab' + (isActive ? ' is-active' : '') + (ws.longing ? ' is-longing' : ''));
      tab.type = 'button';
      tab.setAttribute('data-guest-index', String(i));
      tab.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      tab.appendChild(make('span', 'fsi-guest-tab-emoji', g.emoji || SPECIES_EMOJI[g.species] || '🐾'));
      tab.appendChild(make('span', 'fsi-guest-tab-name', g.name || SPECIES_ZH[g.species] || ('客人 ' + (i + 1))));
      var dot = make('span', 'fsi-wait-dot');
      dot.style.setProperty('--wait-color', ws.color);
      dot.style.setProperty('--wait-halo', ws.halo);
      tab.appendChild(dot);
      tabs.appendChild(tab);
    }

    var active = currentGuests[currentActive] || {};
    var species = active.species || '';
    var wsActive = waitStyle(active.patienceRatio);
    refs.guestEmoji.textContent = active.emoji || SPECIES_EMOJI[species] || '🐾';
    var visitor = {
      egret:['白鹭 · 诸暨白塔湖','黑嘴、黑腿、黄脚趾'],
      kingfisher:['普通翠鸟 · 诸暨白塔湖','蓝背橙腹，嘴长而尖'],
      deer: ['华南梅花鹿 · 清凉峰', '白色斑点'],
      hedgehog: ['华东林猬 · 径山', '背上长着短刺'],
      treefrog: ['大树蛙 · 天目山', '趾端像小圆盘'],
      fox: ['赤狐 · 到访武义', '蓬松的大尾巴'],
      bunny: ['家兔 · 到访武义', '一对长耳朵'],
      tanuki: ['貉 · 到访武义', '深色眼罩']
    }[species];
    refs.guestName.textContent = visitor ? visitor[0].replace('到访武义','到访'+(config().shop.locality || '武义')) : active.name || SPECIES_ZH[species] || '森林小客人';
    refs.guestSub.textContent = (SPECIES_EN[species] || 'Guest') + ' · ' + (visitor ? visitor[1] : '请听一听');
    refs.waitBadge.textContent = wsActive.badge;
    refs.guestSub.textContent = (active.lang === 'zh-CN' ? '普通话' : 'EN') + ' · ' + refs.guestSub.textContent;
    renderRequest(active);
    refs.orderText.lang = active.lang || 'en-AU';
    var nextText = active.orderText || active.phrase || active.en || active.text || 'Hello! Listen carefully~';
    if (refs.orderText.textContent !== nextText) {
      refs.orderText.textContent = nextText;
      if (refs.orderText.parentNode) refs.orderText.parentNode.scrollTop = 0;
    }
  }

  function setTray(payload, maxSlots, locked) {
    if (!initialized) return;
    var data = (payload && typeof payload === 'object' && !Array.isArray(payload)) ? payload : {};
    var list = Array.isArray(payload) ? payload.slice() : (Array.isArray(data.slots) ? data.slots.slice() : (Array.isArray(data.ids) ? data.ids.slice() : []));
    var slots = Math.max(1, Number(data.capacity !== undefined ? data.capacity : (maxSlots || list.length || 3)));
    var filled = data.filled !== undefined ? Number(data.filled) : list.filter(function (x) { return !!x; }).length;
    var isLocked = !!locked;
    var panel = refs.trayPanel;
    var container = refs.traySlots;

    traySelection = list;
    var key = JSON.stringify([list,slots,filled,isLocked,data.canDeliver,data.highlightSlot,data.hintSlot]);
    if(key === trayKey)return;
    trayKey = key;
    panel.classList.toggle('is-locked', isLocked && filled >= slots);
    container.innerHTML = '';

    for (var i = 0; i < slots; i++) {
      var id = list[i];
      if (id) {
        var item = findItem(id);
        var cls = 'fsi-tray-slot is-filled';
        if (data.highlightSlot === i) cls += ' is-highlight';
        if (data.hintSlot === i) cls += ' is-hint';
        var btn = make('button', cls);
        btn.type = 'button';
        btn.setAttribute('data-return-index', String(i));
        btn.setAttribute('aria-label', '退回 ' + ((item && item.zh) || id));
        btn.title = '轻点退回 · Tap to return';
        var art = make('span','fsi-slot-icon');
        if(item) drawItem(art,item);
        btn.appendChild(art);
        btn.appendChild(make('span', 'fsi-slot-en', (item && item.en) || String(id)));
        btn.appendChild(make('span', 'fsi-slot-zh', (item && item.zh) || '轻点退回'));
        container.appendChild(btn);
      } else {
        var empty = make('button', 'fsi-tray-slot is-empty', '＋');
        empty.type='button';
        empty.setAttribute('aria-label','打开货架选取物品');
        empty.setAttribute('data-action','stock');
        container.appendChild(empty);
      }
    }

    var ready = data.canDeliver !== undefined ? !!data.canDeliver : (filled >= slots && filled > 0);
    refs.trayStatus.textContent = filled + '/' + slots + ' 件';
    refs.deliverBtn.disabled = !ready;
    if(refs.stockDialog.open)syncStock();
  }

  function splitBilingual(text) {
    var s = String(text || '').trim();
    var parts = s.split(/\s*\/\s*/);
    if (parts.length >= 2 && /[\u3400-\u9fff]/.test(parts[1])) {
      return { en: parts[0].trim(), zh: parts.slice(1).join(' / ').trim() };
    }
    // 处理 "Wonderful! 送好啦" 这类无斜杠的中英混排
    var m = s.match(/^([A-Za-z0-9!?.,'’\s+\-]+?)\s*([\u3400-\u9fff].*)$/);
    if (m && m[1].trim()) return { en: m[1].trim(), zh: m[2].trim() };
    return /[\u3400-\u9fff]/.test(s) ? { en: '', zh: s } : { en: s, zh: '' };
  }

  function showToast(data, opts) {
    if (!initialized) return;
    opts = opts || {};
    var payload = (data && typeof data === 'object') ? data : {};
    if (typeof data === 'string') payload = splitBilingual(data);
    var en = payload.en || '';
    var zh = payload.zh || '';
    if (!en && !zh && opts.text) {
      var sp = splitBilingual(opts.text);
      en = sp.en; zh = sp.zh;
    }
    var kind = payload.kind || opts.kind || opts.tone || 'gentle';
    if (kind === 'sticker') kind = 'success';
    if (['gentle', 'success', 'info'].indexOf(kind) === -1) kind = 'gentle';

    refs.toastEn.textContent = en;
    refs.toastZh.textContent = zh;
    refs.toastEn.style.display = en ? '' : 'none';
    refs.toastZh.style.display = zh ? '' : 'none';
    refs.toast.setAttribute('data-kind', kind);

    if (toastTimer) global.clearTimeout(toastTimer);
    refs.toast.classList.remove('is-visible');
    // 触发重播过渡
    void refs.toast.offsetWidth;
    refs.toast.classList.add('is-visible');
    toastTimer = global.setTimeout(function () {
      refs.toast.classList.remove('is-visible');
      toastTimer = null;
    }, 2800);
  }

  function showHint(data) {
    if (!initialized) return;
    data = data || {};
    if (typeof data === 'string') data = { zh: data };
    var zh = data.zh || '';
    var en = data.en || '';
    if(data.id) drawItem(refs.hintIcon,data);
    else refs.hintIcon.textContent = data.icon || '✨';
    refs.hintZh.textContent = zh;
    refs.hintEn.textContent = en;
    refs.hintSep.style.display = (zh && en) ? '' : 'none';
    refs.hintZh.style.display = zh ? '' : 'none';
    refs.hintEn.style.display = en ? '' : 'none';

    if (hintTimer) global.clearTimeout(hintTimer);
    refs.hint.classList.remove('is-visible');
    void refs.hint.offsetWidth;
    refs.hint.classList.add('is-visible');
    hintTimer = global.setTimeout(function () {
      refs.hint.classList.remove('is-visible');
      hintTimer = null;
    }, 3000);
  }

  function unlockedMap(stickers) {
    var map = {};
    if (!stickers) return map;
    if (stickers instanceof Set) {
      stickers.forEach(function (v) { if (v) map[String(v)] = true; });
      return map;
    }
    if (Array.isArray(stickers)) {
      for (var i = 0; i < stickers.length; i++) {
        var entry = stickers[i];
        if (typeof entry === 'string' || typeof entry === 'number') {
          map[String(entry)] = true;
        } else if (entry && typeof entry === 'object') {
          var id = entry.id || entry.stickerId;
          if (id && entry.unlocked !== false && entry.locked !== true && entry.got !== false && entry.count !== 0) {
            map[String(id)] = true;
          }
        }
      }
      return map;
    }
    if (typeof stickers === 'object') {
      Object.keys(stickers).forEach(function (k) {
        if (stickers[k] && stickers[k] !== false && stickers[k] !== 0) map[k] = true;
      });
    }
    return map;
  }

  function showStickerBook(stickers,claim) {
    if (!initialized) return;
    const defs=config().stickers||[], unlocked=unlockedMap(stickers);
    const grid=refs.stickerGrid, tabs=refs.stampTabs;
    const section=d=>d.section||'成长', got=d=>!!unlocked[d.id];
    const recent=defs.find(d=>d.id===(stickers.unlocked||[]).slice(-1)[0]);
    const groups=['名胜','四季','地方味道','武义寻访','湿地访客','成长'].filter(g=>defs.some(d=>section(d)===g));
    function render(active){
      tabs.innerHTML=grid.innerHTML='';
      grid.className='fsi-sticker-grid'+(active==='成长'?'':' stamp-page');
      refs.stickerProgress.textContent=defs.filter(got).length+'/'+defs.length;
      groups.forEach(g=>{
        const all=defs.filter(d=>section(d)===g);
        const btn=make('button','',g);
        btn.appendChild(make('small','',all.filter(got).length+'/'+all.length));
        btn.setAttribute('aria-pressed',String(g===active));
        btn.onclick=()=>render(g);
        tabs.appendChild(btn);
      });
      defs.filter(d=>section(d)===active).forEach(d=>{
        const card=make('div','fsi-sticker-card '+(got(d)?'is-unlocked':'is-locked'));
        const icon=make('div',d.art?'stamp-art':'fsi-sticker-icon',d.icon||'⭐');
        if(d.section==='地方味道' && findItem(d.art)) drawItem(icon,findItem(d.art));
        else if(d.art)icon.innerHTML=FSI.seal(d);
        card.appendChild(icon);
        card.appendChild(make('div','fsi-sticker-zh',d.zh));
        card.appendChild(make('div','fsi-sticker-en',d.en));
        const ask=d.choices&&!got(d), enabled=unlocked.visit_wuyi;
        const hint=make('div','fsi-sticker-desc',ask&&!enabled?'先到访武义门店':got(d)&&d.note?d.note:d.desc);
        card.appendChild(hint);
        if(ask&&enabled){
          const row=make('div','stamp-answers');
          d.choices.forEach((label,i)=>{
            const button=make('button','',label);
            button.onclick=()=>{
              if(i!==d.answer){button.disabled=true;hint.textContent='再想想 · '+d.desc;return;}
              if(claim(d.id)){unlocked[d.id]=true;render(active);}
            };
            row.appendChild(button);
          });
          card.appendChild(row);
        }
        grid.appendChild(card);
      });
    }
    render(recent&&recent.section||groups[0]);
    refs.stickerOverlay.classList.add('is-open');
    refs.stickerOverlay.setAttribute('aria-hidden', 'false');
  }

  function hideStickerBook() {
    if (!initialized) return;
    refs.stickerOverlay.classList.remove('is-open');
    refs.stickerOverlay.setAttribute('aria-hidden', 'true');
  }

  function formatClock(sec) {
    var total = Math.max(0, Math.ceil(Number(sec) || 0));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return h > 0 ? (pad(h) + ':' + pad(m) + ':' + pad(s)) : (pad(m) + ':' + pad(s));
  }

  function setRestCountdown(data) {
    if (!initialized || !refs.nightOverlay.classList.contains('is-open')) return;
    data = data || {};
    var left;
    if (data.restEndsAt) {
      left = Math.max(0, Math.ceil((Number(data.restEndsAt) - global.Date.now()) / 1000));
    } else {
      left = Math.max(0, Math.ceil((restEndAt - global.Date.now()) / 1000));
    }
    refs.nightClock.textContent = formatClock(left);
  }

  function showNightRest(data) {
    if (refs.stockDialog && refs.stockDialog.open) refs.stockDialog.close();
    if (!initialized) return;
    data = data || {};
    var shop = config().shop || {};
    refs.nightTitle.textContent = '晚安，' + [shop.name, shop.locality, shop.province].filter(Boolean).join('·');
    var sec = Number(data.secondsRemaining !== undefined ? data.secondsRemaining :
      (data.remainingSeconds !== undefined ? data.remainingSeconds : data.remainingSec));
    if (!isFinite(sec) || sec < 0) sec = (config().restMinutes || 45) * 60;
    if (data.day !== undefined && data.day !== null) {
      refs.nightDay.textContent = 'Day ' + data.day + ' · 夜晚';
    }

    var hasDebugQuery = /[?&]debug=1(?:&|$)/.test(String(global.location ? global.location.search : ''));
    var canDebug = hasDebugQuery && typeof cb.onDebugSkipRest === 'function' && data.debug !== false;
    refs.nightCard.classList.toggle('is-debug', canDebug);

    if (restTimer) global.clearInterval(restTimer);
    // 以绝对结束时间戳为准，刷新页面不重置 45 分钟倒计时
    restEndAt = data.restEndsAt ? Number(data.restEndsAt) : (global.Date.now() + sec * 1000);
    refs.nightClock.textContent = formatClock(Math.max(0, Math.ceil((restEndAt - global.Date.now()) / 1000)));

    restTimer = global.setInterval(function () {
      var left = Math.max(0, Math.ceil((restEndAt - global.Date.now()) / 1000));
      refs.nightClock.textContent = formatClock(left);
      if (left <= 0 && restTimer) {
        global.clearInterval(restTimer);
        restTimer = null;
      }
    }, 1000);

    refs.nightOverlay.classList.add('is-open');
    refs.nightOverlay.setAttribute('aria-hidden', 'false');
  }

  function hideNightRest() {
    if (!initialized) return;
    if (restTimer) {
      global.clearInterval(restTimer);
      restTimer = null;
    }
    refs.nightOverlay.classList.remove('is-open');
    refs.nightOverlay.setAttribute('aria-hidden', 'true');
  }

  function setupVoiceMenu() {
    const synth=global.speechSynthesis,audio=FSI.Audio;
    if(!synth||!audio||!audio.isSpeechAvailable())return;
    const trigger=make('button','fsi-voice','中英音色'),panel=make('dialog','fsi-timbre');
    trigger.style.cssText='position:absolute;right:4px;top:calc(100% + 5px);width:98px;height:34px;border:1px solid white;border-radius:16px;background:#f8fdf9;color:#24505b;font:600 13px sans-serif;pointer-events:auto;cursor:pointer';
    trigger.type='button';trigger.setAttribute('aria-haspopup','dialog');
    refs.muteBtn.parentNode.appendChild(trigger);
    panel.setAttribute('aria-label','中英音色');doc.body.appendChild(panel);
    panel.appendChild(make('h2','','中英音色'));
    const note=make('p','',''),done=make('button','','完成');
    note.setAttribute('role','status');
    const refreshers=['zh','en'].map(code=>{
      const zh=code==='zh',label=zh?'普通话':'英语',key='wuyi.voice.'+code;
      let saved='';
      try{saved=global.localStorage.getItem(key)||''}catch(e){}
      const row=make('div',''),menu=make('select',''),test=make('button','','试听'),info=make('small','');
      menu.setAttribute('aria-label',label+'音色');test.setAttribute('aria-label','试听'+label);
      panel.appendChild(make('strong','',label));panel.appendChild(row);
      row.appendChild(menu);row.appendChild(test);panel.appendChild(info);
      function refresh(){
        const list=audio.voicesFor(code);
        const match=list.find(v=>audio.voiceKey(v)===saved)||list.find(v=>v.name===saved);
        const value=match?audio.voiceKey(match):'';
        audio.setVoicePreference(value,code);
        const active=audio.getVoiceInfo(code);
        menu.textContent='';
        menu.add(new Option('自动'+(!value&&active?' · '+active.name:''),''));
        list.forEach(v=>menu.add(new Option(v.name+' · '+v.lang,audio.voiceKey(v))));
        menu.value=value;menu.disabled=!list.length;
        info.textContent=(saved&&!match?'原音色暂不可用，已自动选择。':'')+
          (list.length?'本机提供 '+list.length+' 种'+label+'音色':'浏览器未列出音色，可试听系统默认声音');
      }
      menu.onchange=()=>{
        saved=menu.value;refresh();
        try{global.localStorage.setItem(key,saved);note.textContent='已保存，下一次朗读生效。'}
        catch(e){note.textContent='当前浏览器无法保存，仅本次有效。'}
      };
      test.onclick=()=>{
        if(audio.isMuted()){note.textContent='请先返回小店打开声音。';return}
        note.textContent=zh?'你好，我想要一碗次坞打面。':'Could I have a towel, please?';
        audio.speak(note.textContent,{lang:zh?'zh-CN':'en-AU',style:'order'});
      };
      return refresh;
    });
    panel.appendChild(note);panel.appendChild(done);
    const refresh=()=>refreshers.forEach(fn=>fn());
    trigger.onclick=()=>{
      if(cb.onVoicePanel&&cb.onVoicePanel(true)===false)return;
      refresh();note.textContent='中文菜名也使用普通话音色。';panel.showModal();
    };
    done.onclick=()=>panel.close();
    panel.onclose=()=>{audio.stopSpeech();call('onVoicePanel',[false])};
    panel.addEventListener('keydown',e=>e.stopPropagation());
    if(synth.addEventListener)synth.addEventListener('voiceschanged',refresh);
    else {const old=synth.onvoiceschanged;synth.onvoiceschanged=e=>{if(old)old.call(synth,e);refresh()} }
    refresh();
  }
  function init(callbacks) {
    cb = callbacks || {};
    if (initialized) return;
    buildDOM();
    refs.muteBtn = layer.querySelector('[data-action="mute"]');
    refs.deliverBtn = layer.querySelector('[data-action="deliver"]');
    refs.trayPanel = layer.querySelector('.fsi-tray-panel');
    refs.toast = layer.querySelector('.fsi-toast');
    refs.hint = layer.querySelector('.fsi-hint');
    initialized = true;
    try { setupVoiceMenu(); } catch (e) { console.warn('Voice menu unavailable', e); }
    setHUD({ day: 1, segment: 'afternoon', coins: 0, stickerCount: 0, stickerTotal: (config().stickers || []).length });
    setOrders([], 0);
    setTray([], 3, false);
  }

  FSI.UI = {
    init: init,
    openStock: openStock,
    setHUD: setHUD,
    setOrders: setOrders,
    setTray: setTray,
    showToast: showToast,
    showHint: showHint,
    showStickerBook: showStickerBook,
    hideStickerBook: hideStickerBook,
    showNightRest: showNightRest,
    setRestCountdown: setRestCountdown,
    hideNightRest: hideNightRest,
    setMuted: setMuted
  };
})(window);
