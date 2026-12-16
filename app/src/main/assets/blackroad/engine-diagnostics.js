(function () {
  'use strict';

  // --- 4 Paranormal Automotive Subsystems & Trouble Codes ---
  var SUBSYSTEMS = [
    {
      id: 'ignition',
      code: 'P0666',
      name: 'Ignition Coil',
      faultTitle: 'Ectoplasmic Misfire',
      symptom: 'Sporadic throttle sputter and dark spark hesitation.',
      repairKind: 'purge',
      repairHint: 'Tap PULSE PURGE rapidly to burn ectoplasm off the spark plugs.',
      color: '#ff9452',
      cash: 35,
      xp: 25
    },
    {
      id: 'alternator',
      code: 'U0213',
      name: 'Alternator & Lights',
      faultTitle: 'EMF Phase Bleed',
      symptom: 'Headlights flicker wildly and voltage sags near anomalies.',
      repairKind: 'tune',
      repairHint: 'Slide the Phase Tuner until the crimson interference wave locks flat.',
      color: '#ff5b7a',
      cash: 40,
      xp: 30
    },
    {
      id: 'coolant',
      code: 'P0113',
      name: 'Radiator & Coolant',
      faultTitle: 'Graveyard Frost Hex',
      symptom: 'Sub-zero spectral chill drops top speed and stiffens handling.',
      repairKind: 'flush',
      repairHint: 'Pump the Thermal Salt Valve 3 times to thaw the radiator core.',
      color: '#7dfcff',
      cash: 35,
      xp: 25
    },
    {
      id: 'ground',
      code: 'B0099',
      name: 'Ward Ground Strap',
      faultTitle: 'Salt Circuit Breach',
      symptom: 'Spectral exhaust plumes leak and cabin ward shielding weakens.',
      repairKind: 'relays',
      repairHint: 'Engage relays I → II → III in sequence to re-seal the ward ground.',
      color: '#c79eff',
      cash: 45,
      xp: 30
    }
  ];

  // Runtime state
  var diagOpen = false;
  var scanning = false;
  var scanProgress = 0; // 0..1
  var selectedId = null;
  var faultTimer = 28;
  var sputterTimer = 0;
  var exhaustFaultTimer = 0;
  var repairState = {
    purgePct: 0,
    tuneTarget: 62,
    tuneVal: 20,
    tuneHold: 0,
    flushCount: 0,
    relayStep: 0
  };

  // 3D Dashboard Check-Engine Warning LED (attached to `interior`)
  var dashLedMesh = null;
  var dashLedMat = null;
  var dashLedGlow = null;

  // DOM refs
  var pillEl = null;
  var overlayEl = null;
  var scopeCanvas = null;
  var scopeCtx = null;
  var lastPillKey = '';
  var scopeRaf = 0;

  // Persistent fault store on `s`
  function ensureFaultState() {
    if (!s.engFaults || typeof s.engFaults !== 'object') {
      // Seed one mild ignition fault on a fresh coupe so diagnostics are immediately rewarding
      s.engFaults = {
        ignition: { active: true, scanned: false, severity: 0.45 },
        alternator: { active: false, scanned: true, severity: 0 },
        coolant: { active: false, scanned: true, severity: 0 },
        ground: { active: false, scanned: true, severity: 0 }
      };
    }
    for (var i = 0; i < SUBSYSTEMS.length; i++) {
      var id = SUBSYSTEMS[i].id;
      if (!s.engFaults[id]) {
        s.engFaults[id] = { active: false, scanned: true, severity: 0 };
      }
    }
    if (typeof s.engRepairs !== 'number') s.engRepairs = 0;
  }

  function getActiveFaults() {
    ensureFaultState();
    var list = [];
    for (var i = 0; i < SUBSYSTEMS.length; i++) {
      var sub = SUBSYSTEMS[i];
      if (s.engFaults[sub.id] && s.engFaults[sub.id].active) {
        list.push(sub);
      }
    }
    return list;
  }

  function getEngineHealthPct() {
    ensureFaultState();
    var penalty = 0;
    for (var i = 0; i < SUBSYSTEMS.length; i++) {
      var st = s.engFaults[SUBSYSTEMS[i].id];
      if (st && st.active) penalty += Math.round(14 + (st.severity || 0.5) * 14);
    }
    return clamp(100 - penalty, 22, 100);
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

  // --- 3D Dashboard Warning Lamp inside Coupe Interior ---
  function ensureDashLed() {
    if (dashLedMesh || typeof interior === 'undefined') return;
    dashLedMat = new T.MeshBasicMaterial({ color: '#2b1c12' });
    dashLedMesh = new T.Mesh(cube, dashLedMat);
    dashLedMesh.scale.set(0.055, 0.026, 0.018);
    // Positioned cleanly on the instrument cluster right beside the gauges
    dashLedMesh.position.set(-0.21, 1.228, -0.382);
    interior.add(dashLedMesh);
    dashLedGlow = glow(interior, -0.21, 1.23, -0.365, 0.22, 0.22, '#ff8e3c', 0);
  }

  function triggerParanormalFault(id, reason) {
    ensureFaultState();
    var st = s.engFaults[id];
    if (!st || st.active) return false;
    st.active = true;
    st.scanned = false;
    st.severity = 0.5 + Math.random() * 0.4;
    save();

    var sub = SUBSYSTEMS.find(function (item) { return item.id === id; });
    hlT = Math.max(hlT, 0.45);
    tone(155, 0.35, 82);
    triggerHaptic('medium');
    if (sub) {
      note('CHECK ENGINE · ' + sub.code + ' detected — open Dashboard Diagnostics', 4.0);
    } else if (reason) {
      note(reason, 3.5);
    }
    return true;
  }

  // --- Repair State Setup ---
  function selectSubsystem(id) {
    ensureFaultState();
    selectedId = id;
    var st = s.engFaults[id];
    if (st && st.active) st.scanned = true;
    repairState.purgePct = 0;
    repairState.tuneTarget = 22 + Math.floor(Math.random() * 58);
    repairState.tuneVal = repairState.tuneTarget > 50 ? 14 : 86;
    repairState.tuneHold = 0;
    repairState.flushCount = 0;
    repairState.relayStep = 0;
    renderDiagOverlay();
  }

  function completeRepair(sub) {
    ensureFaultState();
    var st = s.engFaults[sub.id];
    if (!st || !st.active) return;

    st.active = false;
    st.scanned = true;
    st.severity = 0;
    s.engRepairs++;
    save();

    var sigilBonus = hasGarageSigil() ? 15 : 0;
    var totalCash = sub.cash + sigilBonus;
    reward(sub.xp, totalCash);
    tone(360, 0.36, 920);
    triggerHaptic('heavy');
    note(sub.name + ' repaired (' + sub.code + ' cleared) · +$' + totalCash, 3.8);

    // Auto-select next active fault if any remain
    var rem = getActiveFaults();
    selectedId = rem.length > 0 ? rem[0].id : null;
    if (selectedId) selectSubsystem(selectedId);
    else renderDiagOverlay();
  }

  // --- Full Diagnostic Sweep ---
  function startFullScan() {
    if (scanning) return;
    ensureFaultState();
    scanning = true;
    scanProgress = 0;
    tone(520, 0.24, 1140);
    triggerHaptic('medium');
    renderDiagOverlay();
  }

  function finishFullScan() {
    scanning = false;
    scanProgress = 1;
    var faults = getActiveFaults();
    for (var i = 0; i < SUBSYSTEMS.length; i++) {
      s.engFaults[SUBSYSTEMS[i].id].scanned = true;
    }
    save();
    if (faults.length > 0) {
      tone(240, 0.25, 180);
      triggerHaptic('medium');
      selectSubsystem(faults[0].id);
    } else {
      tone(660, 0.28, 980);
      triggerHaptic('light');
      renderDiagOverlay();
    }
  }

  // --- Open / Close Overlay ---
  function openDiagnostics() {
    if (title || window.__garageActive) return;
    ensureFaultState();
    ensureUi();

    // If modal or radio tuner is open, close them cleanly first
    if (window.__radioTunerOpen && typeof window.__closeRadioTuner === 'function') {
      window.__closeRadioTuner();
    }
    if ($('modal') && getComputedStyle($('modal')).display !== 'none' && typeof resume === 'function') {
      resume();
    }

    diagOpen = true;
    window.__diagOpen = true;
    paused = true;
    if (typeof resetInput === 'function') resetInput();

    var faults = getActiveFaults();
    if (faults.length > 0 && (!selectedId || !s.engFaults[selectedId].active)) {
      var firstScanned = faults.find(function (f) { return s.engFaults[f.id].scanned; });
      if (firstScanned) selectSubsystem(firstScanned.id);
      else selectedId = null;
    }

    overlayEl.classList.add('open');
    tone(440, 0.16, 720);
    triggerHaptic('light');
    renderDiagOverlay();
    startScopeLoop();
  }

  function closeDiagnostics() {
    if (!diagOpen) return;
    diagOpen = false;
    window.__diagOpen = false;
    scanning = false;
    if (overlayEl) overlayEl.classList.remove('open');
    if (scopeRaf) {
      cancelAnimationFrame(scopeRaf);
      scopeRaf = 0;
    }
    if (!title && !window.__garageActive && !window.__radioTunerOpen) {
      paused = false;
    }
    save();
  }

  // --- Build HUD Pill & Interactive CRT Diagnostic Modal ---
  function ensureUi() {
    var hud = $('hud');
    if (hud && !pillEl) {
      pillEl = document.createElement('button');
      pillEl.id = 'diag-pill';
      pillEl.innerHTML = '<i id="diag-dot"></i><span id="diag-txt">OBD · 100%</span>';
      pillEl.addEventListener('click', function (ev) {
        ev.stopPropagation();
        openDiagnostics();
      });
      hud.appendChild(pillEl);
    }

    if (!overlayEl) {
      overlayEl = document.createElement('div');
      overlayEl.id = 'diag-ui';
      overlayEl.innerHTML =
        '<div class="d-card">' +
          '<div class="d-head">' +
            '<div><span class="d-kicker">NIGHTFALL COUPE · OBD-666 PARANORMAL SCANNER</span><h3 id="d-title">ENGINE DIAGNOSTICS</h3></div>' +
            '<div class="d-head-right"><span id="d-health-badge">100%</span><button id="d-close">CLOSE</button></div>' +
          '</div>' +
          '<div class="d-scope-wrap">' +
            '<canvas id="diag-scope" width="440" height="118"></canvas>' +
            '<div class="d-metrics">' +
              '<div><small>RPM</small><b id="dm-rpm">820</b></div>' +
              '<div><small>VOLTS</small><b id="dm-volt">14.2V</b></div>' +
              '<div><small>COOLANT</small><b id="dm-temp">194°F</b></div>' +
              '<div><small>ECTO</small><b id="dm-ecto">0%</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="d-scan-bar">' +
            '<button id="d-scan-btn" class="gold">RUN EMF SCAN</button>' +
            '<button id="d-sim-btn">STRESS TEST</button>' +
          '</div>' +
          '<div id="d-subs" class="d-subs"></div>' +
          '<div id="d-repair" class="d-repair"></div>' +
        '</div>';
      document.body.appendChild(overlayEl);

      scopeCanvas = $('diag-scope');
      scopeCtx = scopeCanvas ? scopeCanvas.getContext('2d') : null;

      $('d-close').addEventListener('click', closeDiagnostics);
      overlayEl.addEventListener('click', function (ev) {
        if (ev.target === overlayEl) closeDiagnostics();
      });
      $('d-scan-btn').addEventListener('click', startFullScan);
      $('d-sim-btn').addEventListener('click', function () {
        // Stress test checks for latent paranormal fault if engine is currently clean
        var active = getActiveFaults();
        if (active.length >= SUBSYSTEMS.length) {
          note('All 4 subsystems already reporting faults — repair them below.', 3.0);
          return;
        }
        var clean = SUBSYSTEMS.filter(function (sub) { return !s.engFaults[sub.id].active; });
        var pick = clean[Math.floor(Math.random() * clean.length)];
        if (pick) {
          s.engFaults[pick.id] = { active: true, scanned: true, severity: 0.68 };
          save();
          tone(180, 0.25, 92);
          triggerHaptic('medium');
          selectSubsystem(pick.id);
        }
      });
    }
  }

  function renderDiagOverlay() {
    if (!overlayEl) return;
    ensureFaultState();

    var health = getEngineHealthPct();
    var faults = getActiveFaults();
    var badge = $('d-health-badge');
    if (badge) {
      badge.textContent = health + '%';
      badge.className = faults.length === 0 ? 'ok' : (faults.length >= 2 ? 'crit' : 'warn');
    }

    // Telemetry numbers
    var hasIgn = s.engFaults.ignition.active;
    var hasAlt = s.engFaults.alternator.active;
    var hasCool = s.engFaults.coolant.active;
    var hasGnd = s.engFaults.ground.active;

    var rpm = Math.round(780 + Math.abs(velocity || 0) * 110 + (hasIgn ? -180 : 0));
    var volts = (hasAlt ? 11.4 : 14.2).toFixed(1) + 'V';
    var temp = (hasCool ? -13 : 194) + '°F';
    var ecto = Math.min(99, faults.length * 24 + (hasGnd ? 12 : 0)) + '%';

    if ($('dm-rpm')) $('dm-rpm').textContent = String(rpm);
    if ($('dm-volt')) {
      $('dm-volt').textContent = volts;
      $('dm-volt').style.color = hasAlt ? '#ff5b7a' : '#7dfcff';
    }
    if ($('dm-temp')) {
      $('dm-temp').textContent = temp;
      $('dm-temp').style.color = hasCool ? '#7dfcff' : '#ffd39a';
    }
    if ($('dm-ecto')) {
      $('dm-ecto').textContent = ecto;
      $('dm-ecto').style.color = faults.length > 0 ? '#ff9452' : '#7dfcff';
    }

    var scanBtn = $('d-scan-btn');
    if (scanBtn) {
      scanBtn.textContent = scanning ? 'SCANNING...' : 'RUN EMF SCAN';
      scanBtn.disabled = scanning;
    }

    // Render 4 Subsystem Cards
    var subsEl = $('d-subs');
    if (subsEl) {
      subsEl.innerHTML = '';
      for (var i = 0; i < SUBSYSTEMS.length; i++) {
        (function (sub) {
          var st = s.engFaults[sub.id];
          var btn = document.createElement('button');
          btn.className = 'd-sub' +
            (st.active ? ' fault' : ' ok') +
            (selectedId === sub.id ? ' sel' : '');
          var statusLabel = !st.active ? 'NOMINAL' : (st.scanned ? sub.code + ' · FAULT' : 'UNKNOWN FAULT');
          btn.innerHTML =
            '<div class="ds-top"><b style="color:' + (st.active ? sub.color : '#7dfcff') + '">' + sub.name.toUpperCase() + '</b>' +
            '<span class="ds-tag">' + statusLabel + '</span></div>' +
            '<small>' + (!st.active ? 'Operating within normal highway parameters.' : (st.scanned ? sub.faultTitle : 'Tap to inspect or run EMF scan.')) + '</small>';
          btn.addEventListener('click', function () {
            triggerHaptic('light');
            selectSubsystem(sub.id);
          });
          subsEl.appendChild(btn);
        })(SUBSYSTEMS[i]);
      }
    }

    renderRepairBench();
  }

  function renderRepairBench() {
    var box = $('d-repair');
    if (!box) return;

    var faults = getActiveFaults();
    if (faults.length === 0) {
      box.innerHTML =
        '<div class="dr-clean">' +
          '<b>ALL SYSTEMS NOMINAL · NIGHTFALL V8 READY</b>' +
          '<p>No paranormal engine faults detected. Completed repairs: ' + (s.engRepairs || 0) + '. Tap STRESS TEST to simulate a roadside anomaly or return to the highway.</p>' +
        '</div>';
      return;
    }

    var sub = SUBSYSTEMS.find(function (item) { return item.id === selectedId; });
    if (!sub || !s.engFaults[sub.id].active) {
      box.innerHTML =
        '<div class="dr-clean">' +
          '<b style="color:#ffca85">' + faults.length + ' PARANORMAL FAULT' + (faults.length > 1 ? 'S' : '') + ' DETECTED</b>' +
          '<p>Select a highlighted subsystem above or tap RUN EMF SCAN to begin interactive repairs.</p>' +
        '</div>';
      return;
    }

    var html =
      '<div class="dr-head">' +
        '<b style="color:' + sub.color + '">' + sub.code + ' · ' + sub.faultTitle.toUpperCase() + '</b>' +
        '<span>REWARD +$' + (sub.cash + (hasGarageSigil() ? 15 : 0)) + '</span>' +
      '</div>' +
      '<p class="dr-hint">' + sub.symptom + ' ' + sub.repairHint + '</p>';

    if (sub.repairKind === 'purge') {
      html +=
        '<div class="dr-meter"><div id="dr-purge-fill" style="width:' + repairState.purgePct + '%"></div></div>' +
        '<button id="dr-purge-btn" class="gold dr-big">PULSE PURGE (' + Math.round(repairState.purgePct) + '%)</button>';
    } else if (sub.repairKind === 'tune') {
      var diff = Math.abs(repairState.tuneVal - repairState.tuneTarget);
      var lockPct = clamp(Math.round((1 - diff / 28) * 100), 0, 100);
      html +=
        '<div class="dr-tune-row"><span>PHASE MATCH: <b id="dr-tune-pct">' + lockPct + '%</b></span><span style="color:#7dfcff">TARGET: ZERO BEAT</span></div>' +
        '<input id="dr-tune-slider" type="range" min="0" max="100" value="' + repairState.tuneVal + '">' +
        '<button id="dr-tune-lock" class="' + (diff <= 5 ? 'gold ' : '') + 'dr-big">' + (diff <= 5 ? 'LOCK PHASE & REPAIR' : 'ALIGN SLIDER TO LOCK') + '</button>';
    } else if (sub.repairKind === 'flush') {
      var tempNow = Math.round(-13 + (repairState.flushCount / 3) * 207);
      html +=
        '<div class="dr-meter"><div id="dr-flush-fill" style="width:' + Math.round((repairState.flushCount / 3) * 100) + '%;background:linear-gradient(90deg,#7dfcff,#ffb866)"></div></div>' +
        '<button id="dr-flush-btn" class="gold dr-big">PUMP SALT VALVE (' + repairState.flushCount + '/3 · ' + tempNow + '°F)</button>';
    } else if (sub.repairKind === 'relays') {
      var labels = ['I · COIL', 'II · SALT', 'III · GROUND'];
      html += '<div class="dr-relays">';
      for (var r = 0; r < 3; r++) {
        var done = r < repairState.relayStep;
        var next = r === repairState.relayStep;
        html += '<button class="dr-relay' + (done ? ' done' : next ? ' next' : '') + '" data-idx="' + r + '">' +
          labels[r] + (done ? ' ✓' : '') + '</button>';
      }
      html += '</div>';
    }

    box.innerHTML = html;

    // Bind interactive repair controls
    if (sub.repairKind === 'purge') {
      var pBtn = $('dr-purge-btn');
      if (pBtn) {
        pBtn.addEventListener('click', function () {
          repairState.purgePct = Math.min(100, repairState.purgePct + 25);
          tone(280 + repairState.purgePct * 5, 0.14, 640 + repairState.purgePct * 4);
          triggerHaptic('medium');
          if (repairState.purgePct >= 100) {
            completeRepair(sub);
          } else {
            renderRepairBench();
          }
        });
      }
    } else if (sub.repairKind === 'tune') {
      var slider = $('dr-tune-slider');
      var lockBtn = $('dr-tune-lock');
      if (slider) {
        slider.addEventListener('input', function () {
          repairState.tuneVal = Number(slider.value);
          var df = Math.abs(repairState.tuneVal - repairState.tuneTarget);
          var pct = clamp(Math.round((1 - df / 28) * 100), 0, 100);
          if ($('dr-tune-pct')) $('dr-tune-pct').textContent = pct + '%';
          if (lockBtn) {
            lockBtn.textContent = df <= 5 ? 'LOCK PHASE & REPAIR' : 'ALIGN SLIDER TO LOCK';
            lockBtn.className = (df <= 5 ? 'gold ' : '') + 'dr-big';
          }
        });
      }
      if (lockBtn) {
        lockBtn.addEventListener('click', function () {
          var df = Math.abs(repairState.tuneVal - repairState.tuneTarget);
          if (df <= 5) {
            completeRepair(sub);
          } else {
            tone(140, 0.15, 110);
            triggerHaptic('light');
            note('Phase mismatch — slide closer to cancel the red wave.', 2.2);
          }
        });
      }
    } else if (sub.repairKind === 'flush') {
      var fBtn = $('dr-flush-btn');
      if (fBtn) {
        fBtn.addEventListener('click', function () {
          repairState.flushCount++;
          tone(180 + repairState.flushCount * 140, 0.22, 420 + repairState.flushCount * 140);
          triggerHaptic('medium');
          if (repairState.flushCount >= 3) {
            completeRepair(sub);
          } else {
            renderRepairBench();
          }
        });
      }
    } else if (sub.repairKind === 'relays') {
      var relays = box.querySelectorAll('.dr-relay');
      for (var k = 0; k < relays.length; k++) {
        relays[k].addEventListener('click', function (ev) {
          var idx = Number(ev.currentTarget.getAttribute('data-idx'));
          if (idx === repairState.relayStep) {
            repairState.relayStep++;
            tone(340 + idx * 170, 0.16, 620 + idx * 180);
            triggerHaptic('medium');
            if (repairState.relayStep >= 3) {
              completeRepair(sub);
            } else {
              renderRepairBench();
            }
          } else if (idx > repairState.relayStep) {
            repairState.relayStep = 0;
            tone(120, 0.2, 80);
            triggerHaptic('light');
            renderRepairBench();
          }
        });
      }
    }
  }

  // --- Live Dual-Trace CRT Oscilloscope Animation ---
  function startScopeLoop() {
    if (scopeRaf) cancelAnimationFrame(scopeRaf);
    var prevT = performance.now();

    function drawScope(now) {
      if (!diagOpen) {
        scopeRaf = 0;
        return;
      }
      var dt = Math.min(0.05, (now - prevT) / 1000);
      prevT = now;

      if (scanning) {
        scanProgress += dt * 0.65;
        if (scanProgress >= 1) {
          finishFullScan();
        }
      }

      if (scopeCtx && scopeCanvas) {
        var c = scopeCtx;
        var w = scopeCanvas.width;
        var h = scopeCanvas.height;
        var tSec = now * 0.001;
        var faults = getActiveFaults();

        // CRT phosphor backdrop
        c.fillStyle = '#060c18';
        c.fillRect(0, 0, w, h);

        // Reticle grid
        c.strokeStyle = 'rgba(125,252,255,0.11)';
        c.lineWidth = 1;
        for (var gx = 0; gx <= w; gx += 44) {
          c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, h); c.stroke();
        }
        for (var gy = 0; gy <= h; gy += 29.5) {
          c.beginPath(); c.moveTo(0, gy); c.lineTo(w, gy); c.stroke();
        }

        // Healthy V8 engine cyan reference trace
        c.save();
        c.strokeStyle = '#7dfcff';
        c.shadowColor = '#7dfcff';
        c.shadowBlur = 7;
        c.lineWidth = 2;
        c.beginPath();
        for (var x = 0; x <= w; x += 4) {
          var y = h * 0.5 + Math.sin(x * 0.045 + tSec * 7.5) * 18 * Math.sin(x * 0.012 + tSec * 2.1);
          if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
        c.restore();

        // Paranormal interference crimson/amber trace
        var selSub = SUBSYSTEMS.find(function (item) { return item.id === selectedId; });
        var distortion = faults.length > 0 ? (0.4 + faults.length * 0.28) : 0;
        if (selSub && selSub.repairKind === 'tune' && s.engFaults[selSub.id].active) {
          // Reacts live to player's Phase Tuner slider!
          distortion = clamp(Math.abs(repairState.tuneVal - repairState.tuneTarget) / 36, 0.04, 1.15);
        } else if (selSub && selSub.repairKind === 'purge' && s.engFaults[selSub.id].active) {
          distortion *= (1 - repairState.purgePct / 110);
        }

        if (distortion > 0.02) {
          c.save();
          var waveCol = (selSub && s.engFaults[selSub.id].active) ? selSub.color : '#ff5b6a';
          c.strokeStyle = waveCol;
          c.shadowColor = waveCol;
          c.shadowBlur = 9;
          c.lineWidth = 2.1;
          c.beginPath();
          for (var ix = 0; ix <= w; ix += 4) {
            var jag = (Math.sin(ix * 0.17 - tSec * 19) * 0.6 + Math.sin(ix * 0.39 + tSec * 29) * 0.4) * 34 * distortion;
            var iy = h * 0.5 + jag;
            if (ix === 0) c.moveTo(ix, iy); else c.lineTo(ix, iy);
          }
          c.stroke();
          c.restore();
        }

        // Active sweep vertical scan beam
        if (scanning) {
          var sx = scanProgress * w;
          var grad = c.createLinearGradient(sx - 36, 0, sx, 0);
          grad.addColorStop(0, 'rgba(125,252,255,0)');
          grad.addColorStop(1, 'rgba(125,252,255,0.45)');
          c.fillStyle = grad;
          c.fillRect(sx - 36, 0, 36, h);
          c.strokeStyle = '#7dfcff';
          c.lineWidth = 2;
          c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, h); c.stroke();
        }
      }

      scopeRaf = requestAnimationFrame(drawScope);
    }

    scopeRaf = requestAnimationFrame(drawScope);
  }

  // --- Update Driving HUD Pill, 3D Dashboard LED & Gameplay Effects ---
  function tickDiagnostics(dt) {
    ensureFaultState();
    ensureDashLed();
    ensureUi();

    var faults = getActiveFaults();

    // Update 3D Dashboard Check-Engine LED inside coupe interior
    if (dashLedMat && dashLedGlow) {
      if (faults.length > 0) {
        var blink = Math.sin(time * (faults.length >= 2 ? 12 : 5.5)) > -0.15;
        dashLedMat.color.set(blink ? (faults.length >= 2 ? '#ff3b4a' : '#ff9f43') : '#381d10');
        dashLedGlow.material.color.set(faults.length >= 2 ? '#ff3b4a' : '#ff9f43');
        dashLedGlow.material.opacity = blink ? 0.65 : 0.08;
      } else {
        dashLedMat.color.set('#14383a');
        dashLedGlow.material.opacity = 0;
      }
    }

    // Update HUD OBD Pill visibility & state
    if (pillEl) {
      var showPill = !title && !paused && !window.__garageActive && s.drive;
      pillEl.classList.toggle('show', showPill);
      if (showPill) {
        var health = getEngineHealthPct();
        var key = faults.length + '|' + health + '|' + (dashCam ? 'd' : 'c');
        if (key !== lastPillKey) {
          lastPillKey = key;
          var dot = $('diag-dot');
          var txtEl = $('diag-txt');
          pillEl.classList.toggle('warn', faults.length === 1);
          pillEl.classList.toggle('crit', faults.length >= 2);
          pillEl.classList.toggle('dash-focus', !!dashCam);
          if (txtEl) {
            txtEl.textContent = faults.length > 0
              ? 'DIAG · ' + faults.length + (faults.length === 1 ? ' FAULT' : ' FAULTS')
              : (dashCam ? 'DASH OBD · ' + health + '%' : 'OBD · ' + health + '%');
          }
          if (dot) {
            var dc = faults.length >= 2 ? '#ff4b55' : (faults.length === 1 ? '#ffb45e' : '#7dfcff');
            dot.style.background = dc;
            dot.style.boxShadow = '0 0 8px ' + dc;
          }
        }
      }
    }

    if (title || paused || window.__garageActive || !s.drive) return;

    // Organic paranormal fault accumulation when driving through haunted zones
    if (Math.abs(velocity) > 6 && faults.length < 3) {
      var nearHaunt = places.some(function (p) { return (p.i === 4 || p.i === 5 || p.i === 7) && d(p, s) < 42; });
      var sigilMult = hasGarageSigil() ? 0.55 : 1.0;
      faultTimer -= dt * (nearHaunt ? 2.4 : 0.65) * sigilMult;
      if (faultTimer <= 0) {
        faultTimer = 46 + Math.random() * 34;
        var clean = SUBSYSTEMS.filter(function (sub) { return !s.engFaults[sub.id].active; });
        if (clean.length > 0) {
          var chosen = clean[Math.floor(Math.random() * clean.length)];
          triggerParanormalFault(chosen.id);
        }
      }
    }

    // Active gameplay consequences of unrepaired paranormal engine faults
    if (s.engFaults.ignition.active && Math.abs(velocity) > 8) {
      sputterTimer -= dt;
      if (sputterTimer <= 0) {
        sputterTimer = 4.5 + Math.random() * 4.0;
        velocity *= 0.88;
        tone(95, 0.14, 52);
      }
    }
    if (s.engFaults.alternator.active && Math.sin(time * 6.3) > 0.92) {
      hlT = Math.max(hlT, 0.18);
    }
    if (s.engFaults.coolant.active && velocity > 24) {
      velocity -= (velocity - 24) * Math.min(1, dt * 1.4);
    }
    if (s.engFaults.ground.active && Math.abs(velocity) > 4) {
      exhaustFaultTimer -= dt;
      if (exhaustFaultTimer <= 0) {
        exhaustFaultTimer = 0.24;
        var sn = Math.sin(s.ca), cs = Math.cos(s.ca);
        puff(
          s.x - sn * 2.8, 0.28, s.z + cs * 2.8,
          -sn * 1.4 + (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.5, cs * 1.4 + (Math.random() - 0.5) * 0.6,
          0.75, 0.38, 1.5, 0.22, '#9e6bff'
        );
      }
    }
  }

  // Keyboard shortcut: X opens/closes Dashboard Diagnostics while driving or roaming
  window.addEventListener('keydown', function (ev) {
    if (title || window.__garageActive) return;
    var k = ev.key.toLowerCase();
    if (k === 'x') {
      if (diagOpen) closeDiagnostics();
      else if (!paused) openDiagnostics();
    } else if (k === 'escape' && diagOpen) {
      closeDiagnostics();
    }
  });

  // Expose integration hooks
  window.__diagOpen = false;
  window.__diagTick = tickDiagnostics;
  window.__openDiagnostics = openDiagnostics;
  window.__closeDiagnostics = closeDiagnostics;
  window.__getDiagSummary = function () {
    ensureFaultState();
    var faults = getActiveFaults();
    return {
      engineHealth: getEngineHealthPct(),
      faultCount: faults.length,
      primaryFault: faults.length > 0 ? (faults[0].code + ' · ' + faults[0].faultTitle) : 'All Systems Nominal',
      repairsDone: s.engRepairs || 0,
      diagOpen: diagOpen
    };
  };
})();
