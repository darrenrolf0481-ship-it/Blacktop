(function () {
  'use strict';

  // --- 6 Supernatural Fog Zones along the Devil's Highway ---
  var FOG_ZONES = [
    { id: 'route9', name: 'Route 9 Dead-Air Mist', x: 0, z: -64, r: 52, color: '#5ef2ff', fogHex: '#2f4562' },
    { id: 'krvn', name: 'KRVN 66.6 Carrier Haze', x: -130, z: -240, r: 64, color: '#ff5e6c', fogHex: '#5a2638' },
    { id: 'blackpine', name: 'Blackpine Graveyard Veil', x: -250, z: 120, r: 66, color: '#b78cff', fogHex: '#3b2b5e' },
    { id: 'creek', name: 'Hollow Creek River Fog', x: -10, z: 240, r: 62, color: '#46ffe8', fogHex: '#224a58' },
    { id: 'chapel', name: 'Mercy Chapel Ash Mist', x: 230, z: 0, r: 58, color: '#ffd082', fogHex: '#58413a' },
    { id: 'crossroads', name: 'Crossroads Phantom Bank', x: 120, z: 0, r: 50, color: '#9c7dff', fogHex: '#3c2d5c' }
  ];

  // Object pools for zero-GC smooth mobile WebGL rendering
  var TIRE_POOL_SIZE = 128;
  var WISP_POOL_SIZE = 96;
  var tirePool = [];
  var tireCursor = 0;
  var wispPool = [];
  var wispCursor = 0;
  var wheelHalos = [];

  var initialized = false;
  var tireEmitAcc = 0;
  var wispEmitAcc = 0;
  var activeZoneId = '';
  var lastZoneNoteAt = 0;
  var baseFogColor = null;
  var targetFogColor = new T.Color();
  var tmpColor = new T.Color();
  var prevRearL = null;
  var prevRearR = null;

  // Custom glowing dual-tread tire track texture
  function createTireTex() {
    return texture(128, 256, function (c) {
      c.clearRect(0, 0, 128, 256);
      // Outer ectoplasm glow halo
      var outer = c.createLinearGradient(0, 0, 128, 0);
      outer.addColorStop(0, 'rgba(255,255,255,0)');
      outer.addColorStop(0.22, 'rgba(255,255,255,0.45)');
      outer.addColorStop(0.5, 'rgba(255,255,255,0.95)');
      outer.addColorStop(0.78, 'rgba(255,255,255,0.45)');
      outer.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = outer;
      c.fillRect(14, 10, 100, 236);

      // Crisp tread chevron notches along the glowing strip
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = 'rgba(0,0,0,0.45)';
      for (var y = 16; y < 240; y += 26) {
        c.fillRect(24, y, 26, 7);
        c.fillRect(78, y + 10, 26, 7);
      }
      // Soft longitudinal fade at ends so segments blend seamlessly
      c.globalCompositeOperation = 'destination-in';
      var vFade = c.createLinearGradient(0, 0, 0, 256);
      vFade.addColorStop(0, 'rgba(255,255,255,0)');
      vFade.addColorStop(0.16, 'rgba(255,255,255,1)');
      vFade.addColorStop(0.84, 'rgba(255,255,255,1)');
      vFade.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = vFade;
      c.fillRect(0, 0, 128, 256);
    });
  }

  // Custom ethereal wisp ribbon texture
  function createWispTex() {
    return texture(128, 128, function (c) {
      c.clearRect(0, 0, 128, 128);
      var g = c.createRadialGradient(64, 64, 2, 64, 64, 60);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.52)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.14)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
  }

  function initPools() {
    if (initialized || typeof scene === 'undefined' || typeof chassis === 'undefined') return;
    initialized = true;

    if (scene.fog && scene.fog.color) {
      baseFogColor = scene.fog.color.clone();
    } else {
      baseFogColor = new T.Color(0x643a58);
    }

    var tireTex = createTireTex();
    var wispTex = createWispTex();
    var tireGeo = new T.PlaneGeometry(1, 1);

    // 1. Pre-allocate Glowing Tire Mark Pool (visible on asphalt + in rearview mirror!)
    for (var i = 0; i < TIRE_POOL_SIZE; i++) {
      var tm = new T.MeshBasicMaterial({
        map: tireTex,
        color: '#5ef2ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide
      });
      var mesh = new T.Mesh(tireGeo, tm);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, -10, 0);
      mesh.visible = false;
      scene.add(mesh);
      tirePool.push({
        mesh: mesh,
        mat: tm,
        life: 0,
        maxLife: 5.2,
        baseOpacity: 0.72,
        phase: Math.random() * 6.28
      });
    }

    // 2. Pre-allocate Ethereal Spectral Particle Trail Pool
    for (var j = 0; j < WISP_POOL_SIZE; j++) {
      var wm = new T.SpriteMaterial({
        map: wispTex,
        color: '#5ef2ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending
      });
      var sp = new T.Sprite(wm);
      sp.visible = false;
      scene.add(sp);
      wispPool.push({
        sp: sp,
        mat: wm,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1.4,
        startScale: 0.9,
        endScale: 2.6,
        swirl: (Math.random() - 0.5) * 3.0,
        phase: Math.random() * 6.28
      });
    }

    // 3. Subtle Glowing Wheel-Arch Halos on the Coupe (ignite inside supernatural fog)
    var wheelCoords = [
      [-0.98, 0.36, 1.58],
      [0.98, 0.36, 1.58],
      [-0.98, 0.36, -1.58],
      [0.98, 0.36, -1.58]
    ];
    for (var w = 0; w < wheelCoords.length; w++) {
      var wc = wheelCoords[w];
      var halo = glow(car, wc[0], wc[1], wc[2], 1.55, 1.25, '#5ef2ff', 0);
      wheelHalos.push(halo);
    }
  }

  // Find current supernatural fog zone & intensity (0..1)
  function sampleFogZone(px, pz) {
    var bestZone = null;
    var bestStrength = 0;
    for (var i = 0; i < FOG_ZONES.length; i++) {
      var z = FOG_ZONES[i];
      var dist = Math.hypot(px - z.x, pz - z.z);
      if (dist < z.r) {
        var strength = clamp(1 - (dist / z.r) * (dist / z.r), 0.12, 1);
        if (strength > bestStrength) {
          bestStrength = strength;
          bestZone = z;
        }
      }
    }
    return { zone: bestZone, strength: bestStrength };
  }

  // Spawn one glowing tire segment between two wheel points
  function emitTireSegment(x1, z1, x2, z2, colorHex, width, opacity, duration) {
    var slot = tirePool[tireCursor];
    tireCursor = (tireCursor + 1) % TIRE_POOL_SIZE;

    var dx = x2 - x1;
    var dz = z2 - z1;
    var segLen = Math.hypot(dx, dz);
    if (segLen < 0.25 || segLen > 8.0) return;

    slot.mesh.position.set((x1 + x2) * 0.5, 0.044, (z1 + z2) * 0.5);
    slot.mesh.rotation.set(-Math.PI / 2, 0, -Math.atan2(dx, dz));
    slot.mesh.scale.set(width, segLen + 0.32, 1);
    slot.mat.color.set(colorHex);
    slot.mat.opacity = opacity;
    slot.baseOpacity = opacity;
    slot.life = duration;
    slot.maxLife = duration;
    slot.mesh.visible = true;
  }

  // Spawn one ethereal spectral particle wisp
  function emitWisp(x, y, z, vx, vy, vz, colorHex, startScale, endScale, maxLife) {
    var slot = wispPool[wispCursor];
    wispCursor = (wispCursor + 1) % WISP_POOL_SIZE;

    slot.sp.position.set(x, y, z);
    slot.sp.scale.set(startScale, startScale, 1);
    slot.mat.color.set(colorHex);
    slot.mat.opacity = 0.65;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.sp.visible = true;
  }

  function tickSpectralTrails(dt) {
    initPools();
    if (!initialized) return;

    // 1. Sample fog zone at coupe position
    var sample = sampleFogZone(s.cx, s.cz);
    var zone = sample.zone;
    var strength = sample.strength;

    // Smoothly shift world fog hue when entering a supernatural fog zone
    if (scene && scene.fog && baseFogColor) {
      if (zone) {
        tmpColor.set(zone.fogHex);
        targetFogColor.copy(baseFogColor).lerp(tmpColor, strength * 0.68);
      } else {
        targetFogColor.copy(baseFogColor);
      }
      scene.fog.color.lerp(targetFogColor, Math.min(1, dt * 2.4));
    }

    // Subtle zone-entry feedback while driving
    if (s.drive && !title && !paused && !window.__garageActive) {
      if (zone && zone.id !== activeZoneId) {
        activeZoneId = zone.id;
        var now = performance.now();
        if (now - lastZoneNoteAt > 8000) {
          lastZoneNoteAt = now;
          tone(240, 0.38, 360);
          note('SUPERNATURAL FOG · ' + zone.name.toUpperCase(), 3.2);
          try { window.BlacktopAndroid && window.BlacktopAndroid.haptic('light'); } catch (_) {}
        }
      } else if (!zone) {
        activeZoneId = '';
      }
    }

    // 3. Animate Wheel-Arch Spectral Glow Halos
    var speed = Math.abs(velocity || 0);
    var haloIntensity = (s.drive && zone) ? clamp(strength * (0.28 + speed * 0.02), 0.18, 0.72) : 0;
    for (var w = 0; w < wheelHalos.length; w++) {
      var wh = wheelHalos[w];
      if (zone) wh.material.color.set(zone.color);
      wh.material.opacity += (haloIntensity * (w < 2 ? 1.0 : 0.65) - wh.material.opacity) * Math.min(1, dt * 6);
    }

    // 4. Emit Glowing Tire Marks & Ethereal Spectral Particle Trails when driving in fog zones
    if (s.drive && zone && !title && !paused && !window.__garageActive && speed > 2.0) {
      var sn = Math.sin(s.ca);
      var cs = Math.cos(s.ca);

      // Rear left & rear right wheel world coordinates
      var rlx = s.cx - sn * 1.58 - cs * 0.96;
      var rlz = s.cz + cs * 1.58 - sn * 0.96;
      var rrx = s.cx - sn * 1.58 + cs * 0.96;
      var rrz = s.cz + cs * 1.58 + sn * 0.96;

      tireEmitAcc += dt * (1 + speed * 0.16);
      if (tireEmitAcc >= 0.045) {
        tireEmitAcc = 0;
        var drifting = Math.abs(steer || 0) > 0.38 && speed > 9;
        var trackW = drifting ? 0.56 : 0.42;
        var trackOp = clamp(0.45 + strength * 0.45 + (drifting ? 0.18 : 0), 0.35, 0.95);
        var trackLife = 4.6 + strength * 2.2;

        if (prevRearL && prevRearR) {
          emitTireSegment(prevRearL.x, prevRearL.z, rlx, rlz, zone.color, trackW, trackOp, trackLife);
          emitTireSegment(prevRearR.x, prevRearR.z, rrx, rrz, zone.color, trackW, trackOp, trackLife);
        }
        prevRearL = { x: rlx, z: rlz };
        prevRearR = { x: rrx, z: rrz };
      }

      // Ethereal particle wisps peeling off rear wheels & coupe fenders
      wispEmitAcc += dt * (1 + speed * 0.2);
      if (wispEmitAcc >= 0.055) {
        wispEmitAcc = 0;
        var side = Math.random() > 0.5 ? 1 : -1;
        var wx = side > 0 ? rrx : rlx;
        var wz = side > 0 ? rrz : rlz;
        var backPush = 1.4 + speed * 0.08;
        emitWisp(
          wx + (Math.random() - 0.5) * 0.35,
          0.22 + Math.random() * 0.45,
          wz + (Math.random() - 0.5) * 0.35,
          -sn * backPush + cs * side * (0.6 + Math.random() * 0.9),
          0.55 + Math.random() * 0.95,
          cs * backPush + sn * side * (0.6 + Math.random() * 0.9),
          zone.color,
          0.7 + Math.random() * 0.45,
          2.1 + strength * 1.4,
          1.15 + Math.random() * 0.75
        );

        // High-speed spoiler slipstream ribbon spark
        if (speed > 12) {
          var sx = s.cx - sn * 2.4 + cs * (Math.random() - 0.5) * 1.6;
          var sz = s.cz + cs * 2.4 + sn * (Math.random() - 0.5) * 1.6;
          emitWisp(
            sx,
            1.05 + Math.random() * 0.25,
            sz,
            -sn * (speed * 0.14),
            0.25 + Math.random() * 0.35,
            cs * (speed * 0.14),
            '#e6fbff',
            0.42,
            1.35,
            0.8 + Math.random() * 0.4
          );
        }
      }
    } else {
      prevRearL = null;
      prevRearR = null;
    }

    // 5. Update & Fade Active Glowing Tire Marks
    for (var ti = 0; ti < tirePool.length; ti++) {
      var tSlot = tirePool[ti];
      if (tSlot.life <= 0) continue;
      tSlot.life -= dt;
      if (tSlot.life <= 0) {
        tSlot.mesh.visible = false;
        continue;
      }
      var frac = tSlot.life / tSlot.maxLife;
      var shimmer = 0.85 + Math.sin(time * 5.2 + tSlot.phase) * 0.15;
      tSlot.mat.opacity = tSlot.baseOpacity * Math.pow(frac, 1.35) * shimmer;
    }

    // 6. Update & Swirl Active Ethereal Particle Wisps
    for (var wi = 0; wi < wispPool.length; wi++) {
      var wSlot = wispPool[wi];
      if (wSlot.life <= 0) continue;
      wSlot.life -= dt;
      if (wSlot.life <= 0) {
        wSlot.sp.visible = false;
        continue;
      }
      var p = 1 - (wSlot.life / wSlot.maxLife);
      wSlot.sp.position.x += (wSlot.vx + Math.sin(time * 3.8 + wSlot.phase) * wSlot.swirl * 0.35) * dt;
      wSlot.sp.position.y += wSlot.vy * dt;
      wSlot.sp.position.z += (wSlot.vz + Math.cos(time * 3.4 + wSlot.phase) * wSlot.swirl * 0.35) * dt;
      wSlot.vx *= Math.exp(-dt * 1.6);
      wSlot.vz *= Math.exp(-dt * 1.6);

      var sc = wSlot.startScale + (wSlot.endScale - wSlot.startScale) * p;
      wSlot.sp.scale.set(sc, sc * 0.85, 1);
      // Smooth materialize & dissipate curve
      var alphaEnv = p < 0.18 ? (p / 0.18) : (1 - (p - 0.18) / 0.82);
      wSlot.mat.opacity = clamp(alphaEnv * 0.62, 0, 0.7);
    }
  }

  // Expose hooks for app.js, radar-spectral.js, and volumetric-fog.js
  window.__spectralTrailsTick = tickSpectralTrails;
  window.__sampleFogZone = sampleFogZone;
  window.__fogZonesData = function () {
    return FOG_ZONES;
  };
})();
