(function () {
  'use strict';

  var mode = 'scope'; // 'scope' | 'spectrum' | 'echo'
  var canvas = null;
  var ctx = null;
  var statusEl = null;
  var hzEl = null;
  var dbEl = null;
  var hintEl = null;
  var modeButtons = [];

  var miniCanvas = null;
  var miniCtx = null;

  var timeData = new Uint8Array(128);
  var freqData = new Uint8Array(128);
  var smoothWave = new Float32Array(96);
  var ghostWave = new Float32Array(96);
  var smoothBars = new Float32Array(36);
  var peakCaps = new Float32Array(36);
  var evpHistory = new Float32Array(72);
  var evpVoiceFlags = new Uint8Array(72);
  var evpCursor = 0;
  var evpAcc = 0;

  var vizTime = 0;
  var smoothedDb = -48;
  var isDragging = false;
  var pointerStartX = 0;
  var pointerMoved = false;
  var scrubX = 0.5;
  var rippleAge = 99;
  var rippleNorm = 0.5;
  var uiThrottle = 0;

  // Compute realistic vocal cadence envelope from the active eerie voice clip text
  function computeVoiceEnvelope(voice, tNow) {
    if (!voice || !voice.active || !voice.text) return 0;
    var dur = Math.max(800, voice.endsAt - voice.startedAt);
    var elapsed = tNow - voice.startedAt;
    if (elapsed < 0 || elapsed > dur) return 0;

    var progress = elapsed / dur;
    // Static Fade envelope (0.2 -> peak 1.0 -> dissipate 0.5) matching ParanormalVoiceEngine
    var macro = progress < 0.22
      ? (0.25 + 0.75 * (progress / 0.22))
      : (1.0 - 0.48 * ((progress - 0.22) / 0.78));

    var idx = Math.min(voice.text.length - 1, Math.floor(progress * voice.text.length));
    var ch = voice.text.charAt(idx);
    var code = ch.charCodeAt(0);
    var isPause = ch === ' ' || ch === '.' || ch === ',' || ch === '…' || ch === '—';
    var isVowel = 'aeiouyAEIOUY'.indexOf(ch) !== -1;

    // Syllable modulation + dynamic jitter
    var sylRate = voice.style === 'whisper' ? 14.5 : (voice.style === 'numbers' ? 11.0 : 18.5);
    var sylWave = 0.55 + 0.45 * Math.sin(vizTime * sylRate + (code % 7));
    var baseAmp = isPause ? 0.14 : (isVowel ? 1.0 : 0.68);
    var jitter = 0.86 + 0.24 * Math.sin(vizTime * 37.3 + code * 0.7);
    return clamp(macro * baseAmp * sylWave * jitter, 0, 1.15);
  }

  // Check if car is currently inside any supernatural fog zone for dead-air interference coloring
  function getFogInterference() {
    if (typeof window.__fogZonesData !== 'function' || typeof s === 'undefined') return 0;
    var zones = window.__fogZonesData();
    if (!zones || !zones.length) return 0;
    var px = s.drive ? s.cx : s.x;
    var pz = s.drive ? s.cz : s.z;
    var best = 0;
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      var dist = Math.hypot(px - z.x, pz - z.z);
      if (dist < z.r) {
        var k = 1 - dist / z.r;
        if (k > best) best = k;
      }
    }
    return best;
  }

  // Ensure crisp HiDPI backing store without reallocating every frame
  function syncCanvasSize(cEl, targetH) {
    if (!cEl) return null;
    var rect = cEl.getBoundingClientRect();
    var cssW = Math.max(40, Math.round(rect.width));
    var cssH = Math.max(12, Math.round(rect.height || targetH));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var needW = Math.round(cssW * dpr);
    var needH = Math.round(cssH * dpr);
    if (cEl.width !== needW || cEl.height !== needH) {
      cEl.width = needW;
      cEl.height = needH;
    }
    return { w: cssW, h: cssH, dpr: dpr };
  }

  function injectMiniHudCanvas() {
    if (miniCanvas) return;
    var pill = $('freq');
    if (!pill) return;
    miniCanvas = document.createElement('canvas');
    miniCanvas.id = 'freq-mini-viz';
    miniCanvas.width = 76;
    miniCanvas.height = 24;
    pill.appendChild(miniCanvas);
    miniCtx = miniCanvas.getContext('2d');
  }

  function bindVisualizerDOM(rootEl) {
    if (!rootEl) return;
    canvas = rootEl.querySelector('#r-viz-canvas');
    statusEl = rootEl.querySelector('#r-viz-status');
    hzEl = rootEl.querySelector('#r-viz-hz');
    dbEl = rootEl.querySelector('#r-viz-db');
    hintEl = rootEl.querySelector('#r-viz-hint');
    modeButtons = Array.prototype.slice.call(rootEl.querySelectorAll('.r-vmode'));

    if (canvas) {
      ctx = canvas.getContext('2d');
      bindCanvasInteraction(canvas);
    }

    modeButtons.forEach(function (btn) {
      btn.onclick = function () {
        mode = btn.getAttribute('data-mode') || 'scope';
        modeButtons.forEach(function (b) {
          b.classList.toggle('on', b === btn);
        });
        try { window.BlacktopAndroid && window.BlacktopAndroid.haptic('light'); } catch (_) {}
      };
    });
  }

  function bindCanvasInteraction(cEl) {
    function normFromEvent(e) {
      var r = cEl.getBoundingClientRect();
      if (!r.width) return 0.5;
      return clamp((e.clientX - r.left) / r.width, 0, 1);
    }

    cEl.addEventListener('pointerdown', function (e) {
      if (!window.__radioVizAPI) return;
      e.preventDefault();
      e.stopPropagation();
      try { cEl.setPointerCapture(e.pointerId); } catch (_) {}
      isDragging = true;
      pointerMoved = false;
      pointerStartX = e.clientX;
      scrubX = normFromEvent(e);
      window.__radioVizAPI.setFilterScrub(true, scrubX);
    });

    cEl.addEventListener('pointermove', function (e) {
      if (!isDragging || !window.__radioVizAPI) return;
      e.preventDefault();
      if (Math.abs(e.clientX - pointerStartX) > 7) pointerMoved = true;
      scrubX = normFromEvent(e);
      window.__radioVizAPI.setFilterScrub(true, scrubX);
    });

    function endScrub(e) {
      if (!isDragging) return;
      isDragging = false;
      var norm = e ? normFromEvent(e) : scrubX;
      if (window.__radioVizAPI) {
        window.__radioVizAPI.setFilterScrub(false, norm);
        if (!pointerMoved) {
          rippleAge = 0;
          rippleNorm = norm;
          window.__radioVizAPI.pingCarrier(norm);
        }
      }
    }

    cEl.addEventListener('pointerup', endScrub);
    cEl.addEventListener('pointercancel', endScrub);
  }

  // Sample real AnalyserNode + synthesize synchronized voice/dead-air spectral signal
  function sampleSignal(dt, api) {
    var st = api.getStation();
    var state = api.getState();
    var analyser = api.getAnalyser();
    var nowMs = performance.now();

    var hasLiveAudio = false;
    var liveRms = 0;
    if (analyser && state.on) {
      try {
        analyser.getByteTimeDomainData(timeData);
        analyser.getByteFrequencyData(freqData);
        var sumSq = 0;
        for (var i = 0; i < timeData.length; i++) {
          var v = (timeData[i] - 128) / 128;
          sumSq += v * v;
        }
        liveRms = Math.sqrt(sumSq / timeData.length);
        hasLiveAudio = liveRms > 0.002;
      } catch (_) {}
    }

    var voiceEnv = state.on ? computeVoiceEnvelope(state.voice, nowMs) : 0;
    var spirit = state.deadAir.spiritProximity || 0;
    var fog = getFogInterference();
    var sweep = state.deadAir.sweepBoost || 0;
    var ping = state.deadAir.pingBoost || 0;
    var deadNoise = state.on ? (state.deadAir.staticLevel * 2.1 + spirit * 0.42 + fog * 0.28 + sweep * 0.55) : 0;
    var carrierBase = state.on ? (0.08 + state.deadAir.staticLevel * 0.9) : 0;

    // 1. Update smooth oscilloscope waveform & 100ms ghost-echo trace
    var count = smoothWave.length;
    var energyPeak = 0;
    for (var w = 0; w < count; w++) {
      var u = w / (count - 1);
      var edgeWin = Math.sin(u * Math.PI); // Taper cleanly at edges of CRT scope
      var raw = 0;

      if (state.on) {
        if (hasLiveAudio) {
          var ti = Math.min(timeData.length - 1, Math.floor(u * timeData.length));
          raw += ((timeData[ti] - 128) / 128) * 2.4;
        }
        // Dead air carrier hum & crackle texture
        var hum = Math.sin(u * 14 + vizTime * 7.2) * carrierBase * 0.45 +
                  Math.sin(u * 31 - vizTime * 12.6) * deadNoise * 0.22;
        var crackle = (Math.sin(u * 117 + vizTime * 58) * Math.cos(u * 73 - vizTime * 41)) * deadNoise * 0.36;
        raw += (hum + crackle);

        // Eerie voice formant harmonics (blended smoothly so native Android TTS spikes visibly)
        if (voiceEnv > 0.02) {
          var f1 = Math.sin(u * 26 + vizTime * 24) * 0.48;
          var f2 = Math.sin(u * 54 - vizTime * 36) * 0.28;
          var f3 = Math.cos(u * 89 + vizTime * 49) * 0.16;
          raw += (f1 + f2 + f3) * voiceEnv * (0.65 + 0.35 * Math.sin(u * Math.PI * 3));
        }

        // Interactive carrier ping shockwave
        if (ping > 0.02) {
          var distP = Math.abs(u - state.deadAir.pingNorm);
          var ring = Math.exp(-distP * 14) * Math.sin(distP * 48 - vizTime * 34) * ping * 0.72;
          raw += ring;
        }

        // Filter scrub resonant peak boost under user's finger
        if (isDragging) {
          var distS = Math.abs(u - scrubX);
          raw += Math.exp(-distS * 16) * Math.sin(u * 68 + vizTime * 44) * 0.44;
        }
      }

      var target = clamp(raw * (0.35 + 0.65 * edgeWin), -1, 1);
      // 100ms ghost echo trails behind primary wave
      ghostWave[w] += (smoothWave[w] - ghostWave[w]) * clamp(dt * 9.5, 0, 1);
      smoothWave[w] += (target - smoothWave[w]) * clamp(dt * 24, 0, 1);
      var a = Math.abs(smoothWave[w]);
      if (a > energyPeak) energyPeak = a;
    }

    // 2. Update 36-band spectral analyzer bars & peak-hold caps
    var bCount = smoothBars.length;
    for (var b = 0; b < bCount; b++) {
      var bu = b / (bCount - 1);
      var val = 0;
      if (state.on) {
        if (hasLiveAudio) {
          var fi = Math.min(freqData.length - 1, Math.floor(Math.pow(bu, 1.35) * (freqData.length * 0.72)));
          val = (freqData[fi] / 255) * 1.15;
        }
        // Dead-air spectral noise floor & station harmonic signature
        var stationTone = Math.exp(-Math.pow((bu - (st.id === 'synth' ? 0.18 : st.id === 'spiritbox' ? 0.62 : 0.34)) * 5.2, 2)) * 0.32;
        var noiseFloor = (0.08 + deadNoise * 0.42) * (0.55 + 0.45 * Math.sin(b * 3.7 + vizTime * 19));
        val = Math.max(val, stationTone + noiseFloor);

        // Voice formant peaks in 300Hz–2400Hz band (bars ~18% to ~72%)
        if (voiceEnv > 0.02 && bu > 0.12 && bu < 0.78) {
          var bell = Math.sin(((bu - 0.12) / 0.66) * Math.PI);
          var formantRipple = 0.6 + 0.4 * Math.sin(bu * 24 + vizTime * 21);
          val += bell * formantRipple * voiceEnv * 0.72;
        }

        // Interactive filter scrub resonance spike
        if (isDragging) {
          val += Math.exp(-Math.pow((bu - scrubX) * 9, 2)) * 0.58;
        }
        if (ping > 0.02) {
          val += Math.exp(-Math.pow((bu - state.deadAir.pingNorm) * 11, 2)) * ping * 0.65;
        }
      }
      val = clamp(val, 0, 1);
      smoothBars[b] += (val - smoothBars[b]) * clamp(dt * (val > smoothBars[b] ? 24 : 9), 0, 1);
      if (smoothBars[b] > peakCaps[b]) {
        peakCaps[b] = smoothBars[b];
      } else {
        peakCaps[b] = Math.max(0, peakCaps[b] - dt * 0.36);
      }
    }

    // 3. Push rolling EVP voice-print history (~24 columns/sec)
    evpAcc += dt;
    if (evpAcc >= 0.042) {
      evpAcc = 0;
      evpHistory[evpCursor] = state.on ? clamp(energyPeak * 0.85 + voiceEnv * 0.42, 0.03, 1) : 0.01;
      evpVoiceFlags[evpCursor] = (voiceEnv > 0.22 || spirit > 0.45 || ping > 0.25) ? 1 : 0;
      evpCursor = (evpCursor + 1) % evpHistory.length;
    }

    // Smooth dB meter readout
    var targetDb = state.on ? clamp(-44 + (energyPeak * 34) + (voiceEnv * 12) + (spirit * 8), -48, -1) : -60;
    smoothedDb += (targetDb - smoothedDb) * clamp(dt * 10, 0, 1);

    return {
      st: st,
      state: state,
      voiceEnv: voiceEnv,
      spirit: spirit,
      fog: fog,
      energyPeak: energyPeak
    };
  }

  function drawMainVisualizer(sig) {
    if (!canvas || !ctx) return;
    var sz = syncCanvasSize(canvas, 108);
    if (!sz) return;

    var w = sz.w;
    var h = sz.h;
    var midY = h * 0.5;
    var st = sig.st;
    var state = sig.state;
    var primary = state.on ? (st.color || '#ffca85') : '#4e5b73';
    var accent = sig.voiceEnv > 0.16 ? '#7dfcff' : (sig.spirit > 0.35 ? '#ff5566' : '#8fd8ff');

    ctx.save();
    ctx.scale(sz.dpr, sz.dpr);

    // CRT Deep Receiver Backdrop
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050a16');
    bg.addColorStop(0.5, '#091224');
    bg.addColorStop(1, '#040812');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle spectral graticule grid
    ctx.strokeStyle = 'rgba(125,252,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var gx = 1; gx < 8; gx++) {
      var xPos = (w / 8) * gx;
      ctx.moveTo(xPos, 0);
      ctx.lineTo(xPos, h);
    }
    for (var gy = 1; gy < 4; gy++) {
      var yPos = (h / 4) * gy;
      ctx.moveTo(0, yPos);
      ctx.lineTo(w, yPos);
    }
    ctx.stroke();

    // Horizontal center axis
    ctx.strokeStyle = 'rgba(255,214,166,0.14)';
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    if (!state.on) {
      // Powered-off flat carrier line
      ctx.strokeStyle = 'rgba(120,138,170,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(155,172,202,0.55)';
      ctx.font = '700 9px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RECEIVER STANDBY · POWER OFF', w * 0.5, midY - 9);
      ctx.restore();
      return;
    }

    if (mode === 'scope') {
      drawScopeMode(w, h, midY, primary, accent, sig);
    } else if (mode === 'spectrum') {
      drawSpectrumMode(w, h, primary, accent, sig);
    } else {
      drawEvpMode(w, h, midY, primary, accent, sig);
    }

    // Interactive filter-sweep crosshair when user drags across waveform
    if (isDragging) {
      var sx = scrubX * w;
      var glowGrad = ctx.createLinearGradient(sx - 24, 0, sx + 24, 0);
      glowGrad.addColorStop(0, 'rgba(125,252,255,0)');
      glowGrad.addColorStop(0.5, 'rgba(125,252,255,0.22)');
      glowGrad.addColorStop(1, 'rgba(125,252,255,0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(sx - 24, 0, 48, h);

      ctx.strokeStyle = '#7dfcff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx, midY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tap harmonic ping shockwave ring
    if (rippleAge < 0.7) {
      var rp = rippleAge / 0.7;
      var rx = rippleNorm * w;
      ctx.strokeStyle = primary;
      ctx.globalAlpha = (1 - rp) * 0.85;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, midY, 6 + rp * 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Fine CRT scanlines overlay
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (var sl = 0; sl < h; sl += 3) {
      ctx.fillRect(0, sl, w, 1);
    }

    ctx.restore();
  }

  function drawScopeMode(w, h, midY, primary, accent, sig) {
    var count = smoothWave.length;
    var amp = h * 0.41;

    // 1. 100ms Shadow-Speak Ghost Echo Trace
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.42 + sig.voiceEnv * 0.36;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (var g = 0; g < count; g++) {
      var gx = (g / (count - 1)) * w;
      var gy = midY - ghostWave[g] * amp * 1.08;
      if (g === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
    ctx.restore();

    // 2. Soft filled spectral glow beneath primary waveform
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, midY);
    for (var f = 0; f < count; f++) {
      var fx = (f / (count - 1)) * w;
      var fy = midY - smoothWave[f] * amp;
      ctx.lineTo(fx, fy);
    }
    ctx.lineTo(w, midY);
    ctx.closePath();
    var fillG = ctx.createLinearGradient(0, 0, 0, h);
    fillG.addColorStop(0, primary);
    fillG.addColorStop(0.5, 'rgba(125,252,255,0.06)');
    fillG.addColorStop(1, primary);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = fillG;
    ctx.fill();
    ctx.restore();

    // 3. Primary luminous phosphor trace + bright hot core
    ctx.save();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = primary;
    ctx.shadowBlur = sig.voiceEnv > 0.15 ? 14 : 8;
    ctx.beginPath();
    for (var i = 0; i < count; i++) {
      var x = (i / (count - 1)) * w;
      var y = midY - smoothWave[i] * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#fff7ec';
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 0.9;
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.restore();
  }

  function drawSpectrumMode(w, h, primary, accent, sig) {
    var bCount = smoothBars.length;
    var padX = 8;
    var usableW = w - padX * 2;
    var step = usableW / bCount;
    var barW = Math.max(2, step * 0.68);
    var baseY = h - 8;
    var maxH = h - 18;

    // Highlight EVP Voice Frequency Band (300Hz–2400Hz)
    var vx1 = padX + usableW * 0.14;
    var vx2 = padX + usableW * 0.74;
    ctx.fillStyle = sig.voiceEnv > 0.12 ? 'rgba(125,252,255,0.10)' : 'rgba(125,252,255,0.035)';
    ctx.fillRect(vx1, 4, vx2 - vx1, h - 12);

    // Dead-air noise floor dashed line
    var floorY = baseY - (0.14 + sig.state.deadAir.staticLevel * 1.6 + sig.spirit * 0.22) * maxH;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,202,133,0.34)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, floorY);
    ctx.lineTo(w - padX, floorY);
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < bCount; i++) {
      var x = padX + i * step + (step - barW) * 0.5;
      var bh = Math.max(2, smoothBars[i] * maxH);
      var y = baseY - bh;
      var inVoiceBand = i >= 5 && i <= 26;

      var barGrad = ctx.createLinearGradient(0, baseY, 0, y);
      barGrad.addColorStop(0, primary);
      barGrad.addColorStop(1, (inVoiceBand && sig.voiceEnv > 0.14) ? '#7dfcff' : accent);
      ctx.fillStyle = barGrad;
      ctx.fillRect(x, y, barW, bh);

      // Peak-hold cap
      var py = baseY - peakCaps[i] * maxH;
      ctx.fillStyle = '#fff4e2';
      ctx.fillRect(x, Math.max(4, py - 2), barW, 2);
    }
  }

  function drawEvpMode(w, h, midY, primary, accent, sig) {
    var len = evpHistory.length;
    var colW = w / len;
    var maxHalf = h * 0.43;

    for (var i = 0; i < len; i++) {
      var idx = (evpCursor + i) % len;
      var v = evpHistory[idx];
      var isSpike = evpVoiceFlags[idx] === 1;
      var x = i * colW;
      var halfH = Math.max(2, v * maxHalf);
      var ageFade = 0.24 + (i / len) * 0.76;

      ctx.fillStyle = isSpike ? accent : primary;
      ctx.globalAlpha = ageFade * (isSpike ? 0.92 : 0.62);
      ctx.fillRect(x, midY - halfH, Math.max(1.5, colW - 1), halfH * 2);

      if (isSpike && v > 0.45) {
        ctx.fillStyle = '#fff5e6';
        ctx.globalAlpha = ageFade * 0.85;
        ctx.fillRect(x, midY - halfH - 2, Math.max(1.5, colW - 1), 2);
        ctx.fillRect(x, midY + halfH, Math.max(1.5, colW - 1), 2);
      }
    }
    ctx.globalAlpha = 1;

    // Live playhead edge beam on right
    ctx.strokeStyle = sig.voiceEnv > 0.14 ? '#7dfcff' : primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w - 2, 4);
    ctx.lineTo(w - 2, h - 4);
    ctx.stroke();
  }

  // Live Mini Spectral Waveform inside the compact #freq HUD pill
  function drawMiniHudWaveform(sig) {
    injectMiniHudCanvas();
    if (!miniCanvas || !miniCtx) return;
    var pill = $('freq');
    if (!pill || pill.offsetParent === null) return;

    var w = miniCanvas.width;
    var h = miniCanvas.height;
    var midY = h * 0.5;
    miniCtx.clearRect(0, 0, w, h);

    if (!sig.state.on) {
      miniCtx.strokeStyle = 'rgba(150,165,190,0.45)';
      miniCtx.lineWidth = 1.5;
      miniCtx.beginPath();
      miniCtx.moveTo(2, midY);
      miniCtx.lineTo(w - 2, midY);
      miniCtx.stroke();
      return;
    }

    var strokeCol = sig.voiceEnv > 0.16
      ? '#7dfcff'
      : (sig.spirit > 0.35 ? '#ff5b6a' : (sig.st.color || '#ffca85'));

    miniCtx.save();
    miniCtx.strokeStyle = strokeCol;
    miniCtx.lineWidth = sig.voiceEnv > 0.16 ? 2.1 : 1.7;
    miniCtx.shadowColor = strokeCol;
    miniCtx.shadowBlur = sig.voiceEnv > 0.16 ? 6 : 3;
    miniCtx.beginPath();
    var pts = 24;
    for (var i = 0; i < pts; i++) {
      var wi = Math.floor((i / (pts - 1)) * (smoothWave.length - 1));
      var x = 2 + (i / (pts - 1)) * (w - 4);
      var y = midY - smoothWave[wi] * (h * 0.44);
      if (i === 0) miniCtx.moveTo(x, y);
      else miniCtx.lineTo(x, y);
    }
    miniCtx.stroke();
    miniCtx.restore();
  }

  function updateTelemetryText(sig, dt) {
    uiThrottle += dt;
    if (uiThrottle < 0.09) return;
    uiThrottle = 0;

    if (!statusEl || !hzEl || !dbEl) return;
    var state = sig.state;
    var st = sig.st;

    var badgeText = 'DEAD AIR';
    var badgeClass = 'r-viz-badge';
    if (!state.on) {
      badgeText = 'OFFLINE';
      badgeClass = 'r-viz-badge off';
    } else if (isDragging) {
      badgeText = 'FILTER SWEEP';
      badgeClass = 'r-viz-badge sweep';
    } else if (sig.voiceEnv > 0.14) {
      badgeText = 'VOICE LOCK';
      badgeClass = 'r-viz-badge voice';
    } else if (sig.spirit > 0.32) {
      badgeText = 'EVP SURGE';
      badgeClass = 'r-viz-badge surge';
    } else if (sig.fog > 0.2) {
      badgeText = 'FOG DRIFT';
      badgeClass = 'r-viz-badge sweep';
    }

    if (statusEl.textContent !== badgeText) statusEl.textContent = badgeText;
    if (statusEl.className !== badgeClass) statusEl.className = badgeClass;

    var liveHz = Math.round(state.deadAir.filterHz || 1600);
    var hzLabel = state.on
      ? (liveHz + ' HZ · ' + (sig.voiceEnv > 0.14 ? (state.voice.speaker || 'EVP') : st.freq))
      : 'NO CARRIER';
    if (hzEl.textContent !== hzLabel) hzEl.textContent = hzLabel;

    var dbLabel = Math.round(smoothedDb) + ' dB';
    if (dbEl.textContent !== dbLabel) dbEl.textContent = dbLabel;

    if (hintEl) {
      var hintText = isDragging
        ? 'ISOLATING BANDPASS · ' + liveHz + ' HZ'
        : (sig.voiceEnv > 0.14 ? 'INTERCEPTING EERIE VOICE TRANSMISSION' : 'DRAG WAVE TO SWEEP FILTER · TAP TO PING');
      if (hintEl.textContent !== hintText) hintEl.textContent = hintText;
    }
  }

  function tickVisualizer(dt) {
    if (!window.__radioVizAPI) return;
    vizTime += dt;
    if (rippleAge < 10) rippleAge += dt;

    var sig = sampleSignal(dt, window.__radioVizAPI);
    drawMiniHudWaveform(sig);

    if (sig.state.tunerOpen) {
      drawMainVisualizer(sig);
      updateTelemetryText(sig, dt);
    }
  }

  // Expose hooks called by radio-engine.js
  window.__radioVizBind = bindVisualizerDOM;
  window.__radioVizTick = tickVisualizer;
})();
