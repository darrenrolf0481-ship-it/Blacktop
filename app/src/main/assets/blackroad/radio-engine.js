(function () {
  'use strict';

  // --- 6 Paranormal Hollow County Radio Stations & 36 Eerie Voice Clips ---
  var STATIONS = [
    {
      id: 'krvn',
      freq: '66.6 FM',
      name: 'KRVN Dead Air',
      tag: '1987 EMERGENCY LOOP',
      color: '#ff5b4a',
      style: 'broadcast',
      desc: 'Burned tower emergency broadcast. Evelyn Vale’s trapped sign-off and phantom transmissions.',
      clips: [
        { speaker: 'EVELYN VALE', text: 'This is K R V N, sixty six point six. The tower is burning. Do not turn onto Route Nine.' },
        { speaker: 'STATIC LOOP', text: 'Two thirteen A M. All county lines are down. The road is clear. You can come home.' },
        { speaker: 'MISSING SISTER', text: 'I am past the creek bridge. If you hear this in the coupe, keep your headlights on.' },
        { speaker: 'EVELYN VALE', text: 'Someone is standing under the Blue Moon sign. Do not roll down the window.' },
        { speaker: 'DEAD AIR', text: 'Emergency tone active. Hollow County is sealed until sunrise. Stay inside your vehicle.' },
        { speaker: 'DISTORTED VOICE', text: 'Why did you leave the radio on? It can hear the engine idling.' }
      ]
    },
    {
      id: 'numbers',
      freq: '88.3 AM',
      name: 'Hollow Numbers',
      tag: 'SHORTWAVE CYPHER',
      color: '#ffca85',
      style: 'numbers',
      desc: 'Unlicensed shortwave chime broadcast repeating eerie coordinates across Hollow County.',
      clips: [
        { speaker: 'CYPHER 88.3', text: 'Attention. Six. Six. Six. Two. One. Three. Mile marker nine. Repeat.' },
        { speaker: 'CYPHER 88.3', text: 'Zero. Four. One. Seven. Blackpine gate is open. Do not answer the bell.' },
        { speaker: 'CYPHER 88.3', text: 'Nine. Zero. Nine. Three. Hollow Creek water rising. Six feet. Seven feet.' },
        { speaker: 'CYPHER 88.3', text: 'One. Nine. Eight. Seven. Tower power cut. Signal still transmitting.' },
        { speaker: 'CYPHER 88.3', text: 'Three. Five. Zero. Check your rearview mirror. Passenger detected.' },
        { speaker: 'CYPHER 88.3', text: 'End of transmission. Stand by for the next watch.' }
      ]
    },
    {
      id: 'vesper',
      freq: '91.7 FM',
      name: 'Blackpine Vesper',
      tag: 'CHAPEL ORGAN & EVP',
      color: '#bbaaff',
      style: 'whisper',
      desc: 'Detuned midnight organ hymns from Mercy Chapel interlaced with graveyard whispers.',
      clips: [
        { speaker: 'WHISPER', text: 'Elias... Elias Reed... the ledger is still open in the rain.' },
        { speaker: 'EVP TRACE', text: 'We buried the lantern by the third pine. Follow the cyan glow.' },
        { speaker: 'CHAPEL CHOIR', text: 'Cold asphalt beneath the pines... no headlights reach the cemetery wall.' },
        { speaker: 'WHISPER', text: 'Step outside the car. Just for a second. We want to ask your name.' },
        { speaker: 'EVP TRACE', text: 'The fire watch saw the smoke rise before the lightning ever struck.' },
        { speaker: 'WHISPER', text: 'Listen closely. That is not wind in the trees.' }
      ]
    },
    {
      id: 'nightshift',
      freq: '101.9 AM',
      name: 'Nightshift Callers',
      tag: 'LATE NIGHT PARANORMAL',
      color: '#56fff1',
      style: 'caller',
      desc: 'Frantic overnight truckers and locals calling in sightings along the Devil’s Highway.',
      clips: [
        { speaker: 'CALLER · TRUCKER', text: 'Hey, am I on the air? I just passed Last Stop Diner and the clock outside is running backwards.' },
        { speaker: 'HOST · MARA', text: 'You are live on Nightshift. If your dashboard lights flicker near the creek, do not brake.' },
        { speaker: 'CALLER · MOTEL 13', text: 'Room thirteen at the Blue Moon has no vacancy, yet the hallway radio keeps playing a voice from eighty seven.' },
        { speaker: 'CALLER · ROUTE 9', text: 'Something paced my bumper at seventy miles an hour. No legs. Just pale fog and eyes.' },
        { speaker: 'HOST · MARA', text: 'Rook at the garage swears a salt sigil on the hood keeps the toll spirits off the glass.' },
        { speaker: 'CALLER · STATIC', text: 'Wait... who is sitting in my back seat? Hello? Can anyone hear me?' }
      ]
    },
    {
      id: 'synth',
      freq: '107.1 FM',
      name: 'Phantom Synth',
      tag: 'MIDNIGHT DARKWAVE',
      color: '#ff5b9b',
      style: 'dj',
      desc: 'Haunted analog synthwave & nocturnal highway basslines broadcasting from nowhere.',
      clips: [
        { speaker: 'PHANTOM 107.1', text: 'One oh seven point one. Midnight frequencies for drivers who missed the last exit.' },
        { speaker: 'PHANTOM 107.1', text: 'Wet blacktop, sodium lamps, and sixty miles of fog. Keep both hands on the wheel.' },
        { speaker: 'PHANTOM 107.1', text: 'This next track goes out to whoever left their coupe running outside Rook’s Garage.' },
        { speaker: 'PHANTOM 107.1', text: 'No commercials. No sunrise. Just the Devil’s Highway until dawn.' },
        { speaker: 'PHANTOM 107.1', text: 'Signal drifting... hold the dial steady through the Hollow.' },
        { speaker: 'PHANTOM 107.1', text: 'You are listening to Phantom Synth. Drive fast. Do not look back.' }
      ]
    },
    {
      id: 'spiritbox',
      freq: '00.0 FM',
      name: 'Deep Static EVP',
      tag: 'RAW SPIRIT-BOX SWEEP',
      color: '#7dfcff',
      style: 'spiritbox',
      desc: 'Rapid frequency-sweeping spirit box that catches hostile entities and proximity warnings.',
      clips: [
        { speaker: 'EVP · BAND SWEEP', text: 'Behind you... right behind you...' },
        { speaker: 'EVP · BAND SWEEP', text: 'Turn off the ward... let us in...' },
        { speaker: 'EVP · BAND SWEEP', text: 'She is still here... down by the water...' },
        { speaker: 'EVP · BAND SWEEP', text: 'Cold... so cold under the tower...' },
        { speaker: 'EVP · BAND SWEEP', text: 'Do not scan the dark. It scans back.' },
        { speaker: 'EVP · BAND SWEEP', text: 'Run... strike... ward... too late...' }
      ]
    }
  ];

  var LANDMARK_EVPS = {
    0: { speaker: 'ROOM 13 EVP', text: 'The neon outside Blue Moon flickers in Morse code. Vacancy for one.' },
    1: { speaker: 'DINER STATIC', text: 'Last Stop register just printed sixty six point six again. Coffee is still warm.' },
    2: { speaker: 'ARCHIVES EVP', text: 'Every page in the eighty seven folder smells like wet ash.' },
    3: { speaker: 'CHAPEL BELL', text: 'Mercy Chapel doors are unlocked. Someone lit a candle on the altar.' },
    4: { speaker: 'KRVN TOWER', text: 'High carrier voltage detected. Evelyn’s loop is loudest right beneath the mast.' },
    5: { speaker: 'BLACKPINE EVP', text: 'Footsteps on wet gravel behind the iron fence. The keeper is waiting.' },
    6: { speaker: 'GARAGE RADIO', text: 'Rook’s shop radio hums. Fresh paint and salt sigils ward off the road spirits.' },
    7: { speaker: 'HOLLOW CREEK', text: 'Listen past the current. A phone is still ringing at the edge of the water.' },
    8: { speaker: 'FIRE WATCH', text: 'From up here you can see every headlight on the Devil’s Highway.' }
  };

  var COMBAT_EVPS = [
    { speaker: 'SPIRIT INTERFERENCE', text: 'Signal spike! Hostile entity within range. Raise your ward!' },
    { speaker: 'EVP WARNING', text: 'The static is screaming. Something is closing in through the fog!' },
    { speaker: '66.6 FM SURGE', text: 'Do not let it touch you. Strike when its aura breaks!' }
  ];

  // --- Radio State (persisted inside s.radio in localStorage) ---
  function ensureRadioState() {
    if (!s.radio || typeof s.radio !== 'object') {
      s.radio = { idx: 0, on: true, vol: 0.72 };
    }
    if (typeof s.radio.idx !== 'number' || s.radio.idx < 0 || s.radio.idx >= STATIONS.length) {
      s.radio.idx = 0;
    }
    if (typeof s.radio.on !== 'boolean') s.radio.on = true;
    if (typeof s.radio.vol !== 'number') s.radio.vol = 0.72;
    return s.radio;
  }

  function currentStation() {
    return STATIONS[ensureRadioState().idx] || STATIONS[0];
  }

  // --- Web Audio Procedural Station Engine ---
  var rMaster = null;
  var rAnalyser = null;
  var rStaticGain = null;
  var rBedGain = null;
  var rNoiseNode = null;
  var rFilter = null;
  var rOsc1 = null;
  var rOsc2 = null;
  var rLfo = null;
  var rLfoGain = null;
  var rBuilt = false;
  var stepTimer = 0;
  var stepBeat = 0;
  var voiceCooldown = 7.5;
  var lastLandmarkSpoken = -1;
  var lastCombatSpoken = 0;
  var currentCaption = '';
  var captionTimer = 0;
  var tunerOpen = false;
  var radioRoot = null;
  var subEl = null;

  var voiceMeta = {
    active: false,
    startedAt: 0,
    endsAt: 0,
    text: '',
    speaker: '',
    style: 'broadcast'
  };
  var deadAirState = {
    spiritProximity: 0,
    staticLevel: 0.055,
    filterHz: 1600,
    sweepBoost: 0,
    pingBoost: 0,
    pingNorm: 0.5,
    scrubActive: false,
    scrubNorm: 0.5,
    inFogZone: false
  };

  function isAudioAllowed() {
    if (window.__blacktop && window.__blacktop._muted) return false;
    return ensureRadioState().on && !title;
  }

  function buildRadioGraph() {
    if (rBuilt || !audio) return;
    try {
      rMaster = audio.createGain();
      rMaster.gain.value = 0;
      rAnalyser = audio.createAnalyser();
      rAnalyser.fftSize = 256;
      rAnalyser.smoothingTimeConstant = 0.76;
      rMaster.connect(rAnalyser);
      rAnalyser.connect(audio.destination);

      // Continuous bandpass-filtered radio static noise source
      var bufLen = audio.sampleRate * 2;
      var buf = audio.createBuffer(1, bufLen, audio.sampleRate);
      var ch = buf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < bufLen; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        ch[i] = (b0 + b1 + b2 + white * 0.18) * 0.65;
      }
      rNoiseNode = audio.createBufferSource();
      rNoiseNode.buffer = buf;
      rNoiseNode.loop = true;

      rFilter = audio.createBiquadFilter();
      rFilter.type = 'bandpass';
      rFilter.frequency.value = 1400;
      rFilter.Q.value = 1.4;

      rStaticGain = audio.createGain();
      rStaticGain.gain.value = 0.04;

      rNoiseNode.connect(rFilter).connect(rStaticGain).connect(rMaster);
      rNoiseNode.start();

      // Atmospheric carrier / drone / organ oscillator pair
      rBedGain = audio.createGain();
      rBedGain.gain.value = 0.05;

      var bedFilter = audio.createBiquadFilter();
      bedFilter.type = 'lowpass';
      bedFilter.frequency.value = 680;

      rOsc1 = audio.createOscillator();
      rOsc2 = audio.createOscillator();
      rOsc1.type = 'sawtooth';
      rOsc2.type = 'triangle';
      rOsc1.frequency.value = 55;
      rOsc2.frequency.value = 82.4;

      // Subtle tape warble LFO
      rLfo = audio.createOscillator();
      rLfo.frequency.value = 0.45;
      rLfoGain = audio.createGain();
      rLfoGain.gain.value = 1.8;
      rLfo.connect(rLfoGain);
      rLfoGain.connect(rOsc1.frequency);
      rLfoGain.connect(rOsc2.frequency);

      rOsc1.connect(bedFilter);
      rOsc2.connect(bedFilter);
      bedFilter.connect(rBedGain).connect(rMaster);

      rOsc1.start();
      rOsc2.start();
      rLfo.start();
      rBuilt = true;
      configureStationSound();
    } catch (_) {}
  }

  function configureStationSound() {
    if (!rBuilt || !audio) return;
    var st = currentStation();
    var n = audio.currentTime;
    try {
      if (st.id === 'krvn') {
        rOsc1.type = 'triangle'; rOsc2.type = 'sine';
        rOsc1.frequency.setTargetAtTime(55, n, 0.25);
        rOsc2.frequency.setTargetAtTime(82.4, n, 0.25);
        rFilter.frequency.setTargetAtTime(1600, n, 0.2);
        rStaticGain.gain.setTargetAtTime(0.055, n, 0.2);
        rBedGain.gain.setTargetAtTime(0.045, n, 0.2);
        rLfo.frequency.setTargetAtTime(0.35, n, 0.2);
        deadAirState.filterHz = 1600; deadAirState.staticLevel = 0.055;
      } else if (st.id === 'numbers') {
        rOsc1.type = 'sine'; rOsc2.type = 'sine';
        rOsc1.frequency.setTargetAtTime(110, n, 0.2);
        rOsc2.frequency.setTargetAtTime(110.8, n, 0.2);
        rFilter.frequency.setTargetAtTime(2100, n, 0.2);
        rStaticGain.gain.setTargetAtTime(0.075, n, 0.2);
        rBedGain.gain.setTargetAtTime(0.025, n, 0.2);
        rLfo.frequency.setTargetAtTime(0.18, n, 0.2);
        deadAirState.filterHz = 2100; deadAirState.staticLevel = 0.075;
      } else if (st.id === 'vesper') {
        rOsc1.type = 'sawtooth'; rOsc2.type = 'triangle';
        rOsc1.frequency.setTargetAtTime(73.42, n, 0.3); // D2
        rOsc2.frequency.setTargetAtTime(110.0, n, 0.3); // A2
        rFilter.frequency.setTargetAtTime(950, n, 0.2);
        rStaticGain.gain.setTargetAtTime(0.032, n, 0.2);
        rBedGain.gain.setTargetAtTime(0.068, n, 0.2);
        rLfo.frequency.setTargetAtTime(0.65, n, 0.2);
        deadAirState.filterHz = 950; deadAirState.staticLevel = 0.032;
      } else if (st.id === 'nightshift') {
        rOsc1.type = 'sine'; rOsc2.type = 'triangle';
        rOsc1.frequency.setTargetAtTime(60, n, 0.2); // AM mains hum
        rOsc2.frequency.setTargetAtTime(120, n, 0.2);
        rFilter.frequency.setTargetAtTime(1850, n, 0.2);
        rStaticGain.gain.setTargetAtTime(0.062, n, 0.2);
        rBedGain.gain.setTargetAtTime(0.022, n, 0.2);
        rLfo.frequency.setTargetAtTime(0.25, n, 0.2);
        deadAirState.filterHz = 1850; deadAirState.staticLevel = 0.062;
      } else if (st.id === 'synth') {
        rOsc1.type = 'sawtooth'; rOsc2.type = 'sawtooth';
        rOsc1.frequency.setTargetAtTime(65.41, n, 0.15); // C2
        rOsc2.frequency.setTargetAtTime(98.0, n, 0.15);  // G2
        rFilter.frequency.setTargetAtTime(1100, n, 0.2);
        rStaticGain.gain.setTargetAtTime(0.018, n, 0.2);
        rBedGain.gain.setTargetAtTime(0.052, n, 0.2);
        rLfo.frequency.setTargetAtTime(0.9, n, 0.2);
        deadAirState.filterHz = 1100; deadAirState.staticLevel = 0.018;
      } else {
        // spiritbox
        rOsc1.type = 'sine'; rOsc2.type = 'sawtooth';
        rOsc1.frequency.setTargetAtTime(48, n, 0.15);
        rOsc2.frequency.setTargetAtTime(93, n, 0.15);
        rFilter.frequency.setTargetAtTime(2500, n, 0.15);
        rStaticGain.gain.setTargetAtTime(0.09, n, 0.15);
        rBedGain.gain.setTargetAtTime(0.035, n, 0.15);
        rLfo.frequency.setTargetAtTime(2.6, n, 0.15);
        deadAirState.filterHz = 2500; deadAirState.staticLevel = 0.09;
      }
      rFilter.Q.setTargetAtTime(1.4, n, 0.15);
    } catch (_) {}
  }

  // Short synth note routed through the radio master bus
  function radioNote(freq, dur, vol, wave, sweepTo) {
    if (!rBuilt || !audio || !isAudioAllowed()) return;
    try {
      var n = audio.currentTime;
      var o = audio.createOscillator();
      var g = audio.createGain();
      o.type = wave || 'sine';
      o.frequency.setValueAtTime(freq, n);
      if (sweepTo) o.frequency.exponentialRampToValueAtTime(sweepTo, n + dur);
      g.gain.setValueAtTime(0.0008, n);
      g.gain.linearRampToValueAtTime(vol || 0.06, n + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, n + dur);
      o.connect(g).connect(rMaster);
      o.start(n);
      o.stop(n + dur + 0.02);
    } catch (_) {}
  }

  // Tuning dial static burst + shortwave whistle when changing channels
  function playTuningSweep() {
    sound();
    buildRadioGraph();
    deadAirState.sweepBoost = 1.0;
    if (!audio || (window.__blacktop && window.__blacktop._muted)) return;
    try {
      var n = audio.currentTime;
      var outNode = rAnalyser || audio.destination;
      var len = Math.floor(audio.sampleRate * 0.22);
      var buf = audio.createBuffer(1, len, audio.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1);
      var src = audio.createBufferSource();
      src.buffer = buf;
      var bp = audio.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(750, n);
      bp.frequency.exponentialRampToValueAtTime(3400, n + 0.18);
      bp.Q.value = 3.2;
      var g = audio.createGain();
      g.gain.setValueAtTime(0.001, n);
      g.gain.linearRampToValueAtTime(0.14, n + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, n + 0.22);
      src.connect(bp).connect(g).connect(outNode);
      src.start(n);
      src.stop(n + 0.23);

      // Faint carrier heterodyne whistle
      var wh = audio.createOscillator();
      var wg = audio.createGain();
      wh.type = 'sine';
      wh.frequency.setValueAtTime(1650, n);
      wh.frequency.exponentialRampToValueAtTime(620, n + 0.19);
      wg.gain.setValueAtTime(0.032, n);
      wg.gain.exponentialRampToValueAtTime(0.0008, n + 0.20);
      wh.connect(wg).connect(outNode);
      wh.start(n);
      wh.stop(n + 0.21);
    } catch (_) {}
    try {
      if (window.BlacktopAndroid && typeof window.BlacktopAndroid.haptic === 'function') {
        window.BlacktopAndroid.haptic('light');
      }
    } catch (_) {}
  }

  // Spectral formant voice fallback + radio squelch bed with Jitter, 100ms Shadow Dissonance & Static Fade (0.2 -> 1.0 -> 0.5)
  function playRadioVoiceBed(style, fallbackSpeak) {
    sound();
    buildRadioGraph();
    if (!audio || !isAudioAllowed()) return;
    try {
      var n = audio.currentTime;
      // Short radio squelch click at start of transmission
      radioNote(1850 + (Math.random() - 0.5) * 180, 0.06, 0.045, 'square', 900);

      if (fallbackSpeak) {
        var syllables = style === 'numbers' ? 5 : 7;
        var layers = (style === 'spiritbox' || style === 'whisper' || style === 'broadcast') ? 2 : 1;
        for (var layer = 0; layer < layers; layer++) {
          var offset = layer === 1 ? 0.10 : 0; // 100ms Shadow Speak dissonance offset
          var pitchShift = layer === 1 ? 1.14 : 1.0;
          var layerGain = layer === 1 ? 0.65 : 1.0;
          for (var i = 0; i < syllables; i++) {
            var frac = i / Math.max(1, syllables - 1);
            // Static Fade envelope: 0.2 -> peak 1.0 -> dissipate 0.5
            var ramp = frac < 0.3 ? (0.2 + 0.8 * (frac / 0.3)) : (1.0 - 0.5 * ((frac - 0.3) / 0.7));
            var t0 = n + 0.08 + offset + i * (style === 'whisper' ? 0.34 : 0.24);
            var len = Math.floor(audio.sampleRate * 0.20);
            var buf = audio.createBuffer(1, len, audio.sampleRate);
            var ch = buf.getChannelData(0);
            for (var j = 0; j < len; j++) ch[j] = (Math.random() * 2 - 1);
            var src = audio.createBufferSource();
            src.buffer = buf;

            var f1 = audio.createBiquadFilter();
            f1.type = 'bandpass';
            var jitterMul = 1 + (Math.random() - 0.5) * 0.10;
            var formant = [480, 720, 1150, 620, 940, 540, 1320][i % 7] * pitchShift * jitterMul;
            f1.frequency.setValueAtTime(formant, t0);
            f1.frequency.exponentialRampToValueAtTime(formant * 0.78, t0 + 0.18);
            f1.Q.value = 7.5;

            var g = audio.createGain();
            var peakVol = 0.16 * ramp * layerGain;
            g.gain.setValueAtTime(0.001, t0);
            g.gain.linearRampToValueAtTime(peakVol, t0 + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.19);

            src.connect(f1).connect(g).connect(rMaster);
            src.start(t0);
            src.stop(t0 + 0.21);

            if (style !== 'whisper' || layer === 1) {
              var vo = audio.createOscillator();
              var vg = audio.createGain();
              vo.type = 'sawtooth';
              var baseF = (style === 'numbers' ? 210 : 124 + (i % 3) * 14) * pitchShift * jitterMul;
              vo.frequency.setValueAtTime(baseF, t0);
              vo.frequency.exponentialRampToValueAtTime(baseF * 0.78, t0 + 0.18);
              vg.gain.setValueAtTime(0.028 * ramp * layerGain, t0);
              vg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.19);
              vo.connect(f1);
              vo.start(t0);
              vo.stop(t0 + 0.20);
            }
          }
        }
      }
    } catch (_) {}
  }

  // --- Speak an Eerie Voice Clip (Hybrid Android TTS + Spectral Radio Bed + Live Caption) ---
  function triggerVoiceClip(customClip, overrideStyle) {
    var st = currentStation();
    var clip = customClip || st.clips[Math.floor(Math.random() * st.clips.length)];
    var style = overrideStyle || st.style;

    var nowMs = performance.now();
    var durMs = Math.max(3200, clip.text.length * 68);
    window.__voiceActiveUntil = nowMs + durMs;
    voiceMeta.active = true;
    voiceMeta.startedAt = nowMs;
    voiceMeta.endsAt = nowMs + durMs;
    voiceMeta.text = clip.text;
    voiceMeta.speaker = clip.speaker;
    voiceMeta.style = style;
    showCaption(st.freq + ' · ' + clip.speaker, clip.text, st.color);

    if (!isAudioAllowed()) return;
    sound();
    buildRadioGraph();

    var nativeSpoke = false;
    try {
      if (window.BlacktopAndroid && typeof window.BlacktopAndroid.speakVoice === 'function') {
        nativeSpoke = !!window.BlacktopAndroid.speakVoice(clip.text, style);
      }
    } catch (_) {}

    // Layer crackling radio squelch + formant whisper fallback if TTS was unavailable
    playRadioVoiceBed(style, !nativeSpoke);

    if (tunerOpen) renderRadioUI();
  }

  function showCaption(header, line, color) {
    currentCaption = header + ' — “' + line + '”';
    captionTimer = Math.max(5.5, Math.min(9.5, line.length * 0.075));
    if (!subEl) {
      subEl = document.createElement('div');
      subEl.id = 'radio-sub';
      var hud = $('hud');
      if (hud) hud.appendChild(subEl);
    }
    if (subEl) {
      subEl.innerHTML = '<b style="color:' + (color || '#ffca85') + '">' + header + '</b><span>“' + line + '”</span>';
      subEl.classList.add('show');
    }
  }

  // --- Per-Frame Musical/Atmospheric Sequencer & Context EVP Triggers ---
  var NUMBERS_MELODY = [523.25, 659.25, 587.33, 440.0, 523.25, 392.0, 440.0, 329.63];
  var VESPER_CHORDS = [
    [146.83, 220.0, 261.63], // Dm
    [116.54, 174.61, 220.0], // Bbmaj7
    [130.81, 196.0, 246.94], // C
    [110.0,  164.81, 220.0]  // Am
  ];
  var SYNTH_ARP = [130.81, 155.56, 196.0, 233.08, 196.0, 155.56, 146.83, 196.0];

  function tickRadio(dt) {
    var stState = ensureRadioState();

    // Update live voice clip & transient decay state
    var nowMs = performance.now();
    voiceMeta.active = !!(stState.on && nowMs < voiceMeta.endsAt);
    deadAirState.sweepBoost = Math.max(0, deadAirState.sweepBoost - dt * 3.1);
    deadAirState.pingBoost = Math.max(0, deadAirState.pingBoost - dt * 2.2);

    // Update subtitle fade
    if (captionTimer > 0) {
      captionTimer -= dt;
      if (captionTimer <= 0 && subEl) {
        subEl.classList.remove('show');
      }
    }

    if (title || window.__garageActive || (paused && !tunerOpen)) {
      if (rMaster && audio) {
        try { rMaster.gain.setTargetAtTime(0, audio.currentTime, 0.12); } catch (_) {}
      }
      if (!title && !window.__garageActive && window.__radioVizTick) {
        window.__radioVizTick(dt);
      }
      return;
    }

    if (audio && !rBuilt) buildRadioGraph();
    if (!rBuilt || !rMaster) {
      if (window.__radioVizTick) window.__radioVizTick(dt);
      return;
    }

    var allowed = isAudioAllowed();
    // Louder in the car or when inspecting the receiver, quieter portable radio on foot
    var targetVol = allowed ? (stState.vol * ((s.drive || tunerOpen) ? 0.85 : 0.42)) : 0;

    // Proximity interference boost near spirits or supernatural fog zones
    var spiritDist = 999;
    if (typeof enemy !== 'undefined' && Array.isArray(enemy)) {
      for (var i = 0; i < enemy.length; i++) {
        var dd = d(enemy[i], s);
        if (dd < spiritDist) spiritDist = dd;
      }
    }
    var nearSpirit = spiritDist < 22;
    deadAirState.spiritProximity = nearSpirit ? clamp(1 - spiritDist / 22, 0, 1) : 0;
    if (nearSpirit && allowed && rStaticGain && !deadAirState.scrubActive) {
      var boost = deadAirState.spiritProximity * 0.11;
      try { rStaticGain.gain.setTargetAtTime(0.05 + boost, audio.currentTime, 0.15); } catch (_) {}
    }

    try {
      rMaster.gain.setTargetAtTime(targetVol, audio.currentTime, 0.18);
    } catch (_) {}

    if (!allowed) {
      if (window.__radioVizTick) window.__radioVizTick(dt);
      return;
    }

    var st = currentStation();
    stepTimer += dt;

    if (st.id === 'krvn' && stepTimer >= 2.2) {
      stepTimer = 0;
      stepBeat++;
      // Haunting emergency pip & deep dark pulse
      if (stepBeat % 4 === 0) radioNote(960, 0.26, 0.045, 'sine');
      if (stepBeat % 2 === 0) radioNote(110, 0.9, 0.04, 'triangle', 104);
    } else if (st.id === 'numbers' && stepTimer >= 0.42) {
      stepTimer = 0;
      stepBeat++;
      if (stepBeat % 12 < 8) {
        var nf = NUMBERS_MELODY[stepBeat % 8];
        radioNote(nf, 0.34, 0.055, 'triangle');
      }
    } else if (st.id === 'vesper' && stepTimer >= 2.8) {
      stepTimer = 0;
      stepBeat++;
      var chord = VESPER_CHORDS[stepBeat % VESPER_CHORDS.length];
      for (var c = 0; c < chord.length; c++) {
        radioNote(chord[c], 2.5, 0.032, 'sawtooth', chord[c] * 0.992);
      }
      if (stepBeat % 3 === 0) radioNote(587.33, 1.8, 0.026, 'sine', 580);
    } else if (st.id === 'nightshift' && stepTimer >= 1.6) {
      stepTimer = 0;
      stepBeat++;
      if (stepBeat % 5 === 0) radioNote(420, 0.18, 0.02, 'sine', 380);
    } else if (st.id === 'synth' && stepTimer >= 0.24) {
      stepTimer = 0;
      stepBeat++;
      var af = SYNTH_ARP[stepBeat % SYNTH_ARP.length];
      radioNote(af, 0.21, 0.048, 'sawtooth');
      if (stepBeat % 4 === 0) radioNote(65.41, 0.22, 0.075, 'triangle', 48);
    } else if (st.id === 'spiritbox' && stepTimer >= 0.28) {
      stepTimer = 0;
      stepBeat++;
      // Rapid spirit-box band sweep glitches
      if (rFilter && !deadAirState.scrubActive) {
        var sweepHz = 450 + Math.random() * 2800;
        deadAirState.filterHz = sweepHz;
        try {
          rFilter.frequency.setTargetAtTime(sweepHz, audio.currentTime, 0.04);
        } catch (_) {}
      }
      if (stepBeat % 3 === 0) {
        radioNote(240 + Math.random() * 900, 0.09, 0.035, 'sawtooth', 160 + Math.random() * 300);
      }
    }

    // Automatic ambient & proximity eerie voice clips (skip auto-triggers while user is inside tuner modal)
    if (!tunerOpen) {
      voiceCooldown -= dt;
      if (nearSpirit && time - lastCombatSpoken > 22 && voiceCooldown < 12) {
        lastCombatSpoken = time;
        voiceCooldown = 16;
        var cclip = COMBAT_EVPS[Math.floor(Math.random() * COMBAT_EVPS.length)];
        triggerVoiceClip(cclip, 'spiritbox');
      } else if (voiceCooldown <= 0) {
        voiceCooldown = st.id === 'spiritbox' ? (12 + Math.random() * 7) : (16 + Math.random() * 10);
        // Check if player just arrived near a haunted landmark for a location-specific EVP!
        var nearPlace = nearest();
        if (nearPlace && nearPlace.i !== lastLandmarkSpoken && LANDMARK_EVPS[nearPlace.i]) {
          lastLandmarkSpoken = nearPlace.i;
          triggerVoiceClip(LANDMARK_EVPS[nearPlace.i], st.style);
        } else {
          triggerVoiceClip(null, null);
        }
      }
    }

    if (window.__radioVizTick) window.__radioVizTick(dt);
  }

  // --- Tune / Power Controls ---
  function selectStation(idx, announceClip) {
    var stState = ensureRadioState();
    stState.idx = ((idx % STATIONS.length) + STATIONS.length) % STATIONS.length;
    stState.on = true;
    save();
    playTuningSweep();
    configureStationSound();
    var st = currentStation();
    note(st.freq + ' · ' + st.name, 2.5);
    if (announceClip) {
      voiceCooldown = 17;
      setTimeout(function () {
        if (ensureRadioState().on) triggerVoiceClip(null, null);
      }, 280);
    }
    if (tunerOpen) renderRadioUI();
  }

  function stepStation(delta) {
    selectStation(ensureRadioState().idx + delta, true);
  }

  function toggleRadioPower() {
    var stState = ensureRadioState();
    stState.on = !stState.on;
    save();
    if (!stState.on) {
      voiceMeta.active = false;
      voiceMeta.endsAt = 0;
      window.__voiceActiveUntil = 0;
      try { window.BlacktopAndroid && window.BlacktopAndroid.stopVoice && window.BlacktopAndroid.stopVoice(); } catch (_) {}
      if (subEl) subEl.classList.remove('show');
      note('Radio OFF', 2);
    } else {
      playTuningSweep();
      configureStationSound();
      var st = currentStation();
      note('Tuned · ' + st.freq + ' · ' + st.name, 2.5);
    }
    if (tunerOpen) renderRadioUI();
  }

  // --- Interactive In-Game Radio Tuner Modal (#radio-ui) ---
  function buildRadioDOM() {
    if (radioRoot) return radioRoot;
    radioRoot = document.createElement('div');
    radioRoot.id = 'radio-ui';
    radioRoot.innerHTML =
      '<div class="r-card">' +
        '<div class="r-head">' +
          '<div><span class="r-kicker">HOLLOW COUNTY · PARANORMAL RECEIVER</span><h3 id="r-title">66.6 FM</h3></div>' +
          '<button id="r-close" type="button">CLOSE</button>' +
        '</div>' +
        '<div id="r-desc" class="r-desc"></div>' +
        '<div class="r-viz-wrap">' +
          '<div class="r-viz-top">' +
            '<div class="r-viz-meta">' +
              '<span id="r-viz-status" class="r-viz-badge">DEAD AIR</span>' +
              '<span id="r-viz-hz" class="r-viz-hz">1600 HZ · CARRIER</span>' +
            '</div>' +
            '<div class="r-viz-modes">' +
              '<button type="button" class="r-vmode on" data-mode="scope">SCOPE</button>' +
              '<button type="button" class="r-vmode" data-mode="spectrum">SPEC</button>' +
              '<button type="button" class="r-vmode" data-mode="echo">EVP</button>' +
            '</div>' +
          '</div>' +
          '<canvas id="r-viz-canvas" class="r-viz-canvas"></canvas>' +
          '<div class="r-viz-foot">' +
            '<span id="r-viz-hint">DRAG WAVE TO SWEEP FILTER · TAP TO PING</span>' +
            '<span id="r-viz-db">-24 dB</span>' +
          '</div>' +
        '</div>' +
        '<div id="r-list" class="r-list"></div>' +
        '<div id="r-transcript" class="r-transcript"></div>' +
        '<div class="r-acts">' +
          '<button id="r-power" type="button">POWER: ON</button>' +
          '<button id="r-evp" class="gold" type="button">PLAY VOICE CLIP</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(radioRoot);

    radioRoot.addEventListener('click', function (e) {
      if (e.target === radioRoot) closeRadioTuner();
    });
    radioRoot.querySelector('#r-close').onclick = closeRadioTuner;
    radioRoot.querySelector('#r-power').onclick = toggleRadioPower;
    radioRoot.querySelector('#r-evp').onclick = function () {
      var stState = ensureRadioState();
      if (!stState.on) {
        stState.on = true;
        save();
        configureStationSound();
      }
      voiceCooldown = 17;
      triggerVoiceClip(null, null);
    };
    if (typeof window.__radioVizBind === 'function') {
      window.__radioVizBind(radioRoot);
    }
    return radioRoot;
  }

  function renderRadioUI() {
    if (!radioRoot) return;
    var stState = ensureRadioState();
    var st = currentStation();
    radioRoot.querySelector('#r-title').innerHTML =
      '<span style="color:' + st.color + '">' + st.freq + '</span> · ' + st.name;
    radioRoot.querySelector('#r-desc').textContent = st.desc;
    radioRoot.querySelector('#r-power').textContent = stState.on ? 'RADIO: ON' : 'RADIO: OFF';
    radioRoot.querySelector('#r-power').classList.toggle('off', !stState.on);

    var tr = radioRoot.querySelector('#r-transcript');
    tr.textContent = currentCaption || 'Tap PLAY VOICE CLIP or tune a frequency to intercept a broadcast.';

    var list = radioRoot.querySelector('#r-list');
    list.innerHTML = '';
    STATIONS.forEach(function (item, idx) {
      var active = idx === stState.idx && stState.on;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'r-st' + (active ? ' on' : '');
      btn.innerHTML =
        '<span class="r-freq" style="color:' + item.color + '">' + item.freq + '</span>' +
        '<span class="r-meta"><b>' + item.name + '</b><small>' + item.tag + '</small></span>' +
        '<span class="r-badge">' + (active ? 'ON AIR' : 'TUNE') + '</span>';
      btn.onclick = function () {
        selectStation(idx, true);
      };
      list.appendChild(btn);
    });
  }

  function openRadioTuner() {
    if (title) startGame();
    if (window.__garageActive && window.__closeGarage) window.__closeGarage();
    sound();
    buildRadioGraph();
    buildRadioDOM();
    tunerOpen = true;
    window.__radioTunerOpen = true;
    paused = true;
    resetInput();
    radioRoot.classList.add('open');
    renderRadioUI();
    try { window.BlacktopAndroid && window.BlacktopAndroid.haptic('light'); } catch (_) {}
  }

  function closeRadioTuner() {
    if (!tunerOpen) return;
    tunerOpen = false;
    window.__radioTunerOpen = false;
    if (radioRoot) radioRoot.classList.remove('open');
    paused = false;
    resetInput();
  }

  // Make the existing #freq HUD pill interactive!
  var freqPill = $('freq');
  if (freqPill) {
    freqPill.addEventListener('click', function () {
      openRadioTuner();
    });
  }

  // Expose hooks globally for app.js & android-bridge.js
  window.__radioTunerOpen = false;
  window.__radioTick = tickRadio;
  window.__radioLabel = function (driving) {
    var stState = ensureRadioState();
    var st = currentStation();
    if (!stState.on) return 'RADIO · OFF (TAP)';
    return st.freq + ' · ' + (driving ? st.name.toUpperCase() : st.name.toUpperCase()) + ' ▾';
  };
  window.__openRadioTuner = openRadioTuner;
  window.__closeRadioTuner = closeRadioTuner;
  window.__radioStep = stepStation;
  window.__radioToggle = toggleRadioPower;
  window.__radioPlayClip = function () {
    if (title) startGame();
    var stState = ensureRadioState();
    if (!stState.on) {
      stState.on = true;
      save();
      configureStationSound();
    }
    voiceCooldown = 17;
    triggerVoiceClip(null, null);
  };
  window.__getRadioSummary = function () {
    var stState = ensureRadioState();
    var st = currentStation();
    return {
      stationFreq: st.freq,
      stationName: st.name,
      stationTag: st.tag,
      radioOn: stState.on
    };
  };

  window.__radioVizAPI = {
    getAnalyser: function () { return rAnalyser; },
    getStation: currentStation,
    getState: function () {
      var stState = ensureRadioState();
      return {
        on: stState.on,
        vol: stState.vol,
        tunerOpen: tunerOpen,
        paused: paused,
        title: title,
        voice: voiceMeta,
        deadAir: deadAirState
      };
    },
    setFilterScrub: function (active, norm01) {
      deadAirState.scrubActive = !!active;
      var clamped = clamp(typeof norm01 === 'number' ? norm01 : 0.5, 0, 1);
      deadAirState.scrubNorm = clamped;
      if (!rBuilt || !audio || !rFilter) return;
      var n = audio.currentTime;
      try {
        if (active) {
          var targetHz = 280 * Math.pow(3800 / 280, clamped);
          deadAirState.filterHz = targetHz;
          rFilter.frequency.setTargetAtTime(targetHz, n, 0.03);
          rFilter.Q.setTargetAtTime(5.4, n, 0.04);
          if (rStaticGain) {
            rStaticGain.gain.setTargetAtTime(0.085 + Math.abs(clamped - 0.5) * 0.06, n, 0.04);
          }
        } else {
          configureStationSound();
        }
      } catch (_) {}
    },
    pingCarrier: function (norm01) {
      sound();
      buildRadioGraph();
      var clamped = clamp(typeof norm01 === 'number' ? norm01 : 0.5, 0, 1);
      deadAirState.pingBoost = 1.0;
      deadAirState.pingNorm = clamped;
      if (isAudioAllowed()) {
        var freq = 260 + clamped * 1680;
        radioNote(freq, 0.24, 0.075, 'sine', freq * 0.72);
        radioNote(freq * 1.498, 0.18, 0.04, 'triangle', freq * 1.12);
      }
      try {
        if (window.BlacktopAndroid && typeof window.BlacktopAndroid.haptic === 'function') {
          window.BlacktopAndroid.haptic('light');
        }
      } catch (_) {}
    }
  };
})();
