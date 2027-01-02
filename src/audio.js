/* 《森林温泉旅馆 · 夏日海岛篇》音频模块（语音自然度迭代）
   - Web Speech API 英语朗读：按质量评分优选英语 voice（enhanced / neural / 自然音色），
     兼容 macOS / Chrome / Edge 的 voiceschanged 异步加载，可指定偏好音色
   - 语境化韵律：order / greeting / farewell / repeat / pick / praise / gentle
     各自 rate、pitch 与柔和停顿，不再全程固定 rate=0.85 / pitch=1.05
   - speakSequence：整段只打断一次，逐件连续朗读 + 轻微音高起伏，不再逐段 cancel 硬切
   - WebAudio 合成柔和音效，音量 <= 0.12，绝无失败音或警报音
   - 语音不可用时仍通过 onend 推进逻辑，不卡死
*/
(function (global) {
  'use strict';

  var FSI = global.FSI = global.FSI || {};

  var muted = false;
  var seq = 0;                 // 每次朗读递增，防止旧 utterance 回调串扰
  var runCounter = 0;          // 序列级令牌，stopSpeech 使其失效
  var activeRun = 0;
  var fallbackTimer = null;
  var runTimer = null;
  var audioCtx = null;
  var masterGain = null;
  var cachedVoice = null;
  var voicePreference = '';

  var MAX_VOLUME = 0.11;       // 柔和上限，严格 <= 0.12

  // 语速仍慢于常速（便于儿童听懂），但不一字一顿；音高贴近自然声，仅问候/表扬略上扬
  var PROFILES = {
    order:    { rate: 0.90, pitch: 1.00, gap: 0 },
    greeting: { rate: 0.92, pitch: 1.07, gap: 0 },
    farewell: { rate: 0.90, pitch: 1.06, gap: 0 },
    repeat:   { rate: 0.84, pitch: 1.02, gap: 260 },
    pick:     { rate: 0.86, pitch: 1.02, gap: 0 },
    praise:   { rate: 0.92, pitch: 1.09, gap: 0 },
    gentle:   { rate: 0.88, pitch: 1.00, gap: 0 },
    plain:    { rate: 0.90, pitch: 1.00, gap: 0 }
  };

  function hasOwn(obj, key) {
    return !!(obj && Object.prototype.hasOwnProperty.call(obj, key));
  }
  function num(v, d) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : d;
  }
  function profileOf(style) {
    return hasOwn(PROFILES, style) ? PROFILES[style] : PROFILES.plain;
  }

  function speechSupported() {
    try {
      return !!(global.speechSynthesis && typeof global.SpeechSynthesisUtterance === 'function');
    } catch (e) {
      return false;
    }
  }

  /* ---------- 音色优选 ---------- */
  function voiceScore(v) {
    var lang = String(v.lang || '').toLowerCase().replace('_', '-');
    var name = String(v.name || '');
    var s;
    if (lang.indexOf('en') !== 0) return -1;      // 非英语淘汰
    if (lang === 'en-au') s = 30;                  // 澳式设定优先
    else if (lang === 'en-us') s = 22;
    else s = 10;
    if (/(natural|neural|premium|enhanced|siri|online)/i.test(name)) s += 55;
    if (/(google|microsoft)/i.test(name)) s += 20;
    if (/^samantha/i.test(name)) s += 18;         // macOS 上较自然的女声
    if (/^daniel/i.test(name)) s += 12;
    if (/^karen/i.test(name)) s += 8;
    if (/^alex/i.test(name)) s -= 6;              // 偏播报腔
    if (/(compact|eloquence|fred|junior|organ|reed|rocko|sandy|shelley|albert|bad news)/i.test(name)) s -= 25;
    if (v.localService) s += 4;                   // 离线可用优先（弱权重）
    if (v.default) s += 2;
    return s;
  }

  let mandarinPreference='';
  function voiceKey(v){return JSON.stringify([v.voiceURI||'',v.lang,v.name])}
  function voicesFor(code){
    if(!speechSupported())return [];
    try{return global.speechSynthesis.getVoices().filter(v=>{
      const tag=String(v.lang||'').replace(/_/g,'-').toLowerCase();
      if(code!=='zh')return /^en(-|$)/.test(tag);
      return /^(zh|cmn)(-cmn)?(-hans|-hant)?(-cn|-sg|-tw)?$/.test(tag)
        && !/cantonese|yue-|粤语|粵語|广东话|廣東話|四川话|河南话|陕西话|东北话|上海话/i.test(v.name);
    })}catch(e){return []}
  }
  function mandarinVoice(){
    const list=voicesFor('zh');
    const chosen=list.find(v=>voiceKey(v)===mandarinPreference||v.name===mandarinPreference);
    if(chosen)return chosen;
    let best=null,score=-1;
    list.forEach(v=>{
      const rank=(/[-_]cn$/i.test(v.lang)?10:0)+(/natural|premium|enhanced|neural/i.test(v.name)?5:0)+(v.localService?1:0);
      if(rank>score){best=v;score=rank}
    });
    return best;
  }
  function pickVoice() {
    if (!speechSupported()) return null;
    var voices = [];
    try { voices = global.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
    if (!voices.length) return null;

    var i, v, s, best = null, bestScore = -1;
    if (cachedVoice) {
      for (i = 0; i < voices.length; i++) {
        if (voices[i] === cachedVoice) return cachedVoice;
      }
      cachedVoice = null;
    }
    if (voicePreference) {
      var pref = String(voicePreference).toLowerCase();
      for (i = 0; i < voices.length; i++) {
        if ((voiceKey(voices[i]) === voicePreference || voices[i].name === voicePreference) && /^en([-_]|$)/i.test(voices[i].lang)) {
          cachedVoice = voices[i];
          return cachedVoice;
        }
      }
      for (i = 0; i < voices.length; i++) {
        if (/^en([-_]|$)/i.test(voices[i].lang) && String(voices[i].name || '').toLowerCase().indexOf(pref) !== -1) {
          cachedVoice = voices[i];
          return cachedVoice;
        }
      }
    }
    for (i = 0; i < voices.length; i++) {
      s = voiceScore(voices[i]);
      if (s > bestScore) { bestScore = s; best = voices[i]; }
    }
    cachedVoice = bestScore >= 0 ? best : null;
    return cachedVoice;
  }

  // voiceschanged 在 macOS / Chrome 上是异步触发的，触发后重新评分
  if (speechSupported()) {
    try {
      if (typeof global.speechSynthesis.addEventListener === 'function') {
        global.speechSynthesis.addEventListener('voiceschanged', function () { cachedVoice = null; });
      } else if ('onvoiceschanged' in global.speechSynthesis) {
        global.speechSynthesis.onvoiceschanged = function () { cachedVoice = null; };
      }
      global.speechSynthesis.getVoices();   // 预热，促使浏览器加载 voice 列表
    } catch (e) { /* ignore */ }
  }

  function clearFallback() {
    if (fallbackTimer !== null) {
      global.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
  }
  function clearRunTimer() {
    if (runTimer !== null) {
      global.clearTimeout(runTimer);
      runTimer = null;
    }
  }
  function safeCallback(fn) {
    if (typeof fn === 'function') {
      try { fn(); } catch (e) { /* 不让回调异常阻断游戏 */ }
    }
  }

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        try { audioCtx.resume(); } catch (e) { /* ignore */ }
      }
      return audioCtx;
    }
    var Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = MAX_VOLUME;
      masterGain.connect(audioCtx.destination);
      if (audioCtx.state === 'suspended') {
        try { audioCtx.resume(); } catch (e) { /* ignore */ }
      }
      return audioCtx;
    } catch (e) {
      audioCtx = null;
      masterGain = null;
      return null;
    }
  }

  // 单个柔和音符：正弦/三角波 + 轻缓起落包络
  function tone(ctx, freq, startOffset, duration, peak, type, endFreq) {
    var t0 = ctx.currentTime + startOffset;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
    }
    var amp = Math.min(peak || 0.07, MAX_VOLUME);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(amp, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  var SOUNDS = {
    // 拿取物品：轻巧上行两音
    pick: function (ctx) {
      tone(ctx, 523.25, 0, 0.11, 0.07, 'triangle');
      tone(ctx, 659.25, 0.075, 0.14, 0.065, 'sine');
    },
    // 递送成功：温暖三音琶音
    deliver: function (ctx) {
      tone(ctx, 523.25, 0, 0.16, 0.075, 'sine');
      tone(ctx, 659.25, 0.09, 0.18, 0.075, 'sine');
      tone(ctx, 783.99, 0.18, 0.26, 0.08, 'triangle');
    },
    // 金币收藏：清脆柔和铃音（双泛音）
    coin: function (ctx) {
      tone(ctx, 880, 0, 0.28, 0.06, 'sine');
      tone(ctx, 1318.5, 0.02, 0.24, 0.035, 'sine');
    },
    // 贴纸解锁：轻快五声音阶上行
    sticker: function (ctx) {
      tone(ctx, 659.25, 0, 0.14, 0.06, 'sine');
      tone(ctx, 783.99, 0.08, 0.14, 0.06, 'sine');
      tone(ctx, 987.77, 0.16, 0.16, 0.06, 'sine');
      tone(ctx, 1174.66, 0.25, 0.30, 0.065, 'triangle');
    },
    // 问候：友善的双音起伏
    greeting: function (ctx) {
      tone(ctx, 587.33, 0, 0.14, 0.065, 'triangle');
      tone(ctx, 783.99, 0.11, 0.22, 0.07, 'sine');
    },
    // 海浪：缓慢柔滑的水波滑音
    wave: function (ctx) {
      tone(ctx, 330, 0, 0.45, 0.045, 'sine', 420);
      tone(ctx, 440, 0.12, 0.40, 0.028, 'sine', 370);
    },
    // 提示：温柔上扬
    hint: function (ctx) {
      tone(ctx, 440, 0, 0.14, 0.055, 'sine');
      tone(ctx, 587.33, 0.10, 0.22, 0.06, 'sine');
    },
    // 点击：轻木质感短音
    click: function (ctx) {
      tone(ctx, 440, 0, 0.06, 0.055, 'triangle');
    }
  };

  function sfx(name) {
    if (muted) return;
    var ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    var play = SOUNDS[name] || SOUNDS.click;
    try { play(ctx); } catch (e) { /* 音频失败不影响交互 */ }
  }

  function stopSpeech() {
    seq += 1;
    runCounter += 1;
    activeRun = runCounter;
    clearFallback();
    clearRunTimer();
    if (speechSupported()) {
      try { global.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    }
  }

  function speak(text, opts) {
    opts = opts || {};
    var mySeq = ++seq;
    clearFallback();

    // noCancel 用于队列内连续朗读：整段序列只在开始时打断一次，避免逐件硬切
    if (!opts.noCancel && speechSupported()) {
      try {
        if (global.speechSynthesis.paused) global.speechSynthesis.resume();
        global.speechSynthesis.cancel();
        // 部分 Chrome 版本 cancel 后会残留 paused 状态，补一次 resume
        if (global.speechSynthesis.paused) global.speechSynthesis.resume();
      } catch (e) { /* ignore */ }
    }

    var prof = profileOf(opts.style || opts.profile);
    var rate = num(opts.rate, prof.rate);
    var pitch = num(opts.pitch, prof.pitch);
    if (rate > 2) rate = prof.rate;
    if (pitch > 2) pitch = prof.pitch;

    var said = text == null ? '' : String(text);

    function finish() {
      if (mySeq !== seq) return;
      clearFallback();
      safeCallback(opts.onend || opts.onEnd || opts.onDone);
    }

    // 不可用时优雅降级：异步回调推进，不卡死
    if (muted || !said.trim() || !speechSupported()) {
      fallbackTimer = global.setTimeout(finish, 40);
      return;
    }

    // Keep the written pinyin, but hand Chinese names to the Mandarin synthesizer.
    const cfg=FSI.CONFIG||{},lang=opts.lang||'en-AU',parts=[];
    // Do not let the synthesizer spell out a lone English article before a food name.
    const chinese=/^(zh|cmn)(?:[-_]|$)/i.test(lang);
    let rest=chinese
      ? said.replace(/\b(?:an?\s+|one\s+)(?:mántou|馒头)/giu,'一个馒头')
            .replace(/\bmántou\b/giu,'馒头')
      : said;
    const names=(cfg.items||[]).concat(cfg.extensionItems||[]).filter(d=>d.culture==='CN');
    while(!chinese && rest){
      let at=Infinity,item;
      for(const d of names){
        const n=rest.toLowerCase().indexOf(d.en.toLowerCase());
        if(n>=0&&n<at){at=n;item=d;}
      }
      if(!item)break;
      const prefix=rest.slice(0,at).trim();
      if(prefix)parts.push([/^an?$/i.test(prefix)?'one':prefix,lang]);
      parts.push([item.zh,'zh-CN',item.en]);
      rest=rest.slice(at+item.en.length).replace(/^[,.!?\s]+/,'');
    }
    if(rest.trim())parts.push([rest.trim(),chinese?'zh-CN':lang]);
    let step=0;
    function advance(){
      if(mySeq!==seq)return;
      clearFallback();
      if(step===parts.length){finish();return;}
      const [str,locale,backup]=parts[step++];
      let done=false;
      function complete(failed){
        if(done||mySeq!==seq)return;
        done=true;
        if(failed&&backup)parts.splice(step,0,[backup,lang]);
        advance();
      }
      try{
        const utter=new global.SpeechSynthesisUtterance(str);
        const voice=locale==='zh-CN'?mandarinVoice():pickVoice();
        if(voice)utter.voice=voice;
        utter.lang=voice&&voice.lang||locale;
        utter.rate=rate;utter.pitch=pitch;utter.volume=.94;
        utter.onend=()=>complete(false);utter.onerror=()=>complete(true);
        fallbackTimer=global.setTimeout(()=>complete(false),Math.max(1500,str.length*100/rate)+1800);
        global.speechSynthesis.speak(utter);
      }catch(e){global.setTimeout(()=>complete(true),40);}
    }
    advance();
  }

  function phraseText(phrase) {
    if (typeof phrase === 'string') return phrase;
    if (phrase && typeof phrase === 'object') {
      return phrase.text || phrase.en || phrase.phrase || '';
    }
    return phrase == null ? '' : String(phrase);
  }

  function speakSequence(phrases, onItem, onDone) {
    stopSpeech();
    var list = Array.isArray(phrases) ? phrases.slice() : [];
    var myRun = activeRun;

    if (!list.length) {
      safeCallback(onDone);
      return;
    }

    function next(i) {
      if (myRun !== activeRun) return;
      if (i >= list.length) {
        safeCallback(onDone);
        return;
      }
      if (typeof onItem === 'function') {
        try { onItem(i, list[i]); } catch (e) { /* ignore */ }
      }
      var entry = list[i];
      var obj = (entry && typeof entry === 'object') ? entry : {};
      // 逐件轻微起伏：相邻两件语速/音高交替，避免同一调子平铺
      var lift = (i % 2 === 0) ? 0 : 0.025;
      speak(phraseText(entry), {
        style: 'repeat', lang: obj.lang,
        rate: num(obj.rate, PROFILES.repeat.rate + (i % 2 ? 0.01 : 0)),
        pitch: num(obj.pitch, PROFILES.repeat.pitch + lift),
        noCancel: true,
        onend: function () {
          if (myRun !== activeRun) return;
          var gap = num(obj.gap, PROFILES.repeat.gap);
          // num() 不接受 0，需单独还原"无停顿"
          if (obj.gap === 0) gap = 0;
          if (gap > 0) {
            runTimer = global.setTimeout(function () {
              runTimer = null;
              if (myRun !== activeRun) return;
              next(i + 1);
            }, gap);
          } else {
            next(i + 1);
          }
        }
      });
    }

    next(0);
  }

  function setMuted(m) {
    muted = !!m;
    if (muted) stopSpeech();
  }

  function isMuted() { return muted; }
  function isSpeechAvailable() { return speechSupported(); }

  // 调试 / 家长可选：按名称片段指定音色，例如 'Samantha'、'Google US English'
  function setVoicePreference(fragment,code) {
    if(code==='zh'){mandarinPreference=fragment||'';return}
    voicePreference = String(fragment || '');
    cachedVoice = null;
  }
  function getVoiceInfo(code) {
    var v = code==='zh'?mandarinVoice():pickVoice();
    return v ? { name: v.name, lang: v.lang, localService: !!v.localService } : null;
  }

  FSI.Audio = {
    speak: speak,
    speakSequence: speakSequence,
    stopSpeech: stopSpeech,
    sfx: sfx,
    setMuted: setMuted,
    isMuted: isMuted,
    isSpeechAvailable: isSpeechAvailable,
    voicesFor,voiceKey,
    setVoicePreference: setVoicePreference,
    getVoiceInfo: getVoiceInfo
  };
})(window);
