(function () {
  'use strict';

  // --- 4 Back-Seat Spectral Hitchhiker Apparitions ---
  var BACKSEAT_SPIRITS = [
    {
      id: 'bride',
      name: 'The Backseat Bride',
      epithet: 'FROST ON THE REAR GLASS',
      color: '#7dfcff',
      coatColor: '#c4f0f8',
      hairColor: '#171c2b',
      prop: 'veil',
      style: 'whisper',
      hostile: false,
      xp: 75,
      cash: 85,
      appearLine: 'You left the rear door unlocked at mile marker nine... do not stop the car.',
      listenLines: [
        'My veil is frozen to the rear window... listen to the static between the pines.',
        'I waited at Blackpine gate until two thirteen. Only your headlights ever came back.',
        'Thank you for listening, driver... the highway remembers those who do not flee.'
      ],
      lookBackLine: 'Keep your eyes on the blacktop... looking back only lets the cold in deeper.',
      departLine: 'Frost melts from the back glass as a pale hand fades against the headrest.',
      wardLine: 'Cyan salt sparks tear across the back bench — the Bride dissolves into icy mist!'
    },
    {
      id: 'watcher',
      name: 'Mile-9 Static Watcher',
      epithet: 'CARRIER WAVE SHADOW',
      color: '#ff9452',
      coatColor: '#362b33',
      hairColor: '#1b1419',
      prop: 'sparks',
      style: 'broadcast',
      hostile: false,
      xp: 80,
      cash: 95,
      appearLine: 'Sixty six point six... I climbed in while your radio was sweeping dead air.',
      listenLines: [
        'Can you feel the voltage humming behind your seat? The tower is still calling.',
        'Evelyn hid the master tape past the creek bridge... follow the cyan traces.',
        'Signal clear. Your scanner frequency just locked onto the Hollow County grid.'
      ],
      lookBackLine: 'Do not turn around — my face is only static when the cabin light hits it.',
      departLine: 'A soft crackle of ozone clears the rear seat as the Watcher slips back into the radio.',
      wardLine: 'Your salt ward grounds the back-seat surge in a shower of amber sparks!'
    },
    {
      id: 'drowned',
      name: 'The Creek Passenger',
      epithet: 'WET FOOTPRINTS BEHIND YOU',
      color: '#58c4ff',
      coatColor: '#8d7a36',
      hairColor: '#111822',
      prop: 'lantern',
      style: 'whisper',
      hostile: false,
      xp: 75,
      cash: 90,
      appearLine: 'Water is dripping onto your back floorboards... I never made it across the bridge.',
      listenLines: [
        'Turn the heater up... my raincoat still smells like Hollow Creek mud.',
        'Something stands beneath the wooden planks whenever the fog rolls off the river.',
        'You stayed steady on the wheel... let my lantern light the hidden traces ahead.'
      ],
      lookBackLine: 'Watch the rearview mirror... you can see the creek water pooling behind your seat.',
      departLine: 'The dripping stops suddenly; only a faint teal sheen remains on the rear cushion.',
      wardLine: 'A flash of salt light evaporates the river mist from the back cabin!'
    },
    {
      id: 'witness',
      name: 'The 2:13 AM Rider',
      epithet: 'UNINVITED BACK-SEAT SHADE',
      color: '#ff4b6a',
      coatColor: '#17121e',
      hairColor: '#08060c',
      prop: 'hat',
      style: 'spiritbox',
      hostile: true,
      xp: 95,
      cash: 120,
      appearLine: 'Do not look in the rearview mirror... I have been riding in your back seat for miles.',
      listenLines: [
        'Your pulse is loud in the quiet cabin... lean closer and hear what the highway wants.',
        'Every driver who passes the burned tower owes a fare before sunrise.',
        'Steady nerves, driver... few endure the back seat without swerving into the pines.'
      ],
      lookBackLine: 'There you are... right behind your shoulder, breathing cold against the glass.',
      departLine: 'The heavy dread lifts from your shoulders as the shadow slips out through the locked door.',
      wardLine: 'The salt ward erupts across the rear seats — the 2:13 AM Rider shrieks and shatters!'
    }
  ];

  // Dynamic contextual atmospheric whisper pools
  var CONTEXT_WHISPERS = {
    fog: [
      'The supernatural mist is seeping through the rear door seals...',
      'This fog smells like nineteen eighty-seven... keep both hands on the wheel.',
      'Something is drifting alongside your rear bumper in the mist...'
    ],
    highBeam: [
      'Dim the high beams... the bright light cuts right through my reflection.',
      'Your high beams are waking the silhouettes along the shoulder...'
    ],
    fast: [
      'Faster... seventy miles an hour is not fast enough to outrun the back seat.',
      'Easy on the gas... the blacktop disappears past the next mile marker.'
    ],
    slow: [
      'Why are you slowing down in the dark? Do not pull over here.',
      'Listen to the engine idling... something outside just tapped the trunk.'
    ],
    dash: [
      'Glance up at the rearview mirror... I am right behind your headrest.',
      'I can see your knuckles gripping the steering wheel from back here.'
    ]
  };

  // --- Runtime State ---
  var activeEvent = null; // { spirit, elapsed, duration, intensity, listens, whisperTimer, panPhase, panTarget, drainAcc, glanceTimer, prevDashCam, prevYaw }
  var eventCooldown = 18.0; // Triggers naturally while driving on the Devil's Highway
  var spiritCursor = Math.floor(Math.random() * BACKSEAT_SPIRITS.length);
  var subTimer = 0;

  // 3D Back-Seat Rig & Mirror Reflection Overlay
  var backRig = null;
  var backBench = null;
  var backMesh = null;
  var backHead = null;
  var backLight = null;
  var backGlow = null;
  var backBreathSprites = [];
  var mirrorGhostOverlay = null;
  var mirrorOverlayMat = null;

  // Web Audio Spatial Atmospheric Whisper Engine
  var wBuilt = false;
  var wMaster = null;
  var wBedGain = null;
  var wFilter1 = null;
  var wFilter2 = null;
  var wDroneOsc = null;
  var wDroneGain = null;
  var wPanner = null;

  // DOM HUD Elements
  var frostEl = null;
  var mirrorWrapEl = null;
  var mirrorCanvas = null;
  var mirrorCtx = null;
  var subEl = null;
  var lastHudKey = '';
  var mirrorAnimTime = 0;

  function ensureStats() {
    if (typeof s.backseatCount !== 'number') s.backseatCount = 0;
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

  function isAudioAllowed() {
    return !(window.__blacktop && window.__blacktop._muted) && !title && !paused && !window.__garageActive;
  }

  function haptic(kind) {
    try {
      if (window.BlacktopAndroid && typeof window.BlacktopAndroid.haptic === 'function') {
        window.BlacktopAndroid.haptic(kind);
      }
    } catch (_) {}
  }

  // --- 1. Web Audio Spatial Atmospheric Whisper Synthesizer ---
  function buildWhisperAudio() {
    if (wBuilt || typeof audio === 'undefined' || !audio) return;
    try {
      wMaster = audio.createGain();
      wMaster.gain.value = 0;

      // Stereo panner pans eerie whispers left <-> right behind the driver's ears
      if (typeof audio.createStereoPanner === 'function') {
        wPanner = audio.createStereoPanner();
        wPanner.pan.value = 0;
        wMaster.connect(wPanner);
        wPanner.connect(audio.destination);
      } else {
        wMaster.connect(audio.destination);
      }

      // Soft pink-noise breath generator for continuous eerie cabin whispers
      var len = audio.sampleRate * 3;
      var buf = audio.createBuffer(1, len, audio.sampleRate);
      var ch = buf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.035;
        b1 = 0.980 * b1 + white * 0.040;
        b2 = 0.920 * b2 + white * 0.055;
        ch[i] = (b0 + b1 + b2 + white * 0.14) * 0.55;
      }

      var noiseSrc = audio.createBufferSource();
      noiseSrc.buffer = buf;
      noiseSrc.loop = true;

      // Dual formant bandpass filters mimic hollow breathy "shhh / hhhh" whisper vowels
      wFilter1 = audio.createBiquadFilter();
      wFilter1.type = 'bandpass';
      wFilter1.frequency.value = 920;
      wFilter1.Q.value = 5.2;

      wFilter2 = audio.createBiquadFilter();
      wFilter2.type = 'bandpass';
      wFilter2.frequency.value = 2150;
      wFilter2.Q.value = 6.4;

      wBedGain = audio.createGain();
      wBedGain.gain.value = 0.04;

      noiseSrc.connect(wFilter1);
      noiseSrc.connect(wFilter2);
      wFilter1.connect(wBedGain);
      wFilter2.connect(wBedGain);
      wBedGain.connect(wMaster);
      noiseSrc.start();

      // Subtle low-frequency cabin pressure drone (cold dread sensation)
      wDroneOsc = audio.createOscillator();
      wDroneOsc.type = 'sine';
      wDroneOsc.frequency.value = 52;
      wDroneGain = audio.createGain();
      wDroneGain.gain.value = 0.032;
      wDroneOsc.connect(wDroneGain);
      wDroneGain.connect(wMaster);
      wDroneOsc.start();

      wBuilt = true;
    } catch (_) {}
  }

  // Synthesize a directional breathy sibilant whisper burst + 100ms ghost echo
  function playSpatialWhisperBurst(panVal, style) {
    if (!isAudioAllowed()) return;
    sound();
    buildWhisperAudio();
    if (!wBuilt || !audio || !wMaster) return;

    try {
      var n = audio.currentTime;
      var syllables = 6;
      var out = wMaster;
      if (wPanner) {
        wPanner.pan.setTargetAtTime(clamp(panVal, -0.88, 0.88), n, 0.08);
      }

      // 2 layers offset by 100ms for haunting Shadow-Whisper dissonance
      for (var layer = 0; layer < 2; layer++) {
        var offset = layer === 1 ? 0.105 : 0;
        var lGain = layer === 1 ? 0.55 : 1.0;
        for (var i = 0; i < syllables; i++) {
          var t0 = n + 0.04 + offset + i * 0.27;
          var len = Math.floor(audio.sampleRate * 0.24);
          var buf = audio.createBuffer(1, len, audio.sampleRate);
          var ch = buf.getChannelData(0);
          for (var j = 0; j < len; j++) ch[j] = (Math.random() * 2 - 1);

          var src = audio.createBufferSource();
          src.buffer = buf;

          var bp = audio.createBiquadFilter();
          bp.type = 'bandpass';
          var formant = [820, 1450, 2280, 1120, 1890, 960][i % 6] * (layer === 1 ? 1.12 : 1.0);
          bp.frequency.setValueAtTime(formant, t0);
          bp.frequency.exponentialRampToValueAtTime(formant * 0.76, t0 + 0.22);
          bp.Q.value = 8.5;

          var g = audio.createGain();
          var env = (i === 0 ? 0.45 : (i === syllables - 1 ? 0.5 : 1.0)) * 0.15 * lGain;
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(env, t0 + 0.06);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.23);

          src.connect(bp).connect(g).connect(out);
          src.start(t0);
          src.stop(t0 + 0.25);
        }
      }
    } catch (_) {}
  }

  function speakBackseatWhisper(spirit, text, earPan) {
    var pan = typeof earPan === 'number' ? earPan : (Math.random() > 0.5 ? 0.78 : -0.78);
    var earLabel = pan < -0.25 ? 'LEFT EAR' : (pan > 0.25 ? 'RIGHT EAR' : 'BEHIND HEADREST');
    window.__voiceActiveUntil = performance.now() + Math.min(7200, Math.max(3000, text.length * 66));

    showWhisperSubtitle(spirit.name + ' · ' + earLabel, text, spirit.color);
    playSpatialWhisperBurst(pan, spirit.style);

    if (isAudioAllowed()) {
      try {
        if (window.BlacktopAndroid && typeof window.BlacktopAndroid.speakVoice === 'function') {
          window.BlacktopAndroid.speakVoice(text, spirit.style || 'whisper');
        }
      } catch (_) {}
    }
  }

  // --- 2. 3D Back-Seat Cabin Rig & 3D Rearview Mirror Ghost Overlay ---
  function ensureBackseat3D() {
    if (backRig || typeof chassis === 'undefined') return;

    // Subtle interior back-seat bench cushion (only visible inside dashCam)
    if (typeof interior !== 'undefined' && !backBench) {
      backBench = new T.Group();
      var seatMat = new T.MeshStandardMaterial({ color: '#171321', roughness: 0.92 });
      var cushion = new T.Mesh(cube, seatMat);
      cushion.scale.set(1.48, 0.16, 0.54);
      cushion.position.set(0, 0.76, 0.88);
      var backrest = new T.Mesh(cube, seatMat);
      backrest.scale.set(1.48, 0.56, 0.14);
      backrest.position.set(0, 1.06, 1.12);
      backrest.rotation.x = -0.18;
      backBench.add(cushion, backrest);
      interior.add(backBench);
    }

    // Back-seat spectral hitchhiker mount (child of `chassis`, centered slightly right behind driver)
    backRig = new T.Group();
    backRig.position.set(0.06, 0.62, 0.86);
    backRig.rotation.y = Math.PI; // Facing forward toward the windshield / rearview mirror

    backGlow = glow(backRig, 0, 0.52, -0.05, 1.55, 1.65, '#7dfcff', 0);
    backLight = new T.PointLight(0x7dfcff, 0, 3.8, 2);
    backLight.position.set(0.04, 1.24, 0.72);

    // 5 rising cold-breath mist sprites inside the back cabin
    for (var i = 0; i < 5; i++) {
      var bm = new T.SpriteMaterial({
        map: soft,
        color: '#b8f3ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending
      });
      var bsp = new T.Sprite(bm);
      bsp.scale.set(0.36, 0.36, 1);
      backRig.add(bsp);
      backBreathSprites.push({
        sp: bsp,
        mat: bm,
        ph: i * 1.25
      });
    }

    chassis.add(backRig);
    chassis.add(backLight);
    backRig.visible = false;

    // 3D Windshield Rearview Mirror Ghost Reflection Overlay (visible inside Dash Cam!)
    if (typeof mirrorGrp !== 'undefined' && !mirrorGhostOverlay) {
      var mTex = texture(128, 48, function (c) {
        c.clearRect(0, 0, 128, 48);
        // Misty back-seat bust silhouette centered in the 3D mirror
        var halo = c.createRadialGradient(64, 24, 2, 64, 24, 34);
        halo.addColorStop(0, 'rgba(200,248,255,0.52)');
        halo.addColorStop(1, 'rgba(200,248,255,0)');
        c.fillStyle = halo;
        c.fillRect(20, 0, 88, 48);

        c.fillStyle = 'rgba(10,14,24,0.82)';
        c.beginPath();
        c.arc(64, 18, 9.5, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(64, 42, 22, 16, 0, Math.PI, 0);
        c.fill();

        // Piercing glowing eyes in the rearview mirror
        c.fillStyle = '#ffffff';
        c.shadowColor = '#7dfcff';
        c.shadowBlur = 8;
        c.fillRect(59, 16, 3.2, 2.2);
        c.fillRect(66, 16, 3.2, 2.2);
      });
      mirrorOverlayMat = new T.MeshBasicMaterial({
        map: mTex,
        color: '#7dfcff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending
      });
      mirrorGhostOverlay = new T.Mesh(new T.PlaneGeometry(0.128, 0.044), mirrorOverlayMat);
      mirrorGhostOverlay.position.set(0, 0, 0.0185);
      mirrorGhostOverlay.rotation.x = -0.12;
      mirrorGrp.add(mirrorGhostOverlay);
    }
  }

  function applyBackseatModel(spirit) {
    ensureBackseat3D();
    if (!backRig) return;
    if (backMesh) {
      backRig.remove(backMesh.root);
      try { backMesh.material.dispose(); } catch (_) {}
      backMesh = null;
      backHead = null;
    }
    if (!spirit) {
      backRig.visible = false;
      if (backLight) backLight.intensity = 0;
      if (mirrorOverlayMat) mirrorOverlayMat.opacity = 0;
      return;
    }
    backRig.visible = true;
    backMesh = Characters.hitchhiker(spirit, true);
    backMesh.material.opacity = 0.05;
    backMesh.root.scale.setScalar(0.62);
    backMesh.root.position.set(0, -0.46, 0);
    backHead = backMesh.headGrp;
    backRig.add(backMesh.root);

    var col = new T.Color(spirit.color);
    if (backGlow) backGlow.material.color.copy(col);
    if (backLight) backLight.color.copy(col);
    if (mirrorOverlayMat) mirrorOverlayMat.color.copy(col);
  }

  // --- 3. HUD: Frosted Vignette, Live Rearview Mirror Reflection & Action Controls ---
  function ensureDom() {
    var hud = $('hud');
    if (!hud) return;

    if (!frostEl) {
      frostEl = document.createElement('div');
      frostEl.id = 'bs-frost';
      hud.appendChild(frostEl);
    }

    if (!mirrorWrapEl) {
      mirrorWrapEl = document.createElement('div');
      mirrorWrapEl.id = 'bs-mirror';
      mirrorWrapEl.innerHTML =
        '<div class="bs-bezel">' +
          '<div class="bs-mhead">' +
            '<span id="bs-ear-l" class="bs-ear">L ◂</span>' +
            '<span id="bs-title">REARVIEW · BACK SEAT</span>' +
            '<span id="bs-ear-r" class="bs-ear">▸ R</span>' +
          '</div>' +
          '<canvas id="bs-canvas" width="260" height="74"></canvas>' +
        '</div>' +
        '<div class="bs-acts">' +
          '<button id="bs-listen" type="button">LISTEN (0/3)</button>' +
          '<button id="bs-look" type="button">LOOK BACK</button>' +
          '<button id="bs-ward" class="danger" type="button">SALT WARD</button>' +
        '</div>';
      hud.appendChild(mirrorWrapEl);

      mirrorCanvas = $('bs-canvas');
      if (mirrorCanvas) mirrorCtx = mirrorCanvas.getContext('2d');

      $('bs-listen').addEventListener('click', function (ev) {
        ev.stopPropagation();
        handleListen();
      });
      $('bs-look').addEventListener('click', function (ev) {
        ev.stopPropagation();
        handleLookBack();
      });
      $('bs-ward').addEventListener('click', function (ev) {
        ev.stopPropagation();
        handleSaltWard();
      });
    }

    if (!subEl) {
      subEl = document.createElement('div');
      subEl.id = 'bs-sub';
      hud.appendChild(subEl);
    }
  }

  function showWhisperSubtitle(header, text, color) {
    ensureDom();
    if (!subEl) return;
    subEl.innerHTML =
      '<b style="color:' + (color || '#7dfcff') + '">BACK SEAT WHISPER · ' + header.toUpperCase() + '</b>' +
      '<span>“' + text + '”</span>';
    subEl.classList.add('show');
    subTimer = 5.4;
  }

  // Draw live 60fps automotive rearview mirror showing the spectral hitchhiker in the back seat
  function renderMirrorCanvas(ev, dt) {
    if (!mirrorCtx || !mirrorCanvas) return;
    mirrorAnimTime += dt;

    var w = mirrorCanvas.width;
    var h = mirrorCanvas.height;
    var sp = ev.spirit;
    var inten = ev.intensity;
    var swayX = -(steer || 0) * 14 + Math.sin(mirrorAnimTime * 2.1) * 3.5;
    var bumpY = Math.sin(mirrorAnimTime * 15) * clamp(Math.abs(velocity || 0) / 30, 0, 1) * 1.4;
    var leanScale = 0.88 + inten * 0.26 + Math.sin(mirrorAnimTime * 1.4) * 0.03;

    mirrorCtx.clearRect(0, 0, w, h);

    // 1. Dark night-road & misty rear-window reflection backdrop
    var bg = mirrorCtx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070c1a');
    bg.addColorStop(0.55, '#11192e');
    bg.addColorStop(1, '#080b14');
    mirrorCtx.fillStyle = bg;
    mirrorCtx.fillRect(0, 0, w, h);

    // Passing sodium streetlight streaks receding behind the car
    var spd = Math.abs(velocity || 0);
    if (spd > 1.5) {
      mirrorCtx.save();
      for (var l = 0; l < 3; l++) {
        var prog = ((mirrorAnimTime * (0.35 + spd * 0.025) + l * 0.33) % 1);
        var lx = w * (0.5 + (l === 1 ? -0.34 : 0.34) * (0.25 + prog * 0.85));
        var ly = h * (0.28 + prog * 0.25);
        var lg = mirrorCtx.createRadialGradient(lx, ly, 0, lx, ly, 12 + prog * 10);
        lg.addColorStop(0, 'rgba(255,200,130,' + ((1 - prog) * 0.35) + ')');
        lg.addColorStop(1, 'rgba(255,200,130,0)');
        mirrorCtx.fillStyle = lg;
        mirrorCtx.fillRect(lx - 24, ly - 24, 48, 48);
      }
      mirrorCtx.restore();
    }

    // Rear window frame & C-pillar edges
    mirrorCtx.fillStyle = 'rgba(4,6,12,0.72)';
    mirrorCtx.fillRect(0, 0, 22, h);
    mirrorCtx.fillRect(w - 22, 0, 22, h);

    // 2. Spectral aura halo behind the back-seat passenger
    var cx = w * 0.5 + swayX;
    var cy = h * 0.56 + bumpY;
    var aura = mirrorCtx.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, 54 * leanScale);
    aura.addColorStop(0, sp.color);
    aura.addColorStop(0.55, sp.color + '44');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    mirrorCtx.save();
    mirrorCtx.globalAlpha = clamp(0.18 + inten * 0.38 + Math.sin(mirrorAnimTime * 5.2) * 0.08, 0, 0.65);
    mirrorCtx.fillStyle = aura;
    mirrorCtx.fillRect(0, 0, w, h);
    mirrorCtx.restore();

    // 3. Sculpted silhouette of the back-seat apparition leaning toward the headrest
    var flicker = 0.78 + Math.sin(mirrorAnimTime * 19) * 0.12 + (hlT > 0 ? -0.25 : 0);
    mirrorCtx.save();
    mirrorCtx.translate(cx, cy);
    mirrorCtx.scale(leanScale, leanScale);
    mirrorCtx.globalAlpha = clamp(inten * flicker, 0.12, 0.96);

    // Shoulders & coat
    mirrorCtx.fillStyle = sp.coatColor;
    mirrorCtx.beginPath();
    mirrorCtx.moveTo(-30, 34);
    mirrorCtx.quadraticCurveTo(-24, 2, 0, -2);
    mirrorCtx.quadraticCurveTo(24, 2, 30, 34);
    mirrorCtx.closePath();
    mirrorCtx.fill();

    // Dark spectral shading over torso
    mirrorCtx.fillStyle = 'rgba(6,9,18,0.68)';
    mirrorCtx.fill();

    // Veil / Hat / Hood silhouette accents
    if (sp.prop === 'veil') {
      mirrorCtx.fillStyle = 'rgba(200,245,255,0.28)';
      mirrorCtx.beginPath();
      mirrorCtx.moveTo(-16, -24);
      mirrorCtx.quadraticCurveTo(0, -34, 16, -24);
      mirrorCtx.lineTo(28, 28);
      mirrorCtx.lineTo(-28, 28);
      mirrorCtx.closePath();
      mirrorCtx.fill();
    } else if (sp.prop === 'hat') {
      mirrorCtx.fillStyle = '#07060d';
      mirrorCtx.fillRect(-20, -24, 40, 4);
      mirrorCtx.fillRect(-11, -35, 22, 12);
    } else if (sp.prop === 'lantern') {
      mirrorCtx.fillStyle = 'rgba(10,14,22,0.85)';
      mirrorCtx.beginPath();
      mirrorCtx.arc(0, -14, 16, Math.PI, 0);
      mirrorCtx.lineTo(18, 12);
      mirrorCtx.lineTo(-18, 12);
      mirrorCtx.closePath();
      mirrorCtx.fill();
    }

    // Pale ghostly head & subtle tilt
    var headTilt = Math.sin(mirrorAnimTime * 1.1) * 0.14;
    mirrorCtx.rotate(headTilt);
    mirrorCtx.fillStyle = sp.hostile ? '#090710' : '#aeb8c6';
    mirrorCtx.beginPath();
    mirrorCtx.ellipse(0, -14, 10.5, 13, 0, 0, Math.PI * 2);
    mirrorCtx.fill();

    // Glowing spectral eyes (periodic eerie blink)
    var blink = (mirrorAnimTime % 4.3) > 4.18 ? 0.15 : 1.0;
    mirrorCtx.fillStyle = sp.hostile ? '#ff3a52' : '#e6ffff';
    mirrorCtx.shadowColor = sp.color;
    mirrorCtx.shadowBlur = 10;
    mirrorCtx.fillRect(-5.5, -16, 3.6, 2.2 * blink);
    mirrorCtx.fillRect(2.0, -16, 3.6, 2.2 * blink);
    mirrorCtx.restore();

    // 4. Spatial Whisper Soundwave Arcs on Left / Right edges of the mirror
    var pan = Math.sin(ev.panPhase);
    var leftAmp = clamp(0.25 + Math.max(0, -pan) * 0.75, 0.15, 1);
    var rightAmp = clamp(0.25 + Math.max(0, pan) * 0.75, 0.15, 1);
    mirrorCtx.save();
    mirrorCtx.strokeStyle = sp.color;
    mirrorCtx.lineWidth = 1.4;
    for (var sSide = -1; sSide <= 1; sSide += 2) {
      var amp = sSide < 0 ? leftAmp : rightAmp;
      var baseX = sSide < 0 ? 14 : w - 14;
      mirrorCtx.globalAlpha = amp * 0.65 * inten;
      for (var arc = 0; arc < 3; arc++) {
        var r = 6 + arc * 6 + ((mirrorAnimTime * 14) % 6);
        mirrorCtx.beginPath();
        if (sSide < 0) mirrorCtx.arc(baseX, h * 0.5, r, -0.7, 0.7);
        else mirrorCtx.arc(baseX, h * 0.5, r, Math.PI - 0.7, Math.PI + 0.7);
        mirrorCtx.stroke();
      }
    }
    mirrorCtx.restore();

    // 5. Cold breath frost vignette inside mirror glass corners
    var frostG = mirrorCtx.createRadialGradient(w * 0.5, h * 0.5, w * 0.26, w * 0.5, h * 0.5, w * 0.58);
    frostG.addColorStop(0, 'rgba(180,235,255,0)');
    frostG.addColorStop(1, 'rgba(165,228,255,' + (0.28 * inten) + ')');
    mirrorCtx.fillStyle = frostG;
    mirrorCtx.fillRect(0, 0, w, h);

    // Highlight active stereo ear indicator in header
    var earL = $('bs-ear-l');
    var earR = $('bs-ear-r');
    if (earL && earR) {
      earL.classList.toggle('hot', pan < -0.25);
      earR.classList.toggle('hot', pan > 0.25);
    }
  }

  // --- 4. Event Lifecycle: Manifest, Context Whisper, Listen, Look Back, Salt Ward ---
  function pickContextWhisper(ev) {
    var inFog = false;
    if (typeof window.__sampleFogZone === 'function') {
      var fz = window.__sampleFogZone(s.cx, s.cz);
      inFog = !!(fz && fz.zone);
    }
    var pool = null;
    if (inFog && Math.random() < 0.55) pool = CONTEXT_WHISPERS.fog;
    else if (window.__highBeamsOn && Math.random() < 0.48) pool = CONTEXT_WHISPERS.highBeam;
    else if (dashCam && Math.random() < 0.45) pool = CONTEXT_WHISPERS.dash;
    else if (Math.abs(velocity || 0) > 22 && Math.random() < 0.45) pool = CONTEXT_WHISPERS.fast;
    else if (Math.abs(velocity || 0) < 5 && Math.random() < 0.45) pool = CONTEXT_WHISPERS.slow;

    if (pool && pool.length) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
    var lines = ev.spirit.listenLines;
    return lines[ev.listens % lines.length];
  }

  function triggerBackseatEvent(forcedSpirit) {
    if (title || paused || window.__garageActive || !s.drive || activeEvent) return false;

    var spirit = forcedSpirit || BACKSEAT_SPIRITS[spiritCursor % BACKSEAT_SPIRITS.length];
    spiritCursor++;

    activeEvent = {
      spirit: spirit,
      elapsed: 0,
      duration: 38,
      intensity: 0.15,
      listens: 0,
      whisperTimer: 6.2,
      panPhase: Math.random() * 6.28,
      drainAcc: 0,
      glanceTimer: 0,
      prevDashCam: false,
      prevYaw: 0
    };

    ensureDom();
    applyBackseatModel(spirit);
    sound();
    buildWhisperAudio();

    // Dramatic cabin chill: headlight stutter, deep cabin thump, haptic shiver
    hlT = Math.max(hlT, 0.72);
    tone(spirit.hostile ? 84 : 138, 0.55, 56);
    haptic('heavy');

    speakBackseatWhisper(spirit, spirit.appearLine, Math.random() > 0.5 ? -0.82 : 0.82);
    note('BACK SEAT MANIFESTATION · ' + spirit.name.toUpperCase(), 3.6);
    return true;
  }

  function endBackseatEvent(reason) {
    if (!activeEvent) return;
    ensureStats();
    var ev = activeEvent;
    var sp = ev.spirit;

    // Restore camera if player was mid-glance
    if (ev.glanceTimer > 0) {
      dashCam = ev.prevDashCam;
      s.yaw = s.ca;
      var camBtn = $('cam');
      if (camBtn) camBtn.classList.toggle('on', dashCam);
    }

    activeEvent = null;
    applyBackseatModel(null);
    eventCooldown = 42 + Math.random() * 28;

    if (frostEl) frostEl.style.opacity = '0';
    if (mirrorWrapEl) mirrorWrapEl.classList.remove('open');
    lastHudKey = '';

    // Fade spatial whisper audio cleanly
    if (wMaster && audio) {
      try { wMaster.gain.setTargetAtTime(0, audio.currentTime, 0.25); } catch (_) {}
    }

    if (reason === 'ward') {
      var sigil = hasGarageSigil();
      var cash = sp.cash + (sigil ? 35 : 0);
      var xp = sp.xp + (sigil ? 25 : 0);
      s.backseatCount++;
      reward(xp, cash);
      hlT = Math.max(hlT, 0.45);
      tone(145, 0.5, 760);
      haptic('impact');
      if (typeof burstAt === 'function') burstAt(s.cx, s.cz, '#7dfcff');
      speakBackseatWhisper(sp, sp.wardLine, 0);
      note((sigil ? 'SIGIL SALT WARD! ' : 'BACK SEAT BANISHED! ') + '+$' + cash + ' · +' + xp + ' XP', 4.2);
      save();
    } else if (reason === 'resolved') {
      s.backseatCount++;
      scanTime = Math.max(scanTime, 9.0);
      reward(sp.xp + 20, sp.cash + 25);
      tone(320, 0.45, 580);
      haptic('heavy');
      speakBackseatWhisper(sp, sp.departLine, 0);
      note('COMMUNION COMPLETE · +$' + (sp.cash + 25) + ' · TRACES REVEALED', 4.4);
      save();
    } else if (reason === 'fade') {
      speakBackseatWhisper(sp, sp.departLine, 0);
      note(sp.name + ' faded from the back seat.', 3.0);
    }
  }

  function handleListen() {
    if (!activeEvent) return;
    var ev = activeEvent;
    var sp = ev.spirit;
    var line = sp.listenLines[Math.min(ev.listens, sp.listenLines.length - 1)];
    ev.listens++;
    ev.whisperTimer = 7.5;
    ev.elapsed = Math.max(0, ev.elapsed - 6);
    haptic('light');

    if (ev.listens >= 3) {
      endBackseatEvent('resolved');
      return;
    }

    var pan = ev.listens % 2 === 1 ? -0.84 : 0.84;
    speakBackseatWhisper(sp, line, pan);
    hlT = Math.max(hlT, 0.25);
  }

  function handleLookBack() {
    if (!activeEvent || !s.drive) return;
    var ev = activeEvent;
    if (ev.glanceTimer > 0) {
      // Cancel glance early
      ev.glanceTimer = 0.01;
      return;
    }
    ev.prevDashCam = dashCam;
    ev.prevYaw = s.yaw;
    ev.glanceTimer = 2.3;
    dashCam = true;
    s.yaw = s.ca + Math.PI; // Turn driver's view directly toward the back seat!
    var camBtn = $('cam');
    if (camBtn) camBtn.classList.add('on');
    hlT = Math.max(hlT, 0.55);
    haptic('medium');
    speakBackseatWhisper(ev.spirit, ev.spirit.lookBackLine, 0);
  }

  function handleSaltWard() {
    if (!activeEvent) return;
    endBackseatEvent('ward');
  }

  // --- 5. Main Per-Frame Tick ---
  function tickBackseatPassenger(dt) {
    ensureStats();
    ensureBackseat3D();

    if (subTimer > 0) {
      subTimer -= dt;
      if (subTimer <= 0 && subEl) subEl.classList.remove('show');
    }

    if (title || paused || window.__garageActive) {
      if (mirrorWrapEl) mirrorWrapEl.classList.remove('open');
      if (frostEl) frostEl.style.opacity = '0';
      if (wMaster && audio) {
        try { wMaster.gain.setTargetAtTime(0, audio.currentTime, 0.14); } catch (_) {}
      }
      return;
    }

    // If player exits the coupe mid-event, the back-seat apparition vanishes silently
    if (activeEvent && !s.drive) {
      endBackseatEvent('exit');
      return;
    }

    // 1. Natural Highway / Supernatural Fog Manifestation Timer
    if (!activeEvent) {
      if (s.drive && Math.abs(velocity || 0) > 4.5) {
        var inFog = false;
        if (typeof window.__sampleFogZone === 'function') {
          var fz = window.__sampleFogZone(s.cx, s.cz);
          inFog = !!(fz && fz.zone);
        }
        // Manifests 2.4x faster inside supernatural fog zones!
        eventCooldown -= dt * (inFog ? 2.4 : 1.0);
        if (eventCooldown <= 0) {
          triggerBackseatEvent(null);
        }
      }
      return;
    }

    // 2. Active Back-Seat Manifestation Animation & Spatial Whispers
    var ev = activeEvent;
    var sp = ev.spirit;
    ev.elapsed += dt;
    ev.panPhase += dt * (sp.hostile ? 1.15 : 0.72);

    // Smooth intensity ramp up & end fade
    var fadeOut = ev.elapsed > ev.duration - 4 ? clamp((ev.duration - ev.elapsed) / 4, 0, 1) : 1;
    var targetInten = clamp(0.35 + (ev.elapsed / 14) * 0.65, 0.35, 1.0) * fadeOut;
    ev.intensity += (targetInten - ev.intensity) * Math.min(1, dt * 3.0);

    // Handle dramatic "LOOK BACK" cabin glance timer
    if (ev.glanceTimer > 0) {
      ev.glanceTimer -= dt;
      s.yaw = s.ca + Math.PI + Math.sin(time * 3.2) * 0.04;
      if (ev.glanceTimer <= 0) {
        dashCam = ev.prevDashCam;
        s.yaw = s.ca;
        var camBtn = $('cam');
        if (camBtn) camBtn.classList.toggle('on', dashCam);
      }
    }

    // Animate 3D Back-Seat Spectral Hitchhiker & Cold Breath Wisps
    if (backRig && backMesh) {
      backRig.visible = true;
      // Gently leans forward slightly toward the driver as intensity increases
      backRig.position.set(
        0.06 + Math.sin(time * 1.4) * 0.035,
        0.62 + Math.sin(time * 2.5) * 0.016,
        0.86 - ev.intensity * 0.10
      );
      backMesh.material.opacity = clamp(ev.intensity * (0.78 + Math.sin(time * 12) * 0.10), 0.08, 0.92);
      if (backHead) {
        backHead.rotation.y = Math.sin(ev.panPhase) * 0.38;
        backHead.rotation.z = Math.sin(time * 1.7) * 0.09;
      }
      if (backLight) {
        var flk = sp.hostile ? (0.65 + Math.sin(time * 22) * 0.45) : (0.85 + Math.sin(time * 4.1) * 0.15);
        backLight.intensity = (sp.hostile ? 1.7 : 1.05) * ev.intensity * flk;
      }
      if (backGlow) {
        backGlow.material.opacity = 0.32 * ev.intensity;
      }
      for (var b = 0; b < backBreathSprites.length; b++) {
        var bs = backBreathSprites[b];
        var cyc = (time * 0.55 + bs.ph) % 1;
        bs.sp.position.set(Math.sin(time * 2 + bs.ph) * 0.14, 0.44 + cyc * 0.28, -0.10 - cyc * 0.36);
        var sc = 0.18 + cyc * 0.38;
        bs.sp.scale.set(sc, sc, 1);
        bs.mat.opacity = Math.sin(cyc * Math.PI) * 0.22 * ev.intensity;
      }
    }

    // Update 3D Windshield Rearview Mirror Reflection Overlay (Dash Cam)
    if (mirrorOverlayMat) {
      var mirrorFlick = 0.72 + Math.sin(time * 16) * 0.22;
      mirrorOverlayMat.opacity = clamp(ev.intensity * 0.58 * mirrorFlick, 0, 0.72);
    }

    // Update Continuous Web Audio Spatial Atmospheric Whisper Bed
    if (wBuilt && audio && wMaster) {
      var allowed = isAudioAllowed();
      var panNow = Math.sin(ev.panPhase) * 0.85;
      var swell = 0.55 + 0.45 * Math.sin(time * 1.65);
      var nowT = audio.currentTime;
      try {
        wMaster.gain.setTargetAtTime(allowed ? (0.48 * ev.intensity * swell) : 0, nowT, 0.18);
        if (wPanner) wPanner.pan.setTargetAtTime(panNow, nowT, 0.12);
        if (wFilter1) wFilter1.frequency.setTargetAtTime(760 + Math.sin(time * 1.3) * 280, nowT, 0.15);
        if (wFilter2) wFilter2.frequency.setTargetAtTime(1950 + Math.cos(time * 1.9) * 520, nowT, 0.15);
        if (wDroneOsc) wDroneOsc.frequency.setTargetAtTime(sp.hostile ? (48 + Math.sin(time * 4) * 3) : 54, nowT, 0.2);
      } catch (_) {}
    }

    // Periodic Dynamic Context-Aware Atmospheric Whispers
    ev.whisperTimer -= dt;
    if (ev.whisperTimer <= 0 && ev.elapsed < ev.duration - 4) {
      ev.whisperTimer = 7.4 + Math.random() * 3.8;
      var nextLine = pickContextWhisper(ev);
      var ear = Math.sin(ev.panPhase) >= 0 ? 0.82 : -0.82;
      speakBackseatWhisper(sp, nextLine, ear);
      hlT = Math.max(hlT, 0.28);
    }

    // Hostile Back-Seat Passenger lightly drains composure unless sigil-protected
    if (sp.hostile) {
      ev.drainAcc += dt;
      if (ev.drainAcc >= 2.2) {
        ev.drainAcc = 0;
        var dmg = hasGarageSigil() ? 1 : 2;
        s.hp = Math.max(15, Math.round(s.hp - dmg));
        hurt = Math.max(hurt, 0.28);
        haptic('light');
      }
    }

    // Update Frosted Edge Vignette & Live Rearview Mirror HUD
    if (frostEl) {
      var fOp = clamp(ev.intensity * (0.42 + Math.sin(time * 2.1) * 0.12), 0, 0.65);
      frostEl.style.opacity = fOp.toFixed(3);
      frostEl.style.setProperty('--bs-col', sp.color);
    }
    if (mirrorWrapEl) {
      mirrorWrapEl.classList.add('open');
      mirrorWrapEl.classList.toggle('hostile', sp.hostile);
      var hk = sp.id + '|' + ev.listens + '|' + (ev.glanceTimer > 0 ? '1' : '0');
      if (hk !== lastHudKey) {
        lastHudKey = hk;
        var tEl = $('bs-title');
        if (tEl) tEl.textContent = sp.name.toUpperCase() + ' · BACK SEAT';
        var lBtn = $('bs-listen');
        if (lBtn) lBtn.textContent = 'LISTEN (' + ev.listens + '/3)';
        var lkBtn = $('bs-look');
        if (lkBtn) lkBtn.textContent = ev.glanceTimer > 0 ? 'EYES AHEAD' : 'LOOK BACK';
      }
      renderMirrorCanvas(ev, dt);
    }

    if (ev.elapsed >= ev.duration) {
      endBackseatEvent('fade');
    }
  }

  // Keyboard shortcut: G triggers a back-seat manifestation test (or listens if already active)
  window.addEventListener('keydown', function (ev) {
    if (title || paused || window.__garageActive) return;
    if (ev.key.toLowerCase() === 'g' && s.drive) {
      if (activeEvent) handleListen();
      else triggerBackseatEvent(null);
    }
  });

  // Expose hooks globally
  window.__backseatTick = tickBackseatPassenger;
  window.__triggerBackseatEvent = function () {
    if (title) return false;
    if (!s.drive) {
      note('Get inside the Nightfall coupe to experience a back-seat manifestation.', 3.0);
      return false;
    }
    if (activeEvent) {
      handleListen();
      return true;
    }
    return triggerBackseatEvent(null);
  };
  window.__getBackseatState = function () {
    return activeEvent ? {
      active: true,
      name: activeEvent.spirit.name,
      color: activeEvent.spirit.color,
      hostile: activeEvent.spirit.hostile,
      intensity: activeEvent.intensity
    } : { active: false };
  };
})();
