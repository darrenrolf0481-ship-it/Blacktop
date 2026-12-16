(function () {
  'use strict';

  // --- 8 Hidden Occult Roadside Markers Revealed by High Beams ---
  var MARKER_DEFS = [
    { id: 'm1', x: 6.7, z: -48, yaw: -Math.PI / 2, code: 'MILE 09', inscription: 'ROUTE 9 — DO NOT TURN BACK AFTER 02:13 AM', color: '#5ed8ff' },
    { id: 'm2', x: -6.7, z: -158, yaw: Math.PI / 2, code: '66.6 KHZ', inscription: 'CARRIER WAVE LOCKED — EVELYN ON THE WIRE', color: '#ff8a5c' },
    { id: 'm3', x: 46, z: -126.7, yaw: 0, code: 'OCT 17 87', inscription: 'THREE CARS PASSED THE DINER · NONE REACHED COUNTY LINE', color: '#ffd39a' },
    { id: 'm4', x: 126.7, z: 54, yaw: -Math.PI / 2, code: 'SALT LINE', inscription: 'ROOK’S WARD MARK — KEEP YOUR SIGIL FRESH', color: '#7dfcff' },
    { id: 'm5', x: 184, z: -6.7, yaw: Math.PI, code: 'MERCY BELL', inscription: 'CHIME RINGS ONLY WHEN THE FACELESS RIDER PASSES', color: '#c79eff' },
    { id: 'm6', x: -126.7, z: -176, yaw: Math.PI / 2, code: 'KRVN MAST', inscription: 'SIGNAL STILL BROADCASTING FROM ASHES', color: '#ff5b6a' },
    { id: 'm7', x: -246.7, z: 62, yaw: Math.PI / 2, code: 'ELIAS REED', inscription: 'BLACKPINE KEEPER LEDGER BURIED NORTH OF THE GATE', color: '#bbaaff' },
    { id: 'm8', x: 6.7, z: 182, yaw: -Math.PI / 2, code: 'CREEK FORD', inscription: 'WATER ROSE SIX FEET — HEADLIGHTS UNDER THE BRIDGE', color: '#63e5e8' }
  ];

  // Runtime state
  var highBeamsOn = false;
  var beamBlend = 0; // Smooth 0..1 transition for lights & fog piercing
  var baseFogDensity = 0.0062;
  var markers = []; // 3D hidden roadside markers
  var phantoms = []; // Roaming hidden phantom silhouettes revealed by high beams
  var phantomTimer = 6.5;
  var sightingsCount = 0;

  // 3D high-beam lighting rig attached to `chassis` / `interior`
  var hiLights = [];
  var hiShafts = [];
  var hiPool = null;
  var dashBlueLed = null;
  var dashBlueGlow = null;

  // DOM HUD button
  var btnEl = null;
  var lastBtnKey = '';

  function ensureSavedState() {
    if (!Array.isArray(s.beamMarkers)) s.beamMarkers = [];
    if (typeof s.beamSightings !== 'number') s.beamSightings = 0;
  }

  function triggerHaptic(kind) {
    try {
      if (window.BlacktopAndroid && typeof window.BlacktopAndroid.haptic === 'function') {
        window.BlacktopAndroid.haptic(kind);
      }
    } catch (_) {}
  }

  // --- Build 3D Piercing High-Beam Rig & Blue Dashboard Tell-Tale ---
  function ensureHighBeamRig() {
    if (hiLights.length > 0 || typeof chassis === 'undefined') return;

    // Twin long-range cool-white / ice-blue piercing SpotLights
    for (var idx = 0; idx < 2; idx++) {
      var side = idx === 0 ? -1 : 1;
      var sp = new T.SpotLight(0xdaf4ff, 0, 128, 0.44, 0.52, 1.35);
      sp.position.set(side * 0.68, 0.84, -2.42);
      sp.target.position.set(side * 0.65, 0.15, -42);
      chassis.add(sp, sp.target);
      hiLights.push(sp);

      // Extended piercing volumetric light shaft
      var mat = shaft('#b8ecff');
      mat.uniforms.uO.value = 0;
      var coneMesh = obj(chassis, side * 0.68, 1.04, -18.5, 3.6, 32, 1.8, mat, beamCone, Math.PI / 2);
      coneMesh.userData.hiBase = 0.17;
      hiShafts.push(coneMesh);
    }

    // Long forward road illumination pool on wet asphalt
    hiPool = pool(car, 0, -19.5, 9.5, 32, '#cceeff', 0);

    // Classic blue automotive High-Beam indicator on the 3D interior dashboard
    if (typeof interior !== 'undefined') {
      var ledMat = new T.MeshBasicMaterial({ color: '#0d1c2e' });
      dashBlueLed = new T.Mesh(cube, ledMat);
      dashBlueLed.scale.set(0.048, 0.024, 0.018);
      dashBlueLed.position.set(-0.28, 1.228, -0.382);
      interior.add(dashBlueLed);
      dashBlueGlow = glow(interior, -0.28, 1.23, -0.365, 0.22, 0.22, '#38b6ff', 0);
    }
  }

  // --- Build 8 Hidden Occult Roadside Markers ---
  function buildHiddenMarkers() {
    if (markers.length > 0 || typeof scene === 'undefined') return;

    for (var i = 0; i < MARKER_DEFS.length; i++) {
      var def = MARKER_DEFS[i];
      var grp = new T.Group();
      grp.position.set(def.x, 0, def.z);
      grp.rotation.y = def.yaw;

      // Dark weathered roadside post (barely noticeable without high beams)
      var postMat = new T.MeshStandardMaterial({ color: '#1b1d28', roughness: 0.9 });
      var post = new T.Mesh(cube, postMat);
      post.scale.set(0.24, 1.48, 0.18);
      post.position.set(0, 0.74, 0);
      grp.add(post);

      // UV-phosphorescent occult plaque texture (invisible until high-beam UV reveals it!)
      var plaqueTex = texture(256, 256, function (ctx) {
        ctx.clearRect(0, 0, 256, 256);
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 8;
        ctx.shadowColor = def.color;
        ctx.shadowBlur = 18;
        ctx.strokeRect(18, 18, 220, 220);
        // Occult diamond + eye sigil
        ctx.beginPath();
        ctx.moveTo(128, 38);
        ctx.lineTo(192, 118);
        ctx.lineTo(128, 178);
        ctx.lineTo(64, 118);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(128, 110, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 32px Courier New, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(def.code, 128, 222);
      });

      var plaqueMat = new T.MeshBasicMaterial({
        map: plaqueTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide
      });
      var plaque = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), plaqueMat);
      plaque.position.set(0, 1.45, 0.13);
      grp.add(plaque);

      // Hidden vertical rune beam & ground circle (flares in high beams)
      var ringMat = additive(def.color, 0);
      var ring = new T.Mesh(new T.TorusGeometry(1.35, 0.04, 6, 36), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.08;
      grp.add(ring);

      var halo = glow(grp, 0, 1.55, 0, 3.6, 4.4, def.color, 0);

      scene.add(grp);
      markers.push({
        def: def,
        x: def.x,
        z: def.z,
        grp: grp,
        plaqueMat: plaqueMat,
        ringMat: ringMat,
        ring: ring,
        halo: halo,
        reveal: 0
      });
    }
  }

  // --- Spawn Hidden Phantom Silhouette Ahead on Highway ---
  function spawnPhantomSilhouette() {
    if (!s.drive || phantoms.length >= 2) return;
    var sn = Math.sin(s.ca);
    var cs = Math.cos(s.ca);
    var dist = 42 + Math.random() * 34;
    var lateral = (Math.random() > 0.5 ? 1 : -1) * (2.6 + Math.random() * 3.8);
    var px = clamp(s.cx + sn * dist + cs * lateral, -264, 264);
    var pz = clamp(s.cz - cs * dist + sn * lateral, -264, 264);

    if (blocks.some(function (b) { return Math.abs(b.x - px) < b.w + 2.5 && Math.abs(b.z - pz) < b.l + 2.5; })) {
      return;
    }

    var grp = new T.Group();
    grp.position.set(px, 0.05, pz);

    var shadeMat = new T.MeshBasicMaterial({
      color: '#a8e8ff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    var coreMat = new T.MeshBasicMaterial({
      color: '#070a14',
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    var eyeMat = new T.MeshBasicMaterial({
      color: '#7dfcff',
      transparent: true,
      opacity: 0
    });

    // Tall eerie highway shadow figure (coat + head + pointing arm)
    var coat = new T.Mesh(cone, coreMat);
    coat.scale.set(0.55, 1.9, 0.42);
    coat.position.set(0, 0.95, 0);
    var auraCoat = new T.Mesh(cone, shadeMat);
    auraCoat.scale.set(0.66, 2.05, 0.52);
    auraCoat.position.set(0, 0.98, 0);
    var head = new T.Mesh(ball, coreMat);
    head.scale.set(0.22, 0.26, 0.22);
    head.position.set(0, 2.05, 0);
    var eyeL = new T.Mesh(ball, eyeMat);
    eyeL.scale.set(0.04, 0.032, 0.032);
    eyeL.position.set(-0.075, 2.07, 0.19);
    var eyeR = eyeL.clone();
    eyeR.position.x = 0.075;

    var pointArm = new T.Mesh(cube, shadeMat);
    pointArm.scale.set(0.11, 0.82, 0.11);
    pointArm.position.set(0.36, 1.62, 0.25);
    pointArm.rotation.set(1.15, 0, -0.35);

    var halo = glow(grp, 0, 1.45, 0, 3.2, 4.6, '#7dfcff', 0);

    grp.add(coat, auraCoat, head, eyeL, eyeR, pointArm);
    scene.add(grp);

    phantoms.push({
      x: px,
      z: pz,
      grp: grp,
      shadeMat: shadeMat,
      coreMat: coreMat,
      eyeMat: eyeMat,
      halo: halo,
      reveal: 0,
      life: 24,
      sighted: false,
      driftDir: lateral > 0 ? -1 : 1
    });
  }

  function removePhantom(ph) {
    try { scene.remove(ph.grp); } catch (_) {}
  }

  // Check if world point (tx, tz) lies within the coupe's forward high-beam cone
  function inHighBeamCone(tx, tz, maxRange) {
    if (!highBeamsOn || !s.drive) return 0;
    var dx = tx - s.cx;
    var dz = tz - s.cz;
    var dist = Math.hypot(dx, dz);
    if (dist > maxRange || dist < 1.5) return 0;
    // Coupe forward direction is (sin(s.ca), -cos(s.ca))
    var fx = Math.sin(s.ca);
    var fz = -Math.cos(s.ca);
    var dot = (dx * fx + dz * fz) / dist;
    if (dot < 0.72) return 0; // ~44 deg half-angle beam cone
    var angleFactor = clamp((dot - 0.72) / 0.24, 0, 1);
    var distFactor = clamp(1 - dist / maxRange, 0.15, 1);
    return angleFactor * distFactor;
  }

  // --- Toggle High Beams ---
  function setHighBeams(on, silent) {
    highBeamsOn = !!on;
    window.__highBeamsOn = highBeamsOn;
    if (!silent) {
      tone(highBeamsOn ? 620 : 320, 0.11, highBeamsOn ? 920 : 210);
      triggerHaptic('light');
      note(highBeamsOn ? 'HIGH BEAMS ON · Piercing supernatural fog' : 'LOW BEAMS', 2.0);
    }
    syncButtonUi();
  }

  function toggleHighBeams() {
    if (title || window.__garageActive) return false;
    if (!s.drive) {
      note('Enter the Nightfall coupe to toggle high beams.', 2.2);
      return false;
    }
    setHighBeams(!highBeamsOn, false);
    return highBeamsOn;
  }

  // --- Build Driving HUD High-Beam Toggle Pill ---
  function ensureUi() {
    var hud = $('hud');
    if (!hud || btnEl) return;
    btnEl = document.createElement('button');
    btnEl.id = 'beam-btn';
    btnEl.innerHTML = '<i id="beam-ico">≡D</i><span id="beam-txt">BEAMS · LOW</span>';
    btnEl.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleHighBeams();
    });
    hud.appendChild(btnEl);
  }

  function syncButtonUi() {
    ensureUi();
    if (!btnEl) return;
    var show = !title && !paused && !window.__garageActive && s.drive;
    var key = (show ? '1' : '0') + '|' + (highBeamsOn ? 'H' : 'L');
    if (key === lastBtnKey) return;
    lastBtnKey = key;
    btnEl.classList.toggle('show', show);
    btnEl.classList.toggle('on', highBeamsOn);
    var txtEl = $('beam-txt');
    if (txtEl) txtEl.textContent = highBeamsOn ? 'HIGH BEAMS' : 'LOW BEAMS';
  }

  // --- Main Per-Frame Tick ---
  function tickHighBeams(dt) {
    ensureSavedState();
    ensureHighBeamRig();
    buildHiddenMarkers();
    syncButtonUi();

    // Turn off beams cleanly if exiting the coupe
    if (!s.drive && highBeamsOn) {
      setHighBeams(false, true);
    }

    // Smooth blend factor (0 = low beams, 1 = high beams)
    var target = (highBeamsOn && s.drive && !title && !window.__garageActive) ? 1 : 0;
    beamBlend += (target - beamBlend) * Math.min(1, dt * 8.5);

    // Alternator fault sputter check
    var altFault = !!(s.engFaults && s.engFaults.alternator && s.engFaults.alternator.active);
    var flicker = (hlT > 0 || (altFault && Math.sin(time * 24) > 0.78)) ? (Math.sin(time * 68) > 0 ? 0.35 : 1.0) : 1.0;

    // 1. Update 3D Piercing SpotLights, Shafts & Fog Density
    for (var i = 0; i < hiLights.length; i++) {
      hiLights[i].intensity = 960 * beamBlend * flicker;
    }
    for (var j = 0; j < hiShafts.length; j++) {
      if (hiShafts[j].material && hiShafts[j].material.uniforms) {
        hiShafts[j].material.uniforms.uO.value = hiShafts[j].userData.hiBase * beamBlend * flicker;
      }
    }
    if (hiPool && hiPool.material) {
      hiPool.material.opacity = 0.28 * beamBlend * flicker;
    }

    // Pierce supernatural fog! Thick supernatural haze deepens near haunted zones, high beams cut right through it
    if (scene && scene.fog) {
      var nearHaunt = places.some(function (p) { return (p.i === 4 || p.i === 5 || p.i === 7) && d(p, s) < 58; });
      var ambientFog = nearHaunt ? 0.0086 : baseFogDensity;
      var piercedFog = nearHaunt ? 0.0040 : 0.0032;
      var desiredFog = ambientFog + (piercedFog - ambientFog) * beamBlend;
      scene.fog.density += (desiredFog - scene.fog.density) * Math.min(1, dt * 4.5);
    }

    // 2. Update 3D Interior Blue High-Beam Tell-Tale LED
    if (dashBlueLed && dashBlueGlow) {
      var active = beamBlend > 0.35;
      dashBlueLed.material.color.set(active ? '#52c8ff' : '#0d1c2e');
      dashBlueGlow.material.opacity = active ? 0.72 * beamBlend : 0;
    }

    if (title || paused || window.__garageActive) return;

    // 3. Reveal Hidden Roadside Markers under High Beams
    for (var m = 0; m < markers.length; m++) {
      var mk = markers[m];
      var beamHit = inHighBeamCone(mk.x, mk.z, 72);
      var alreadyFound = s.beamMarkers.indexOf(mk.def.id) !== -1;
      var targetRev = beamHit > 0 ? clamp(beamHit * 1.45, 0.25, 1) : (alreadyFound && d(mk, s) < 28 ? 0.32 : 0);
      mk.reveal += (targetRev - mk.reveal) * Math.min(1, dt * 6.5);

      mk.plaqueMat.opacity = mk.reveal * 0.95;
      mk.ringMat.opacity = mk.reveal * 0.55;
      mk.ring.rotation.z = time * 1.25;
      mk.halo.material.opacity = mk.reveal * 0.45;

      // Discover hidden roadside marker when illuminated up close (< 46m)
      if (!alreadyFound && beamHit > 0.38 && d(mk, s) < 46) {
        s.beamMarkers.push(mk.def.id);
        save();
        if (typeof burstAt === 'function') burstAt(mk.x, mk.z, mk.def.color);
        reward(25, 30);
        triggerHaptic('medium');
        note('HIDDEN MARKER ' + s.beamMarkers.length + '/' + MARKER_DEFS.length + ' · ' + mk.def.code + ': ' + mk.def.inscription, 5.2);
      }
    }

    // 4. Spawn & Reveal Hidden Phantom Silhouettes on the Highway
    if (s.drive && Math.abs(velocity) > 6) {
      phantomTimer -= dt * (highBeamsOn ? 1.45 : 0.75);
      if (phantomTimer <= 0) {
        spawnPhantomSilhouette();
        phantomTimer = 14 + Math.random() * 14;
      }
    }

    var toDrop = [];
    for (var p = 0; p < phantoms.length; p++) {
      var ph = phantoms[p];
      ph.life -= dt;
      var distP = d(ph, s);
      if (ph.life <= 0 || distP > 130) {
        toDrop.push(ph);
        continue;
      }

      // Face the approaching coupe
      ph.grp.rotation.y = Math.atan2(s.x - ph.x, s.z - ph.z);
      ph.grp.position.y = 0.05 + Math.sin(time * 3.1 + p) * 0.06;

      var hitP = inHighBeamCone(ph.x, ph.z, 76);
      var targetVis = hitP > 0 ? clamp(hitP * 1.6, 0.25, 1) : 0;
      ph.reveal += (targetVis - ph.reveal) * Math.min(1, dt * 8.0);

      var flickP = 0.8 + Math.sin(time * 21 + p * 4) * 0.2;
      ph.coreMat.opacity = ph.reveal * 0.82 * flickP;
      ph.shadeMat.opacity = ph.reveal * 0.58 * flickP;
      ph.eyeMat.opacity = ph.reveal * 0.95;
      ph.halo.material.opacity = ph.reveal * 0.42;

      // Sighting event when high beams lock onto a hidden phantom
      if (!ph.sighted && hitP > 0.4 && distP < 48) {
        ph.sighted = true;
        sightingsCount++;
        s.beamSightings = (s.beamSightings || 0) + 1;
        save();
        tone(220, 0.35, 92);
        triggerHaptic('light');
        reward(10, 15);
        note('PHANTOM SILHOUETTE EXPOSED IN HIGH BEAMS · +$15', 3.0);
      }

      // Dissolve dramatically as the coupe drives right past it
      if (distP < 11) {
        if (ph.reveal > 0.25) {
          for (var k = 0; k < 5; k++) {
            puff(
              ph.x, 1.0 + Math.random() * 0.9, ph.z,
              (Math.random() - 0.5) * 2.6, 0.9 + Math.random() * 1.4, (Math.random() - 0.5) * 2.6,
              0.7, 0.4, 1.6, 0.25, '#8ee6ff'
            );
          }
        } else if (!highBeamsOn && s.drive) {
          // Passing an unseen phantom in low beams causes an eerie headlight stutter!
          hlT = Math.max(hlT, 0.4);
          tone(110, 0.3, 54);
        }
        toDrop.push(ph);
      }
    }

    for (var dIdx = 0; dIdx < toDrop.length; dIdx++) {
      removePhantom(toDrop[dIdx]);
      phantoms = phantoms.filter(function (item) { return item !== toDrop[dIdx]; });
    }
  }

  // Keyboard shortcuts: B or L toggles High Beams
  window.addEventListener('keydown', function (ev) {
    if (title || paused || window.__garageActive) return;
    var k = ev.key.toLowerCase();
    if (k === 'b' || k === 'l') {
      toggleHighBeams();
    }
  });

  // Expose hooks for app.js, radar-spectral.js, and android-bridge.js
  window.__highBeamsOn = false;
  window.__highBeamTick = tickHighBeams;
  window.__toggleHighBeams = toggleHighBeams;

  window.__highBeamRadarData = function () {
    ensureSavedState();
    return {
      on: highBeamsOn && s.drive,
      markers: markers.filter(function (mk) {
        return mk.reveal > 0.12 || s.beamMarkers.indexOf(mk.def.id) !== -1;
      }).map(function (mk) {
        return {
          x: mk.x,
          z: mk.z,
          color: mk.def.color,
          found: s.beamMarkers.indexOf(mk.def.id) !== -1
        };
      }),
      phantoms: phantoms.filter(function (ph) {
        return ph.reveal > 0.14;
      }).map(function (ph) {
        return { x: ph.x, z: ph.z };
      })
    };
  };

  window.__getHighBeamSummary = function () {
    ensureSavedState();
    return {
      highBeamsOn: !!(highBeamsOn && s.drive),
      markersFound: s.beamMarkers.length,
      markersTotal: MARKER_DEFS.length,
      beamSightings: s.beamSightings || sightingsCount
    };
  };
})();
