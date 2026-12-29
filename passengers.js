/* Passenger cycle: people waiting on the kerb, boarding, fares, drop-offs, and
   pushing the bus when it runs out of fuel. Simple and readable on purpose. */
(function () {
  function boot() {
    const C = window.CAR, V = window.__VAN, T = window.__THREE;
    if (!C || !V || !T) { setTimeout(boot, 200); return; }
    const scene = V.parent;
    const KERB = 6.3;                       // sidewalk offset on the z axis
    const CAP = 12;                         // seats in the microbus
    C.riders = C.riders || 0;
    C.cash = C.cash || 0;
    C.pushed = false;

    const skin = [0xd8a97e, 0xbb8455, 0x8d5a3b, 0xe0b892];
    const shirt = [0x2f4f6f, 0x7a2b2b, 0x3b6b4a, 0x6b5a2f, 0x2b2b33, 0x8a8f96];
    function person() {
      const g = new T.Group();
      const sk = skin[Math.floor(Math.random() * skin.length)];
      const cl = shirt[Math.floor(Math.random() * shirt.length)];
      const legs = new T.Mesh(new T.CylinderGeometry(0.14, 0.12, 0.78, 10), new T.MeshStandardMaterial({ color: 0x22252b, roughness: 0.9 }));
      legs.position.y = 0.39; g.add(legs);
      const body = new T.Mesh(new T.CapsuleGeometry(0.20, 0.44, 6, 12), new T.MeshStandardMaterial({ color: cl, roughness: 0.85 }));
      body.position.y = 1.05; g.add(body);
      const head = new T.Mesh(new T.SphereGeometry(0.135, 16, 14), new T.MeshStandardMaterial({ color: sk, roughness: 0.7 }));
      head.position.y = 1.47; g.add(head);
      const armR = new T.Mesh(new T.CapsuleGeometry(0.055, 0.42, 4, 8), new T.MeshStandardMaterial({ color: cl, roughness: 0.85 }));
      armR.position.set(0, 1.12, 0.26); g.add(armR);
      const armL = armR.clone(); armL.position.z = -0.26; g.add(armL);
      g.userData.arm = armR;
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
      return g;
    }

    // stops along the road, alternating sides
    const stops = [];
    const xs = [-46, -18, 12, 40, 66];
    xs.forEach((x, i) => {
      const side = i % 2 ? -1 : 1;
      const p = person();
      p.position.set(x, 0, side * KERB);
      p.rotation.y = side > 0 ? Math.PI : 0;
      scene.add(p);
      stops.push({ x, z: side * KERB, side, fig: p, busy: false, t: Math.random() * 6 });
    });

    // small fare HUD
    const hud = document.createElement('div');
    hud.style.cssText = 'position:fixed;right:10px;top:44px;z-index:55;display:flex;gap:6px;font:600 12px system-ui,sans-serif';
    const chip = (id, label) => {
      const d = document.createElement('span');
      d.id = id;
      d.style.cssText = 'padding:5px 9px;border-radius:9px;background:rgba(10,16,22,.78);color:#cfe6ff;border:1px solid #223140';
      d.textContent = label;
      hud.appendChild(d);
      return d;
    };
    const chipR = chip('chipRiders', 'ركاب 0');
    const chipC = chip('chipCash', 'أجرة 0 ج');
    document.body.appendChild(hud);

    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:120px;z-index:56;padding:9px 16px;border-radius:12px;background:rgba(10,20,26,.85);color:#c9ffe4;font:600 14px system-ui,sans-serif;opacity:0;transition:opacity .25s';
    document.body.appendChild(toast);
    let toastT = 0;
    function say(msg) { toast.textContent = msg; toast.style.opacity = '1'; toastT = performance.now() + 2200; }

    // where each rider gets off
    const onboard = [];

    function update(dt, now) {
      const busX = V.position.x;
      const spd = Math.abs(C.speed || 0);
      // boarding
      for (const s of stops) {
        const fig = s.fig;
        if (!fig.visible) {
          s.t -= dt;
          if (s.t <= 0 && !s.busy) { fig.visible = true; fig.scale.setScalar(1); }
          continue;
        }
        // wave while waiting
        fig.userData.arm.rotation.z = Math.sin(now / 220) * 0.5 - 0.9;
        const d = Math.abs(busX - s.x);
        if (d < 3.2 && spd < 4 && C.riders < CAP) {
          C.riders++; fig.visible = false; s.t = 6 + Math.random() * 8;
          const dest = s.x + 18 + Math.random() * 34;
          onboard.push(dest);
          C.cash += 0;
          say('راكب طلع — الأجرة ' + (5) + ' ج');
        }
      }
      // drop-offs
      for (let i = onboard.length - 1; i >= 0; i--) {
        if (busX > onboard[i] && spd < 4) {
          onboard.splice(i, 1);
          C.riders = Math.max(0, C.riders - 1);
          C.cash += 5;
          say('راكب نزل ودفع ٥ ج');
        }
      }
      // out of fuel: riders get out and push
      const outOfFuel = (C.fuel || 0) <= 0.6 && spd < 1.5;
      if (outOfFuel && C.riders > 0) {
        if (!C.pushed) { C.pushed = true; say('البنزين خلص — الركاب نزلوا يزقوا'); }
        V.position.x += 0.9 * dt;
        for (const s of stops) if (s.fig.visible) s.fig.rotation.x = 0;
      } else if (!outOfFuel) { C.pushed = false; }

      chipR.textContent = 'ركاب ' + C.riders;
      chipC.textContent = 'أجرة ' + C.cash + ' ج';
      if (toastT && now > toastT) { toast.style.opacity = '0'; toastT = 0; }
    }

    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      try { update(dt, now); } catch (e) {}
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    window.__PASSENGERS = { stops, onboard, state: () => ({ riders: C.riders, cash: C.cash }) };
  }
  boot();
})();
