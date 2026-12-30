/* Interactive microbus dashboard — every control changes real vehicle state. */
(function () {
  const S = {
    speed: 0, rpm: 780, gear: 'P', ag: 1, fuel: 78, tank: 70, engT: 86, odo: 21902, trip: 612.4,
    thr: 0, brk: 0, engine: false, eco: false, mode: 'NORMAL', ect2: false, lock: true,
    ac: true, fan: 3, tL: 25, tR: 25, sync: true, dual: false, recirc: false,
    defF: false, defR: false, vent: 1, ecoHeat: false, rearAC: false, auto: false,
    hazard: false, lights: false, horn: 0, page: 'HOME', vol: 12, track: 0, bt: false, src: 0, inst: 0,
    trans: (localStorage.getItem('microbus.trans') || ''), clutch: 0, mgear: 'N',
    cabin: 33, outside: 33, fog: 0, fuelRate: 0, cons: 10.8, t: 0, locked: false
  };
  window.CAR = S;
  const TRACKS = ['الوجع — مصطفى حجاج', 'سألت كل المجروحين — إسماعيل الليثي', 'نحن أتينا — المدفعجية',
    'مهرجان القمة — إسلام فانتا × دي جي فيلو', 'الدنيا شمال', 'يا عيني على الحلاوة — رمضان البرنس'];
  const MODES = ['ECO', 'NORMAL', 'POWER']; window.TRACKS = null;
  const SOURCES = ['راديو FM', 'بلوتوث', 'USB']; window.TRACKS = TRACKS;
  const SRCICON = ['FM', 'BT', 'USB'];

  const css = document.createElement('style');
  css.textContent = `
  #dash{position:fixed;inset:0;pointer-events:none;font-family:system-ui,"Noto Sans Arabic",sans-serif;color:#dfe7ee;z-index:50}
  #hud{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}
  .chip{background:rgba(6,9,12,.88);border:1px solid #33444f;border-radius:10px;padding:4px 8px;font-size:12px;line-height:1.2;text-shadow:0 1px 2px rgba(0,0,0,.85)}
  .chip b{color:#7fe3ff;font-weight:600}
  #pedals{position:absolute;bottom:16px;right:12px;display:flex;gap:10px;pointer-events:auto}
  #steer{position:absolute;bottom:74px;left:12px;display:flex;gap:10px;pointer-events:auto}
  .sbtn{width:84px;height:84px;border-radius:50%;border:2px solid #3f7fb5;background:rgba(10,22,32,.82);color:#cfe9ff;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;user-select:none;-webkit-user-select:none;touch-action:none}
  .sbtn b{font-size:26px;line-height:1}
  .sbtn span{font-size:11px;color:#9fc4dd}
  .sbtn.on{background:#12405f;border-color:#63b6ff;color:#fff}
  .pedal{width:78px;height:78px;border-radius:50%;border:2px solid #3b4a56;background:rgba(12,16,20,.8);color:#eaf3f9;
    font-size:13px;display:flex;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none;touch-action:none}
  .pedal.on{background:#1d6b4f;border-color:#2ee08a}
  #hornBtn{width:64px;height:64px;border-radius:50%;border:2px solid #7a5b2a;background:rgba(24,18,10,.85);color:#ffd98a;
    font-size:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;user-select:none;
    -webkit-user-select:none;touch-action:none}
  #hornBtn span{font-size:18px;line-height:1}
  #hornBtn.on{background:#8a5a12;border-color:#ffcc4d;color:#fff}
  #brake.on{background:#7a1f1f;border-color:#ff6b6b}
  #openDash{position:absolute;bottom:16px;left:12px;pointer-events:auto;background:rgba(12,16,20,.85);border:1px solid #3b4a56;
    color:#cfe6f5;border-radius:12px;padding:10px 14px;font-size:13px}
  #panel{position:absolute;left:0;right:0;bottom:0;height:40vh;background:linear-gradient(180deg,rgba(6,9,12,.80),rgba(6,9,12,.96));
    overflow:auto;pointer-events:auto;display:none;padding:6px 6px 8px;border-top:1px solid #223039;transition:height .18s}
  #panel.show{display:block}
  #panel.full{display:block;top:0;height:auto;background:rgba(6,9,12,.97)}
  #panel .sec{margin:5px 0;padding:5px}
  #panel .sec h4{font-size:10px;margin-bottom:4px}
  #panel .btn{padding:7px 8px;font-size:11px;min-width:40px}
  #panel .gauge{width:58px;height:58px;font-size:9px}
  #panel .gauge b{font-size:13px}
  #panel .chip{font-size:11px;padding:3px 6px}
  .sec{margin:8px 0 12px;border:1px solid #223039;border-radius:12px;padding:8px;background:#0b1014}
  .sec h4{margin:0 0 6px;font-size:12px;color:#8fa7b6;font-weight:600}
  .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .btn{background:#151d24;border:1px solid #2e3d49;color:#d8e6f0;border-radius:9px;padding:8px 10px;font-size:12px;min-width:44px;text-align:center;user-select:none}
  .btn.on{background:#123a2c;border-color:#2ee08a;color:#b9ffd9}
  .btn.hot{background:#3a1d1d;border-color:#ff8a8a;color:#ffd3d3}
  .btn small{display:block;font-size:9px;color:#7e93a1}
  #screen{flex:1;min-width:190px;background:#0a0f14;border:1px solid #24323c;border-radius:8px;padding:8px;font-size:12px;direction:rtl}
  #screen .big{font-size:15px;color:#fff}
  #screen .lbl{color:#8fa7b6;font-size:10px}
  #screen .val{color:#7fe3ff;font-weight:700}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .knob{width:52px;height:52px;border-radius:50%;border:2px solid #38505f;background:radial-gradient(circle at 35% 30%,#20313c,#0b1216);
    display:flex;align-items:center;justify-content:center;font-size:9px;color:#9fd8ff;text-align:center;line-height:1.05}
  .gear{display:flex;gap:4px}
  .gear .btn{min-width:34px;padding:6px 8px}
  .gauge{width:76px;height:76px;border-radius:50%;border:2px solid #2b3a46;background:radial-gradient(circle,#0d151b,#05080a);
    display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;color:#9fb6c4}
  .gauge b{font-size:15px;color:#fff}
  #start{width:56px;height:56px;border-radius:50%;border:2px solid #2a6f9e;background:#0a1520;color:#7fe3ff;font-size:10px}
  `;
  document.head.appendChild(css);

  const d = document.createElement('div'); d.id = 'dash';
  d.innerHTML = `
  <div id="hud"></div>
  <div id="steer"><div class="sbtn" id="sLeft"><b>◀</b><span>شمال</span></div><div class="sbtn" id="sRight"><b>▶</b><span>يمين</span></div></div>
  <div id="pedals"><div class="pedal" id="clutch" style="display:none">كلتش</div><div class="pedal" id="brake">فرامل</div><div class="pedal" id="gas">بنزين</div><div id="hornBtn"><span>📢</span>كلاكس</div></div>
  <div id="openDash">لوحة التحكم</div>
  <div id="panel">
    <div class="sec"><h4>الشاشة الوسط (Toyota Touch)</h4>
      <div class="row">
        <div class="row" style="flex-direction:column;gap:4px">
          <div class="btn" data-act="page" data-v="HOME">HOME</div>
          <div class="btn" data-act="page" data-v="MENU">MENU</div>
          <div class="btn" data-act="page" data-v="AUDIO">AUDIO</div>
          <div class="btn" data-act="page" data-v="INFO">INFO</div>
          <div class="btn" data-act="power">POWER<br><small>تشغيل/إطفاء</small></div>
        </div>
        <div id="screen"></div>
        <div class="row" style="flex-direction:column;gap:4px">
          <div class="btn" data-act="ch">CH &gt;</div>
          <div class="btn" data-act="track">&#8249; TRACK</div>
          <div class="btn" data-act="page" data-v="PHONE">PHONE</div>
          <div class="btn" data-act="page" data-v="SETUP">SETUP</div>
          <div class="btn" data-act="tune">TUNE<br><small>تدوير</small></div>
        </div>
      </div>
    </div>
    <div class="sec"><h4>فتحات التهوية + الهزارد</h4>
      <div class="row"><div class="btn hot" data-act="hazard">&#9650; هزارد</div><div class="btn" data-act="vent">توجيه الفتحات</div><div class="btn" data-act="lights">الأنوار</div></div>
    </div>
    <div class="sec"><h4>التكييف (من الشمال لليمين زي الصورة)</h4>
      <div class="row">
        <div class="btn" data-act="tL-">&#9660;</div><div class="btn" data-act="tL+">&#9650;</div>
        <div class="chip">حرارة السواق <b id="tl">25.0</b></div>
        <div class="btn" data-act="fan-">مروحة &#9660;</div><div class="btn" data-act="fan+">مروحة &#9650;</div>
        <div class="chip">المروحة <b id="fanv">3</b></div>
        <div class="btn" data-act="tR-">&#9660;</div><div class="btn" data-act="tR+">&#9650;</div>
        <div class="chip">حرارة الراكب <b id="tr">25.0</b></div>
      </div>
      <div class="row" style="margin-top:6px">
        <div class="btn" data-act="auto">AUTO</div>
        <div class="btn" data-act="ac">A/C</div>
        <div class="btn" data-act="aco">A/C OFF</div>
        <div class="btn" data-act="defF">تذويب قدام</div>
        <div class="btn" data-act="defR">تذويب ورا</div>
        <div class="btn" data-act="recirc">تدوير الهوا</div>
        <div class="btn" data-act="vent">MODE</div>
        <div class="btn" data-act="sync">SYNC</div>
        <div class="btn" data-act="dual">DUAL</div>
        <div class="btn" data-act="ecoHeat">ECO HEATING</div>
        <div class="btn" data-act="rearAC">REAR A/C</div>
      </div>
    </div>
    <div class="sec"><h4>الفتيس والكونسول</h4>
      <div class="row">
        <div class="gear">
          <div class="btn" data-act="gear" data-v="P">P</div><div class="btn" data-act="gear" data-v="R">R</div>
          <div class="btn" data-act="gear" data-v="N">N</div><div class="btn" data-act="gear" data-v="D">D</div>
        </div>
        <div class="btn" data-act="mode">DRIVE MODE<br><small id="modev">NORMAL</small></div>
        <div class="btn" data-act="ect2">ECT 2ND<br><small>يبدأ بالغيار التاني</small></div>
        <div class="btn" data-act="lock">SHIFT LOCK<br><small>فتح قفل الفتيس</small></div>
        <div class="knob" data-act="tune">MODE<br>SELECT</div>
        <div class="btn" data-act="trans">الفتيس<br><small id="transv">أوتوماتيك</small></div>
      </div>
    </div>
    <div class="sec"><h4>العدادات</h4>
      <div class="row">
        <div class="gauge"><b id="gspd">0</b>كم/س</div>
        <div class="gauge"><b id="grpm">780</b>RPM</div>
        <div class="gauge"><b id="gfuel">78</b>بنزين %</div>
        <div class="gauge"><b id="gtmp">86</b>حرارة °</div>
        <div class="gauge"><b id="godo">21902</b>كم</div>
        <div class="gauge"><b id="gtrip">612</b>تريب</div>
        <div class="btn" id="start" data-act="start">START<br>STOP</div>
        <div class="chip">الساعة <b id="gclock">--:--</b></div>
      </div>
    </div>
    <div class="sec"><h4>أزرار الدركسيون</h4>
      <div class="row">
        <div class="btn" data-act="vol+">صوت +</div><div class="btn" data-act="vol-">صوت −</div>
        <div class="btn" data-act="track">&#8249; / &#8250; مقطع</div>
        <div class="btn" data-act="page" data-v="AUDIO">MODE</div>
        <div class="btn" data-act="phone">تليفون</div>
        <div class="btn" data-act="cruise">CRUISE<br><small>مثبت سرعة</small></div>
        <div class="btn" data-act="horn">زمور &#128227;</div>
      </div>
    </div>
    <div class="sec"><h4>حالة العربية</h4>
      <div class="row"><span class="chip">الموتور <b id="sEng">مطفي</b></span>
      <span class="chip">الكابينة <b id="sCab">33</b></span>
      <span class="chip">الاستهلاك <b id="sCons">10.8</b> L/100km</span>
      <span class="chip">المدى <b id="sRange">612</b> كم</span>
      <span class="chip">التشويش <b id="sFog">0</b>%</span>
      <span class="chip">الغيار <b id="sGear">1</b></span></div>
    </div>
  </div>`;
  document.body.appendChild(d);
  const startScreen = document.createElement('div');
  startScreen.id = 'startScreen';
  startScreen.innerHTML = `<div class="card">
    <h2>محاكي ميكروباص القاهرة</h2>
    <p style="margin:0 0 2px;color:#ffd98a;font-size:14px">السواق: يوسف «جو»</p>
    <p class="hint" style="margin:0 0 10px;opacity:.8">«معايا أوريو في الدرج… لو عايز واحدة قول»</p>
    <p>اختار نوع الفتيس قبل ما تبدأ</p>
    <div class="row" style="justify-content:center;gap:10px">
      <button class="pick" data-trans="auto">أوتوماتيك<br><small>P R N D</small></button>
      <button class="pick" data-trans="manual">عادي<br><small>كلتش + 1-5 + R</small></button>
    </div>
    <p class="hint">الاختيار بيتحفظ وهيفضل معاك بعد كده</p>
    <p style="margin:14px 0 0"><button id="tryDistrict" style="background:#0e2a22;border:1px solid #2ee08a;color:#8ef0c0;border-radius:12px;padding:9px 14px;font-size:13px;font-family:inherit">جرّب الحي الجديد (تجريبي)</button></p>
  </div>`;
  document.body.appendChild(startScreen);
  {
    const td = startScreen.querySelector('#tryDistrict');
    if (td) td.addEventListener('click', () => { location.href = 'play.html?district=1'; });
  }
  const startCss = document.createElement('style');
  startCss.textContent = `
  #startScreen{position:fixed;inset:0;background:rgba(4,7,10,.68);z-index:90;display:none;align-items:center;justify-content:center;
    font-family:system-ui,"Noto Sans Arabic",sans-serif;color:#eaf3f9;padding:20px}
  #startScreen.show{display:flex}
  #startScreen .card{max-width:380px;text-align:center}
  #startScreen h2{margin:0 0 6px;font-size:20px}
  #startScreen p{color:#93a9b8;font-size:13px;margin:6px 0 14px}
  #startScreen .pick{flex:1;padding:18px 10px;border-radius:14px;border:1px solid #2ee08a;background:#0f2a20;color:#c9ffe4;
    font-size:16px;font-family:inherit}
  #startScreen .pick small{display:block;font-size:11px;color:#7fbfa4;margin-top:4px}
  #startScreen .pick[data-trans="manual"]{border-color:#2a6f9e;background:#0d1c26;color:#cfe9ff}
  #startScreen .hint{font-size:11px;color:#6d7f8c}`;
  document.head.appendChild(startCss);
  let toastEl = null, toastTimer = 0;
  function toast(msg) {
    try {
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:95;background:rgba(6,9,12,.92);border:1px solid #2ee08a;color:#c9ffe4;padding:9px 16px;border-radius:12px;font:600 13px system-ui,"Noto Sans Arabic",sans-serif;pointer-events:none;transition:opacity .3s;direction:rtl';
        document.body.appendChild(toastEl);
      }
      toastEl.textContent = msg; toastEl.style.opacity = '1';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { if (toastEl) toastEl.style.opacity = '0'; }, 4200);
    } catch (e) {}
  }
  window.__TOAST = toast;

  const applyTrans = (t) => {
    S.trans = t; localStorage.setItem('microbus.trans', t);
    startScreen.classList.remove('show');
    // the bus is ready to drive the moment the player picks a gearbox
    S.engine = true; S.lock = false;
    if (t === 'manual') { S.mgear = '1'; S.ag = 1; } else { S.gear = 'D'; S.ag = 1; }
    toast('دوس بنزين على اليمين عشان تمشي');
    $('clutch').style.display = t === 'manual' ? 'flex' : 'none';
    const gr = document.querySelector('.gear');
    if (gr) gr.innerHTML = t === 'manual'
      ? ['R', 'N', '1', '2', '3', '4', '5'].map(g => `<div class="btn" data-act="mgear" data-v="${g}">${g}</div>`).join('')
      : ['P', 'R', 'N', 'D'].map(g => `<div class="btn" data-act="gear" data-v="${g}">${g}</div>`).join('');
    gr.querySelectorAll('[data-act]').forEach(el => el.addEventListener('click', () => act(el.dataset.act, el.dataset.v)));
    paint();
  };
  startScreen.querySelectorAll('.pick').forEach(b => b.addEventListener('click', () => applyTrans(b.dataset.trans)));
  // graphics quality: three levels, remembered on the device
  {
    const autoQ = () => {
      try {
        const c = navigator.connection || navigator.mozConnection || {};
        if (c.saveData) return 'low';
        const et = (c.effectiveType || '').toLowerCase();
        if (et === 'slow-2g' || et === '2g') return 'low';
        const mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
        const mem = navigator.deviceMemory || 4;
        if (mob && (mem <= 3 || et === '3g')) return 'low';
        return mob ? 'med' : 'high';
      } catch (e) { return 'med'; }
    };
    const cur = (() => { try { return localStorage.getItem('microbus.quality') || autoQ(); } catch (e) { return autoQ(); } })();
    const box = document.createElement('div');
    box.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-top:14px';
    const lbl = document.createElement('div');
    lbl.textContent = 'جودة الجرافيك';
    lbl.style.cssText = 'font-size:12px;color:#8ba3b5;margin-bottom:6px;text-align:center';
    const wrap = document.createElement('div');
    wrap.appendChild(lbl);
    [['high', 'عالي'], ['med', 'متوسط'], ['low', 'قليل']].forEach(([k, name]) => {
      const b = document.createElement('button');
      b.textContent = name;
      b.style.cssText = 'padding:9px 14px;border-radius:11px;border:1px solid ' + (cur === k ? '#2ee08a' : '#2a3947') +
        ';background:' + (cur === k ? '#0f2a20' : '#0d141a') + ';color:' + (cur === k ? '#c9ffe4' : '#c7d6e2') + ';font:600 13px system-ui,sans-serif';
      b.onclick = () => { try { localStorage.setItem('microbus.quality', k); } catch (e) {} location.reload(); };
      wrap.appendChild(b);
    });
    const note = document.createElement('div');
    note.textContent = 'عالي بيحمّل صور أكبر، فالتحميل بياخد وقت أطول';
    note.style.cssText = 'font-size:10.5px;color:#63737f;margin-top:7px;text-align:center';
    wrap.appendChild(note);
    box.appendChild(wrap);
    startScreen.querySelector('.card').appendChild(box);
  }


  const $ = (id) => document.getElementById(id);
  let _ac = null, _horn = null;
  function ac() { if (!_ac) { try { _ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (_ac && _ac.state === 'suspended') _ac.resume(); return _ac; }
  function hornStart() {
    const c = ac(); if (!c || _horn) return;
    const out = c.createGain(); out.gain.value = 0.0001; out.connect(c.destination);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.9; bp.connect(out);
    const o1 = c.createOscillator(), o2 = c.createOscillator();
    o1.type = 'sawtooth'; o1.frequency.value = 415; o2.type = 'sawtooth'; o2.frequency.value = 519;
    const g1 = c.createGain(), g2 = c.createGain(); g1.gain.value = 0.5; g2.gain.value = 0.42;
    o1.connect(g1); o2.connect(g2); g1.connect(bp); g2.connect(bp);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.value = 3.5; lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    o1.start(); o2.start(); lfo.start();
    const t = c.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
    _horn = { o1, o2, lfo, out, c };
    if (window.VAN) window.VAN.horn = performance.now();
  }
  function hornStop() {
    if (!_horn) return; const h = _horn; _horn = null; const c = h.c, t = c.currentTime;
    try { h.out.gain.cancelScheduledValues(t); h.out.gain.setValueAtTime(h.out.gain.value, t); h.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); } catch (e) {}
    setTimeout(() => { try { h.o1.stop(); h.o2.stop(); h.lfo.stop(); h.out.disconnect(); } catch (e) {} }, 140);
  }
  function hornBlast(ms) { hornStart(); setTimeout(hornStop, ms || 260); }
  window.__HORN = { start: hornStart, stop: hornStop };
  const beep = (f, ms) => { try { const c = new (window.AudioContext || window.webkitAudioContext)(); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.type = 'square'; o.connect(g); g.connect(c.destination); g.gain.value = .08; o.start(); setTimeout(() => { o.stop(); c.close(); }, ms); } catch (e) {} };

  window.DASH_ACT = (a, v) => act(a, v);
  function setGear(g) {
    if (g !== 'P' && S.lock) { beep(300, 90); return; }
    if (g === 'P' && S.speed > 3) return;
    S.gear = g; S.ag = 1;
  }
  function setMGear(g) {
    if (S.speed > 3 && g === 'R') return;
    if (S.clutch < 0.5) { beep(280, 120); return; }
    S.mgear = g; S.ag = g === 'N' || g === 'R' ? 1 : parseInt(g, 10);
  }
  function act(a, v) {
    switch (a) {
      case 'page': S.page = v; break;
      case 'power': S.engine = !S.engine; break;
      case 'start': S.engine = !S.engine; if (S.engine) S.lock = false; break;
      case 'ch': S.track = (S.track + 1) % TRACKS.length; break;
      case 'track': S.track = (S.track + 1) % TRACKS.length; break;
      case 'tune': S.src = (S.src + 1) % SOURCES.length; S.bt = S.src === 1; break;
      case 'hazard': S.hazard = !S.hazard; break;
      case 'lights': S.lights = !S.lights; break;
      case 'vent': S.vent = (S.vent + 1) % 4; break;
      case 'tL+': S.tL = Math.min(30, +(S.tL + .5).toFixed(1)); if (S.sync) S.tR = S.tL; break;
      case 'tL-': S.tL = Math.max(16, +(S.tL - .5).toFixed(1)); if (S.sync) S.tR = S.tL; break;
      case 'tR+': S.tR = Math.min(30, +(S.tR + .5).toFixed(1)); break;
      case 'tR-': S.tR = Math.max(16, +(S.tR - .5).toFixed(1)); break;
      case 'fan+': S.fan = Math.min(7, S.fan + 1); S.auto = false; break;
      case 'fan-': S.fan = Math.max(0, S.fan - 1); S.auto = false; break;
      case 'auto': S.auto = !S.auto; if (S.auto) { S.ac = true; S.fan = 4; } break;
      case 'ac': S.ac = !S.ac; break;
      case 'aco': S.ac = false; break;
      case 'defF': S.defF = !S.defF; break;
      case 'defR': S.defR = !S.defR; break;
      case 'recirc': S.recirc = !S.recirc; break;
      case 'sync': S.sync = !S.sync; if (S.sync) S.tR = S.tL; break;
      case 'dual': S.dual = !S.dual; if (S.dual) S.sync = false; break;
      case 'ecoHeat': S.ecoHeat = !S.ecoHeat; break;
      case 'rearAC': S.rearAC = !S.rearAC; break;
      case 'gear': setGear(v); break;
      case 'mgear': setMGear(v); break;
      case 'trans': applyTrans(S.trans === 'manual' ? 'auto' : 'manual'); break;
      case 'mode': S.mode = MODES[(MODES.indexOf(S.mode) + 1) % 3]; S.eco = S.mode === 'ECO'; break;
      case 'ect2': S.ect2 = !S.ect2; break;
      case 'lock': S.lock = !S.lock; break;
      case 'vol+': S.vol = Math.min(40, S.vol + 1); break;
      case 'vol-': S.vol = Math.max(0, S.vol - 1); break;
      case 'phone': S.page = 'PHONE'; break;
      case 'cruise': S.cruise = !S.cruise; break;
      case 'horn': S.horn = performance.now(); hornBlast(300); break;
    }
    paint();
  }
  d.querySelectorAll('[data-act]').forEach(el => {
    el.addEventListener('click', () => act(el.dataset.act, el.dataset.v));
  });
  $('openDash').addEventListener('click', () => { $('panel').classList.toggle('show'); $('panel').classList.toggle('full'); $('openDash').textContent = $('panel').classList.contains('full') ? 'إغلاق' : 'لوحة التحكم'; });

  const hold = (el, key) => {
    const on = (e) => { e.preventDefault(); S[key] = 1; el.classList.add('on');
      // pressing the gas with the engine off should still get the bus moving
      if (key === 'thr' && !S.engine) { S.engine = true; S.lock = false; if (S.gear === 'P') S.gear = 'D'; }
      if (key === 'thr' && S.lock && S.gear === 'P') { S.lock = false; S.gear = 'D'; }
    };
    const off = (e) => { e.preventDefault(); S[key] = 0; el.classList.remove('on'); };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
  };
  hold($('gas'), 'thr'); hold($('brake'), 'brk'); hold($('clutch'), 'clutch');
  // on-screen steering: hold to turn, release to straighten
  const steerHold = (el, dir) => {
    const on = (e) => { e.preventDefault(); e.stopPropagation(); S.steerIn = dir; el.classList.add('on'); };
    const off = (e) => { e.preventDefault(); e.stopPropagation(); if (S.steerIn === dir) S.steerIn = 0; el.classList.remove('on'); };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
  };
  steerHold($('sLeft'), -1); steerHold($('sRight'), 1);
  const hb = $('hornBtn');
  if (hb) {
    const on = (e) => { e.preventDefault(); hb.classList.add('on'); hornStart(); };
    const off = (e) => { e.preventDefault(); hb.classList.remove('on'); hornStop(); };
    hb.addEventListener('pointerdown', on); hb.addEventListener('pointerup', off);
    hb.addEventListener('pointercancel', off); hb.addEventListener('pointerleave', off);
  }
  addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'w') S.thr = 1;
    if (e.key === 'ArrowDown' || e.key === 's') S.brk = 1;
    if (e.key === 'ArrowRight') S.track = (S.track + 1) % TRACKS.length;
    if (e.key === ' ' && !e.repeat) { S.horn = performance.now(); hornStart(); }
    if (e.key === 'p') act('gear', 'P'); if (e.key === 'd') act('gear', 'D');
  });
  addEventListener('keyup', e => {
    if (e.key === ' ') hornStop();
    if (e.key === 'ArrowUp' || e.key === 'w') S.thr = 0;
    if (e.key === 'ArrowDown' || e.key === 's') S.brk = 0;
  });

  function paint() {
    $('tl').textContent = S.tL.toFixed(1); $('tr').textContent = S.tR.toFixed(1);
    $('fanv').textContent = S.fan; $('modev').textContent = S.mode;
    const tv = $('transv'); if (tv) tv.textContent = S.trans === 'manual' ? 'عادي' : 'أوتوماتيك';
    const on = (sel, cond) => { const el = d.querySelector(sel); if (el) el.classList.toggle('on', !!cond); };
    on('[data-act="ac"]', S.ac); on('[data-act="auto"]', S.auto); on('[data-act="recirc"]', S.recirc);
    on('[data-act="defF"]', S.defF); on('[data-act="defR"]', S.defR); on('[data-act="sync"]', S.sync);
    on('[data-act="dual"]', S.dual); on('[data-act="ecoHeat"]', S.ecoHeat); on('[data-act="rearAC"]', S.rearAC);
    on('[data-act="ect2"]', S.ect2); on('[data-act="lock"]', S.lock); on('[data-act="hazard"]', S.hazard);
    on('[data-act="lights"]', S.lights);
    d.querySelectorAll('[data-act="gear"]').forEach(g => g.classList.toggle('on', g.dataset.v === S.gear));
    d.querySelectorAll('[data-act="mgear"]').forEach(g => g.classList.toggle('on', g.dataset.v === S.mgear));
    const scr = $('screen');
    const range = Math.max(0, Math.round(S.fuel / 100 * S.tank / Math.max(4, S.cons) * 100));
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0');
    if (S.page === 'HOME') scr.innerHTML = `<div class="big">الاستهلاك <span class="val">${S.cons.toFixed(1)}</span> L/100km</div>
      <div class="big">مدى السفر <span class="val">${range}</span> km</div>
      <div class="lbl" style="margin-top:6px">السرعة ${Math.round(S.speed)} كم/س · الغيار ${S.gear}${S.gear === 'D' ? S.ag : ''}</div>`;
    else if (S.page === 'AUDIO') scr.innerHTML = `<div class="big">المصدر: ${SOURCES[S.src]} ${S.src === 1 ? (S.bt ? '(متصل)' : '(غير متصل)') : ''}</div>
      <div class="val" style="margin:6px 0">${TRACKS[S.track]}</div>
      <div class="lbl">الصوت ${S.vol} · 0:00 · <span class="val">${S.eco ? 'ECO' : S.mode}</span> · ${SRCICON[S.src]}</div>`;
    else if (S.page === 'MENU') scr.innerHTML = `<div class="grid2"><div class="btn">راديو</div><div class="btn">بلوتوث</div><div class="btn">خريطة</div><div class="btn">إعدادات</div></div>`;
    else if (S.page === 'INFO') scr.innerHTML = `<div class="big">تريب A <span class="val">${S.trip.toFixed(1)}</span> km</div><div class="big">العداد <span class="val">${Math.round(S.odo)}</span> km</div>`;
    else if (S.page === 'PHONE') scr.innerHTML = `<div class="big">التليفون</div><div class="lbl">${S.bt ? 'متصل' : 'غير متصل — افتح البلوتوث'}</div>`;
    else scr.innerHTML = `<div class="big">SETUP</div><div class="lbl">اللغة: عربي · الصوت: ${S.vol}</div>`;
    scr.innerHTML += `<div class="lbl" style="margin-top:6px">${hh}:${mm}${S.hazard ? ' · هزارد' : ''}${S.lights ? ' · أنوار' : ''}</div>`;
    $('hud').innerHTML = `<span class="chip">السرعة <b>${Math.round(S.speed)}</b> كم/س</span>
      <span class="chip">RPM <b>${Math.round(S.rpm)}</b></span>
      <span class="chip">الغيار <b>${S.trans === 'manual' ? S.mgear : S.gear + (S.gear === 'D' ? S.ag : '')}</b></span>
      <span class="chip">بنزين <b>${Math.round(S.fuel)}</b>%</span>
      <span class="chip">حرارة <b>${Math.round(S.engT)}</b>°</span>
      <span class="chip">استهلاك لحظي <b>${S.inst.toFixed(1)}</b></span>
      <span class="chip">${S.eco ? 'ECO' : S.mode}</span>`;
    $('gspd').textContent = Math.round(S.speed); $('grpm').textContent = Math.round(S.rpm);
    $('gfuel').textContent = Math.round(S.fuel); $('gtmp').textContent = Math.round(S.engT);
    $('godo').textContent = Math.round(S.odo); $('gtrip').textContent = S.trip.toFixed(0);
    $('gclock').textContent = hh + ':' + mm;
    $('sEng').textContent = S.engine ? 'شغال' : 'مطفي';
    $('sCab').textContent = S.cabin.toFixed(1); $('sCons').textContent = S.cons.toFixed(1);
    $('sRange').textContent = range; $('sFog').textContent = Math.round(S.fog);
    $('sGear').textContent = S.gear === 'D' ? S.ag : S.gear;
  }

  const RATIOS = [3.5, 2.1, 1.4, 1.0, 0.8];
  let last = performance.now();
  // the sim runs in fixed sub-steps so a slow phone does not turn it into slow motion
  const SIM_STEP = 1 / 60, MAX_CATCHUP = 0.6;
  function stepSim(dt) {
    const power = S.mode === 'POWER' ? 1.25 : S.mode === 'ECO' ? 0.72 : 1;
    const load = S.thr;
    if (S.engine) {
      const maxAcc = 3.4 * power * (S.ect2 && S.speed < 5 ? 0.55 : 1);
      const manual = S.trans === 'manual';
      const inGear = manual ? ['1', '2', '3', '4', '5'].includes(S.mgear) : S.gear === 'D';
      const drive = manual ? (inGear ? 1 : S.mgear === 'R' ? -0.7 : 0) : (S.gear === 'D' ? 1 : S.gear === 'R' ? -0.7 : 0);
      const clutched = manual && S.clutch > 0.5;
      const accIn = drive * (clutched ? 0 : 1);
      S.speed += ((load * maxAcc * accIn - S.brk * 7.5) * 3.6 - S.speed * 0.09) * dt;
      if (S.speed < 0) S.speed = 0;
      if (S.gear === 'D') {
        const target = S.speed < 18 ? 1 : S.speed < 34 ? 2 : S.speed < 52 ? 3 : S.speed < 72 ? 4 : 5;
        if (target !== S.ag) S.ag = target;
      }
      const gr = manual ? (inGear ? RATIOS[parseInt(S.mgear, 10) - 1] : 0)
                        : (S.gear === 'N' || S.gear === 'P' ? 0 : RATIOS[S.ag - 1]);
      S.rpm = clutched ? 800 + load * 2400 : 780 + (gr ? (S.speed / gr) * 34 : 0) + load * 900;
      if (S.rpm > 6200) S.rpm = 6200;
      const burn = (0.00006 + load * 0.00055 + S.rpm * 0.0000009) * (S.eco ? 0.78 : 1) * (S.ac ? (S.ecoHeat ? 1.02 : 1.08) : 1) * (S.rearAC ? 1.03 : 1);
      S.fuel = Math.max(0, S.fuel - burn * dt * 60);
      if (S.fuel <= 0) { S.engine = false; S.speed = Math.max(0, S.speed - 3 * dt); }
      S.engT += (94 - S.engT) * dt * 0.02 + load * dt * 0.4;
      if (S.fan === 0) S.engT += dt * 0.25;
    } else {
      S.rpm = 0; S.speed = Math.max(0, S.speed - 2.2 * dt);
      S.engT -= dt * 0.15;
    }
    const tgt = S.ac && S.engine ? (S.sync ? S.tL : (S.tL + S.tR) / 2) : S.outside;
    const rate = (S.fan / 7) * (S.ac ? 0.09 : 0.045) * (S.recirc ? 1.15 : 1) * (S.auto ? 1.2 : 1) * (S.ecoHeat ? 0.72 : 1) * (S.rearAC ? 1.18 : 1);
    S.cabin += (tgt - S.cabin) * rate * dt * 3;
    S.fog += ((S.recirc && !S.ac ? 0.25 : -0.12) + (S.defF ? -1.4 : 0)) * dt;
    S.fog = Math.max(0, Math.min(100, S.fog));
    S.odo += S.speed * dt / 3600; S.trip += S.speed * dt / 3600;
    const tgtC = S.thr > 0 ? (6 + S.thr * 14) * (S.eco ? 0.8 : 1) : (S.speed > 1 ? 7 : 0);
    S.cons += (tgtC - S.cons) * dt * 0.6; S.inst = tgtC;
  }
  // deterministic check of the drivetrain math: advance the sim by N seconds at 60 Hz
  window.__SIMSTEP = (dt) => stepSim(dt);
  window.__SIMTEST = (secs, thr) => {
    const wasThr = S.thr, wasEng = S.engine, wasGear = S.gear, wasLock = S.lock, wasOdo = S.odo;
    S.engine = true; S.lock = false; if (S.gear === 'P') S.gear = 'D'; S.thr = thr === undefined ? 1 : thr;
    const out = {};
    const marks = [1, 3, 6, 10, 15];
    let t = 0;
    for (let i = 0; i < secs * 60; i++) {
      stepSim(1 / 60); t += 1 / 60;
      for (const m of marks) if (Math.abs(t - m) < 1e-6) out['t' + m] = { speed: +S.speed.toFixed(1), km: +((S.odo - wasOdo) * 1000).toFixed(1), gear: S.gear + S.ag, rpm: Math.round(S.rpm) };
    }
    S.thr = wasThr; S.engine = wasEng; S.gear = wasGear; S.lock = wasLock; S.odo = wasOdo;
    return out;
  };
  function tick(now) {
    let elapsed = (now - last) / 1000; last = now;
    if (!isFinite(elapsed) || elapsed < 0) elapsed = 0;
    if (elapsed > MAX_CATCHUP) elapsed = MAX_CATCHUP;
    let acc = elapsed;
    while (acc > 1e-6) { const dt = Math.min(SIM_STEP, acc); stepSim(dt); acc -= dt; }
    paint();
    requestAnimationFrame(tick);
  }
  paint();
  if (location.search.indexOf('dashfull=1') >= 0) $('panel').classList.add('show','full');
  const tp = (location.search.match(/[?&]trans=(auto|manual)/) || [])[1];
  if (tp) applyTrans(tp); else if (S.trans) applyTrans(S.trans); else startScreen.classList.add('show');
  requestAnimationFrame(tick);
})();
