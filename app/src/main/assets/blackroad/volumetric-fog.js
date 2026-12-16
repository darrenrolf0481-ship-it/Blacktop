(function () {
  'use strict';

  // --- Layered Volumetric Drifting Supernatural Fog Engine ---
  // 4 synchronized atmospheric layers:
  //   1. Ground-hugging multi-lobe volumetric mist plumes (with car wake parting)
  //   2. GPU toroidal mid-air volumetric fog puffs (with high-beam Tyndall scatter)
  //   3. High-altitude swirling spectral mist spores & drifting canopy haze
  //   4. Domain-warped GLSL ground-creep mist veils across each supernatural fog zone

  var PLUME_COUNT = 34;
  var VOLUME_PUFF_COUNT = 160;
  var SPORE_COUNT = 110;
  var WRAP_RADIUS = 72;

  var initialized = false;
  var cloudTex = null;
  var plumes = [];
  var volumePoints = null;
  var volumeMat = null;
  var sporePoints = null;
  var sporeMat = null;
  var zoneVeils = [];

  var ambientFogHue = new T.Color('#8bb4d8');
  var zoneTint = new T.Color('#5ef2ff');
  var blendedTint = new T.Color('#8bb4d8');
  var smoothStrength = 0;
  var smoothBeam = 0;

  // Deterministic pseudo-random helper for balanced spatial layering
  var seedState = 918273;
  function nrand() {
    seedState = (seedState * 1664525 + 1013904223) >>> 0;
    return seedState / 4294967296;
  }

  // Procedural multi-lobe billowy cloud texture (eliminates flat circular blob artifacts)
  function createCloudTex() {
    return texture(256, 256, function (c) {
      c.clearRect(0, 0, 256, 256);
      var lobes = [
        { x: 128, y: 132, r: 96, a: 0.34 },
        { x: 92,  y: 122, r: 70, a: 0.28 },
        { x: 164, y: 120, r: 68, a: 0.28 },
        { x: 112, y: 94,  r: 58, a: 0.24 },
        { x: 150, y: 150, r: 62, a: 0.22 },
        { x: 84,  y: 152, r: 50, a: 0.18 },
        { x: 132, y: 126, r: 44, a: 0.26 }
      ];
      for (var i = 0; i < lobes.length; i++) {
        var lb = lobes[i];
        var g = c.createRadialGradient(lb.x, lb.y, 4, lb.x, lb.y, lb.r);
        g.addColorStop(0, 'rgba(255,255,255,' + lb.a + ')');
        g.addColorStop(0.45, 'rgba(240,250,255,' + (lb.a * 0.55) + ')');
        g.addColorStop(1, 'rgba(220,240,255,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(lb.x, lb.y, lb.r, 0, Math.PI * 2);
        c.fill();
      }
      // Soft radial outer mask so edges never show hard quad seams
      c.globalCompositeOperation = 'destination-in';
      var mask = c.createRadialGradient(128, 128, 22, 128, 128, 124);
      mask.addColorStop(0, 'rgba(255,255,255,1)');
      mask.addColorStop(0.68, 'rgba(255,255,255,0.72)');
      mask.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = mask;
      c.fillRect(0, 0, 256, 256);
    });
  }

  // Layer 1: Low Ground-Hugging Rolling Mist Plumes (wrap around player & react to coupe wake)
  function buildGroundPlumes() {
    for (var i = 0; i < PLUME_COUNT; i++) {
      var layer = i % 3; // 0 = near-ground crawler, 1 = waist-height bank, 2 = tall drifting curtain
      var mat = new T.SpriteMaterial({
        map: cloudTex,
        color: '#8bb4d8',
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        blending: T.NormalBlending,
        fog: true
      });
      var sp = new T.Sprite(mat);
      var ox = (nrand() - 0.5) * WRAP_RADIUS * 1.9;
      var oz = (nrand() - 0.5) * WRAP_RADIUS * 1.9;
      var baseY = layer === 0 ? (0.95 + nrand() * 0.7) : (layer === 1 ? (2.1 + nrand() * 1.2) : (3.6 + nrand() * 1.8));
      var baseW = layer === 0 ? (14 + nrand() * 9) : (layer === 1 ? (18 + nrand() * 11) : (24 + nrand() * 12));
      var baseH = layer === 0 ? (3.6 + nrand() * 1.8) : (layer === 1 ? (5.4 + nrand() * 2.4) : (7.8 + nrand() * 3.0));

      sp.scale.set(baseW, baseH, 1);
      sp.position.set(ox, baseY, oz);
      sp.frustumCulled = false;
      scene.add(sp);

      plumes.push({
        sp: sp,
        mat: mat,
        layer: layer,
        wx: ox,
        wz: oz,
        baseY: baseY,
        baseW: baseW,
        baseH: baseH,
        phase: nrand() * 6.283,
        driftMul: 0.55 + layer * 0.32 + nrand() * 0.35,
        rotSpeed: (nrand() - 0.5) * 0.14,
        wakeX: 0,
        wakeZ: 0,
        wakeY: 0
      });
    }
  }

  // Layer 2: GPU Toroidal Mid-Air Volumetric Fog Puffs with High-Beam Forward Scattering
  function buildVolumePuffs() {
    var pos = new Float32Array(VOLUME_PUFF_COUNT * 3);
    var aPhase = new Float32Array(VOLUME_PUFF_COUNT);
    var aSize = new Float32Array(VOLUME_PUFF_COUNT);
    var aLayer = new Float32Array(VOLUME_PUFF_COUNT);

    for (var i = 0; i < VOLUME_PUFF_COUNT; i++) {
      var lyr = (i % 3) / 2; // 0.0 (low), 0.5 (mid), 1.0 (upper)
      pos[i * 3]     = (nrand() - 0.5) * WRAP_RADIUS * 2;
      pos[i * 3 + 1] = 0.65 + lyr * 4.8 + nrand() * 2.2;
      pos[i * 3 + 2] = (nrand() - 0.5) * WRAP_RADIUS * 2;
      aPhase[i] = nrand() * 6.28318;
      aSize[i]  = 11.5 + lyr * 10.0 + nrand() * 9.0;
      aLayer[i] = lyr;
    }

    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new T.BufferAttribute(aPhase, 1));
    geo.setAttribute('aSize', new T.BufferAttribute(aSize, 1));
    geo.setAttribute('aLayer', new T.BufferAttribute(aLayer, 1));

    volumeMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAnchor: { value: new T.Vector3() },
        uWrap: { value: WRAP_RADIUS },
        uColor: { value: new T.Color('#8bb4d8') },
        uZoneStrength: { value: 0 },
        uHighBeam: { value: 0 },
        uCarPos: { value: new T.Vector3() },
        uCarDir: { value: new T.Vector2(0, -1) },
        uMap: { value: cloudTex }
      },
      vertexShader: [
        'attribute float aPhase;',
        'attribute float aSize;',
        'attribute float aLayer;',
        'uniform float uTime;',
        'uniform vec3 uAnchor;',
        'uniform float uWrap;',
        'uniform float uZoneStrength;',
        'uniform float uHighBeam;',
        'uniform vec3 uCarPos;',
        'uniform vec2 uCarDir;',
        'varying float vAlpha;',
        'varying float vRot;',
        'varying float vScatter;',
        'void main() {',
        '  float span = uWrap * 2.0;',
        '  float windSpeed = mix(1.4, 3.4, aLayer);',
        '  vec3 p = position;',
        '  p.x += uTime * windSpeed + sin(uTime * 0.42 + aPhase) * (2.6 + aLayer * 2.4);',
        '  p.z += uTime * (0.45 + aLayer * 0.75) + cos(uTime * 0.36 + aPhase * 1.3) * (2.2 + aLayer * 2.0);',
        '  p.x = mod(p.x - uAnchor.x + uWrap, span) - uWrap + uAnchor.x;',
        '  p.z = mod(p.z - uAnchor.z + uWrap, span) - uWrap + uAnchor.z;',
        '  p.y += sin(uTime * 0.65 + aPhase) * (0.45 + aLayer * 0.55);',
        // Subtle lateral wake parting directly around the coupe
        '  vec2 toCar = p.xz - uCarPos.xz;',
        '  float carD = length(toCar);',
        '  if (carD < 7.5 && carD > 0.05) {',
        '    float push = (1.0 - carD / 7.5) * (1.0 - aLayer * 0.5) * 2.6;',
        '    p.xz += (toCar / carD) * push;',
        '    p.y += push * 0.35;',
        '  }',
        // Volumetric forward scattering in high beams
        '  float fwd = dot(normalize(toCar + vec2(0.0001)), uCarDir);',
        '  float inCone = smoothstep(0.68, 0.96, fwd) * smoothstep(66.0, 6.0, carD);',
        '  vScatter = inCone * uHighBeam;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  float dist = max(0.01, -mv.z);',
        '  gl_PointSize = clamp((aSize * 22.0) / dist, 10.0, 210.0);',
        '  float nearFade = smoothstep(3.2, 12.0, dist);',
        '  float farFade = smoothstep(uWrap * 0.98, uWrap * 0.36, dist);',
        '  float pulse = 0.78 + 0.22 * sin(uTime * 0.85 + aPhase);',
        '  float baseOp = mix(0.048, 0.145, uZoneStrength) * mix(1.15, 0.72, aLayer);',
        '  vAlpha = nearFade * farFade * pulse * (baseOp + vScatter * 0.13);',
        '  vRot = aPhase + uTime * (0.09 - aLayer * 0.14);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uMap;',
        'uniform vec3 uColor;',
        'varying float vAlpha;',
        'varying float vRot;',
        'varying float vScatter;',
        'void main() {',
        '  vec2 uv = gl_PointCoord - vec2(0.5);',
        '  float c = cos(vRot);',
        '  float s = sin(vRot);',
        '  vec2 rUv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c) + vec2(0.5);',
        '  if (rUv.x < 0.0 || rUv.x > 1.0 || rUv.y < 0.0 || rUv.y > 1.0) discard;',
        '  vec4 tex = texture2D(uMap, rUv);',
        '  float a = tex.a * vAlpha;',
        '  if (a < 0.004) discard;',
        '  vec3 beamCol = vec3(0.76, 0.94, 1.0);',
        '  vec3 col = mix(uColor, beamCol, clamp(vScatter * 0.72, 0.0, 0.75));',
        '  gl_FragColor = vec4(col, a);',
        '}'
      ].join('\n')
    });

    volumePoints = new T.Points(geo, volumeMat);
    volumePoints.frustumCulled = false;
    scene.add(volumePoints);
  }

  // Layer 3: High-Altitude Swirling Spectral Spores & Misty Motes
  function buildSpectralSpores() {
    var pos = new Float32Array(SPORE_COUNT * 3);
    var aPhase = new Float32Array(SPORE_COUNT);
    var aSize = new Float32Array(SPORE_COUNT);

    for (var i = 0; i < SPORE_COUNT; i++) {
      pos[i * 3]     = (nrand() - 0.5) * WRAP_RADIUS * 1.7;
      pos[i * 3 + 1] = 1.4 + nrand() * 9.5;
      pos[i * 3 + 2] = (nrand() - 0.5) * WRAP_RADIUS * 1.7;
      aPhase[i] = nrand() * 6.28318;
      aSize[i]  = 1.6 + nrand() * 3.2;
    }

    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new T.BufferAttribute(aPhase, 1));
    geo.setAttribute('aSize', new T.BufferAttribute(aSize, 1));

    sporeMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAnchor: { value: new T.Vector3() },
        uWrap: { value: WRAP_RADIUS * 0.85 },
        uColor: { value: new T.Color('#7dfcff') },
        uZoneStrength: { value: 0 }
      },
      vertexShader: [
        'attribute float aPhase;',
        'attribute float aSize;',
        'uniform float uTime;',
        'uniform vec3 uAnchor;',
        'uniform float uWrap;',
        'uniform float uZoneStrength;',
        'varying float vA;',
        'void main() {',
        '  float span = uWrap * 2.0;',
        '  vec3 p = position;',
        '  float swirl = 1.5 + uZoneStrength * 2.8;',
        '  p.x += uTime * 1.1 + sin(uTime * 0.9 + aPhase) * swirl;',
        '  p.z += uTime * 0.7 + cos(uTime * 0.8 + aPhase * 1.2) * swirl;',
        '  p.y += sin(uTime * 1.3 + aPhase * 1.7) * 0.85 + mod(uTime * 0.35 + aPhase, 3.0) * 0.25;',
        '  p.x = mod(p.x - uAnchor.x + uWrap, span) - uWrap + uAnchor.x;',
        '  p.z = mod(p.z - uAnchor.z + uWrap, span) - uWrap + uAnchor.z;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  float dist = max(0.01, -mv.z);',
        '  gl_PointSize = clamp((aSize * 24.0) / dist, 2.0, 26.0);',
        '  float nearF = smoothstep(2.0, 7.5, dist);',
        '  float farF = smoothstep(uWrap * 0.95, 16.0, dist);',
        '  float twinkle = 0.45 + 0.55 * sin(uTime * 2.6 + aPhase * 3.1);',
        '  vA = nearF * farF * twinkle * mix(0.28, 0.88, uZoneStrength);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor;',
        'varying float vA;',
        'void main() {',
        '  vec2 d = gl_PointCoord - vec2(0.5);',
        '  float r = length(d);',
        '  if (r > 0.5) discard;',
        '  float core = smoothstep(0.5, 0.0, r);',
        '  float hot = smoothstep(0.18, 0.0, r);',
        '  vec3 col = mix(uColor, vec3(1.0), hot * 0.65);',
        '  gl_FragColor = vec4(col, core * core * vA);',
        '}'
      ].join('\n')
    });

    sporePoints = new T.Points(geo, sporeMat);
    sporePoints.frustumCulled = false;
    scene.add(sporePoints);
  }

  // Layer 4: Domain-Warped Scrolling GLSL Ground-Creep Mist Veils in Each Supernatural Fog Zone
  function buildZoneGroundVeils() {
    if (typeof window.__fogZonesData !== 'function') return;
    var zones = window.__fogZonesData();
    if (!zones || !zones.length) return;

    var planeGeo = new T.PlaneGeometry(1, 1);

    for (var z = 0; z < zones.length; z++) {
      var zDef = zones[z];
      // 3 stacked horizontal drifting mist strata per zone (0.28m, 0.85m, 1.85m)
      for (var sIdx = 0; sIdx < 3; sIdx++) {
        var mat = new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uColor: { value: new T.Color(zDef.color) },
            uLayer: { value: sIdx },
            uSeed: { value: z * 3.17 + sIdx * 1.91 },
            uHighBeam: { value: 0 }
          },
          vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
            '}'
          ].join('\n'),
          fragmentShader: [
            'varying vec2 vUv;',
            'uniform float uTime;',
            'uniform vec3 uColor;',
            'uniform float uLayer;',
            'uniform float uSeed;',
            'uniform float uHighBeam;',
            'float wave(vec2 p) {',
            '  return sin(p.x) * cos(p.y);',
            '}',
            'void main() {',
            '  vec2 c = vUv * 2.0 - 1.0;',
            '  float rad = length(c);',
            '  if (rad > 1.0) discard;',
            '  float edge = smoothstep(1.0, 0.18, rad);',
            '  float spd = 0.22 + uLayer * 0.11;',
            '  vec2 p = c * (3.2 + uLayer * 1.1) + vec2(uTime * spd + uSeed, -uTime * (spd * 0.65));',
            // Domain warp for organic curling supernatural mist tendrils
            '  vec2 warp = vec2(wave(p * 1.3 + uTime * 0.25), wave(p.yx * 1.5 - uTime * 0.2));',
            '  float n1 = 0.5 + 0.5 * wave(p + warp * 1.35);',
            '  float n2 = 0.5 + 0.5 * wave(p * 2.2 - warp * 1.1 + vec2(uTime * 0.35, 1.7));',
            '  float wisps = smoothstep(0.28, 0.88, n1 * 0.62 + n2 * 0.38);',
            '  float layerOp = mix(0.20, 0.10, uLayer * 0.5) + uHighBeam * 0.05;',
            '  float a = edge * wisps * layerOp;',
            '  if (a < 0.005) discard;',
            '  vec3 col = mix(uColor, vec3(0.82, 0.96, 1.0), uHighBeam * 0.28 * wisps);',
            '  gl_FragColor = vec4(col, a);',
            '}'
          ].join('\n')
        });

        var mesh = new T.Mesh(planeGeo, mat);
        var diam = zDef.r * (1.72 - sIdx * 0.22);
        mesh.rotation.x = -Math.PI / 2;
        mesh.scale.set(diam, diam, 1);
        mesh.position.set(zDef.x, 0.28 + sIdx * 0.68, zDef.z);
        scene.add(mesh);

        zoneVeils.push({
          mesh: mesh,
          mat: mat,
          x: zDef.x,
          z: zDef.z,
          r: zDef.r,
          baseY: 0.28 + sIdx * 0.68,
          phase: z * 1.4 + sIdx * 2.1
        });
      }
    }
  }

  function initVolumetricFog() {
    if (initialized || typeof scene === 'undefined' || typeof T === 'undefined') return;
    initialized = true;
    cloudTex = createCloudTex();
    buildGroundPlumes();
    buildVolumePuffs();
    buildSpectralSpores();
    buildZoneGroundVeils();
  }

  function wrapCoord(val, anchor, radius) {
    var span = radius * 2;
    var rel = ((val - anchor + radius) % span + span) % span - radius;
    return anchor + rel;
  }

  function tickVolumetricFog(dt) {
    initVolumetricFog();
    if (!initialized) return;

    var hideForGarage = !!window.__garageActive;
    if (volumePoints) volumePoints.visible = !hideForGarage;
    if (sporePoints) sporePoints.visible = !hideForGarage;
    if (hideForGarage) {
      for (var hp = 0; hp < plumes.length; hp++) plumes[hp].sp.visible = false;
      for (var hv = 0; hv < zoneVeils.length; hv++) zoneVeils[hv].mesh.visible = false;
      return;
    }
    for (var spIdx = 0; spIdx < plumes.length; spIdx++) plumes[spIdx].sp.visible = true;

    var inTitle = !!title;
    var anchorX = inTitle ? -4 : (s.drive ? s.cx : s.x);
    var anchorZ = inTitle ? 3  : (s.drive ? s.cz : s.z);
    var carX = s.cx || 0;
    var carZ = s.cz || 0;
    var carSpd = Math.abs(velocity || 0);
    var fwdX = Math.sin(s.ca || 0);
    var fwdZ = -Math.cos(s.ca || 0);

    // Sample active supernatural fog zone for unified tint & density
    var sample = typeof window.__sampleFogZone === 'function'
      ? window.__sampleFogZone(anchorX, anchorZ)
      : { zone: null, strength: 0 };
    var targetStrength = sample.zone ? sample.strength : 0;
    smoothStrength += (targetStrength - smoothStrength) * Math.min(1, dt * 2.4);

    if (sample.zone) {
      zoneTint.set(sample.zone.color);
    } else {
      zoneTint.copy(ambientFogHue);
    }
    blendedTint.copy(ambientFogHue).lerp(zoneTint, clamp(smoothStrength * 0.88, 0, 0.92));

    var targetBeam = (window.__highBeamsOn && s.drive && !inTitle) ? 1 : 0;
    smoothBeam += (targetBeam - smoothBeam) * Math.min(1, dt * 5.0);

    // Slowly veering nocturnal crosswind vector
    var windX = Math.cos(time * 0.08) * 1.85;
    var windZ = Math.sin(time * 0.06) * 1.25;

    // 1. Update Layer 1: Rolling Multi-Lobe Ground Plumes with Coupe Wake Parting
    for (var i = 0; i < plumes.length; i++) {
      var pl = plumes[i];
      pl.wx += windX * pl.driftMul * dt;
      pl.wz += windZ * pl.driftMul * dt;
      pl.wx = wrapCoord(pl.wx, anchorX, WRAP_RADIUS);
      pl.wz = wrapCoord(pl.wz, anchorZ, WRAP_RADIUS);

      // Car aerodynamic wake parts low mist plumes smoothly to the sides
      if (s.drive && !inTitle && carSpd > 2.5) {
        var dx = pl.wx - carX;
        var dz = pl.wz - carZ;
        var distCar = Math.hypot(dx, dz);
        if (distCar < 10.5 && distCar > 0.2) {
          var force = (1 - distCar / 10.5) * Math.min(carSpd, 26) * 0.14 * (1 - pl.layer * 0.28);
          pl.wakeX += (dx / distCar) * force * dt * 6;
          pl.wakeZ += (dz / distCar) * force * dt * 6;
          pl.wakeY += force * dt * 1.4;
        }
      }
      var decay = Math.exp(-dt * 2.2);
      pl.wakeX *= decay;
      pl.wakeZ *= decay;
      pl.wakeY *= decay;

      var px = pl.wx + pl.wakeX + Math.sin(time * 0.35 + pl.phase) * 1.8;
      var pz = pl.wz + pl.wakeZ + Math.cos(time * 0.29 + pl.phase) * 1.8;
      var py = pl.baseY + pl.wakeY + Math.sin(time * 0.55 + pl.phase) * 0.35;
      pl.sp.position.set(px, py, pz);

      var breath = 0.92 + Math.sin(time * 0.45 + pl.phase) * 0.12;
      pl.sp.scale.set(pl.baseW * breath, pl.baseH * (0.95 + smoothStrength * 0.22), 1);
      pl.mat.rotation += pl.rotSpeed * dt;
      pl.mat.color.copy(blendedTint);

      // Soft distance fade so plumes materialize smoothly on approach & never block windshield
      var dAnchor = Math.hypot(px - anchorX, pz - anchorZ);
      var nearFade = clamp((dAnchor - 4.5) / 11.0, 0, 1);
      var farFade = clamp((WRAP_RADIUS - dAnchor) / 24.0, 0, 1);
      var baseOp = (0.048 + smoothStrength * 0.115) * (pl.layer === 0 ? 1.15 : (pl.layer === 1 ? 0.88 : 0.62));
      // Subtle glow scatter when illuminated by high beams ahead
      var beamLift = 0;
      if (smoothBeam > 0.05 && dAnchor > 5 && dAnchor < 56) {
        var fwdDot = ((px - carX) * fwdX + (pz - carZ) * fwdZ) / Math.max(1, dAnchor);
        if (fwdDot > 0.72) {
          beamLift = ((fwdDot - 0.72) / 0.28) * smoothBeam * 0.055;
        }
      }
      pl.mat.opacity = clamp((baseOp + beamLift) * nearFade * farFade, 0, 0.26);
    }

    // 2. Update Layer 2: GPU Toroidal Volumetric Fog Puffs
    if (volumeMat) {
      volumeMat.uniforms.uTime.value = time;
      volumeMat.uniforms.uAnchor.value.set(anchorX, 0, anchorZ);
      volumeMat.uniforms.uColor.value.copy(blendedTint);
      volumeMat.uniforms.uZoneStrength.value = smoothStrength;
      volumeMat.uniforms.uHighBeam.value = smoothBeam;
      volumeMat.uniforms.uCarPos.value.set(carX, 0, carZ);
      volumeMat.uniforms.uCarDir.value.set(fwdX, fwdZ);
    }

    // 3. Update Layer 3: High-Altitude Spectral Spores
    if (sporeMat) {
      sporeMat.uniforms.uTime.value = time;
      sporeMat.uniforms.uAnchor.value.set(anchorX, 0, anchorZ);
      sporeMat.uniforms.uColor.value.copy(blendedTint);
      sporeMat.uniforms.uZoneStrength.value = smoothStrength;
    }

    // 4. Update Layer 4: Domain-Warped Zone Ground-Creep Veils (cull distant zones for peak mobile FPS)
    for (var v = 0; v < zoneVeils.length; v++) {
      var zv = zoneVeils[v];
      var distZ = Math.hypot(anchorX - zv.x, anchorZ - zv.z);
      var vis = distZ < zv.r + 125;
      zv.mesh.visible = vis;
      if (!vis) continue;
      zv.mat.uniforms.uTime.value = time;
      zv.mat.uniforms.uHighBeam.value = smoothBeam;
      zv.mesh.position.y = zv.baseY + Math.sin(time * 0.75 + zv.phase) * 0.14;
    }
  }

  window.__volumetricFogTick = tickVolumetricFog;
})();
