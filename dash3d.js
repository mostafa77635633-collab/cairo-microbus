/* 3D dashboard: canvas-textured panel sunk into the dash, tapped in place.
   Look follows the user's night reference photo (Toyota HiAce 2012):
   matte dark dash, chrome trim lines, glossy centre screen with side button
   columns and knobs, thin vent slats with the hazard triangle, chrome climate
   strip with blue digits, white/blue backlit cluster in the cowl. */
(function () {
  function boot() {
    const THREE = window.__THREE;
    if (!THREE || !window.CAR || !window.__VAN) { setTimeout(boot, 150); return; }
    const C = window.CAR;
    const W = 1600, H = 820;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.62, metalness: 0.12,
      emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.30
    });
    const PW = 1.02, PH = 0.50;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), mat);
    mesh.position.set(1.20, 1.085, -0.02);
    mesh.rotation.y = -Math.PI / 2;
    mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.15));
    window.__VAN.add(mesh);

    // recessed bay around the panel, plus a brow that shades its top edge
    const cowlMat = new THREE.MeshStandardMaterial({ color: 0x15191d, roughness: 0.95, metalness: 0.04 });
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.06), cowlMat);
    cowl.position.set(1.235, 1.085, -0.02);
    cowl.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.15);
    window.__VAN.add(cowl);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 1.08), cowlMat);
    brow.position.set(1.145, 1.345, -0.02);
    brow.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.15);
    window.__VAN.add(brow);

    // ---------- layout ----------
    const CL = { cx: 205, spY: 225, spR: 140, rpY: 560, rpR: 104 };
    const SCR = { x: 470, y: 46, w: 660, h: 400 };          // bezel
    const LCOL = { x: 486, w: 84 }, RCOL = { x: 1082, w: 84 };
    const VENT = { x: 24, y: 486, w: 1552, h: 74 };
    const CLI = { x: 24, y: 588, w: 1552, h: 140 };
    const BOT = { y: 742, h: 62 };

    const R = [], BTN = [];
    const reg = (x, y, w, h, act, v) => R.push({ x, y, w, h, act, v });
    const btn = (x, y, w, h, label, act, v, opt) => { BTN.push({ x, y, w, h, label, act, v, opt: opt || {} }); reg(x, y, w, h, act, v); };

    function rr(x, y, w, h, r) {
      g.beginPath(); g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    }
    function chrome(x1, y1, x2, y2, a) {
      const lg = g.createLinearGradient(x1, y1, x2, y2);
      lg.addColorStop(0, 'rgba(150,166,180,' + (a || 0.5) + ')');
      lg.addColorStop(.5, 'rgba(228,238,246,' + Math.min(1, (a || 0.5) + 0.35) + ')');
      lg.addColorStop(1, 'rgba(120,136,150,' + (a || 0.5) + ')');
      g.strokeStyle = lg; g.lineWidth = 2.5; g.stroke();
    }

    // ---------- cluster dial (white/blue backlit) ----------
    function dial(cx, cy, r, val, max, label, unit, redFrom) {
      g.save(); g.translate(cx, cy);
      const bg = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      bg.addColorStop(0, '#0d141c'); bg.addColorStop(1, '#05080c');
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = bg; g.fill();
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
      g.strokeStyle = '#4a5661'; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.arc(0, 0, r - 7, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(120,190,255,0.22)'; g.lineWidth = 2; g.stroke();
      const a0 = Math.PI * 0.78, span = Math.PI * 1.44;
      for (let i = 0; i <= 20; i++) {
        const a = a0 + span * (i / 20), big = i % 2 === 0;
        const rf = redFrom !== undefined && i / 20 > redFrom;
        g.strokeStyle = rf ? '#ff6a5a' : (big ? '#e8f3ff' : '#8fa3b5');
        g.lineWidth = big ? 5 : 2.5;
        const r1 = r - 12, r2 = r - (big ? 34 : 24);
        g.beginPath(); g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); g.stroke();
      }
      const av = a0 + span * Math.min(1, Math.max(0, val / max));
      g.strokeStyle = '#ff4d3d'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(Math.cos(av) * (r - 44), Math.sin(av) * (r - 44));
      g.lineTo(Math.cos(av) * (r - 20), Math.sin(av) * (r - 20)); g.stroke(); g.lineCap = 'butt';
      g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fillStyle = '#1b2530'; g.fill();
      g.strokeStyle = '#5c6c7a'; g.lineWidth = 2; g.stroke();
      g.textAlign = 'center'; g.direction = 'ltr';
      g.fillStyle = '#eaf6ff'; g.font = 'bold 44px sans-serif';
      g.fillText(Math.round(val), 0, r * 0.52);
      g.fillStyle = '#7fd0ff'; g.font = '20px sans-serif';
      g.fillText(unit || '', 0, r * 0.52 + 26);
      g.fillStyle = '#9fb4c6'; g.font = '19px sans-serif';
      g.fillText(label, 0, -r * 0.5);
      g.restore();
    }
    // small vertical gauge for fuel / temp
    function bar(x, y, w, h, v, max, label, hot) {
      g.fillStyle = '#0a1017'; rr(x, y, w, h, 8); g.fill();
      g.strokeStyle = '#39434d'; g.lineWidth = 2; g.stroke();
      const fh = (h - 8) * Math.min(1, Math.max(0, v / max));
      const lg = g.createLinearGradient(0, y + h - 4, 0, y + 4);
      lg.addColorStop(0, hot ? '#3aa0ff' : '#35d68f'); lg.addColorStop(1, hot ? '#ff5a4d' : '#8ef0bf');
      g.fillStyle = lg; rr(x + 4, y + h - 4 - fh, w - 8, fh, 5); g.fill();
      g.fillStyle = '#9fb4c6'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.direction = 'ltr';
      g.fillText(label, x + w / 2, y + h + 22);
    }

    // ---------- screen side buttons ----------
    function pill(x, y, w, h, label, act, v) {
      btn(x, y, w, h, label, act, v, { pill: true });
    }

    function draw() {
      // ---- dash face: matte dark, subtle vertical light falloff ----
      const face = g.createLinearGradient(0, 0, 0, H);
      face.addColorStop(0, '#1b1f24'); face.addColorStop(.35, '#12161a');
      face.addColorStop(1, '#0a0d10');
      g.fillStyle = face; g.fillRect(0, 0, W, H);
      // soft top sheen
      const sheen = g.createLinearGradient(0, 0, 0, 150);
      sheen.addColorStop(0, 'rgba(190,205,220,0.10)'); sheen.addColorStop(1, 'rgba(190,205,220,0)');
      g.fillStyle = sheen; g.fillRect(0, 0, W, 150);
      // grain
      g.globalAlpha = 0.05;
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = i % 3 ? '#ffffff' : '#000000';
        g.fillRect(Math.random() * W, Math.random() * H, 2, 1);
      }
      g.globalAlpha = 1;
      // chrome outline of the whole fascia
      g.beginPath(); rr(10, 10, W - 20, H - 20, 26);
      chrome(10, 10, W - 20, H - 20, 0.30);

      // ---- cluster bay ----
      g.fillStyle = '#080c11'; rr(24, 44, 424, 700, 22); g.fill();
      g.beginPath(); rr(24, 44, 424, 700, 22); chrome(24, 44, 448, 744, 0.22);
      dial(CL.cx, CL.spY, CL.spR, C.speed, 160, 'كم/س', '', undefined);
      dial(CL.cx, CL.rpY, CL.rpR, C.rpm, 7000, 'RPM x1000', '', 0.78);
      bar(352, 96, 26, 250, C.fuel, 100, 'بنزين', false);
      bar(396, 96, 26, 250, C.engT, 130, 'حرارة', true);
      // odo + gear inside the bay
      g.fillStyle = '#05090d'; rr(70, 660, 330, 70, 10); g.fill();
      g.strokeStyle = '#2a3540'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#bfe9ff'; g.font = 'bold 30px monospace'; g.textAlign = 'left'; g.direction = 'ltr';
      g.fillText(Math.round(C.odo) + ' km', 86, 706);
      g.fillStyle = '#c8ffdf'; g.font = 'bold 36px monospace'; g.textAlign = 'right';
      g.fillText(C.trans === 'manual' ? C.mgear : C.gear + (C.gear === 'D' ? C.ag : ''), 384, 706);

      // ---- centre screen bezel ----
      g.fillStyle = '#0b0e12'; rr(SCR.x - 16, SCR.y - 16, SCR.w + 32, SCR.h + 32, 16); g.fill();
      g.beginPath(); rr(SCR.x - 16, SCR.y - 16, SCR.w + 32, SCR.h + 32, 16); chrome(SCR.x, SCR.y, SCR.x + SCR.w, SCR.y + SCR.h, 0.28);
      // side button columns (pill buttons, like the real unit)
      const lcols = [['HOME', 'home'], ['MENU', 'menu'], ['AUDIO', 'audio'], ['INFO', 'info'], ['POWER', 'power']];
      const rcols = [['CH', 'ch+'], ['TRACK', 'track-'], ['PHONE', 'phone'], ['SETUP', 'setup'], ['TUNE', 'tune']];
      lcols.forEach((it, i) => pill(LCOL.x, SCR.y + 14 + i * 66, LCOL.w, 48, it[0], it[1], null));
      rcols.forEach((it, i) => pill(RCOL.x, SCR.y + 14 + i * 66, RCOL.w, 48, it[0], it[1], null));
      // knobs
      const knob = (cx, cy, r, act) => {
        const kg = g.createRadialGradient(cx - r * .3, cy - r * .3, 2, cx, cy, r);
        kg.addColorStop(0, '#39434d'); kg.addColorStop(1, '#0b0f13');
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = kg; g.fill();
        g.beginPath(); g.arc(cx, cy, r - 1, 0, Math.PI * 2);
        chrome(cx - r, cy - r, cx + r, cy + r, 0.55);
        g.beginPath(); g.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
        g.strokeStyle = '#7fd0ff'; g.lineWidth = 2; g.stroke();
        reg(cx - r, cy - r, r * 2, r * 2, act, null);
      };
      knob(LCOL.x + LCOL.w / 2, SCR.y + SCR.h - 24, 30, 'power');
      knob(RCOL.x + RCOL.w / 2, SCR.y + SCR.h - 24, 30, 'tune');

      // ---- screen glass ----
      const sx = SCR.x + LCOL.w + 12, sy = SCR.y + 8;
      const sw = RCOL.x - sx - 12, sh = SCR.h - 16;
      const sg = g.createLinearGradient(sx, sy, sx + sw * 0.4, sy + sh);
      sg.addColorStop(0, '#0a1a2c'); sg.addColorStop(.45, '#0a1424'); sg.addColorStop(1, '#060b14');
      g.fillStyle = sg; rr(sx, sy, sw, sh, 8); g.fill();
      // UI
      const now = new Date();
      g.textAlign = 'right'; g.direction = 'rtl'; g.fillStyle = '#eaf4ff';
      g.font = 'bold 40px monospace';
      g.fillText(String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), sx + sw - 18, sy + 52);
      const range = Math.max(0, Math.round(C.fuel / 100 * C.tank / Math.max(4, C.cons) * 100));
      if (C.page === 'AUDIO') {
        g.textAlign = 'center'; g.fillStyle = '#cfe6ff'; g.font = 'bold 30px sans-serif';
        g.fillText('صوت Bluetooth', sx + sw / 2, sy + 70);
        g.strokeStyle = 'rgba(120,190,255,0.35)'; g.lineWidth = 2;
        rr(sx + sw / 2 - 70, sy + 96, 140, 140, 10); g.stroke();
        g.fillStyle = '#7fd0ff'; g.font = 'bold 92px sans-serif'; g.fillText('ᛒ', sx + sw / 2, sy + 208);
        g.fillStyle = '#9fd0ff'; g.font = '24px sans-serif';
        g.fillText((window.TRACKS || [''])[C.track] || '', sx + sw / 2, sy + 300);
        g.fillText('غير متصل', sx + sw / 2, sy + 336);
      } else if (C.page === 'INFO' || C.page === 'MENU' || C.page === 'SETUP') {
        g.textAlign = 'right'; g.fillStyle = '#eaf4ff'; g.font = 'bold 34px sans-serif';
        g.fillText(C.page === 'INFO' ? 'معلومات الرحلة' : C.page === 'MENU' ? 'القائمة' : 'الإعدادات', sx + sw - 20, sy + 96);
        g.font = '24px sans-serif'; g.fillStyle = '#9fc4e0';
        g.fillText('الاستهلاك ' + C.cons.toFixed(1) + ' L/100km', sx + sw - 20, sy + 160);
        g.fillText('مدى السفر ' + range + ' كم', sx + sw - 20, sy + 200);
        g.fillText('السرعة ' + Math.round(C.speed) + ' كم/س', sx + sw - 20, sy + 240);
      } else {
        // HOME: two info rows + tile grid, like the reference
        g.fillStyle = 'rgba(255,255,255,0.06)'; rr(sx + 16, sy + 74, sw - 32, 56, 6); g.fill();
        g.fillStyle = '#eaf4ff'; g.font = 'bold 28px sans-serif';
        g.fillText('الاستهلاك  ' + C.cons.toFixed(1) + ' L/100km', sx + sw - 26, sy + 112);
        g.fillStyle = 'rgba(255,255,255,0.06)'; rr(sx + 16, sy + 138, sw - 32, 56, 6); g.fill();
        g.fillStyle = '#eaf4ff'; g.font = 'bold 28px sans-serif';
        g.fillText('مدى السفر  ' + range + ' كم', sx + sw - 26, sy + 176);
        for (let r0 = 0; r0 < 2; r0++) for (let c0 = 0; c0 < 3; c0++) {
          g.fillStyle = 'rgba(140,180,220,0.10)';
          rr(sx + 16 + c0 * ((sw - 32 - 20) / 3 + 10), sy + 210 + r0 * 78, (sw - 32 - 20) / 3, 66, 6); g.fill();
        }
        g.fillStyle = '#8fb6cc'; g.font = '20px sans-serif'; g.textAlign = 'left'; g.direction = 'ltr';
        g.fillText('Bluetooth · 0:00', sx + 18, sy + sh - 16);
      }
      // glass reflection band
      const rg = g.createLinearGradient(sx, sy, sx + sw * 0.7, sy + sh);
      rg.addColorStop(0, 'rgba(255,255,255,0.13)'); rg.addColorStop(.35, 'rgba(255,255,255,0.03)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; rr(sx, sy, sw, sh, 8); g.fill();
      reg(sx, sy, sw, sh, 'screen', null);

      // ---- vent slats + hazard ----
      g.fillStyle = '#0a0e12'; rr(VENT.x, VENT.y, VENT.w, VENT.h, 12); g.fill();
      g.beginPath(); rr(VENT.x, VENT.y, VENT.w, VENT.h, 12); chrome(VENT.x, VENT.y, VENT.x + VENT.w, VENT.y, 0.18);
      for (let i = 0; i < 4; i++) {
        const yy = VENT.y + 12 + i * 14;
        g.fillStyle = 'rgba(160,178,194,0.22)'; rr(VENT.x + 18, yy, VENT.w - 36, 5, 3); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.55)'; rr(VENT.x + 18, yy + 6, VENT.w - 36, 4, 2); g.fill();
      }
      // hazard triangle, centred in the vent row
      btn(760, VENT.y + 12, 80, 52, '', 'hazard', null, { icon: 'hazard' });

      // ---- climate strip ----
      g.fillStyle = '#0c1014'; rr(CLI.x, CLI.y, CLI.w, CLI.h, 14); g.fill();
      g.beginPath(); rr(CLI.x, CLI.y, CLI.w, CLI.h, 14); chrome(CLI.x, CLI.y + 6, CLI.x + CLI.w, CLI.y + 6, 0.35);
      // temperature readouts
      g.fillStyle = '#eaf6ff'; g.font = 'bold 52px monospace'; g.textAlign = 'left'; g.direction = 'ltr';
      g.fillText(C.tL.toFixed(1), CLI.x + 22, CLI.y + 66);
      g.textAlign = 'right';
      g.fillText(C.tR.toFixed(1), CLI.x + CLI.w - 22, CLI.y + 66);
      g.font = 'bold 22px sans-serif'; g.fillStyle = '#7fd0ff';
      g.textAlign = 'left'; g.fillText('LO', CLI.x + 24, CLI.y + 104);
      g.textAlign = 'right'; g.fillText('HI', CLI.x + CLI.w - 24, CLI.y + 104);
      // climate buttons with blue accents
      const clim = [
        ['A/C', 'ac'], ['AUTO', 'auto'], ['A/C OFF', 'aco'], ['❄', 'defF'], ['❄❄', 'defR'],
        ['⟲', 'recirc'], ['MODE', 'vent'], ['SYNC', 'sync'], ['ECO', 'ecoHeat'], ['REAR', 'rearAC'],
        ['°-', 'tL-'], ['°+', 'tL+'], ['❄-', 'fan-'], ['❄+', 'fan+']
      ];
      const cw = 78, cgap = 12, cy0 = CLI.y + 34;
      const startX = CLI.x + 190;
      clim.forEach((it, i) => {
        const x = startX + i * (cw + cgap);
        if (x + cw > CLI.x + CLI.w - 190) return;
        btn(x, cy0, cw, 66, it[0], it[1], null, { accent: true });
      });

      // ---- bottom row: gears, start, drive mode ----
      const gears = C.trans === 'manual' ? ['R', 'N', '1', '2', '3', '4', '5'] : ['P', 'R', 'N', 'D'];
      let bx = 470;
      gears.forEach((gg) => {
        btn(bx, BOT.y, 72, BOT.h, gg, C.trans === 'manual' ? 'mgear' : 'gear', gg, {});
        bx += 80;
      });
      btn(bx + 18, BOT.y, 150, BOT.h, 'START', 'start', null, {});
      btn(bx + 180, BOT.y, 130, BOT.h, C.mode, 'mode', null, {});

      // ---- paint buttons ----
      BTN.forEach(b => {
        const on = (b.act === 'ac' && C.ac) || (b.act === 'auto' && C.auto) || (b.act === 'recirc' && C.recirc) ||
          (b.act === 'defF' && C.defF) || (b.act === 'defR' && C.defR) || (b.act === 'sync' && C.sync) ||
          (b.act === 'ecoHeat' && C.ecoHeat) || (b.act === 'rearAC' && C.rearAC) || (b.act === 'hazard' && C.hazard) ||
          ((b.act === 'gear' && C.gear === b.v) || (b.act === 'mgear' && C.mgear === b.v));
        if (b.opt.icon === 'hazard') {
          g.beginPath(); g.moveTo(b.x + b.w / 2, b.y + 4); g.lineTo(b.x + b.w - 6, b.y + b.h - 4);
          g.lineTo(b.x + 6, b.y + b.h - 4); g.closePath();
          g.fillStyle = C.hazard ? '#ff4d3d' : '#3a1512'; g.fill();
          g.strokeStyle = C.hazard ? '#ffb0a6' : '#8a3a33'; g.lineWidth = 2.5; g.stroke();
          g.fillStyle = C.hazard ? '#fff' : '#c98f88'; g.font = 'bold 26px sans-serif';
          g.textAlign = 'center'; g.fillText('!', b.x + b.w / 2, b.y + b.h - 12);
          return;
        }
        const dark = b.opt.pill ? '#12171d' : '#10151b';
        g.fillStyle = on ? '#0d2f4a' : dark;
        rr(b.x, b.y, b.w, b.h, b.opt.pill ? 8 : 10); g.fill();
        g.strokeStyle = on ? '#3fb4ff' : 'rgba(150,168,184,0.30)'; g.lineWidth = 2; g.stroke();
        if (on) { g.fillStyle = 'rgba(63,180,255,0.16)'; rr(b.x, b.y, b.w, b.h, b.opt.pill ? 8 : 10); g.fill(); }
        if (!b.label) return;
        g.fillStyle = on ? '#cdeaff' : '#dbe8f2';
        g.textAlign = 'center'; g.direction = 'ltr';
        const fs = String(b.label).length > 5 ? 20 : 24;
        g.font = 'bold ' + fs + 'px sans-serif';
        g.fillText(String(b.label), b.x + b.w / 2, b.y + b.h / 2 + 9);
      });
      tex.needsUpdate = true;
    }

    // ---------- tapping ----------
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    window.__DASH_MESH = mesh;
    mesh.userData.tap = (uv) => {
      const px = uv.x * W, py = (1 - uv.y) * H;
      const hit = R.find(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
      if (hit && window.DASH_ACT) window.DASH_ACT(hit.act, hit.v);
    };
    window.__pickDash = function (clientX, clientY, cam) {
      ptr.x = (clientX / window.innerWidth) * 2 - 1;
      ptr.y = -(clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(ptr, cam || window.__CAM);
      const hits = ray.intersectObject(mesh, false);
      if (hits.length && hits[0].uv) { mesh.userData.tap(hits[0].uv); return true; }
      return false;
    };
    window.__DASH = { regions: R, mesh: mesh, W: W, H: H };
    draw();
    setInterval(draw, 250);
  }
  boot();
})();
