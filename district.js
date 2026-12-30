/* Cairo district generator: a curved closed loop of wide avenues, roundabouts,
   a ring road, buildings with Arabic shop signs, and slow traffic.
   Everything is procedural; the only fixed things are the street names. */
(function () {
  function boot() {
    const T = window.__THREE, V = window.__VAN, C = window.CAR, scene = V && V.parent;
    if (!T || !V || !scene || !C) { setTimeout(boot, 250); return; }
    const qs = new URLSearchParams(location.search);
    if (qs.get('district') !== '1') return;   // the district is opt-in; the street scene is the default

    // ---------- deterministic random ----------
    let seed = parseInt(qs.get('seed') || '20261230', 10) % 2147483647;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const rr = (a, b) => a + rnd() * (b - a);

    // ---------- PBR textures (Poly Haven, CC0) ----------
    const LOWQ = (qs.get('quality') || '') === 'low' || /low/.test(location.search);
    const TL = new T.TextureLoader();
    function tex(url, srgb, rx, ry) {
      const t = TL.load(url);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(rx || 1, ry || 1);
      t.anisotropy = 4;
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      return t;
    }
    function pbrSet(id, rx, ry) {
      return {
        diff: tex('./tex/' + id + '_diff.jpg', true, rx, ry),
        rough: tex('./tex/' + id + '_rough.jpg', false, rx, ry),
        nor: LOWQ ? null : tex('./tex/' + id + '_nor_gl.jpg', false, rx, ry)
      };
    }
    const wallSets = [
      pbrSet('beige_wall_001', 1.6, 2.2),
      pbrSet('beige_wall_002', 1.6, 2.2),
      pbrSet('concrete_wall_001', 1.4, 2.0)
    ];
    const wallMat = (ws, tint) => new T.MeshStandardMaterial({
      map: ws.diff, roughnessMap: ws.rough, normalMap: ws.nor || null,
      normalScale: new T.Vector2(0.8, 0.8), color: tint, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.75
    });
    const glassMat = new T.MeshStandardMaterial({ color: 0x4a5a68, metalness: 0.8, roughness: 0.14, envMapIntensity: 1.6, side: T.DoubleSide });
    const shutterSet = pbrSet('corrugated_iron', 2, 1);
    const walkSet = pbrSet('concrete_pavement', 1, 1);
    const groundSet = pbrSet('concrete_floor_01', 1, 1);

    // ---------- road path: a closed, meandering loop ----------
    function loopPath(radius, wob, n) {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = radius * (1 + Math.sin(a * 3 + 1.1) * wob + Math.sin(a * 5 + 2.3) * wob * 0.5);
        pts.push(new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.82));
      }
      return pts;
    }
    function smooth(pts, steps) {
      const curve = new T.CatmullRomCurve3(pts, true, 'catmullrom', 0.4);
      return curve.getPoints(pts.length * steps);
    }
    const main = smooth(loopPath(78, 0.20, 9), 12);
    const ring = smooth(loopPath(150, 0.05, 7), 10);

    // ---------- asphalt material ----------
    function asphalt() {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#5b5f64'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        const v = 30 + Math.random() * 45;
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 3) + ',0.6)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 26);
      t.colorSpace = T.SRGBColorSpace; return t;
    }
    const rdCol = tex('./tex/Asphalt012_1K-JPG_Color.jpg', true, 1, 1);
    const rdRgh = tex('./tex/Asphalt012_1K-JPG_Roughness.jpg', false, 1, 1);
    const rdNor = LOWQ ? null : tex('./tex/Asphalt012_1K-JPG_NormalGL.jpg', false, 1, 1);
    const roadMat = new T.MeshStandardMaterial({
      map: rdCol, roughnessMap: rdRgh, normalMap: rdNor || null, normalScale: new T.Vector2(1.1, 1.1),
      color: 0xb4b8bc, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.7, side: T.DoubleSide
    });
    const kerbMat = new T.MeshStandardMaterial({ color: 0xa8a49b, roughness: 0.9, side: T.DoubleSide });
    const walkMat = new T.MeshStandardMaterial({
      map: walkSet.diff, roughnessMap: walkSet.rough, normalMap: walkSet.nor || null,
      normalScale: new T.Vector2(0.5, 0.5), color: 0xcfc9ba, roughness: 1.0, metalness: 0.0,
      envMapIntensity: 0.6, side: T.DoubleSide
    });
    const islandMat = new T.MeshStandardMaterial({ color: 0x4f6b45, roughness: 0.95 });

    // ---------- ribbon builder: a strip of width w following the path ----------
    function ribbon(path, w, y, mat, closed) {
      const pos = [], uv = [], idx = [];
      let acc = 0;
      for (let i = 0; i < path.length; i++) {
        const p = path[i];
        const pn = path[(i + 1) % path.length], pp = path[(i - 1 + path.length) % path.length];
        const tx = pn.x - pp.x, tz = pn.z - pp.z;
        const len = Math.hypot(tx, tz) || 1;
        const nx = -tz / len, nz = tx / len;
        if (i) acc += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z);
        pos.push(p.x + nx * w / 2, y, p.z + nz * w / 2, p.x - nx * w / 2, y, p.z - nz * w / 2);
        uv.push(0, acc / 8, 1, acc / 8);
        if (i < path.length - 1 || closed) {
          const a = i * 2, b = a + 1, c2 = a + 2, d = a + 3;
          idx.push(a, c2, b, b, c2, d);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      // make every triangle wind counter-clockwise seen from above, so the road is
      // lit from the sky instead of showing its (dark) underside
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
        const ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2];
        const ny = uz * vx - ux * vz;
        if (ny < 0) { const tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp; }
      }
      geo.setIndex(idx); geo.computeVertexNormals();
      const nrm = geo.getAttribute('normal');
      for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
      nrm.needsUpdate = true;
      const m = new T.Mesh(geo, mat); m.receiveShadow = true; scene.add(m); return m;
    }

    // ---------- signs ----------
    const names = [
      'بقالة الأسطى حسن', 'كشري التحرير', 'ميكانيكا سيد', 'عصير القصب', 'جزارة الحاج رمضان',
      'مكتبة النور', 'حلاق الأسطى عبده', 'مخبز أبو خالد', 'قطع غيار تويوتا', 'قهوة النصر',
      'فول وطعمية الشعب', 'صيدلية الرحمة', 'بوفيه المدينة', 'موبايلات النخبة', 'ورشة سمكرة',
      'فرن بلدي الحرية', 'بقالة الشرقاوي', 'كشري أبو طارق', 'عطارة ابن سينا', 'حدايد وبويات المنصور',
      'حلواني العبد', 'مشويات الشرق', 'دجاج البركة', 'مخبز الفطير المشلتت', 'قهوة وكشري الفلاح',
      'صيدلية العزبي', 'مكتبة الأزهر', 'توكيل سامسونج', 'قطع غيار هيونداي', 'كهربائي سيارات',
      'بطاطس الشامي', 'عصير فريش الميدان', 'بيتزا الميكروباص', 'ساندوتشات عبد الحميد', 'بقالة التوفيق',
      'مطعم أكل بيتي', 'سمك وقشري بحري', 'حلاق النادي', 'كوافير هدى', 'مخبز آدم',
      'سوبر ماركت المدينة', 'بوتيك الأناقة', 'صيدلية ٢٤ ساعة', 'توكيل فودافون', 'ورشة تكييف',
      'مياه معدنية النيل', 'كريب وفطير', 'بقالة زغلول', 'ورقيات ومستلزمات', 'محل خضار الأسطى فتحي',
      'عطارة الأمير', 'مطعم كبدة الفلاح', 'جزارة النصر', 'أسماك البحر الأحمر'
    ];
    const bgs = ['#1f6f4a', '#b8322a', '#1c4e80', '#c9a227', '#6b2d6b', '#20242a',
      '#0f7b6c', '#a33b0f', '#123c6e', '#7a1f3d', '#2f4858', '#8a5a12',
      '#3d6b1f', '#0b5563', '#5a1f1f', '#243b53'];
    const fonts = ['bold 56px "Noto Kufi Arabic", Tahoma, sans-serif', 'bold 52px Tahoma, sans-serif',
      'bold 50px system-ui, sans-serif', 'bold 54px "Noto Sans Arabic", Tahoma, sans-serif'];
    function signTex(txt, bg, fg) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, 512, 6);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 122, 512, 6);
      g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = fg;
      const f = fonts[Math.floor(Math.random() * fonts.length)];
      g.font = f;
      let m = g.measureText(txt).width;
      if (m > 470) {
        const px = parseInt(f.match(/(\d+)px/)[1], 10);
        g.font = f.replace(/(\d+)px/, Math.floor(px * 470 / m) + 'px');
      }
      g.fillText(txt, 256, 68);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    const facadeCols = ['#c9b79a', '#bda98d', '#d5c9b2', '#b0a48f', '#cbbda4', '#9c7f66', '#8f8577', '#a9a196'];
    function facadeTex(base) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = base; g.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.06).toFixed(3) + ')'; g.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4); }
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) {
        g.fillStyle = '#2b3238'; g.fillRect(10 + i * 38, 18 + j * 46, 24, 28);
        g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1.5; g.strokeRect(10 + i * 38, 18 + j * 46, 24, 28);
      }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }

    // ---------- buildings along the loop ----------
    const blocks = [];
    function buildBlocks(path, roadW, spacing) {
      let acc = 0;
      for (let i = 1; i < path.length - 1; i++) {
        const p = path[i], pn = path[i + 1], pp = path[i - 1];
        acc += Math.hypot(p.x - pp.x, p.z - pp.z);
        if (acc < spacing) continue;
        acc = 0;
        const tx = pn.x - pp.x, tz = pn.z - pp.z, len = Math.hypot(tx, tz) || 1;
        const nx = -tz / len, nz = tx / len;
        const ang = Math.atan2(tx, tz);
        for (const s of [1, -1]) {
          if (rnd() < 0.18) continue;                       // gaps: side streets
          const w = rr(6, 12), h = rr(8, 22), d = rr(7, 10);
          const off = roadW / 2 + 4.6 + d / 2;
          const bx = p.x + nx * off * s, bz = p.z + nz * off * s;
          const ws = wallSets[Math.floor(rnd() * wallSets.length)];
          const tint = new T.Color().setHSL(0.09 + rnd() * 0.04, 0.04 + rnd() * 0.10, 0.86 + rnd() * 0.12);
          const mat = wallMat(ws, tint);
          const b = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
          b.position.set(bx, h / 2, bz); b.rotation.y = ang; b.castShadow = true; b.receiveShadow = true; scene.add(b);
          blocks.push(b);
          // real window panes on the road-facing wall (no painted-on windows)
          {
            const along = new T.Vector3(Math.cos(ang), 0, -Math.sin(ang));
            const faceOff = d / 2 + 0.035;
            const cols = Math.max(2, Math.round(w / 2.7));
            const colW = w / cols;
            for (let fy = 3.1; fy < h - 1.5; fy += 3.15) {
              for (let ci = 0; ci < cols; ci++) {
                if (rnd() < 0.08) continue;
                const wx = (ci - (cols - 1) / 2) * colW;
                const win = new T.Mesh(new T.PlaneGeometry(colW * 0.58, 1.55), glassMat);
                win.position.set(
                  bx - nx * s * faceOff + along.x * wx,
                  fy,
                  bz - nz * s * faceOff + along.z * wx
                );
                win.rotation.y = ang + (s > 0 ? Math.PI : 0);
                scene.add(win);
              }
            }
          }
          // balcony strips
          for (let fy = 3.4; fy < h - 1.4; fy += 3.2) {
            const bal = new T.Mesh(new T.BoxGeometry(w * 0.62, 0.1, 0.85), new T.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.9 }));
            bal.position.set(bx - nx * s * (d / 2 + 0.42), fy, bz - nz * s * (d / 2 + 0.42));
            bal.rotation.y = ang; bal.castShadow = true; scene.add(bal);
          }
          // shopfront + sign facing the road
          const shop = new T.Mesh(new T.BoxGeometry(w * 0.92, 2.6, 0.2), new T.MeshStandardMaterial({
            map: shutterSet.diff, roughnessMap: shutterSet.rough, normalMap: shutterSet.nor || null,
            color: 0x9aa0a4, roughness: 0.85, metalness: 0.35, envMapIntensity: 0.8
          }));
          shop.position.set(bx - nx * s * (d / 2 + 0.05), 1.35, bz - nz * s * (d / 2 + 0.05)); shop.rotation.y = ang; scene.add(shop);
          const st = signTex(names[Math.floor(rnd() * names.length)], bgs[Math.floor(rnd() * bgs.length)], '#f7f3e6');
          const sign = new T.Mesh(new T.PlaneGeometry(w * 0.8, 0.6), new T.MeshStandardMaterial({ map: st, roughness: 0.6, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.22 }));
          sign.position.set(bx - nx * s * (d / 2 + 0.16), 3.1, bz - nz * s * (d / 2 + 0.16));
          sign.rotation.y = ang + (s > 0 ? Math.PI : 0);
          scene.add(sign);
          // roof water tank / AC
          if (rnd() < 0.7) {
            const tank = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.9, 10), new T.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.8 }));
            tank.position.set(bx + rr(-w / 3, w / 3), h + 0.45, bz + rr(-d / 3, d / 3)); scene.add(tank);
          }
        }
      }
    }

    // ---------- roundabouts ----------
    const rbs = [{ p: main[Math.floor(main.length * 0.22)], r: 13 }, { p: main[Math.floor(main.length * 0.62)], r: 15 }];
    function buildRoundabout(rb) {
      const ring2 = [];
      const n = 48;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ring2.push(new T.Vector3(rb.p.x + Math.cos(a) * rb.r, 0, rb.p.z + Math.sin(a) * rb.r));
      }
      ribbon(ring2, 9, 0.02, roadMat, true);
      const island = new T.Mesh(new T.CylinderGeometry(rb.r - 5, rb.r - 5, 0.28, 32), islandMat);
      island.position.set(rb.p.x, 0.14, rb.p.z); island.receiveShadow = true; scene.add(island);
      const kerb = new T.Mesh(new T.CylinderGeometry(rb.r - 4.7, rb.r - 4.7, 0.34, 32), kerbMat);
      kerb.position.set(rb.p.x, 0.17, rb.p.z); scene.add(kerb);
      // monument in the middle
      const mon = new T.Mesh(new T.CylinderGeometry(1.1, 2.2, 9, 8), new T.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.8 }));
      mon.position.set(rb.p.x, 4.6, rb.p.z); mon.castShadow = true; scene.add(mon);
      for (let i = 0; i < 10; i++) {
        const a = rnd() * Math.PI * 2, rr2 = rr(3, rb.r - 6);
        const tree = new T.Mesh(new T.ConeGeometry(1.5, 3.4, 8), new T.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.9 }));
        tree.position.set(rb.p.x + Math.cos(a) * rr2, 1.9, rb.p.z + Math.sin(a) * rr2); tree.castShadow = true; scene.add(tree);
      }
    }

    // ---------- Cairo smog + a sun shadow that covers the whole district ----------
    if (scene.fog) { scene.fog.color.set(0xd8c9ae); scene.fog.near = 55; scene.fog.far = 320; }
    scene.traverse((o) => {
      if (o.isDirectionalLight && o.castShadow) {
        o.shadow.camera.left = -85; o.shadow.camera.right = 85;
        o.shadow.camera.top = 85; o.shadow.camera.bottom = -85;
        o.shadow.camera.near = 1; o.shadow.camera.far = 300;
        o.shadow.bias = -0.0022; o.shadow.normalBias = 0.35;
        if (!LOWQ) o.shadow.mapSize.set(2048, 2048);
        o.shadow.camera.updateProjectionMatrix();
      }
    });
    // remove leftover single-street strips (the 150 m kerb/walk boxes) that the
    // street scene still adds: they showed up as dark bands across the district
    {
      const kill = [];
      scene.traverse((o) => {
        if (!o.isMesh || o === V || !o.geometry) return;
        const bb = new T.Box3().setFromObject(o), sz = bb.getSize(new T.Vector3());
        if (sz.x > 120 && sz.y < 0.6 && sz.z < 8) kill.push(o);
      });
      for (const o of kill) { o.visible = false; o.parent && o.parent.remove(o); }
      if (kill.length) console.log('district: removed ' + kill.length + ' street strips');
    }
    // hide the single-street ground so it does not sit as a dark square in the district
    const og = scene.getObjectByName('streetGround'); if (og) og.visible = false;
    // ---------- build the district ----------
    // a big ground plane under the whole district
    {
      const gc = document.createElement('canvas'); gc.width = gc.height = 128;
      const gg = gc.getContext('2d');
      gg.fillStyle = '#6d6a63'; gg.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 2200; i++) { const v = 90 + Math.random() * 40; gg.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 8) + ',0.5)'; gg.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
      const gt = new T.CanvasTexture(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(60, 60); gt.colorSpace = T.SRGBColorSpace;
      const gDiff = groundSet.diff.clone(); gDiff.needsUpdate = true; gDiff.wrapS = gDiff.wrapT = T.RepeatWrapping; gDiff.repeat.set(120, 120); gDiff.colorSpace = T.SRGBColorSpace;
      const gRgh = groundSet.rough.clone(); gRgh.needsUpdate = true; gRgh.wrapS = gRgh.wrapT = T.RepeatWrapping; gRgh.repeat.set(120, 120);
      const gp = new T.Mesh(new T.PlaneGeometry(620, 620), new T.MeshStandardMaterial({
        map: gDiff, roughnessMap: gRgh, color: 0xa8a294, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.55
      }));
      gp.rotation.x = -Math.PI / 2; gp.position.y = -0.02; gp.receiveShadow = true; scene.add(gp);
    }
    ribbon(main, 14, 0.02, roadMat, true);          // main avenues: 4 lanes
    ribbon(ring, 12, 0.02, roadMat, true);          // ring road
    // kerbs: two thin ribbons offset by the road half width
    function offsetPath(path, off) {
      return path.map((p, i) => {
        const pn = path[(i + 1) % path.length], pp = path[(i - 1 + path.length) % path.length];
        const tx = pn.x - pp.x, tz = pn.z - pp.z, len = Math.hypot(tx, tz) || 1;
        return new T.Vector3(p.x + (-tz / len) * off, 0, p.z + (tx / len) * off);
      });
    }
    ribbon(offsetPath(main, 7.6), 3.4, 0.14, walkMat, true);
    ribbon(offsetPath(main, -7.6), 3.4, 0.14, walkMat, true);
    ribbon(offsetPath(ring, 6.6), 3.0, 0.14, walkMat, true);
    ribbon(offsetPath(ring, -6.6), 3.0, 0.14, walkMat, true);
    for (const rb of rbs) buildRoundabout(rb);
    buildBlocks(main, 14, 13);
    buildBlocks(ring, 12, 22);

    // ---------- traffic: cars driving the loop, slowed by congestion ----------
    const hour = new Date().getHours();
    const isThu = new Date().getDay() === 4;
    const rush = (hour >= 7 && hour <= 10) || (hour >= 16 && hour <= 20);
    let CONG = 0.55 + (rush ? 0.3 : 0) + (isThu ? 0.25 : 0);   // 0.55 .. 1.1
    CONG = Math.min(1.15, CONG);
    const pathLen = (() => { let L = 0; for (let i = 1; i < main.length; i++) L += Math.hypot(main[i].x - main[i - 1].x, main[i].z - main[i - 1].z); return L; })();
    const traffic = [];
    const kinds = ['sedan', 'taxi', 'van', 'suv', 'hatchback-sports'];
    const pool = (window.__CARMODEL || {});
    function spawnTraffic(count) {
      for (let i = 0; i < count; i++) {
        const kind = kinds[Math.floor(rnd() * kinds.length)];
        let car = null;
        if (window.__placeCar) car = window.__placeCar(kind, 0, 0, 0);
        if (!car) continue;
        // spread them evenly around the loop (random u put cars inside each other)
        const u = ((i + 0.5) / count + rr(-0.012, 0.012) + 1) % 1;
        const lane = (i % 2 ? 1 : -1) * (2.2 + ((i >> 1) % 2) * 2.3);
        traffic.push({ car, u, lane, sp: rr(0.75, 1.0), stopped: false });
      }
    }
    window.__DISTRICT = { main, ring, traffic, CONG, pathLen, rbs };

    // move the bus onto the loop
    const start = main[0], nxt = main[2];
    V.position.set(start.x, 0, start.z);
    V.rotation.y = Math.atan2(-(nxt.z - start.z), nxt.x - start.x);

    // traffic follows the loop
    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (const t of traffic) {
        const spd = (t.stopped ? 0 : 7 + 9 * t.sp) / pathLen * dt * (1 - CONG * 0.65);
        t.u = (t.u + spd) % 1;
        const i = Math.floor(t.u * main.length);
        const p = main[i], pn = main[(i + 2) % main.length];
        const tx = pn.x - p.x, tz = pn.z - p.z, len = Math.hypot(tx, tz) || 1;
        const nx = -tz / len, nz = tx / len;
        t.car.position.set(p.x + nx * t.lane, 0, p.z + nz * t.lane);
        t.car.rotation.y = Math.atan2(-tz, tx);
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // traffic needs the loaded car models
    const wait = setInterval(() => {
      if (window.__placeCar && window.__TRAFFIC_READY) {
        clearInterval(wait);
        spawnTraffic(QUALITY_CARS());
      }
    }, 400);
    function QUALITY_CARS() {
      let q = 'med'; try { q = localStorage.getItem('microbus.quality') || 'med'; } catch (e) {}
      return q === 'high' ? 14 : q === 'low' ? 5 : 9;
    }
  }
  boot();
})();
