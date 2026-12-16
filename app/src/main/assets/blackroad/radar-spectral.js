(function () {
  'use strict';

  // Haunted landmark spectral frequencies (kHz)
  var HOTSPOT_FREQ = {
    4: 66.6, // KRVN Radio Tower
    5: 33.3, // Blackpine Cemetery
    3: 19.4, // Mercy Chapel
    7: 27.8, // Hollow Creek
    0: 14.2  // Blue Moon Motel Room 13
  };

  var manualPing = 0; // Triggered when tapping the radar directly
  var badgeEl = null;
  var lastCssClass = '';
  var lastBadgeText = '';

  function ensureBadge() {
    if (badgeEl) return badgeEl;
    badgeEl = document.getElementById('radar-emf');
    if (!badgeEl) {
      badgeEl = document.createElement('div');
      badgeEl.id = 'radar-emf';
      badgeEl.innerHTML = '<i></i><span id="radar-emft">12.4 kHz · CALM</span>';
      var hud = $('hud');
      if (hud) hud.appendChild(badgeEl);
    }
    return badgeEl;
  }

  function computeSpectralField() {
    var intensity = 0.08;
    var peakFreq = 12.4;
    var status = 'CALM';
    var accent = '#5efffb';
    var threatClass = '';

    // 1. Check hostile spirits (highest priority)
    var nearestSpirit = null;
    var nearestSpiritDist = 999;
    if (typeof enemy !== 'undefined' && Array.isArray(enemy)) {
      for (var i = 0; i < enemy.length; i++) {
        var dd = d(enemy[i], s);
        if (dd < nearestSpiritDist) {
          nearestSpiritDist = dd;
          nearestSpirit = enemy[i];
        }
      }
    }

    // 2. Check open spectral clue traces
    var nearestTrace = null;
    var nearestTraceDist = 999;
    if (typeof traces !== 'undefined' && Array.isArray(traces)) {
      for (var j = 0; j < traces.length; j++) {
        if (openTrace(traces[j])) {
          var td = d(traces[j], s);
          if (td < nearestTraceDist) {
            nearestTraceDist = td;
            nearestTrace = traces[j];
          }
        }
      }
    }

    // 3. Check haunted landmark residual field
    var hotspotBoost = 0;
    var hotspotFreq = 12.4;
    if (typeof places !== 'undefined' && Array.isArray(places)) {
      for (var k = 0; k < places.length; k++) {
        var p = places[k];
        var f = HOTSPOT_FREQ[p.i] || (p.i >= 9 ? 52.4 : 0);
        if (!f) continue;
        var pd = d(p, s);
        if (pd < 55) {
          var b = (1 - pd / 55) * 0.52;
          if (b > hotspotBoost) {
            hotspotBoost = b;
            hotspotFreq = f;
          }
        }
      }
    }

    if (nearestSpirit && nearestSpiritDist < 85) {
      var prox = clamp(1 - nearestSpiritDist / 85, 0, 1);
      intensity = Math.max(intensity, 0.35 + prox * 0.65);
      peakFreq = 66.6 + prox * 33.3;
      if (nearestSpiritDist < 34) {
        status = 'ENTITY';
        accent = '#ff4b55';
        threatClass = 'emf-critical';
      } else {
        status = 'SURGE';
        accent = '#ffb45e';
        threatClass = 'emf-surge';
      }
    } else if (nearestTrace && (scanTime > 0 || nearestTraceDist < 42)) {
      var tprox = clamp(1 - nearestTraceDist / 48, 0.15, 1);
      intensity = Math.max(intensity, 0.28 + tprox * 0.50);
      peakFreq = 41.2 + tprox * 17.2;
      status = 'TRACE';
      accent = '#5efffb';
      threatClass = 'emf-trace';
    } else if (hotspotBoost > 0.15) {
      intensity = Math.max(intensity, 0.22 + hotspotBoost);
      peakFreq = hotspotFreq;
      status = 'FIELD';
      accent = '#c59bff';
      threatClass = 'emf-trace';
    }

    // 4. Check paranormal hitchhikers & active phantom passenger
    var hitchData = (typeof window.__hitchRadarData === 'function') ? window.__hitchRadarData() : null;
    if (hitchData) {
      if (hitchData.passenger) {
        var hp = hitchData.passenger;
        if (hp.malevolent) {
          intensity = Math.max(intensity, 0.86);
          peakFreq = Math.max(peakFreq, hp.freq || 89.6);
          if (status !== 'ENTITY') {
            status = 'RIDER!';
            accent = '#ff4b55';
            threatClass = 'emf-critical';
          }
        } else {
          intensity = Math.max(intensity, 0.44);
          if (status === 'CALM' || status === 'FIELD') {
            peakFreq = hp.freq || 56.4;
            status = 'RIDER';
            accent = hp.color || '#c79eff';
            threatClass = 'emf-trace';
          }
        }
      } else if (Array.isArray(hitchData.roadside)) {
        var nearestHitch = null;
        var nearestHitchDist = 999;
        for (var hi = 0; hi < hitchData.roadside.length; hi++) {
          var hd = d(hitchData.roadside[hi], s);
          if (hd < nearestHitchDist) {
            nearestHitchDist = hd;
            nearestHitch = hitchData.roadside[hi];
          }
        }
        if (nearestHitch && nearestHitchDist < 72 && (status === 'CALM' || status === 'FIELD')) {
          var hprox = clamp(1 - nearestHitchDist / 72, 0.15, 1);
          intensity = Math.max(intensity, 0.30 + hprox * 0.45);
          peakFreq = nearestHitch.freq || 58.2;
          status = 'HITCH';
          accent = nearestHitch.color || '#c79eff';
          threatClass = nearestHitch.malevolent ? 'emf-surge' : 'emf-trace';
        }
      }
    }

    // Active eerie radio transmission spikes the EMF reading subtly
    var voiceActive = window.__voiceActiveUntil && performance.now() < window.__voiceActiveUntil;
    if (voiceActive) {
      intensity = clamp(intensity + 0.22, 0, 1);
      peakFreq += Math.sin(time * 19) * 1.4;
      if (!threatClass) threatClass = 'emf-trace';
    }

    // Live jitter on frequency reading for organic EMF meter feel
    var displayFreq = peakFreq + Math.sin(time * 9.3) * (0.2 + intensity * 1.1);
    return {
      intensity: intensity,
      freq: displayFreq,
      status: status,
      accent: accent,
      threatClass: threatClass,
      nearestSpirit: nearestSpirit,
      nearestSpiritDist: nearestSpiritDist,
      nearestTrace: nearestTrace,
      nearestTraceDist: nearestTraceDist,
      hitchData: hitchData,
      voiceActive: !!voiceActive
    };
  }

  function drawSpectralRadar(el) {
    var c = el.getContext('2d');
    var n = el.width;
    var cx = n / 2;
    var R0 = n / 2 - 3;
    var field = computeSpectralField();

    if (manualPing > 0) manualPing = Math.max(0, manualPing - 0.036);

    function dot(x, z, r, color, blur) {
      c.save();
      c.fillStyle = color;
      if (blur) {
        c.shadowColor = color;
        c.shadowBlur = blur;
      }
      c.beginPath();
      c.arc(x, z, r, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    c.clearRect(0, 0, n, n);
    c.save();
    c.beginPath();
    c.arc(cx, cx, R0, 0, Math.PI * 2);
    c.clip();

    // 1. Atmospheric radial depth background (tints subtly crimson/violet during surges)
    var bg = c.createRadialGradient(cx, cx, 4, cx, cx, R0);
    if (field.status === 'ENTITY') {
      bg.addColorStop(0, '#2d1222');
      bg.addColorStop(0.55, '#170d1e');
      bg.addColorStop(1, '#070812');
    } else if (field.status === 'SURGE') {
      bg.addColorStop(0, '#261e2e');
      bg.addColorStop(0.56, '#121528');
      bg.addColorStop(1, '#060a15');
    } else {
      bg.addColorStop(0, '#152d46');
      bg.addColorStop(0.56, '#0c182b');
      bg.addColorStop(1, '#060b16');
    }
    c.fillStyle = bg;
    c.fillRect(0, 0, n, n);

    // 2. Frequency-synced sweeping radar beam
    var sweepSpeed = 0.85 + field.intensity * 1.45;
    if (c.createConicGradient) {
      var cg = c.createConicGradient(time * sweepSpeed, cx, cx);
      var beamRgba = field.status === 'ENTITY'
        ? 'rgba(255,75,85,0.30)'
        : field.status === 'SURGE'
          ? 'rgba(255,180,94,0.26)'
          : 'rgba(119,255,251,0.24)';
      var trailRgba = field.status === 'ENTITY'
        ? 'rgba(255,75,85,0.06)'
        : 'rgba(119,255,251,0.055)';
      cg.addColorStop(0, beamRgba);
      cg.addColorStop(0.11, trailRgba);
      cg.addColorStop(0.20, 'rgba(0,0,0,0)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = cg;
      c.fillRect(0, 0, n, n);
    }

    // 3. Concentric range rings & crosshairs
    for (var ri = 0; ri < 3; ri++) {
      var rr = R0 * (ri === 0 ? 0.33 : ri === 1 ? 0.66 : 0.96);
      c.strokeStyle = field.status === 'ENTITY'
        ? 'rgba(255,110,110,0.18)'
        : 'rgba(124,230,235,0.16)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(cx, cx, rr, 0, Math.PI * 2);
      c.stroke();
    }
    c.strokeStyle = 'rgba(124,230,235,0.11)';
    c.beginPath();
    c.moveTo(cx, 5); c.lineTo(cx, n - 5);
    c.moveTo(5, cx); c.lineTo(n - 5, cx);
    c.stroke();

    // 4. Expanding concentric spectral pulse wave from player center
    var pulseRate = 0.42 + field.intensity * 0.95;
    var pPhase = (time * pulseRate) % 1;
    c.save();
    c.strokeStyle = field.accent;
    c.globalAlpha = (1 - pPhase) * (0.18 + field.intensity * 0.34);
    c.lineWidth = 1.6 + field.intensity * 1.2;
    c.beginPath();
    c.arc(cx, cx, 8 + pPhase * (R0 - 10), 0, Math.PI * 2);
    c.stroke();
    c.restore();

    // Active SCAN or manual radar-tap dual sonar shockwave
    if (scanTime > 0 || manualPing > 0) {
      for (var sw = 0; sw < 2; sw++) {
        var sp = (time * 1.35 + sw * 0.5) % 1;
        c.save();
        c.strokeStyle = '#7dfcff';
        c.shadowColor = '#7dfcff';
        c.shadowBlur = 8;
        c.globalAlpha = (1 - sp) * 0.68;
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(cx, cx, 10 + sp * (R0 - 10), 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }

    // 5. World-space map layer (roads, landmarks, traces, spirits, car, player)
    c.save();
    c.translate(cx, cx);
    c.rotate(-s.yaw);
    c.scale(1.03, 1.03);
    c.translate(-s.x, -s.z);

    // Roads
    c.fillStyle = '#314b6e';
    for (var rIdx = 0; rIdx < roads.length; rIdx++) {
      var r = roads[rIdx];
      c.fillRect(r - 5, -300, 10, 600);
      c.fillRect(-300, r - 5, 600, 10);
    }
    c.fillStyle = '#7196bf';
    for (var rIdx2 = 0; rIdx2 < roads.length; rIdx2++) {
      var r2 = roads[rIdx2];
      c.fillRect(r2 - 1.2, -300, 2.4, 600);
      c.fillRect(-300, r2 - 1.2, 600, 2.4);
    }

    // Supernatural Fog Zones (pulsing ethereal mist clouds)
    if (typeof window.__fogZonesData === 'function') {
      var fogZones = window.__fogZonesData();
      if (fogZones && fogZones.length) {
        for (var fzIdx = 0; fzIdx < fogZones.length; fzIdx++) {
          var fz = fogZones[fzIdx];
          var pulse = 0.86 + Math.sin(time * 1.45 + fzIdx * 1.7) * 0.14;
          var fr = fz.r * pulse;
          var fGrad = c.createRadialGradient(fz.x, fz.z, fr * 0.12, fz.x, fz.z, fr);
          fGrad.addColorStop(0, fz.color || '#5ef2ff');
          fGrad.addColorStop(0.58, fz.color || '#5ef2ff');
          fGrad.addColorStop(1, 'rgba(0,0,0,0)');
          c.save();
          c.globalAlpha = 0.22;
          c.fillStyle = fGrad;
          c.beginPath();
          c.arc(fz.x, fz.z, fr, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 0.34;
          c.strokeStyle = fz.color || '#5ef2ff';
          c.lineWidth = 1.2;
          c.setLineDash([4, 4]);
          c.beginPath();
          c.arc(fz.x, fz.z, fr * 0.88, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
      }
    }

    // Landmarks + Haunted Field Pulse Rings
    for (var pIdx = 0; pIdx < places.length; pIdx++) {
      var p = places[pIdx];
      var hot = p.i === s.track;
      if (hot) {
        var hp = (time * 0.75) % 1;
        c.save();
        c.strokeStyle = '#ffbf66';
        c.globalAlpha = (1 - hp) * 0.65;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(p.x, p.z, 7 + hp * 16, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = 'rgba(255,180,81,0.22)';
        c.globalAlpha = 1;
        c.beginPath();
        c.arc(p.x, p.z, 13, 0, Math.PI * 2);
        c.fill();
        c.restore();
      } else if (HOTSPOT_FREQ[p.i]) {
        var fp = (time * 0.45 + p.i * 0.21) % 1;
        c.save();
        c.strokeStyle = p.c || '#bbaaff';
        c.globalAlpha = (1 - fp) * 0.32;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(p.x, p.z, 5 + fp * 14, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      dot(p.x, p.z, hot ? 6.6 : 4.4, hot ? '#ffbf66' : p.i >= 9 ? p.c : '#b9b5cc', hot ? 14 : 5);
    }

    // Spectral Traces with pulsing cyan echo rings
    for (var tIdx = 0; tIdx < traces.length; tIdx++) {
      var tr = traces[tIdx];
      if (openTrace(tr) && (scanTime > 0 || d(tr, s) < 16 || manualPing > 0)) {
        var tp = (time * 1.4 + tIdx * 0.3) % 1;
        c.save();
        c.strokeStyle = '#5efffb';
        c.globalAlpha = (1 - tp) * 0.8;
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(tr.x, tr.z, 4 + tp * 14, 0, Math.PI * 2);
        c.stroke();
        c.restore();
        dot(tr.x, tr.z, 3.8, '#5efffb', 12);
      }
    }

    // Hostile Spirits with rapid crimson anomaly shock-rings
    for (var eIdx = 0; eIdx < enemy.length; eIdx++) {
      var en = enemy[eIdx];
      var ed = d(en, s);
      var eSpeed = 1.2 + clamp(1 - ed / 70, 0, 1) * 1.8;
      var ep = (time * eSpeed + eIdx * 0.37) % 1;
      c.save();
      c.strokeStyle = '#ff4b55';
      c.shadowColor = '#ff3b4a';
      c.shadowBlur = 10;
      c.globalAlpha = (1 - ep) * 0.88;
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(en.x, en.z, 5 + ep * 18, 0, Math.PI * 2);
      c.stroke();
      c.restore();
      dot(en.x, en.z, 5.0 + Math.sin(time * 9) * 0.7, '#ff5258', 14);
    }

    // Paranormal Hitchhikers on Highway Shoulders + Passenger Destination Halo
    if (field.hitchData) {
      var hr = field.hitchData.roadside;
      if (Array.isArray(hr)) {
        for (var hIdx = 0; hIdx < hr.length; hIdx++) {
          var hb = hr[hIdx];
          var hPulse = (time * 1.15 + hIdx * 0.4) % 1;
          c.save();
          c.strokeStyle = hb.color || '#c79eff';
          c.shadowColor = hb.color || '#c79eff';
          c.shadowBlur = 9;
          c.globalAlpha = (1 - hPulse) * 0.82;
          c.lineWidth = 1.9;
          c.beginPath();
          c.arc(hb.x, hb.z, 4 + hPulse * 15, 0, Math.PI * 2);
          c.stroke();
          // Diamond spectral hitchhiker marker
          c.globalAlpha = 1;
          c.fillStyle = hb.color || '#c79eff';
          c.beginPath();
          c.moveTo(hb.x, hb.z - 5.2);
          c.lineTo(hb.x + 4.4, hb.z);
          c.lineTo(hb.x, hb.z + 5.2);
          c.lineTo(hb.x - 4.4, hb.z);
          c.closePath();
          c.fill();
          c.restore();
        }
      }
      var hpDest = field.hitchData.passenger;
      if (hpDest) {
        var dp = (time * 0.9) % 1;
        c.save();
        c.strokeStyle = hpDest.color || '#c79eff';
        c.shadowColor = hpDest.color || '#c79eff';
        c.shadowBlur = 10;
        c.globalAlpha = (1 - dp) * 0.85;
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(hpDest.destX, hpDest.destZ, 7 + dp * 18, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }

    // High-Beam Forward Fog-Piercing Cone & Revealed Markers / Phantom Silhouettes
    var beamData = (typeof window.__highBeamRadarData === 'function') ? window.__highBeamRadarData() : null;
    if (beamData) {
      if (beamData.on) {
        c.save();
        c.translate(s.cx, s.cz);
        c.rotate(s.ca);
        var bGrad = c.createRadialGradient(0, -4, 2, 0, -4, 72);
        bGrad.addColorStop(0, 'rgba(94,216,255,0.34)');
        bGrad.addColorStop(0.6, 'rgba(94,216,255,0.12)');
        bGrad.addColorStop(1, 'rgba(94,216,255,0)');
        c.fillStyle = bGrad;
        c.beginPath();
        c.moveTo(0, -3);
        c.arc(0, -3, 72, -Math.PI / 2 - 0.44, -Math.PI / 2 + 0.44);
        c.closePath();
        c.fill();
        c.restore();
      }
      if (Array.isArray(beamData.markers)) {
        for (var mIdx = 0; mIdx < beamData.markers.length; mIdx++) {
          var bm = beamData.markers[mIdx];
          c.save();
          c.fillStyle = bm.color || '#5ed8ff';
          c.shadowColor = bm.color || '#5ed8ff';
          c.shadowBlur = bm.found ? 6 : 11;
          c.fillRect(bm.x - 3.2, bm.z - 3.2, 6.4, 6.4);
          c.restore();
        }
      }
      if (Array.isArray(beamData.phantoms)) {
        for (var pIdx2 = 0; pIdx2 < beamData.phantoms.length; pIdx2++) {
          var bp = beamData.phantoms[pIdx2];
          var pp = (time * 2.2 + pIdx2 * 0.4) % 1;
          c.save();
          c.strokeStyle = '#9ee8ff';
          c.shadowColor = '#7dfcff';
          c.shadowBlur = 10;
          c.globalAlpha = (1 - pp) * 0.9;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(bp.x, bp.z, 4 + pp * 14, 0, Math.PI * 2);
          c.stroke();
          c.restore();
          dot(bp.x, bp.z, 3.8, '#e6faff', 10);
        }
      }
    }

    // Coupe position
    dot(s.cx, s.cz, 5.2, '#4ae9ed', 8);

    // Player chevron
    c.save();
    c.translate(s.x, s.z);
    c.rotate(s.yaw);
    c.shadowColor = '#fff';
    c.shadowBlur = 8;
    c.fillStyle = '#fffaf0';
    c.beginPath();
    c.moveTo(0, -12);
    c.lineTo(-7.5, 8);
    c.lineTo(0, 4.5);
    c.lineTo(7.5, 8);
    c.closePath();
    c.fill();
    c.strokeStyle = '#0a1220';
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();

    c.restore(); // end world transform

    // 6. Off-radar directional spectral bearing flare for spirits beyond radar radius
    if (field.nearestSpirit && field.nearestSpiritDist > 96) {
      var sang = Math.atan2(field.nearestSpirit.z - s.z, field.nearestSpirit.x - s.x) - s.yaw;
      var flareAlpha = 0.45 + 0.45 * Math.sin(time * 7);
      c.save();
      c.strokeStyle = '#ff4b55';
      c.shadowColor = '#ff4b55';
      c.shadowBlur = 12;
      c.globalAlpha = flareAlpha;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx, cx, R0 - 5, sang - 0.26, sang + 0.26);
      c.stroke();
      c.restore();
    }

    // 7. Off-radar destination chevron (amber)
    var dest = places[s.track];
    if (dest && d(dest, s) > 100) {
      var ang = Math.atan2(dest.z - s.z, dest.x - s.x) - s.yaw;
      var px = cx + (R0 - 13) * Math.cos(ang);
      var py = cx + (R0 - 13) * Math.sin(ang);
      c.save();
      c.translate(px, py);
      c.rotate(ang + Math.PI / 2);
      c.fillStyle = '#ffbf66';
      c.shadowColor = '#ffbf66';
      c.shadowBlur = 10;
      c.beginPath();
      c.moveTo(0, -9);
      c.lineTo(7, 6);
      c.lineTo(0, 3);
      c.lineTo(-7, 6);
      c.closePath();
      c.fill();
      c.restore();
    }

    // 8. Live Spectral Frequency Oscilloscope Waveform along bottom radar arc
    var waveAmp = 2.5 + field.intensity * 13 + (field.voiceActive ? 5 : 0);
    var waveFreq = 0.22 + field.intensity * 0.45;
    c.save();
    c.strokeStyle = field.accent;
    c.shadowColor = field.accent;
    c.shadowBlur = 8;
    c.globalAlpha = 0.78;
    c.lineWidth = 2.0;
    c.beginPath();
    var wStart = cx - R0 * 0.56;
    var wEnd = cx + R0 * 0.56;
    var wY = n - 24;
    for (var wx = wStart; wx <= wEnd; wx += 4) {
      var norm = (wx - cx) / (R0 * 0.56);
      var env = Math.max(0, 1 - norm * norm);
      var sig = Math.sin(wx * waveFreq + time * (10 + field.intensity * 18)) * 0.65
        + Math.sin(wx * (waveFreq * 2.3) - time * 17) * 0.35;
      var wy = wY + sig * waveAmp * env;
      if (wx === wStart) c.moveTo(wx, wy); else c.lineTo(wx, wy);
    }
    c.stroke();
    c.restore();

    c.restore(); // end circular clip

    // 9. Outer compass ring, ticks & frequency-reactive glow bezel
    c.strokeStyle = field.status === 'ENTITY'
      ? 'rgba(255,95,100,0.78)'
      : field.status === 'SURGE'
        ? 'rgba(255,190,110,0.68)'
        : 'rgba(255,214,170,0.42)';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(cx, cx, R0, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = 'rgba(124,230,235,0.28)';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(cx, cx, R0 - 6, 0, Math.PI * 2);
    c.stroke();

    for (var ti = 0; ti < 36; ti++) {
      var ta = ti * Math.PI / 18;
      var maj = ti % 9 === 0;
      c.strokeStyle = maj ? 'rgba(255,214,170,0.72)' : 'rgba(255,224,190,0.22)';
      c.lineWidth = maj ? 2 : 1;
      c.beginPath();
      c.moveTo(cx + Math.cos(ta) * (R0 - 2), cx + Math.sin(ta) * (R0 - 2));
      c.lineTo(cx + Math.cos(ta) * (R0 - (maj ? 11 : 6)), cx + Math.sin(ta) * (R0 - (maj ? 11 : 6)));
      c.stroke();
    }

    // 10. Sync CSS bezel pulse animation & frequency readout pill
    if (lastCssClass !== field.threatClass) {
      el.classList.remove('emf-trace', 'emf-surge', 'emf-critical');
      if (field.threatClass) el.classList.add(field.threatClass);
      lastCssClass = field.threatClass;
    }

    var badge = ensureBadge();
    if (badge) {
      var labelText = field.freq.toFixed(1) + ' kHz · ' + field.status;
      if (labelText !== lastBadgeText) {
        lastBadgeText = labelText;
        var span = badge.querySelector('#radar-emft');
        if (span) span.textContent = labelText;
      }
      var dotEl = badge.querySelector('i');
      if (dotEl) {
        dotEl.style.background = field.accent;
        dotEl.style.boxShadow = '0 0 8px ' + field.accent;
      }
      badge.classList.toggle('hot', field.status === 'ENTITY' || field.status === 'SURGE');
    }
  }

  // Interactive tap on radar triggers a spectral EMF pulse scan
  var radarEl = $('radar');
  if (radarEl) {
    radarEl.addEventListener('click', function () {
      if (title || paused) return;
      manualPing = 1.0;
      if (!s.drive && typeof scan === 'function') {
        scan();
      } else {
        tone(540, 0.22, 1180);
        var f = computeSpectralField();
        note('EMF Sweep · ' + f.freq.toFixed(1) + ' kHz · ' + f.status, 2.5);
      }
      try { window.BlacktopAndroid && window.BlacktopAndroid.haptic('medium'); } catch (_) {}
    });
  }

  window.__drawSpectralRadar = drawSpectralRadar;
})();
