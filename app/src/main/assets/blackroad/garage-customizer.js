(function () {
  'use strict';

  // --- Catalog: Spray Paints, Finishes, Patterns, Ink Colors & Paranormal Decals ---
  var PAINTS = [
    { id: 'cobalt',   name: 'Midnight Cobalt',    c1: '#24567a', c2: '#3c7ea6', em: '#0c2032', price: 0 },
    { id: 'asphalt',  name: 'Devil’s Asphalt',    c1: '#141722', c2: '#252b3d', em: '#080b14', price: 0 },
    { id: 'crimson',  name: 'KRVN Crimson',       c1: '#781422', c2: '#be2637', em: '#2e0810', price: 0 },
    { id: 'bone',     name: 'Hollow Bone',        c1: '#c8beac', c2: '#e4dac8', em: '#2b251c', price: 0 },
    { id: 'ecto',     name: 'Ectoplasm Teal',     c1: '#0f565c', c2: '#23a6ad', em: '#0a3a40', price: 15 },
    { id: 'violet',   name: 'Blackpine Violet',   c1: '#351c5a', c2: '#6a3eb0', em: '#1d0d36', price: 15 },
    { id: 'copper',   name: 'Sodium Rust',        c1: '#7d3a14', c2: '#cc6e28', em: '#361606', price: 20 },
    { id: 'bluemoon', name: 'Blue Moon Neon',     c1: '#6c1345', c2: '#d4307e', em: '#360822', price: 25 },
    { id: 'sulfur',   name: 'Sulfur Hazard',      c1: '#85620e', c2: '#d9a626', em: '#362604', price: 25 },
    { id: 'spectral', name: 'Astral Chrome',      c1: '#3a4f66', c2: '#9ec4de', em: '#1a2f42', price: 35 }
  ];

  var FINISHES = [
    { id: 'gloss',    name: 'GLOSS',    metal: 0.82, rough: 0.18, coat: 1.0,  coatR: 0.035, emI: 0.40 },
    { id: 'matte',    name: 'MATTE',    metal: 0.14, rough: 0.78, coat: 0.05, coatR: 0.65,  emI: 0.18 },
    { id: 'metallic', name: 'METALLIC', metal: 0.96, rough: 0.11, coat: 1.0,  coatR: 0.02,  emI: 0.45 },
    { id: 'spectral', name: 'SPECTRAL', metal: 0.65, rough: 0.22, coat: 1.0,  coatR: 0.04,  emI: 1.05 }
  ];

  var PATTERNS = [
    { id: 'clean',    name: 'Clean Coat',    price: 0 },
    { id: 'stripes',  name: 'Twin Stripes',  price: 0 },
    { id: 'flames',   name: 'Ghost Flames',  price: 0 },
    { id: 'splatter', name: 'Spray Splatter',price: 15 },
    { id: 'static',   name: '66.6 Static',   price: 20 },
    { id: 'hazard',   name: 'Salt Chevrons', price: 25 }
  ];

  var INKS = [
    { id: 'salt',    name: 'Salt White',  hex: '#f5ecd9' },
    { id: 'gold',    name: 'Sodium Gold', hex: '#ffca78' },
    { id: 'ecto',    name: 'Ecto Cyan',   hex: '#63fff2' },
    { id: 'crimson', name: 'Blood Red',   hex: '#ff3b4a' },
    { id: 'pink',    name: 'Motel Pink',  hex: '#ff5ba0' },
    { id: 'hex',     name: 'Hex Violet',  hex: '#b57dff' },
    { id: 'lime',    name: 'Acid Bile',   hex: '#9eff63' },
    { id: 'void',    name: 'Void Ink',    hex: '#12151f' }
  ];

  var DECALS = [
    { id: 'none',   name: 'No Decal',        glyph: '∅', price: 0 },
    { id: 'trap',   name: 'Devil’s Trap',    glyph: '⛤', price: 0 },
    { id: 'eye',    name: 'All-Seeing Eye',  glyph: '◉', price: 0 },
    { id: 'krvn',   name: 'KRVN 66.6',       glyph: '⚡', price: 0 },
    { id: 'skull',  name: 'Blackpine Skull', glyph: '☠', price: 15 },
    { id: 'moth',   name: 'Mothman Wings',   glyph: '✦', price: 20 },
    { id: 'ward',   name: 'Warding Sigil',   glyph: '❂', price: 20 },
    { id: 'hands',  name: 'Phantom Hands',   glyph: '✋', price: 25 },
    { id: 'ouija',  name: 'Planchette',      glyph: '◈', price: 30 }
  ];

  function defaultCustom() {
    return {
      paintId: 'cobalt',
      finish: 'gloss',
      pattern: 'stripes',
      inkId: 'gold',
      decalId: 'none',
      zones: { hood: true, doors: true, roof: true },
      glow: true,
      ownedPaints: ['cobalt', 'asphalt', 'crimson', 'bone'],
      ownedPatterns: ['clean', 'stripes', 'flames'],
      ownedDecals: ['none', 'trap', 'eye', 'krvn']
    };
  }

  function ensureCustom() {
    var def = defaultCustom();
    if (!s.custom || typeof s.custom !== 'object') {
      s.custom = def;
      return s.custom;
    }
    var c = s.custom;
    c.paintId = c.paintId || def.paintId;
    c.finish = c.finish || def.finish;
    c.pattern = c.pattern || def.pattern;
    c.inkId = c.inkId || def.inkId;
    c.decalId = c.decalId || def.decalId;
    c.zones = Object.assign({}, def.zones, c.zones || {});
    if (typeof c.glow !== 'boolean') c.glow = true;
    c.ownedPaints = Array.isArray(c.ownedPaints) ? c.ownedPaints : def.ownedPaints.slice();
    c.ownedPatterns = Array.isArray(c.ownedPatterns) ? c.ownedPatterns : def.ownedPatterns.slice();
    c.ownedDecals = Array.isArray(c.ownedDecals) ? c.ownedDecals : def.ownedDecals.slice();
    return c;
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  // --- Deterministic PRNG for spray texture grain ---
  function mulberry(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // --- Procedural Spray Pattern Drawing ---
  function drawSprayPattern(ctx, w, h, patternId, inkHex, surface) {
    if (patternId === 'clean') return;
    var rnd = mulberry(surface === 'hood' ? 1337 : surface === 'roof' ? 4209 : 8821);
    ctx.save();

    if (patternId === 'stripes') {
      ctx.fillStyle = inkHex;
      if (surface === 'doors') {
        // Sleek horizontal speed stripe along door panel with aerosol edge
        ctx.globalAlpha = 0.88;
        ctx.fillRect(0, h * 0.42, w, h * 0.14);
        ctx.globalAlpha = 0.45;
        ctx.fillRect(0, h * 0.62, w, h * 0.045);
      } else {
        // Twin muscle-car stripes down hood & roof
        var sw = w * 0.12;
        var gap = w * 0.06;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(w * 0.5 - gap * 0.5 - sw, 0, sw, h);
        ctx.fillRect(w * 0.5 + gap * 0.5, 0, sw, h);
        // Subtle pinstripe borders
        ctx.globalAlpha = 0.55;
        ctx.fillRect(w * 0.5 - gap * 0.5 - sw - 8, 0, 4, h);
        ctx.fillRect(w * 0.5 + gap * 0.5 + sw + 4, 0, 4, h);
      }
    } else if (patternId === 'flames') {
      ctx.fillStyle = inkHex;
      if (surface === 'doors') {
        // Ghost flames licking from front of door toward rear
        for (var layer = 0; layer < 2; layer++) {
          ctx.globalAlpha = layer === 0 ? 0.32 : 0.88;
          ctx.shadowColor = inkHex;
          ctx.shadowBlur = layer === 0 ? 22 : 8;
          ctx.beginPath();
          ctx.moveTo(0, h * 0.15);
          ctx.quadraticCurveTo(w * 0.28, h * 0.04, w * 0.52, h * 0.24);
          ctx.quadraticCurveTo(w * 0.34, h * 0.32, w * 0.72, h * 0.36);
          ctx.quadraticCurveTo(w * 0.45, h * 0.52, w * 0.88, h * 0.54);
          ctx.quadraticCurveTo(w * 0.50, h * 0.68, w * 0.66, h * 0.80);
          ctx.quadraticCurveTo(w * 0.26, h * 0.88, 0, h * 0.92);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Symmetrical spectral flames licking back from front edge (top of UV)
        for (var l = 0; l < 2; l++) {
          ctx.globalAlpha = l === 0 ? 0.30 : 0.86;
          ctx.shadowColor = inkHex;
          ctx.shadowBlur = l === 0 ? 26 : 10;
          for (var side = -1; side <= 1; side += 2) {
            ctx.save();
            ctx.translate(w * 0.5, 0);
            ctx.scale(side, 1);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(w * 0.48, 0);
            ctx.lineTo(w * 0.46, h * 0.22);
            ctx.quadraticCurveTo(w * 0.42, h * 0.56, w * 0.34, h * 0.82);
            ctx.quadraticCurveTo(w * 0.30, h * 0.54, w * 0.22, h * 0.72);
            ctx.quadraticCurveTo(w * 0.20, h * 0.42, w * 0.11, h * 0.62);
            ctx.quadraticCurveTo(w * 0.08, h * 0.32, 0, h * 0.46);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }
    } else if (patternId === 'splatter') {
      // Street-art aerosol spray blasts, fine overspray speckles & drips
      var bursts = surface === 'doors' ? 11 : 10;
      for (var b = 0; b < bursts; b++) {
        var bx = rnd() * w;
        var by = rnd() * h;
        var br = (surface === 'doors' ? h : w) * (0.10 + rnd() * 0.16);
        var grad = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
        grad.addColorStop(0, inkHex);
        grad.addColorStop(0.55, inkHex + '88');
        grad.addColorStop(1, inkHex + '00');
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();

        // Fine aerosol mist dots around blast
        ctx.fillStyle = inkHex;
        for (var d = 0; d < 45; d++) {
          var ang = rnd() * Math.PI * 2;
          var dist = Math.pow(rnd(), 0.75) * br * 1.45;
          ctx.globalAlpha = 0.35 + rnd() * 0.55;
          var r = 1.2 + rnd() * 3.8;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(ang) * dist, by + Math.sin(ang) * dist, r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Paint drip streak
        if (rnd() > 0.3) {
          ctx.globalAlpha = 0.78;
          var dw = 3 + rnd() * 5;
          var dh = 18 + rnd() * (h * 0.24);
          ctx.fillRect(bx - dw * 0.5, by, dw, dh);
          ctx.beginPath();
          ctx.arc(bx, by + dh, dw * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (patternId === 'static') {
      // KRVN 66.6 airbrushed radio static & glitch scanlines
      ctx.fillStyle = inkHex;
      var lines = surface === 'doors' ? 38 : 48;
      for (var i = 0; i < lines; i++) {
        var sy = rnd() * h;
        var sh = 1.5 + rnd() * 6;
        var sx = rnd() * w * 0.65;
        var sw2 = w * (0.12 + rnd() * 0.45);
        ctx.globalAlpha = 0.14 + rnd() * 0.62;
        ctx.fillRect(sx, sy, sw2, sh);
      }
      // Subtle radio waveform across center
      ctx.strokeStyle = inkHex;
      ctx.lineWidth = surface === 'doors' ? 4 : 5;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      for (var x = 0; x <= w; x += 8) {
        var amp = (Math.sin(x * 0.045) * 0.5 + Math.sin(x * 0.17) * 0.5) * (h * 0.13);
        var py = h * 0.5 + amp * (0.3 + rnd() * 0.9);
        if (x === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py);
      }
      ctx.stroke();
    } else if (patternId === 'hazard') {
      // Distressed occult salt-line hazard chevrons
      ctx.strokeStyle = inkHex;
      ctx.fillStyle = inkHex;
      ctx.globalAlpha = 0.84;
      if (surface === 'doors') {
        var step = 64;
        for (var hx = -h; hx < w + h; hx += step) {
          ctx.beginPath();
          ctx.moveTo(hx, h * 0.74);
          ctx.lineTo(hx + 26, h * 0.74);
          ctx.lineTo(hx + 52, h * 0.94);
          ctx.lineTo(hx + 26, h * 0.94);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillRect(0, h * 0.68, w, 4);
      } else {
        // Bold salt chevrons pointing forward on hood/roof
        ctx.lineWidth = 18;
        ctx.lineCap = 'square';
        for (var k = 0; k < 3; k++) {
          var cy = h * (0.18 + k * 0.27);
          ctx.beginPath();
          ctx.moveTo(w * 0.12, cy + h * 0.13);
          ctx.lineTo(w * 0.50, cy - h * 0.05);
          ctx.lineTo(w * 0.88, cy + h * 0.13);
          ctx.stroke();
        }
      }
      // Stencil overspray dust
      for (var p = 0; p < 120; p++) {
        ctx.globalAlpha = 0.18 + rnd() * 0.35;
        ctx.fillRect(rnd() * w, rnd() * h, 3, 3);
      }
    }

    ctx.restore();
  }

  // --- Procedural Paranormal Decal Art (centered at cx, cy with radius R) ---
  function drawDecalEmblem(ctx, cx, cy, rad, decalId, inkHex, isGlowPass) {
    if (decalId === 'none') return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = inkHex;
    ctx.fillStyle = inkHex;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isGlowPass) {
      ctx.shadowColor = inkHex;
      ctx.shadowBlur = rad * 0.24;
    }

    // Subtle dark backing plate on main pass so decals pop even over bright paint
    if (!isGlowPass) {
      var bg = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad * 1.08);
      bg.addColorStop(0, 'rgba(7,10,20,0.48)');
      bg.addColorStop(0.75, 'rgba(7,10,20,0.22)');
      bg.addColorStop(1, 'rgba(7,10,20,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = inkHex;
    }

    if (decalId === 'trap') {
      // Devil's Trap: double salt ring + pentagram + binding arcs + runes
      ctx.lineWidth = rad * 0.055;
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.92, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = rad * 0.032;
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.78, 0, Math.PI * 2); ctx.stroke();
      // 5-pointed star
      var pts = [];
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
        pts.push([Math.cos(a) * rad * 0.76, Math.sin(a) * rad * 0.76]);
      }
      ctx.lineWidth = rad * 0.05;
      ctx.beginPath();
      var order = [0, 2, 4, 1, 3, 0];
      for (var j = 0; j < order.length; j++) {
        var pt = pts[order[j]];
        if (j === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();
      // Inner binding circle & outer notches
      ctx.lineWidth = rad * 0.03;
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.28, 0, Math.PI * 2); ctx.stroke();
      for (var n = 0; n < 10; n++) {
        var na = n * Math.PI / 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(na) * rad * 0.80, Math.sin(na) * rad * 0.80);
        ctx.lineTo(Math.cos(na) * rad * 0.90, Math.sin(na) * rad * 0.90);
        ctx.stroke();
      }
    } else if (decalId === 'eye') {
      // All-Seeing Eye inside radiant occult pyramid
      ctx.lineWidth = rad * 0.05;
      // Rays
      for (var r = 0; r < 12; r++) {
        var ra = r * Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * rad * 0.72, Math.sin(ra) * rad * 0.72);
        ctx.lineTo(Math.cos(ra) * rad * 0.96, Math.sin(ra) * rad * 0.96);
        ctx.stroke();
      }
      // Triangle
      ctx.lineWidth = rad * 0.06;
      ctx.beginPath();
      ctx.moveTo(0, -rad * 0.80);
      ctx.lineTo(rad * 0.76, rad * 0.56);
      ctx.lineTo(-rad * 0.76, rad * 0.56);
      ctx.closePath();
      ctx.stroke();
      // Almond eye
      ctx.lineWidth = rad * 0.05;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.44, rad * 0.10);
      ctx.quadraticCurveTo(0, -rad * 0.26, rad * 0.44, rad * 0.10);
      ctx.quadraticCurveTo(0, rad * 0.44, -rad * 0.44, rad * 0.10);
      ctx.stroke();
      // Iris & slit pupil
      ctx.beginPath(); ctx.arc(0, rad * 0.09, rad * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#070a14';
      ctx.beginPath(); ctx.ellipse(0, rad * 0.09, rad * 0.045, rad * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    } else if (decalId === 'krvn') {
      // KRVN 66.6 Radio Tower & Dead-Air Waveforms
      ctx.lineWidth = rad * 0.055;
      // Lattice tower A-frame
      ctx.beginPath();
      ctx.moveTo(-rad * 0.34, rad * 0.72);
      ctx.lineTo(0, -rad * 0.62);
      ctx.lineTo(rad * 0.34, rad * 0.72);
      ctx.stroke();
      // Cross braces
      ctx.lineWidth = rad * 0.036;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.24, rad * 0.32); ctx.lineTo(rad * 0.24, rad * 0.32);
      ctx.moveTo(-rad * 0.15, -rad * 0.04); ctx.lineTo(rad * 0.15, -rad * 0.04);
      ctx.moveTo(-rad * 0.24, rad * 0.32); ctx.lineTo(rad * 0.15, -rad * 0.04);
      ctx.moveTo(rad * 0.24, rad * 0.32); ctx.lineTo(-rad * 0.15, -rad * 0.04);
      ctx.stroke();
      // Beacon tip
      ctx.beginPath(); ctx.arc(0, -rad * 0.68, rad * 0.10, 0, Math.PI * 2); ctx.fill();
      // Broadcast signal arcs
      ctx.lineWidth = rad * 0.045;
      for (var w = 1; w <= 3; w++) {
        var wr = rad * (0.24 + w * 0.18);
        ctx.beginPath(); ctx.arc(0, -rad * 0.64, wr, -Math.PI * 0.28, Math.PI * 0.28); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -rad * 0.64, wr, Math.PI - Math.PI * 0.28, Math.PI + Math.PI * 0.28); ctx.stroke();
      }
      // Stencil "66.6 FM"
      ctx.font = '900 ' + Math.round(rad * 0.30) + 'px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('66.6 FM', 0, rad * 0.88);
    } else if (decalId === 'skull') {
      // Blackpine Skull + Twin Pines + Crescent Moon
      // Crescent moon above
      ctx.beginPath(); ctx.arc(0, -rad * 0.66, rad * 0.19, 0.3, Math.PI * 1.7); ctx.fill();
      ctx.fillStyle = '#070a14';
      ctx.beginPath(); ctx.arc(rad * 0.08, -rad * 0.69, rad * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = inkHex;
      // Cranium
      ctx.lineWidth = rad * 0.055;
      ctx.beginPath();
      ctx.arc(0, -rad * 0.05, rad * 0.48, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(rad * 0.30, rad * 0.54);
      ctx.lineTo(-rad * 0.30, rad * 0.54);
      ctx.closePath();
      ctx.fill();
      // Hollow eye sockets & nose
      ctx.fillStyle = '#070a14';
      ctx.beginPath(); ctx.ellipse(-rad * 0.18, 0, rad * 0.12, rad * 0.14, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(rad * 0.18, 0, rad * 0.12, rad * 0.14, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, rad * 0.14); ctx.lineTo(-rad * 0.07, rad * 0.28); ctx.lineTo(rad * 0.07, rad * 0.28);
      ctx.closePath(); ctx.fill();
      // Teeth slits
      for (var t = -2; t <= 2; t++) {
        ctx.fillRect(t * rad * 0.09 - rad * 0.018, rad * 0.39, rad * 0.036, rad * 0.16);
      }
      // Flanking Blackpine trees
      ctx.fillStyle = inkHex;
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        var tx = s2 * rad * 0.72;
        ctx.beginPath();
        ctx.moveTo(tx, -rad * 0.38);
        ctx.lineTo(tx + s2 * rad * 0.22, rad * 0.45);
        ctx.lineTo(tx - s2 * rad * 0.14, rad * 0.45);
        ctx.closePath();
        ctx.fill();
      }
    } else if (decalId === 'moth') {
      // Sweeping Mothman Nocturnal Wings
      for (var ms = -1; ms <= 1; ms += 2) {
        ctx.save();
        ctx.scale(ms, 1);
        // Upper wing
        ctx.beginPath();
        ctx.moveTo(rad * 0.08, -rad * 0.18);
        ctx.bezierCurveTo(rad * 0.48, -rad * 0.78, rad * 0.98, -rad * 0.56, rad * 0.94, -rad * 0.02);
        ctx.bezierCurveTo(rad * 0.74, rad * 0.12, rad * 0.42, rad * 0.08, rad * 0.08, rad * 0.08);
        ctx.closePath();
        ctx.fill();
        // Lower wing
        ctx.beginPath();
        ctx.moveTo(rad * 0.08, rad * 0.08);
        ctx.bezierCurveTo(rad * 0.58, rad * 0.14, rad * 0.74, rad * 0.58, rad * 0.44, rad * 0.78);
        ctx.bezierCurveTo(rad * 0.26, rad * 0.62, rad * 0.14, rad * 0.44, rad * 0.06, rad * 0.32);
        ctx.closePath();
        ctx.fill();
        // Wing ocellus (eye-spot)
        ctx.fillStyle = '#070a14';
        ctx.beginPath(); ctx.arc(rad * 0.56, -rad * 0.22, rad * 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = inkHex;
        ctx.beginPath(); ctx.arc(rad * 0.56, -rad * 0.22, rad * 0.065, 0, Math.PI * 2); ctx.fill();
        // Antenna
        ctx.lineWidth = rad * 0.04;
        ctx.beginPath();
        ctx.moveTo(rad * 0.04, -rad * 0.38);
        ctx.quadraticCurveTo(rad * 0.22, -rad * 0.72, rad * 0.34, -rad * 0.78);
        ctx.stroke();
        ctx.restore();
      }
      // Thorax & glowing red/bright eyes
      ctx.beginPath(); ctx.ellipse(0, rad * 0.06, rad * 0.11, rad * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff3344';
      ctx.beginPath(); ctx.arc(-rad * 0.055, -rad * 0.26, rad * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rad * 0.055, -rad * 0.26, rad * 0.045, 0, Math.PI * 2); ctx.fill();
    } else if (decalId === 'ward') {
      // 8-Pointed Spirit-Banishing Warding Sigil
      ctx.lineWidth = rad * 0.048;
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = rad * 0.03;
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.56, 0, Math.PI * 2); ctx.stroke();
      // 8 compass spikes
      for (var k2 = 0; k2 < 8; k2++) {
        var a2 = k2 * Math.PI / 4;
        var len = k2 % 2 === 0 ? rad * 0.96 : rad * 0.68;
        ctx.save();
        ctx.rotate(a2);
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(rad * 0.09, -rad * 0.14);
        ctx.lineTo(0, -rad * 0.22);
        ctx.lineTo(-rad * 0.09, -rad * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.14, 0, Math.PI * 2); ctx.fill();
    } else if (decalId === 'hands') {
      // Twin Clawing Phantom Handprints
      function drawHand(ox, oy, rot, scale) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.scale(scale, scale);
        // Palm
        ctx.beginPath();
        ctx.ellipse(0, rad * 0.18, rad * 0.23, rad * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        // 5 eerie elongated fingers + claw drag marks
        var fingers = [
          [-0.24, -0.02, -0.45, -0.26],
          [-0.14, -0.06, -0.22, -0.68],
          [ 0.00, -0.08,  0.00, -0.78],
          [ 0.14, -0.06,  0.22, -0.66],
          [ 0.24,  0.02,  0.38, -0.46]
        ];
        ctx.lineWidth = rad * 0.085;
        for (var f = 0; f < fingers.length; f++) {
          var fg = fingers[f];
          ctx.beginPath();
          ctx.moveTo(fg[0] * rad, fg[1] * rad);
          ctx.lineTo(fg[2] * rad, fg[3] * rad);
          ctx.stroke();
          // Wispy claw scrape
          ctx.lineWidth = rad * 0.026;
          ctx.beginPath();
          ctx.moveTo(fg[2] * rad, fg[3] * rad);
          ctx.lineTo(fg[2] * rad * 1.12, fg[3] * rad - rad * 0.24);
          ctx.stroke();
          ctx.lineWidth = rad * 0.085;
        }
        ctx.restore();
      }
      drawHand(-rad * 0.34, rad * 0.06, -0.26, 0.72);
      drawHand(rad * 0.36, -rad * 0.04, 0.22, 0.68);
    } else if (decalId === 'ouija') {
      // Spirit-Board Planchette with viewing aperture & sun/moon
      ctx.lineWidth = rad * 0.055;
      ctx.beginPath();
      ctx.moveTo(0, -rad * 0.88);
      ctx.bezierCurveTo(rad * 0.68, -rad * 0.24, rad * 0.74, rad * 0.66, 0, rad * 0.76);
      ctx.bezierCurveTo(-rad * 0.74, rad * 0.66, -rad * 0.68, -rad * 0.24, 0, -rad * 0.88);
      ctx.closePath();
      ctx.stroke();
      // Inner trim
      ctx.lineWidth = rad * 0.025;
      ctx.beginPath();
      ctx.moveTo(0, -rad * 0.72);
      ctx.bezierCurveTo(rad * 0.54, -rad * 0.18, rad * 0.58, rad * 0.54, 0, rad * 0.62);
      ctx.bezierCurveTo(-rad * 0.58, rad * 0.54, -rad * 0.54, -rad * 0.18, 0, -rad * 0.72);
      ctx.closePath();
      ctx.stroke();
      // Viewing lens
      ctx.lineWidth = rad * 0.05;
      ctx.beginPath(); ctx.arc(0, rad * 0.06, rad * 0.24, 0, Math.PI * 2); ctx.stroke();
      // Crosshair inside lens
      ctx.lineWidth = rad * 0.024;
      ctx.beginPath();
      ctx.moveTo(0, -rad * 0.18); ctx.lineTo(0, rad * 0.30);
      ctx.moveTo(-rad * 0.24, rad * 0.06); ctx.lineTo(rad * 0.24, rad * 0.06);
      ctx.stroke();
      // Moon & sun dots
      ctx.beginPath(); ctx.arc(-rad * 0.32, rad * 0.38, rad * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rad * 0.32, rad * 0.38, rad * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -rad * 0.44, rad * 0.06, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // --- Create 3D Overlay Meshes on the Coupe Chassis ---
  function makeSurface(w, h) {
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;

    var gcv = document.createElement('canvas');
    gcv.width = w; gcv.height = h;
    var gtex = new T.CanvasTexture(gcv);
    gtex.colorSpace = T.SRGBColorSpace;
    gtex.anisotropy = 4;

    var baseMat = new T.MeshPhysicalMaterial({
      map: tex,
      transparent: true,
      roughness: 0.24,
      metalness: 0.25,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    var glowMat = new T.MeshBasicMaterial({
      map: gtex,
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    return { cv: cv, ctx: cv.getContext('2d'), tex: tex, gcv: gcv, gctx: gcv.getContext('2d'), gtex: gtex, baseMat: baseMat, glowMat: glowMat };
  }

  var hoodSurf = makeSurface(512, 512);
  var roofSurf = makeSurface(512, 512);
  var doorSurf = makeSurface(768, 256);

  var customGroup = new T.Group();
  chassis.add(customGroup);

  function addDecalPlane(surf, pw, ph, x, y, z, rx, ry, rz, glowOffset) {
    var mBase = new T.Mesh(new T.PlaneGeometry(pw, ph), surf.baseMat);
    mBase.position.set(x, y, z);
    mBase.rotation.set(rx, ry, rz);
    customGroup.add(mBase);

    var mGlow = new T.Mesh(new T.PlaneGeometry(pw, ph), surf.glowMat);
    mGlow.position.set(x + glowOffset[0], y + glowOffset[1], z + glowOffset[2]);
    mGlow.rotation.set(rx, ry, rz);
    customGroup.add(mGlow);
    return { base: mBase, glow: mGlow };
  }

  var hoodPlanes  = addDecalPlane(hoodSurf, 1.88, 1.84, 0, 1.034, -1.54, -Math.PI / 2, 0, 0, [0, 0.003, 0]);
  var roofPlanes  = addDecalPlane(roofSurf, 1.36, 1.18, 0, 1.500, 0.38,  -Math.PI / 2, 0, 0, [0, 0.003, 0]);
  var doorLPlanes = addDecalPlane(doorSurf, 1.84, 0.33, -1.093, 0.72, 0.0, 0, -Math.PI / 2, 0, [-0.003, 0, 0]);
  var doorRPlanes = addDecalPlane(doorSurf, 1.84, 0.33,  1.093, 0.72, 0.0, 0,  Math.PI / 2, 0, [ 0.003, 0, 0]);

  // --- Apply Customization to 3D Coupe Materials & Canvas Textures ---
  function renderCustomToCar(cfg) {
    var c = cfg || ensureCustom();
    var p = byId(PAINTS, c.paintId);
    var f = byId(FINISHES, c.finish);
    var ink = byId(INKS, c.inkId);

    // 1. Update car body physical paint materials
    paint.color.set(p.c1);
    paint.emissive.set(p.em);
    paint.emissiveIntensity = f.emI;
    paint.metalness = f.metal;
    paint.roughness = f.rough;
    paint.clearcoat = f.coat;
    paint.clearcoatRoughness = f.coatR;
    paint.needsUpdate = true;

    paint2.color.set(p.c2);
    paint2.emissive.set(p.em);
    paint2.emissiveIntensity = f.emI * 0.85;
    paint2.metalness = Math.max(0.08, f.metal - 0.08);
    paint2.roughness = Math.min(0.92, f.rough + 0.03);
    paint2.clearcoat = f.coat;
    paint2.clearcoatRoughness = f.coatR;
    paint2.needsUpdate = true;

    // 2. Hide default gold hood/side stripes when custom spray/decal is active
    var hideStockStripes = (c.pattern !== 'stripes' || c.inkId !== 'gold' || c.decalId !== 'none');
    if (typeof carStripes !== 'undefined' && Array.isArray(carStripes)) {
      for (var i = 0; i < carStripes.length; i++) {
        carStripes[i].visible = !hideStockStripes;
      }
    }

    // 3. Paint Hood Surface
    hoodSurf.ctx.clearRect(0, 0, 512, 512);
    hoodSurf.gctx.clearRect(0, 0, 512, 512);
    drawSprayPattern(hoodSurf.ctx, 512, 512, c.pattern, ink.hex, 'hood');
    if (c.zones.hood && c.decalId !== 'none') {
      drawDecalEmblem(hoodSurf.ctx, 256, 264, 178, c.decalId, ink.hex, false);
      if (c.glow) drawDecalEmblem(hoodSurf.gctx, 256, 264, 178, c.decalId, ink.hex, true);
    }
    if (c.glow && c.pattern !== 'clean') {
      hoodSurf.gctx.save();
      hoodSurf.gctx.globalAlpha = 0.35;
      drawSprayPattern(hoodSurf.gctx, 512, 512, c.pattern, ink.hex, 'hood');
      hoodSurf.gctx.restore();
    }
    hoodSurf.tex.needsUpdate = true;
    hoodSurf.gtex.needsUpdate = true;
    hoodPlanes.glow.visible = !!c.glow;

    // 4. Paint Roof Surface
    roofSurf.ctx.clearRect(0, 0, 512, 512);
    roofSurf.gctx.clearRect(0, 0, 512, 512);
    if (c.pattern === 'stripes' || c.pattern === 'splatter' || c.pattern === 'static' || c.pattern === 'hazard') {
      drawSprayPattern(roofSurf.ctx, 512, 512, c.pattern, ink.hex, 'roof');
    }
    if (c.zones.roof && c.decalId !== 'none') {
      drawDecalEmblem(roofSurf.ctx, 256, 256, 175, c.decalId, ink.hex, false);
      if (c.glow) drawDecalEmblem(roofSurf.gctx, 256, 256, 175, c.decalId, ink.hex, true);
    }
    roofSurf.tex.needsUpdate = true;
    roofSurf.gtex.needsUpdate = true;
    roofPlanes.glow.visible = !!c.glow;

    // 5. Paint Left & Right Door Surfaces
    doorSurf.ctx.clearRect(0, 0, 768, 256);
    doorSurf.gctx.clearRect(0, 0, 768, 256);
    drawSprayPattern(doorSurf.ctx, 768, 256, c.pattern, ink.hex, 'doors');
    if (c.zones.doors && c.decalId !== 'none') {
      drawDecalEmblem(doorSurf.ctx, 384, 128, 102, c.decalId, ink.hex, false);
      if (c.glow) drawDecalEmblem(doorSurf.gctx, 384, 128, 102, c.decalId, ink.hex, true);
    }
    if (c.glow && c.pattern !== 'clean') {
      doorSurf.gctx.save();
      doorSurf.gctx.globalAlpha = 0.35;
      drawSprayPattern(doorSurf.gctx, 768, 256, c.pattern, ink.hex, 'doors');
      doorSurf.gctx.restore();
    }
    doorSurf.tex.needsUpdate = true;
    doorSurf.gtex.needsUpdate = true;
    doorLPlanes.glow.visible = !!c.glow;
    doorRPlanes.glow.visible = !!c.glow;
  }

  // --- Synthesized Aerosol Spray-Can Sound & 3D Spray Mist Particles ---
  var sprayPuffs = [];
  var sprayPuffTex = (function () {
    var cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    var ctx = cv.getContext('2d');
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(cv);
  })();

  function playSpraySfx(celebrate) {
    try {
      sound();
      if (!audio) return;
      if (audio.state === 'suspended' && !(window.__blacktop && window.__blacktop._muted)) {
        audio.resume();
      }
      var n = audio.currentTime;
      // Filtered white noise burst = authentic aerosol spray-can hiss
      var len = Math.floor(audio.sampleRate * 0.24);
      var buf = audio.createBuffer(1, len, audio.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1);
      var src = audio.createBufferSource();
      src.buffer = buf;

      var filt = audio.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2900, n);
      filt.Q.setValueAtTime(1.1, n);

      var env = audio.createGain();
      env.gain.setValueAtTime(0.001, n);
      env.gain.linearRampToValueAtTime(0.16, n + 0.03);
      env.gain.exponentialRampToValueAtTime(0.001, n + 0.23);

      src.connect(filt).connect(env).connect(audio.destination);
      src.start(n);
      src.stop(n + 0.24);

      if (celebrate) {
        tone(440, 0.28, 880);
      }
    } catch (_) {}
    try {
      if (window.BlacktopAndroid && typeof window.BlacktopAndroid.haptic === 'function') {
        window.BlacktopAndroid.haptic(celebrate ? 'heavy' : 'spray');
      }
    } catch (_) {}
  }

  function burstSprayMist(hexColor) {
    var col = new T.Color(hexColor || '#ffca85');
    for (var i = 0; i < 24; i++) {
      var mat = new T.SpriteMaterial({
        map: sprayPuffTex,
        color: col,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: T.AdditiveBlending
      });
      var sp = new T.Sprite(mat);
      var ang = Math.random() * Math.PI * 2;
      var rad = 0.9 + Math.random() * 1.4;
      sp.position.set(
        car.position.x + Math.cos(ang) * rad,
        0.55 + Math.random() * 1.05,
        car.position.z + Math.sin(ang) * (rad * 1.4)
      );
      sp.scale.setScalar(0.55 + Math.random() * 0.75);
      scene.add(sp);
      sprayPuffs.push({
        sp: sp,
        vx: Math.cos(ang) * (0.4 + Math.random() * 0.9),
        vy: 0.55 + Math.random() * 0.85,
        vz: Math.sin(ang) * (0.4 + Math.random() * 0.9),
        life: 0.65 + Math.random() * 0.35,
        max: 1.0
      });
    }
  }

  function updateSprayPuffs(dt) {
    for (var i = sprayPuffs.length - 1; i >= 0; i--) {
      var pf = sprayPuffs[i];
      pf.life -= dt;
      if (pf.life <= 0) {
        scene.remove(pf.sp);
        pf.sp.material.dispose();
        sprayPuffs.splice(i, 1);
      } else {
        pf.sp.position.x += pf.vx * dt;
        pf.sp.position.y += pf.vy * dt;
        pf.sp.position.z += pf.vz * dt;
        pf.sp.scale.addScalar(dt * 1.4);
        pf.sp.material.opacity = Math.max(0, pf.life) * 0.68;
      }
    }
  }

  // --- Interactive 3D Garage Showroom Camera & Workbench State ---
  var garageActive = false;
  var garageTab = 'paint'; // 'paint' | 'spray' | 'decals'
  var garageViewIdx = 0;
  var VIEWS = [
    { name: 'ORBIT', yaw: 0.65, pitch: 0.30, dist: 6.3, auto: true },
    { name: 'HOOD',  yaw: 0.14, pitch: 0.72, dist: 4.5, auto: false },
    { name: 'SIDE',  yaw: 1.54, pitch: 0.24, dist: 5.7, auto: false },
    { name: 'ROOF',  yaw: 0.52, pitch: 1.08, dist: 4.8, auto: false }
  ];
  var gYaw = 0.65;
  var gPitch = 0.30;
  var gDist = 6.3;
  var gTargetYaw = 0.65;
  var gTargetPitch = 0.30;
  var gTargetDist = 6.3;
  var gAutoOrbit = true;
  var gDragId = null;
  var gLastX = 0;
  var gLastY = 0;

  // Draft customization for live try-before-you-buy preview
  var draft = null;
  var uiRoot = null;

  function isOwned(kind, id) {
    var c = ensureCustom();
    if (kind === 'paint') return c.ownedPaints.indexOf(id) !== -1 || byId(PAINTS, id).price === 0;
    if (kind === 'pattern') return c.ownedPatterns.indexOf(id) !== -1 || byId(PATTERNS, id).price === 0;
    if (kind === 'decal') return c.ownedDecals.indexOf(id) !== -1 || byId(DECALS, id).price === 0;
    return true;
  }

  function pendingUnlockCost() {
    if (!draft) return { total: 0, items: [] };
    var items = [];
    var total = 0;
    if (!isOwned('paint', draft.paintId)) {
      var p = byId(PAINTS, draft.paintId);
      items.push({ kind: 'paint', id: p.id, name: p.name, price: p.price });
      total += p.price;
    }
    if (!isOwned('pattern', draft.pattern)) {
      var pt = byId(PATTERNS, draft.pattern);
      items.push({ kind: 'pattern', id: pt.id, name: pt.name, price: pt.price });
      total += pt.price;
    }
    if (!isOwned('decal', draft.decalId)) {
      var dc = byId(DECALS, draft.decalId);
      items.push({ kind: 'decal', id: dc.id, name: dc.name, price: dc.price });
      total += dc.price;
    }
    return { total: total, items: items };
  }

  function commitOwnedFields(sprayHex) {
    var c = ensureCustom();
    if (isOwned('paint', draft.paintId)) c.paintId = draft.paintId;
    c.finish = draft.finish;
    if (isOwned('pattern', draft.pattern)) c.pattern = draft.pattern;
    c.inkId = draft.inkId;
    if (isOwned('decal', draft.decalId)) c.decalId = draft.decalId;
    c.zones = Object.assign({}, draft.zones);
    c.glow = !!draft.glow;
    save();
    renderCustomToCar(draft);
    burstSprayMist(sprayHex || byId(INKS, draft.inkId).hex);
    playSpraySfx(false);
  }

  function buyPendingAndApply() {
    var pending = pendingUnlockCost();
    if (pending.total <= 0) return;
    if (s.cash < pending.total) {
      note('Need $' + pending.total + ' · Solve hunts for cash', 2.5);
      return;
    }
    var c = ensureCustom();
    s.cash -= pending.total;
    for (var i = 0; i < pending.items.length; i++) {
      var it = pending.items[i];
      if (it.kind === 'paint' && c.ownedPaints.indexOf(it.id) === -1) c.ownedPaints.push(it.id);
      if (it.kind === 'pattern' && c.ownedPatterns.indexOf(it.id) === -1) c.ownedPatterns.push(it.id);
      if (it.kind === 'decal' && c.ownedDecals.indexOf(it.id) === -1) c.ownedDecals.push(it.id);
    }
    c.paintId = draft.paintId;
    c.finish = draft.finish;
    c.pattern = draft.pattern;
    c.inkId = draft.inkId;
    c.decalId = draft.decalId;
    c.zones = Object.assign({}, draft.zones);
    c.glow = !!draft.glow;
    save();
    renderCustomToCar(c);
    burstSprayMist(byId(PAINTS, c.paintId).c2);
    playSpraySfx(true);
    renderGarageUI();
  }

  function setViewPreset(idx) {
    garageViewIdx = idx % VIEWS.length;
    var v = VIEWS[garageViewIdx];
    gTargetYaw = v.yaw;
    gTargetPitch = v.pitch;
    gTargetDist = v.dist;
    gAutoOrbit = v.auto;
    renderGarageUI();
  }

  // --- Build & Render Garage Workbench DOM ---
  function buildGarageDOM() {
    if (uiRoot) return uiRoot;
    uiRoot = document.createElement('div');
    uiRoot.id = 'garage-ui';
    uiRoot.innerHTML =
      '<div class="g-top">' +
        '<div class="g-brand"><span class="g-kicker">ROOK’S GARAGE · PAINT &amp; SIGIL BAY</span><strong id="g-cash">$0</strong></div>' +
        '<div class="g-top-acts">' +
          '<button id="g-view-btn" type="button">CAM: ORBIT</button>' +
          '<button id="g-done-btn" class="gold" type="button">DONE</button>' +
        '</div>' +
      '</div>' +
      '<div class="g-drag-hint">DRAG TO ORBIT COUPE</div>' +
      '<div class="g-dock">' +
        '<div class="g-tabs">' +
          '<button data-tab="paint" type="button">SPRAY PAINT</button>' +
          '<button data-tab="spray" type="button">SPRAY ART</button>' +
          '<button data-tab="decals" type="button">DECALS</button>' +
        '</div>' +
        '<div id="g-body" class="g-body"></div>' +
        '<div id="g-foot" class="g-foot"></div>' +
      '</div>';
    document.body.appendChild(uiRoot);

    // Drag anywhere on the open 3D area to orbit the coupe
    uiRoot.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.g-dock') || e.target.closest('.g-top')) return;
      gDragId = e.pointerId;
      gLastX = e.clientX;
      gLastY = e.clientY;
      gAutoOrbit = false;
      try { uiRoot.setPointerCapture(gDragId); } catch (_) {}
    });
    uiRoot.addEventListener('pointermove', function (e) {
      if (e.pointerId !== gDragId) return;
      gTargetYaw -= (e.clientX - gLastX) * 0.01;
      gTargetPitch = clamp(gTargetPitch + (e.clientY - gLastY) * 0.006, 0.14, 1.22);
      gLastX = e.clientX;
      gLastY = e.clientY;
    });
    uiRoot.addEventListener('pointerup', function (e) { if (e.pointerId === gDragId) gDragId = null; });
    uiRoot.addEventListener('pointercancel', function (e) { if (e.pointerId === gDragId) gDragId = null; });

    uiRoot.querySelector('#g-done-btn').onclick = function () { closeGarage(); };
    uiRoot.querySelector('#g-view-btn').onclick = function () {
      setViewPreset(garageViewIdx + 1);
      try { window.BlacktopAndroid && window.BlacktopAndroid.haptic('light'); } catch (_) {}
    };

    var tabBtns = uiRoot.querySelectorAll('.g-tabs button');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].onclick = function () {
        garageTab = this.getAttribute('data-tab');
        if (garageTab === 'decals') {
          gTargetPitch = 0.68;
          gTargetDist = 4.9;
        } else {
          gTargetPitch = 0.30;
          gTargetDist = 6.1;
        }
        try { window.BlacktopAndroid && window.BlacktopAndroid.haptic('light'); } catch (_) {}
        renderGarageUI();
      };
    }

    return uiRoot;
  }

  function renderGarageUI() {
    if (!uiRoot || !draft) return;
    uiRoot.querySelector('#g-cash').textContent = '$' + s.cash;
    uiRoot.querySelector('#g-view-btn').textContent = 'CAM: ' + VIEWS[garageViewIdx].name;

    var tabBtns = uiRoot.querySelectorAll('.g-tabs button');
    for (var i = 0; i < tabBtns.length; i++) {
      var tb = tabBtns[i];
      tb.classList.toggle('on', tb.getAttribute('data-tab') === garageTab);
    }

    var body = uiRoot.querySelector('#g-body');
    body.innerHTML = '';

    if (garageTab === 'paint') {
      // Base spray coats grid
      var lbl1 = document.createElement('div');
      lbl1.className = 'g-sec';
      lbl1.textContent = 'BASE SPRAY COAT';
      body.appendChild(lbl1);

      var swGrid = document.createElement('div');
      swGrid.className = 'g-swatches';
      PAINTS.forEach(function (p) {
        var owned = isOwned('paint', p.id);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g-swatch' + (draft.paintId === p.id ? ' on' : '');
        b.innerHTML =
          '<span class="g-dot" style="background:linear-gradient(135deg,' + p.c2 + ',' + p.c1 + ')"></span>' +
          '<span class="g-sname">' + p.name + '</span>' +
          '<span class="g-price">' + (owned ? 'OWNED' : '$' + p.price) + '</span>';
        b.onclick = function () {
          draft.paintId = p.id;
          if (owned) {
            commitOwnedFields(p.c2);
          } else {
            renderCustomToCar(draft);
            burstSprayMist(p.c2);
            playSpraySfx(false);
          }
          renderGarageUI();
        };
        swGrid.appendChild(b);
      });
      body.appendChild(swGrid);

      // Finish selector
      var lbl2 = document.createElement('div');
      lbl2.className = 'g-sec';
      lbl2.textContent = 'CLEARCOAT FINISH';
      body.appendChild(lbl2);

      var fRow = document.createElement('div');
      fRow.className = 'g-pills';
      FINISHES.forEach(function (f) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g-pill' + (draft.finish === f.id ? ' on' : '');
        b.textContent = f.name;
        b.onclick = function () {
          draft.finish = f.id;
          commitOwnedFields(byId(PAINTS, draft.paintId).c2);
          renderGarageUI();
        };
        fRow.appendChild(b);
      });
      body.appendChild(fRow);
    } else if (garageTab === 'spray') {
      // Spray-can stencil patterns
      var sl1 = document.createElement('div');
      sl1.className = 'g-sec';
      sl1.textContent = 'AEROSOL SPRAY PATTERN';
      body.appendChild(sl1);

      var pGrid = document.createElement('div');
      pGrid.className = 'g-chips';
      PATTERNS.forEach(function (pt) {
        var owned = isOwned('pattern', pt.id);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g-chip' + (draft.pattern === pt.id ? ' on' : '');
        b.innerHTML = '<span>' + pt.name + '</span><small>' + (owned ? 'READY' : '$' + pt.price) + '</small>';
        b.onclick = function () {
          draft.pattern = pt.id;
          if (owned) {
            commitOwnedFields(byId(INKS, draft.inkId).hex);
          } else {
            renderCustomToCar(draft);
            burstSprayMist(byId(INKS, draft.inkId).hex);
            playSpraySfx(false);
          }
          renderGarageUI();
        };
        pGrid.appendChild(b);
      });
      body.appendChild(pGrid);

      // Spray-can ink colors
      var sl2 = document.createElement('div');
      sl2.className = 'g-sec';
      sl2.textContent = 'SPRAY CAN & SIGIL INK';
      body.appendChild(sl2);

      var iRow = document.createElement('div');
      iRow.className = 'g-inks';
      INKS.forEach(function (ink) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g-ink' + (draft.inkId === ink.id ? ' on' : '');
        b.title = ink.name;
        b.innerHTML = '<span style="background:' + ink.hex + '"></span><small>' + ink.name.split(' ')[0] + '</small>';
        b.onclick = function () {
          draft.inkId = ink.id;
          commitOwnedFields(ink.hex);
          renderGarageUI();
        };
        iRow.appendChild(b);
      });
      body.appendChild(iRow);
    } else {
      // Paranormal Decals grid
      var dl1 = document.createElement('div');
      dl1.className = 'g-sec';
      dl1.textContent = 'PARANORMAL DECALS';
      body.appendChild(dl1);

      var dGrid = document.createElement('div');
      dGrid.className = 'g-decals';
      DECALS.forEach(function (dc) {
        var owned = isOwned('decal', dc.id);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g-decal' + (draft.decalId === dc.id ? ' on' : '');
        b.innerHTML =
          '<span class="g-glyph">' + dc.glyph + '</span>' +
          '<span class="g-dname">' + dc.name + '</span>' +
          '<small>' + (owned ? 'OWNED' : '$' + dc.price) + '</small>';
        b.onclick = function () {
          draft.decalId = dc.id;
          if (owned) {
            commitOwnedFields(byId(INKS, draft.inkId).hex);
          } else {
            renderCustomToCar(draft);
            burstSprayMist(byId(INKS, draft.inkId).hex);
            playSpraySfx(false);
          }
          renderGarageUI();
        };
        dGrid.appendChild(b);
      });
      body.appendChild(dGrid);

      // Placement Zones + Spectral Glow toggle
      var dl2 = document.createElement('div');
      dl2.className = 'g-sec';
      dl2.textContent = 'PLACEMENT & SPECTRAL GLOW';
      body.appendChild(dl2);

      var zRow = document.createElement('div');
      zRow.className = 'g-pills';
      [
        ['hood', 'HOOD'],
        ['doors', 'DOORS'],
        ['roof', 'ROOF']
      ].forEach(function (z) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g-pill' + (draft.zones[z[0]] ? ' on' : '');
        b.textContent = z[1];
        b.onclick = function () {
          draft.zones[z[0]] = !draft.zones[z[0]];
          if (z[0] === 'doors' && draft.zones.doors) { gTargetYaw = 1.54; gTargetPitch = 0.24; gAutoOrbit = false; }
          if (z[0] === 'hood' && draft.zones.hood) { gTargetYaw = 0.14; gTargetPitch = 0.72; gAutoOrbit = false; }
          if (z[0] === 'roof' && draft.zones.roof) { gTargetYaw = 0.52; gTargetPitch = 1.08; gAutoOrbit = false; }
          commitOwnedFields(byId(INKS, draft.inkId).hex);
          renderGarageUI();
        };
        zRow.appendChild(b);
      });

      var glowBtn = document.createElement('button');
      glowBtn.type = 'button';
      glowBtn.className = 'g-pill g-glow' + (draft.glow ? ' on' : '');
      glowBtn.textContent = draft.glow ? 'GLOW: ON' : 'GLOW: OFF';
      glowBtn.onclick = function () {
        draft.glow = !draft.glow;
        commitOwnedFields(byId(INKS, draft.inkId).hex);
        renderGarageUI();
      };
      zRow.appendChild(glowBtn);
      body.appendChild(zRow);
    }

    // Footer: Show Purchase CTA if previewing locked items, otherwise summary
    var foot = uiRoot.querySelector('#g-foot');
    var pending = pendingUnlockCost();
    if (pending.total > 0) {
      var canAfford = s.cash >= pending.total;
      foot.innerHTML =
        '<div class="g-preview-note">PREVIEWING · ' + pending.items.map(function (x) { return x.name; }).join(' + ') + '</div>' +
        '<button id="g-buy-btn" type="button" class="' + (canAfford ? 'gold' : 'dim') + '">' +
        (canAfford ? ('SPRAY &amp; BUY · $' + pending.total) : ('NEED $' + pending.total + ' (HAVE $' + s.cash + ')')) +
        '</button>';
      foot.querySelector('#g-buy-btn').onclick = buyPendingAndApply;
    } else {
      var curPaint = byId(PAINTS, draft.paintId).name;
      var curDecal = byId(DECALS, draft.decalId).name;
      foot.innerHTML =
        '<div class="g-applied">' + curPaint + ' · ' + draft.finish.toUpperCase() +
        (draft.decalId !== 'none' ? (' · ' + curDecal) : '') + ' · SAVED</div>';
    }
  }

  // --- Open / Close & 3D Showroom Loop ---
  function openGarage(fastTravel) {
    if (title) {
      startGame();
    }
    if (fastTravel) {
      // Pull the coupe right into Rook's Garage bay under the amber neon sign
      s.drive = false;
      s.cx = 112.5;
      s.cz = 122.0;
      s.ca = 0.55;
      s.x = 109.2;
      s.z = 119.0;
      s.yaw = -0.7;
      velocity = 0;
    }
    var c = ensureCustom();
    draft = {
      paintId: c.paintId,
      finish: c.finish,
      pattern: c.pattern,
      inkId: c.inkId,
      decalId: c.decalId,
      zones: Object.assign({}, c.zones),
      glow: c.glow
    };
    paused = true;
    resetInput();
    $('modal').style.display = 'none';
    $('hud').style.opacity = '0';
    $('hud').style.display = 'none';

    garageActive = true;
    window.__garageActive = true;
    garageTab = 'paint';
    garageViewIdx = 0;
    gYaw = gTargetYaw = s.ca + 0.65;
    gPitch = gTargetPitch = 0.30;
    gDist = gTargetDist = 6.2;
    gAutoOrbit = true;

    buildGarageDOM();
    uiRoot.classList.add('open');
    renderCustomToCar(draft);
    renderGarageUI();
    burstSprayMist(byId(PAINTS, draft.paintId).c2);
    playSpraySfx(false);
  }

  function closeGarage() {
    if (!garageActive) return;
    garageActive = false;
    window.__garageActive = false;
    if (uiRoot) uiRoot.classList.remove('open');

    // Revert any unpurchased preview cleanly to saved owned customization
    renderCustomToCar(ensureCustom());
    draft = null;

    $('hud').style.display = '';
    $('hud').style.opacity = '1';
    paused = false;
    resetInput();
    save();
    note('Rook’s Garage · Custom coat cured & saved', 3);
  }

  function garageTick(dt) {
    time += dt;
    ambient(dt);
    updateSprayPuffs(dt);

    if (gAutoOrbit) gTargetYaw += dt * 0.28;
    gYaw += (gTargetYaw - gYaw) * Math.min(1, dt * 7);
    gPitch += (gTargetPitch - gPitch) * Math.min(1, dt * 7);
    gDist += (gTargetDist - gDist) * Math.min(1, dt * 7);

    car.position.set(s.cx, 0.035, s.cz);
    car.rotation.set(0, s.ca, 0);
    chassis.position.y = Math.sin(time * 18) * 0.0025;
    chassis.rotation.set(0, 0, 0);
    hero.visible = false;
    if (interior.visible) {
      interior.visible = false;
      glassCabin.visible = true;
      windshield.visible = true;
      windRefl.visible = true;
    }

    var wide = cam.aspect >= 1.05;
    var rHoriz = Math.cos(gPitch) * gDist;
    var camX = s.cx + Math.sin(gYaw) * rHoriz;
    var camY = 0.85 + Math.sin(gPitch) * gDist;
    var camZ = s.cz + Math.cos(gYaw) * rHoriz;

    cam.position.set(camX, camY, camZ);
    // Shift look target slightly so coupe sits cleanly in the open half of the viewport
    var lookY = wide ? 0.88 : 0.12;
    cam.lookAt(s.cx, lookY, s.cz);
    if (Math.abs(cam.fov - 50) > 0.1) {
      cam.fov += (50 - cam.fov) * 0.15;
      cam.updateProjectionMatrix();
    }

    sky.position.copy(cam.position);
    skyT.value = time;
    sun.position.set(s.cx - 28, 36, s.cz - 30);
    sun.target.position.set(s.cx, 0, s.cz);
    glyph.visible = ring.visible = beam.visible = spark.visible = ghost.visible = apparition.visible = false;
    if (gain) gain.gain.value = 0;

    sun.shadow.needsUpdate = true;
    R.setRenderTarget(null);
    R.render(scene, cam);
  }

  // Expose hooks globally for app.js & android-bridge.js
  window.__garageActive = false;
  window.__garageTick = garageTick;
  window.__openGarage = openGarage;
  window.__closeGarage = closeGarage;
  window.__applyCarCustom = function () { renderCustomToCar(ensureCustom()); };
  window.__getCarCustomSummary = function () {
    var c = ensureCustom();
    return {
      paintName: byId(PAINTS, c.paintId).name,
      decalName: byId(DECALS, c.decalId).name,
      patternName: byId(PATTERNS, c.pattern).name,
      garageOpen: garageActive
    };
  };

  // Apply saved customization right away (even on the live 3D title screen!)
  renderCustomToCar(ensureCustom());
})();
