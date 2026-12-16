(function () {
  'use strict';

  // --- 5 Paranormal Hitchhikers of Hollow County ---
  var HITCHHIKERS = [
    {
      id: 'clara',
      name: 'Clara Vance',
      epithet: 'THE PROM DRESS PHANTOM',
      destIndex: 5, // Blackpine Cemetery
      color: '#7dfcff',
      coatColor: '#b9eef8',
      hairColor: '#1a1e2e',
      style: 'whisper',
      alignment: 'benevolent',
      freq: 56.4,
      cash: 70,
      xp: 55,
      prop: 'veil',
      pickupLine: 'It is so cold by the mile marker... take me back to Blackpine gate before two thirteen.',
      rideLines: [
        'Do not look at the trees near the shoulder. They remember my dress.',
        'My corsage froze the night K R V N burned. Keep the heater running.',
        'Almost to the iron arch... thank you for stopping.'
      ],
      dropLine: 'The gate is open now. Leave a lantern on the hood... the road is kinder to you.',
      passLine: 'Nobody ever stops on Route Nine anymore...',
      ejectLine: 'Cold air rushes in as Clara dissolves into mist behind the coupe.'
    },
    {
      id: 'drifter',
      name: 'The Creek Drifter',
      epithet: 'SLICKER IN THE RAIN',
      destIndex: 7, // Hollow Creek
      color: '#6bb8ff',
      coatColor: '#b89432',
      hairColor: '#161b26',
      style: 'spiritbox',
      alignment: 'omen',
      freq: 62.8,
      cash: 85,
      xp: 65,
      prop: 'lantern',
      pickupLine: 'Water is rising under the planks... drive me down to Hollow Creek. Slow on the bends.',
      rideLines: [
        'Easy on the throttle... the blacktop turns to river mud past sixty.',
        'Can you hear my lantern swinging? Something followed us out of the fog.',
        'The wooden bridge is just ahead. Pull up by the water.'
      ],
      dropLine: 'I dropped my lantern in the dark... take this signal pulse. The traces will glow.',
      passLine: 'The creek remembers every license plate that passes by...',
      ejectLine: 'Saltwater splashes the windshield as the raincoat collapses into empty air.'
    },
    {
      id: 'lineman',
      name: 'Arthur Cole',
      epithet: 'MILE-9 RADIO LINEMAN',
      destIndex: 4, // KRVN Radio
      color: '#ff9452',
      coatColor: '#40343a',
      hairColor: '#241a1e',
      style: 'broadcast',
      alignment: 'omen',
      freq: 77.2,
      cash: 95,
      xp: 70,
      prop: 'sparks',
      pickupLine: 'Tower transformer blew at two thirteen. Get me to K R V N before the backup loop collapses.',
      rideLines: [
        'Your dashboard needle is climbing... high voltage in the cabin.',
        'Evelyn locked the booth from the inside. She never stopped transmitting.',
        'I can see the red mast blinking through the mist. Almost there.'
      ],
      dropLine: 'Circuit grounded. Your ward coil is fully charged — watch the frequencies.',
      passLine: 'Dead air on sixty six point six... dead air all night...',
      ejectLine: 'A snap of ozone clears the cabin as Arthur flickers out in amber sparks.'
    },
    {
      id: 'toll',
      name: 'The Toll Collector',
      epithet: 'FACELESS PASSENGER',
      destIndex: 3, // Mercy Chapel
      color: '#ff4b55',
      coatColor: '#1a1520',
      hairColor: '#09070c',
      style: 'spiritbox',
      alignment: 'malevolent',
      freq: 89.6,
      cash: 110,
      xp: 80,
      prop: 'hat',
      pickupLine: 'Nice coupe, driver. Take me to Mercy Chapel... or pay the toll in warm breath.',
      rideLines: [
        'Why are your hands shaking on the wheel? I am sitting right beside you.',
        'The speedometer says seventy, yet the milestones never move.',
        'Do not reach for the salt ward... let the engine stall in the dark.'
      ],
      dropLine: 'Chapel bells shatter the faceless rider into ash on the gravel!',
      passLine: 'Check your rearview mirror, driver... I never stay on the shoulder.',
      ejectLine: 'The salt ward erupts — the Toll Collector shrieks and vanishes into the fog!'
    },
    {
      id: 'choirgirl',
      name: 'Lydia Bell',
      epithet: 'ROOM 13 ECHO',
      destIndex: 0, // Blue Moon Motel
      color: '#c79eff',
      coatColor: '#4c3e68',
      hairColor: '#1d1628',
      style: 'whisper',
      alignment: 'benevolent',
      freq: 51.9,
      cash: 65,
      xp: 50,
      prop: 'key',
      pickupLine: 'I left the neon humming at Blue Moon Motel... please, take me back to Room Thirteen.',
      rideLines: [
        'The vacancy sign blinks in code if you watch it from the shoulder.',
        'Your sister stopped by the office hours ago. She had your eyes.',
        'Turn in under the pink neon... I can rest now.'
      ],
      dropLine: 'Room Thirteen is quiet tonight. Rest easy, driver — your wounds are mended.',
      passLine: 'The pink neon is still buzzing all alone...',
      ejectLine: 'A soft chime lingers on the passenger seat as Lydia fades away.'
    }
  ];

  // --- Runtime State ---
  var roadsideList = []; // Active roadside 3D encounters (max 2)
  var activePassenger = null; // Currently riding inside the coupe
  var spawnTimer = 4.0; // First roadside encounter appears quickly once driving
  var rideWhisperTimer = 6.0;
  var drainTick = 0;
  var nearbyEncounter = null;
  var subTimer = 0;
  var nextProfileCursor = Math.floor(Math.random() * HITCHHIKERS.length);

  // 3D cabin passenger rig (child of `chassis`)
  var cabinRig = null;
  var cabinLight = null;
  var cabinHead = null;
  var cabinGlow = null;
  var cabinMats = [];

  // Cached DOM references
  var promptEl = null;
  var passengerEl = null;
  var subEl = null;
  var lastPromptKey = '';
  var lastPassengerKey = '';

  // Ensure saved stats fields exist
  function ensureStats() {
    if (typeof s.hitchCount !== 'number') s.hitchCount = 0;
    if (typeof s.hitchBanish !== 'number') s.hitchBanish = 0;
  }

  function hasGarageSigil() {
    try {
      if (typeof window.__getCarCustomSummary === 'function') {
        var cs = window.__getCarCustomSummary();
        return !!(cs && cs.decalName && cs.decalName !== 'No Decal');
      }
    } catch (_) {}
    return false;
  }

  function triggerHaptic(kind) {
    try {
      if (window.BlacktopAndroid && typeof window.BlacktopAndroid.haptic === 'function') {
        window.BlacktopAndroid.haptic(kind);
      }
    } catch (_) {}
  }

  function speakHitchhiker(speaker, text, style, color) {
    var muted = !!(window.__blacktop && window.__blacktop._muted);
    window.__voiceActiveUntil = performance.now() + Math.min(7200, Math.max(2800, text.length * 64));

    showSubtitle(speaker, text, color);

    if (!muted) {
      var usedNative = false;
      try {
        if (window.BlacktopAndroid && typeof window.BlacktopAndroid.speakVoice === 'function') {
          usedNative = !!window.BlacktopAndroid.speakVoice(text, style || 'whisper');
        }
      } catch (_) {}
      if (!usedNative) {
        tone(style === 'spiritbox' ? 190 : 320, 0.45, style === 'spiritbox' ? 95 : 185);
      }
    }
  }

  function showSubtitle(speaker, text, color) {
    ensureUi();
    if (!subEl) return;
    subEl.innerHTML = '<b style="color:' + (color || '#c79eff') + '">HITCHHIKER · ' + speaker.toUpperCase() + '</b><span>“' + text + '”</span>';
    subEl.classList.add('show');
    subTimer = 5.4;
  }

  // --- Build 3D Roadside Hitchhiker Model ---
  function buildHitchhikerMesh(profile) {
    var root = new T.Group();
    var bodyMat = new T.MeshStandardMaterial({
      color: profile.coatColor,
      emissive: profile.color,
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 0.82,
      roughness: 0.7
    });
    var headMat = new T.MeshStandardMaterial({
      color: '#dce8f2',
      emissive: profile.color,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.88,
      roughness: 0.55
    });
    var eyeMat = new T.MeshBasicMaterial({
      color: profile.alignment === 'malevolent' ? '#ff3b4a' : '#e8ffff'
    });

    // Lower silhouette (coat / dress)
    var skirt = new T.Mesh(cone, bodyMat);
    skirt.scale.set(0.42, 1.15, 0.32);
    skirt.position.set(0, 0.62, 0);
    root.add(skirt);

    // Torso
    var torso = new T.Mesh(cube, bodyMat);
    torso.scale.set(0.42, 0.56, 0.24);
    torso.position.set(0, 1.24, 0);
    root.add(torso);

    // Head group (turns toward approaching coupe)
    var headGrp = new T.Group();
    headGrp.position.set(0, 1.66, 0);
    var head = new T.Mesh(ball, headMat);
    head.scale.set(0.16, 0.19, 0.16);
    headGrp.add(head);

    // Glowing eerie eyes facing +Z
    var eyeL = new T.Mesh(ball, eyeMat);
    eyeL.scale.set(0.028, 0.024, 0.024);
    eyeL.position.set(-0.055, 0.02, 0.135);
    var eyeR = eyeL.clone();
    eyeR.position.x = 0.055;
    headGrp.add(eyeL, eyeR);

    // Persona props
    if (profile.prop === 'hat') {
      var hatMat = new T.MeshStandardMaterial({ color: '#110d16', roughness: 0.8 });
      var brim = new T.Mesh(cyl, hatMat);
      brim.scale.set(0.32, 0.03, 0.32);
      brim.position.set(0, 0.13, 0);
      var crown = new T.Mesh(cyl, hatMat);
      crown.scale.set(0.16, 0.19, 0.16);
      crown.position.set(0, 0.23, 0);
      headGrp.add(brim, crown);
    } else if (profile.prop === 'veil') {
      var veilMat = additive('#c7f8ff', 0.32);
      var veil = new T.Mesh(cone, veilMat);
      veil.scale.set(0.28, 0.45, 0.28);
      veil.position.set(0, -0.02, -0.06);
      headGrp.add(veil);
    } else if (profile.prop === 'lantern') {
      var hood = new T.Mesh(cone, bodyMat);
      hood.scale.set(0.22, 0.24, 0.22);
      hood.position.set(0, 0.12, -0.02);
      headGrp.add(hood);
    }
    root.add(headGrp);

    // Left arm (holding prop or resting)
    var leftArm = new T.Group();
    leftArm.position.set(-0.26, 1.44, 0);
    var laMesh = new T.Mesh(cube, bodyMat);
    laMesh.scale.set(0.11, 0.56, 0.11);
    laMesh.position.set(0, -0.26, 0);
    leftArm.add(laMesh);
    var propGlow = null;
    if (profile.prop === 'lantern') {
      var lan = new T.Mesh(cyl, new T.MeshBasicMaterial({ color: '#7dfcff' }));
      lan.scale.set(0.08, 0.18, 0.08);
      lan.position.set(0, -0.58, 0.08);
      leftArm.add(lan);
      propGlow = glow(leftArm, 0, -0.58, 0.08, 1.4, 1.4, '#6bb8ff', 0.6);
    } else if (profile.prop === 'sparks') {
      propGlow = glow(leftArm, 0, -0.52, 0.05, 1.2, 1.2, '#ff8942', 0.55);
    } else if (profile.prop === 'key') {
      propGlow = glow(leftArm, 0, -0.52, 0.06, 1.1, 1.1, '#d6b4ff', 0.52);
    }
    root.add(leftArm);

    // Right arm — animated outstretched hitchhiking thumb arm!
    var hitchArm = new T.Group();
    hitchArm.position.set(0.25, 1.44, 0.03);
    var raMesh = new T.Mesh(cube, bodyMat);
    raMesh.scale.set(0.11, 0.54, 0.11);
    raMesh.position.set(0, -0.22, 0);
    var thumb = new T.Mesh(cube, headMat);
    thumb.scale.set(0.055, 0.12, 0.055);
    thumb.position.set(0, -0.46, 0.06);
    hitchArm.add(raMesh, thumb);
    hitchArm.rotation.set(-0.95, 0, 0.52);
    root.add(hitchArm);

    // Spectral aura ring on the shoulder gravel + misty glow beacon
    var ringMat = additive(profile.color, 0.42);
    var ringMesh = new T.Mesh(new T.TorusGeometry(0.95, 0.035, 6, 36), ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.08;
    root.add(ringMesh);

    var mistGlow = glow(root, 0, 1.35, 0, 2.8, 3.6, profile.color, 0.34);

    return {
      root: root,
      headGrp: headGrp,
      hitchArm: hitchArm,
      ringMesh: ringMesh,
      ringMat: ringMat,
      mistGlow: mistGlow,
      propGlow: propGlow,
      mats: [bodyMat, headMat]
    };
  }

  // --- Build 3D Passenger Silhouette Inside the Coupe Cabin ---
  function ensureCabinRig() {
    if (cabinRig || typeof chassis === 'undefined') return;
    cabinRig = new T.Group();
    // Passenger seat inside the Nightfall coupe (right of driver)
    cabinRig.position.set(0.42, 0.62, 0.16);

    var coatMat = new T.MeshStandardMaterial({
      color: '#bfe8ff',
      emissive: '#7dfcff',
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.62,
      roughness: 0.5
    });
    var headMat = new T.MeshStandardMaterial({
      color: '#e6f6ff',
      emissive: '#7dfcff',
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      roughness: 0.4
    });
    cabinMats = [coatMat, headMat];

    var torso = new T.Mesh(cone, coatMat);
    torso.scale.set(0.28, 0.58, 0.24);
    torso.position.set(0, 0.26, 0);
    cabinRig.add(torso);

    cabinHead = new T.Group();
    cabinHead.position.set(0, 0.64, -0.02);
    var hSphere = new T.Mesh(ball, headMat);
    hSphere.scale.set(0.13, 0.15, 0.13);
    cabinHead.add(hSphere);

    var eyeM = new T.MeshBasicMaterial({ color: '#ffffff' });
    var e1 = new T.Mesh(ball, eyeM);
    e1.scale.set(0.02, 0.018, 0.018);
    e1.position.set(-0.045, 0.01, -0.11);
    var e2 = e1.clone();
    e2.position.x = 0.045;
    cabinHead.add(e1, e2);
    cabinRig.add(cabinHead);

    cabinGlow = glow(cabinRig, 0, 0.48, 0, 1.3, 1.5, '#7dfcff', 0.35);
    cabinLight = new T.PointLight(0x7dfcff, 0, 3.2, 2);
    cabinLight.position.set(0.32, 1.28, -0.05);

    chassis.add(cabinRig);
    chassis.add(cabinLight);
    cabinRig.visible = false;
  }

  function applyCabinTheme(profile) {
    ensureCabinRig();
    if (!cabinRig) return;
    if (!profile) {
      cabinRig.visible = false;
      if (cabinLight) cabinLight.intensity = 0;
      return;
    }
    cabinRig.visible = true;
    var col = new T.Color(profile.color);
    for (var i = 0; i < cabinMats.length; i++) {
      cabinMats[i].emissive.copy(col);
      cabinMats[i].color.set(i === 0 ? profile.coatColor : '#eef6ff');
    }
    if (cabinGlow) cabinGlow.material.color.copy(col);
    if (cabinLight) {
      cabinLight.color.copy(col);
      cabinLight.intensity = profile.alignment === 'malevolent' ? 1.55 : 0.95;
    }
  }

  // --- Pick Safe Highway Shoulder Coordinates Ahead of Player ---
  function pickShoulderSpot(preferAhead) {
    var sn = Math.sin(s.drive ? s.ca : s.yaw);
    var cs = Math.cos(s.drive ? s.ca : s.yaw);
    var px = s.drive ? s.cx : s.x;
    var pz = s.drive ? s.cz : s.z;

    for (var attempt = 0; attempt < 16; attempt++) {
      var alongX = preferAhead && attempt < 8 ? (Math.abs(sn) > Math.abs(cs)) : (Math.random() > 0.5);
      var roadCoord;
      var distAhead = (preferAhead && attempt < 8) ? (38 + Math.random() * 44) : (60 + Math.random() * 140);
      var x, z, faceYaw;

      if (alongX) {
        // Driving east/west along a horizontal road (z = road)
        roadCoord = clamp(Math.round(pz / 120) * 120, -240, 240);
        if (!preferAhead || attempt >= 8) roadCoord = roads[Math.floor(Math.random() * roads.length)];
        var dirX = (preferAhead && attempt < 8) ? (sn >= 0 ? 1 : -1) : (Math.random() > 0.5 ? 1 : -1);
        x = clamp(px + dirX * distAhead, -256, 256);
        var shoulderSideZ = dirX > 0 ? 1 : -1;
        z = roadCoord + shoulderSideZ * 6.55;
        faceYaw = shoulderSideZ > 0 ? Math.PI : 0;
      } else {
        // Driving north/south along a vertical road (x = road)
        roadCoord = clamp(Math.round(px / 120) * 120, -240, 240);
        if (!preferAhead || attempt >= 8) roadCoord = roads[Math.floor(Math.random() * roads.length)];
        var dirZ = (preferAhead && attempt < 8) ? (-cs >= 0 ? 1 : -1) : (Math.random() > 0.5 ? 1 : -1);
        z = clamp(pz + dirZ * distAhead, -256, 256);
        var shoulderSideX = dirZ > 0 ? -1 : 1;
        x = roadCoord + shoulderSideX * 6.55;
        faceYaw = shoulderSideX > 0 ? -Math.PI / 2 : Math.PI / 2;
      }

      // Avoid intersections, buildings, landmarks, and other hitchhikers
      if (alongX && near(x) < 18) continue;
      if (!alongX && near(z) < 18) continue;
      if (d({ x: x, z: z }, s) < 22) continue;
      if (places.some(function (p) { return d(p, { x: x, z: z }) < 24; })) continue;
      if (blocks.some(function (b) { return Math.abs(b.x - x) < b.w + 3 && Math.abs(b.z - z) < b.l + 3; })) continue;
      if (roadsideList.some(function (h) { return d(h, { x: x, z: z }) < 48; })) continue;

      return { x: x, z: z, faceYaw: faceYaw };
    }
    return null;
  }

  function spawnHitchhiker(preferAhead, forcedProfile) {
    if (activePassenger) return null;
    if (roadsideList.length >= 2) {
      disposeRoadside(roadsideList.shift());
    }
    var spot = pickShoulderSpot(!!preferAhead);
    if (!spot) return null;

    var profile = forcedProfile;
    if (!profile) {
      for (var tries = 0; tries < HITCHHIKERS.length; tries++) {
        var cand = HITCHHIKERS[nextProfileCursor % HITCHHIKERS.length];
        nextProfileCursor++;
        if (!roadsideList.some(function (h) { return h.profile.id === cand.id; })) {
          profile = cand;
          break;
        }
      }
    }
    if (!profile) profile = HITCHHIKERS[0];

    var rig = buildHitchhikerMesh(profile);
    rig.root.position.set(spot.x, 0.04, spot.z);
    rig.root.rotation.y = spot.faceYaw;
    scene.add(rig.root);

    var entry = {
      id: profile.id + '_' + Date.now(),
      profile: profile,
      x: spot.x,
      z: spot.z,
      faceYaw: spot.faceYaw,
      rig: rig,
      life: 140,
      greeted: false,
      dismissed: false
    };
    roadsideList.push(entry);
    return entry;
  }

  function disposeRoadside(entry) {
    if (!entry) return;
    try {
      scene.remove(entry.rig.root);
    } catch (_) {}
  }

  // --- Encounter Interactions: Pick Up, Pass By, Drop Off, Ward/Eject ---
  function pickUpHitchhiker(entry) {
    if (!entry || activePassenger) return;
    ensureStats();

    if (!s.drive) {
      note('Get inside the coupe first to pick up ' + entry.profile.name, 2.8);
      return;
    }

    // Slow coupe smoothly as the ghostly door opens and shuts
    velocity *= 0.22;
    hlT = 0.55;
    tone(140, 0.35, 68);
    triggerHaptic('medium');

    // Particle wisp at pickup spot
    for (var i = 0; i < 6; i++) {
      puff(
        entry.x, 0.9 + Math.random() * 0.8, entry.z,
        (Math.random() - 0.5) * 1.8, 0.7 + Math.random() * 1.2, (Math.random() - 0.5) * 1.8,
        0.55, 0.35, 1.5, 0.26, entry.profile.color
      );
    }

    disposeRoadside(entry);
    roadsideList = roadsideList.filter(function (h) { return h !== entry; });
    nearbyEncounter = null;

    activePassenger = {
      profile: entry.profile,
      dest: places[entry.profile.destIndex] || places[0],
      lineIndex: 0,
      elapsed: 0,
      sigilProtected: hasGarageSigil()
    };
    rideWhisperTimer = 7.5;
    drainTick = 0;

    applyCabinTheme(entry.profile);
    speakHitchhiker(entry.profile.name, entry.profile.pickupLine, entry.profile.style, entry.profile.color);

    var destName = activePassenger.dest ? activePassenger.dest.name : 'Destination';
    if (entry.profile.alignment === 'malevolent') {
      note('HOSTILE RIDER · Drive to ' + destName + ' or tap WARD / EJECT!', 4.2);
    } else {
      note('Passenger aboard · Take ' + entry.profile.name + ' to ' + destName, 4.0);
    }
  }

  function passByHitchhiker(entry) {
    if (!entry) return;
    entry.dismissed = true;
    nearbyEncounter = null;
    speakHitchhiker(entry.profile.name, entry.profile.passLine, entry.profile.style, entry.profile.color);

    // Passing by the Toll Collector triggers a sudden rearview mirror haunt!
    if (entry.profile.alignment === 'malevolent' && s.drive) {
      mirrorGhostOn = 2.6;
      hlT = 0.75;
      tone(290, 0.55, 90);
      triggerHaptic('heavy');
    }

    for (var i = 0; i < 5; i++) {
      puff(
        entry.x, 1.1, entry.z,
        (Math.random() - 0.5) * 2.2, 1.0, (Math.random() - 0.5) * 2.2,
        0.55, 0.3, 1.4, 0.24, entry.profile.color
      );
    }
    disposeRoadside(entry);
    roadsideList = roadsideList.filter(function (h) { return h !== entry; });
  }

  function completeDropOff() {
    if (!activePassenger) return;
    ensureStats();
    var p = activePassenger.profile;
    var dest = activePassenger.dest;

    activePassenger = null;
    applyCabinTheme(null);
    s.hitchCount++;

    // Vanishing burst beside the coupe
    var bx = s.cx + Math.cos(s.ca) * 2.2;
    var bz = s.cz + Math.sin(s.ca) * 2.2;
    if (typeof burstAt === 'function') burstAt(bx, bz, p.color);
    for (var i = 0; i < 7; i++) {
      puff(
        bx, 0.9 + Math.random() * 0.9, bz,
        (Math.random() - 0.5) * 2.8, 0.8 + Math.random() * 1.8, (Math.random() - 0.5) * 2.8,
        0.7, 0.4, 1.7, 0.3, p.color
      );
    }

    // Persona-specific supernatural perk
    var bonusNote = '';
    if (p.id === 'clara') {
      s.hp = Math.min(100, s.hp + 20);
      bonusNote = ' · +20 HP';
    } else if (p.id === 'drifter') {
      scanTime = 8.5;
      bonusNote = ' · TRACES REVEALED';
    } else if (p.id === 'lineman') {
      charge = 0;
      bonusNote = ' · WARD CHARGED';
    } else if (p.id === 'choirgirl') {
      s.hp = 100;
      bonusNote = ' · FULL HEALTH';
    } else if (p.id === 'toll') {
      s.hitchBanish++;
      bonusNote = ' · CHAPEL BANISH';
    }

    reward(p.xp, p.cash);
    triggerHaptic('heavy');
    speakHitchhiker(p.name, p.dropLine, p.style, p.color);
    note(p.name + ' departed at ' + dest.name + ' · +$' + p.cash + bonusNote, 4.5);
    spawnTimer = 18 + Math.random() * 16;
    save();
  }

  function ejectOrBanishPassenger() {
    if (!activePassenger) return;
    ensureStats();
    var p = activePassenger.profile;
    var sigil = hasGarageSigil();

    activePassenger = null;
    applyCabinTheme(null);

    var bx = s.cx + Math.cos(s.ca) * 2.4;
    var bz = s.cz + Math.sin(s.ca) * 2.4;
    if (typeof burstAt === 'function') burstAt(bx, bz, sigil ? '#7dfcff' : p.color);
    tone(sigil ? 135 : 220, 0.55, sigil ? 820 : 95);
    triggerHaptic('impact');
    hlT = 0.45;

    if (p.alignment === 'malevolent') {
      s.hitchBanish++;
      var bonusCash = sigil ? 120 : 90;
      var bonusXp = sigil ? 80 : 60;
      reward(bonusXp, bonusCash);
      speakHitchhiker(p.name, p.ejectLine, 'spiritbox', '#7dfcff');
      note((sigil ? 'SIGIL WARD BANISH! ' : 'SALT WARD BANISH! ') + '+$' + bonusCash + ' · +' + bonusXp + ' XP', 4.5);
    } else {
      speakHitchhiker(p.name, p.ejectLine, p.style, p.color);
      note(p.name + ' left the coupe and vanished into the mist.', 3.2);
    }

    spawnTimer = 16 + Math.random() * 14;
    save();
  }

  // --- HUD Elements ---
  function ensureUi() {
    var hud = $('hud');
    if (!hud) return;

    if (!promptEl) {
      promptEl = document.createElement('div');
      promptEl.id = 'hitch-prompt';
      promptEl.innerHTML =
        '<div class="hp-head"><i id="hp-dot"></i><div class="hp-meta"><b id="hp-name"></b><small id="hp-sub"></small></div></div>' +
        '<div class="hp-btns">' +
        '<button id="hp-pick" class="gold">PICK UP</button>' +
        '<button id="hp-pass">PASS BY</button>' +
        '</div>';
      hud.appendChild(promptEl);

      $('hp-pick').addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (nearbyEncounter) pickUpHitchhiker(nearbyEncounter);
      });
      $('hp-pass').addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (nearbyEncounter) passByHitchhiker(nearbyEncounter);
      });
    }

    if (!passengerEl) {
      passengerEl = document.createElement('div');
      passengerEl.id = 'hitch-hud';
      passengerEl.innerHTML =
        '<div class="hh-row"><i id="hh-dot"></i><div class="hh-info"><b id="hh-name"></b><span id="hh-dest"></span></div>' +
        '<button id="hh-act">EJECT</button></div>';
      hud.appendChild(passengerEl);

      $('hh-act').addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (!activePassenger) return;
        var dist = d(activePassenger.dest, s);
        if (dist <= 26) {
          completeDropOff();
        } else {
          ejectOrBanishPassenger();
        }
      });
    }

    if (!subEl) {
      subEl = document.createElement('div');
      subEl.id = 'hitch-sub';
      hud.appendChild(subEl);
    }
  }

  function updateHud() {
    ensureUi();
    if (!promptEl || !passengerEl) return;

    // Hide overlays on title or garage/modal
    var hidden = title || paused || !!window.__garageActive;
    if (hidden) {
      promptEl.classList.remove('open');
      passengerEl.classList.remove('open');
      return;
    }

    // 1. Roadside pickup prompt
    if (nearbyEncounter && !activePassenger) {
      var p = nearbyEncounter.profile;
      var dest = places[p.destIndex];
      var pk = p.id + '|' + (s.drive ? '1' : '0');
      if (pk !== lastPromptKey) {
        lastPromptKey = pk;
        $('hp-dot').style.background = p.color;
        $('hp-dot').style.boxShadow = '0 0 10px ' + p.color;
        $('hp-name').textContent = p.name + ' · ' + p.epithet;
        $('hp-sub').textContent = (p.alignment === 'malevolent' ? 'UNSTABLE PRESENCE · ' : 'WANTS RIDE TO ') + (dest ? dest.name.toUpperCase() : 'HIGHWAY');
        $('hp-pick').textContent = s.drive ? 'PICK UP' : 'ENTER CAR';
      }
      promptEl.classList.add('open');
    } else {
      promptEl.classList.remove('open');
      lastPromptKey = '';
    }

    // 2. Active passenger telemetry pill
    if (activePassenger) {
      var ap = activePassenger.profile;
      var dist = Math.round(d(activePassenger.dest, s));
      var canDrop = dist <= 26;
      var hostile = ap.alignment === 'malevolent';
      var key = ap.id + '|' + dist + '|' + (canDrop ? '1' : '0') + '|' + (activePassenger.sigilProtected ? 's' : 'n');
      if (key !== lastPassengerKey) {
        lastPassengerKey = key;
        $('hh-dot').style.background = ap.color;
        $('hh-dot').style.boxShadow = '0 0 9px ' + ap.color;
        $('hh-name').textContent = ap.name.toUpperCase() + (hostile ? (activePassenger.sigilProtected ? ' · SIGIL SHIELD' : ' · DRAINING HP') : ' · ABOARD');
        $('hh-dest').textContent = activePassenger.dest.name + ' · ' + dist + ' m';
        var btn = $('hh-act');
        btn.textContent = canDrop ? 'DROP OFF' : (hostile ? 'WARD' : 'EJECT');
        btn.className = canDrop ? 'gold' : (hostile ? 'danger' : '');
        passengerEl.classList.toggle('hostile', hostile);
      }
      passengerEl.classList.add('open');
    } else {
      passengerEl.classList.remove('open');
      lastPassengerKey = '';
    }
  }

  // --- Main Per-Frame Tick ---
  function tickHitchhikers(dt) {
    ensureStats();
    ensureCabinRig();

    // Subtitle fade timer
    if (subTimer > 0) {
      subTimer -= dt;
      if (subTimer <= 0 && subEl) subEl.classList.remove('show');
    }

    if (title || paused || window.__garageActive) {
      updateHud();
      return;
    }

    // 1. Natural roadside spawning along the Devil's Highway
    if (!activePassenger) {
      spawnTimer -= dt * (s.drive ? 1.35 : 0.45);
      if (spawnTimer <= 0 && roadsideList.length < 2) {
        var spawned = spawnHitchhiker(s.drive, null);
        spawnTimer = spawned ? (26 + Math.random() * 20) : 6;
      }
    }

    // 2. Animate roadside figures & check car proximity
    nearbyEncounter = null;
    var nearestDist = 999;
    var toRemove = [];

    for (var i = 0; i < roadsideList.length; i++) {
      var h = roadsideList[i];
      h.life -= dt;
      var dist = d(h, s);

      // Despawn if expired or left far behind (> 230m)
      if (h.life <= 0 || dist > 235) {
        toRemove.push(h);
        continue;
      }

      // Eerie shoulder animation: gentle hover/shiver, beckoning hitchhiking arm, head tracking coupe
      var rig = h.rig;
      rig.root.position.y = 0.04 + Math.sin(time * 2.4 + i * 1.7) * 0.04;
      rig.ringMesh.rotation.z = time * 1.1;
      var pulse = 0.55 + 0.45 * Math.sin(time * 4.2 + i);
      rig.ringMat.opacity = 0.24 + pulse * 0.28;
      rig.mistGlow.material.opacity = 0.22 + pulse * 0.22;

      // Flickering ghostly translucency
      var ghostAlpha = 0.72 + Math.sin(time * 11 + i * 3) * 0.1;
      for (var m = 0; m < rig.mats.length; m++) rig.mats[m].opacity = ghostAlpha;

      // Turn head toward approaching player & wave thumb arm higher when headlights sweep near
      var angleToPlayer = Math.atan2(s.x - h.x, s.z - h.z);
      var relYaw = Math.atan2(Math.sin(angleToPlayer - h.faceYaw), Math.cos(angleToPlayer - h.faceYaw));
      rig.headGrp.rotation.y = clamp(relYaw, -1.1, 1.1);
      var waveAmp = dist < 40 ? 0.28 : 0.08;
      rig.hitchArm.rotation.x = -0.95 - (dist < 40 ? 0.35 : 0) + Math.sin(time * (dist < 40 ? 5.2 : 2.1)) * waveAmp;
      if (rig.propGlow) rig.propGlow.material.opacity = 0.4 + 0.3 * Math.sin(time * 7.5);

      // Headlight flicker & chime when first entering beam range
      if (s.drive && dist < 36 && !h.greeted) {
        h.greeted = true;
        hlT = Math.max(hlT, 0.32);
        tone(h.profile.alignment === 'malevolent' ? 118 : 340, 0.35, 190);
        note('Figure on the shoulder ahead · ' + h.profile.name, 2.8);
        triggerHaptic('light');
      }

      // Track closest interactive hitchhiker
      if (!activePassenger && dist < (s.drive ? 22 : 12) && dist < nearestDist) {
        nearestDist = dist;
        nearbyEncounter = h;
      }
    }

    for (var r = 0; r < toRemove.length; r++) {
      disposeRoadside(toRemove[r]);
      roadsideList = roadsideList.filter(function (item) { return item !== toRemove[r]; });
    }

    // 3. Active Passenger Inside the Coupe
    if (activePassenger) {
      var ap = activePassenger.profile;
      activePassenger.elapsed += dt;
      activePassenger.sigilProtected = hasGarageSigil();

      // Animate 3D passenger silhouette in the right cabin seat
      if (cabinRig) {
        cabinRig.visible = true;
        cabinRig.position.y = 0.62 + Math.sin(time * 2.8) * 0.025;
        if (cabinHead) {
          // Periodically turns head to stare at the driver in Dashboard Cam!
          var stare = Math.sin(time * 0.7) > 0.25 ? -0.78 : -0.18;
          cabinHead.rotation.y += (stare - cabinHead.rotation.y) * Math.min(1, dt * 3.5);
        }
        if (cabinLight) {
          var flick = ap.alignment === 'malevolent' ? (0.7 + Math.sin(time * 21) * 0.55) : (0.8 + Math.sin(time * 3.4) * 0.2);
          cabinLight.intensity = (ap.alignment === 'malevolent' ? 1.45 : 0.9) * flick;
        }
      }

      // Mid-ride whispers
      rideWhisperTimer -= dt;
      if (rideWhisperTimer <= 0) {
        var line = ap.rideLines[activePassenger.lineIndex % ap.rideLines.length];
        activePassenger.lineIndex++;
        speakHitchhiker(ap.name, line, ap.style, ap.color);
        hlT = Math.max(hlT, 0.28);
        rideWhisperTimer = 8.5 + Math.random() * 4.5;
      }

      // Unique car interactions while driving
      if (s.drive) {
        if (ap.id === 'drifter' && Math.abs(velocity) > 25) {
          // Subtle spectral steering tug if speeding over ~55 MPH
          s.ca += Math.sin(time * 3.2) * dt * 0.22;
        } else if (ap.id === 'lineman') {
          // Periodic headlight voltage stutter
          if (Math.sin(time * 4.7) > 0.94) hlT = Math.max(hlT, 0.16);
        } else if (ap.alignment === 'malevolent') {
          // Toll Collector drains driver health & pulses red flash
          drainTick += dt;
          var drainRate = activePassenger.sigilProtected ? 1.4 : 3.2;
          if (drainTick >= 1.0) {
            drainTick -= 1.0;
            s.hp = Math.max(12, Math.round(s.hp - drainRate));
            hurt = Math.max(hurt, 0.44);
            hlT = Math.max(hlT, 0.22);
            triggerHaptic('light');
          }
        }
      }

      // Arrival check at destination landmark
      var destDist = d(activePassenger.dest, s);
      if (destDist < 17 && Math.abs(velocity) < 13) {
        completeDropOff();
      }
    }

    updateHud();
  }

  // Keyboard shortcuts: H = Pick up / Drop off, Space while driving = Ward/Eject passenger
  window.addEventListener('keydown', function (ev) {
    if (title || paused || window.__garageActive) return;
    var k = ev.key.toLowerCase();
    if (k === 'h') {
      if (activePassenger) {
        if (d(activePassenger.dest, s) <= 26) completeDropOff();
        else ejectOrBanishPassenger();
      } else if (nearbyEncounter) {
        pickUpHitchhiker(nearbyEncounter);
      }
    } else if (k === ' ' && s.drive && activePassenger) {
      ev.preventDefault();
      ejectOrBanishPassenger();
    }
  });

  // Expose hooks for app.js loop, spectral radar, and Android Field Console bridge
  window.__hitchTick = tickHitchhikers;

  window.__hitchRadarData = function () {
    return {
      roadside: roadsideList.map(function (h) {
        return {
          x: h.x,
          z: h.z,
          color: h.profile.color,
          freq: h.profile.freq,
          malevolent: h.profile.alignment === 'malevolent',
          name: h.profile.name
        };
      }),
      passenger: activePassenger ? {
        name: activePassenger.profile.name,
        color: activePassenger.profile.color,
        freq: activePassenger.profile.freq,
        malevolent: activePassenger.profile.alignment === 'malevolent',
        destX: activePassenger.dest.x,
        destZ: activePassenger.dest.z,
        destName: activePassenger.dest.name
      } : null
    };
  };

  window.__summonHitchhiker = function () {
    if (title) return false;
    if (activePassenger) {
      note(activePassenger.profile.name + ' is already riding in your coupe.', 3.0);
      return false;
    }
    var h = spawnHitchhiker(true, null);
    if (h) {
      hlT = Math.max(hlT, 0.4);
      tone(280, 0.35, 160);
      note('Paranormal hitchhiker spotted on the shoulder ahead · ' + h.profile.name, 4.0);
      triggerHaptic('medium');
      return true;
    }
    note('Drive onto the highway to encounter a hitchhiker.', 3.0);
    return false;
  };

  window.__getHitchSummary = function () {
    ensureStats();
    return {
      activePassenger: activePassenger ? activePassenger.profile.name : '',
      passengerDest: activePassenger ? activePassenger.dest.name : '',
      passengerHostile: !!(activePassenger && activePassenger.profile.alignment === 'malevolent'),
      roadsideCount: roadsideList.length,
      hitchCount: s.hitchCount || 0,
      hitchBanish: s.hitchBanish || 0
    };
  };
})();
