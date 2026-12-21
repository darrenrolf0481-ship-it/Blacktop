(function () {
  'use strict';

  var audioContexts = [];
  var isMuted = false;
  var isAppPaused = false;

  function syncAudioState() {
    var shouldSuspend = isMuted || isAppPaused;
    for (var i = 0; i < audioContexts.length; i++) {
      var ctx = audioContexts[i];
      if (!ctx || ctx.state === 'closed') continue;
      try {
        if (shouldSuspend && ctx.state === 'running') {
          ctx.suspend();
        } else if (!shouldSuspend && ctx.state === 'suspended') {
          ctx.resume();
        }
      } catch (_) {}
    }
  }

  // Wrap AudioContext before app.js runs so native Android mute & lifecycle pause work cleanly
  var NativeAudioContext = window.AudioContext || window.webkitAudioContext;
  if (NativeAudioContext) {
    var WrappedAudioContext = function () {
      var ctx = new NativeAudioContext();
      audioContexts.push(ctx);
      if (isMuted || isAppPaused) {
        try { ctx.suspend(); } catch (_) {}
      }
      return ctx;
    };
    WrappedAudioContext.prototype = NativeAudioContext.prototype;
    window.AudioContext = WrappedAudioContext;
    if (window.webkitAudioContext) {
      window.webkitAudioContext = WrappedAudioContext;
    }
  }

  function haptic(kind) {
    try {
      if (window.BlacktopAndroid && typeof window.BlacktopAndroid.haptic === 'function') {
        window.BlacktopAndroid.haptic(kind);
      }
    } catch (_) {}
  }

  function setSafeInsets(top, right, bottom, left) {
    var root = document.documentElement;
    root.style.setProperty('--inset-top', (top || 0) + 'px');
    root.style.setProperty('--inset-right', (right || 0) + 'px');
    root.style.setProperty('--inset-bottom', (bottom || 0) + 'px');
    root.style.setProperty('--inset-left', (left || 0) + 'px');
    window.dispatchEvent(new Event('resize'));
  }

  function handleBack() {
    if (window.__diagOpen && typeof window.__closeDiagnostics === 'function') {
      window.__closeDiagnostics();
      return 'closed_diag';
    }
    if (window.__radioTunerOpen && typeof window.__closeRadioTuner === 'function') {
      window.__closeRadioTuner();
      return 'closed_radio';
    }
    if (window.__garageActive && typeof window.__closeGarage === 'function') {
      window.__closeGarage();
      return 'closed_garage';
    }
    var modal = document.getElementById('modal');
    if (modal && getComputedStyle(modal).display !== 'none') {
      // Trigger the game's Escape handler (which calls resume() cleanly)
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      if (getComputedStyle(modal).display !== 'none') {
        var btns = modal.querySelectorAll('button');
        if (btns.length > 0) {
          btns[btns.length - 1].click();
        }
      }
      return 'closed_modal';
    }
    var titleEl = document.getElementById('title');
    if (titleEl && !titleEl.classList.contains('out')) {
      return 'on_title';
    }
    return 'in_game';
  }

  function openPanel(id) {
    if (window.__diagOpen && typeof window.__closeDiagnostics === 'function') {
      window.__closeDiagnostics();
    }
    if (window.__radioTunerOpen && typeof window.__closeRadioTuner === 'function') {
      window.__closeRadioTuner();
    }
    if (window.__garageActive && typeof window.__closeGarage === 'function') {
      window.__closeGarage();
    }
    var el = document.getElementById(id);
    if (el) {
      el.click();
      haptic('light');
      return true;
    }
    return false;
  }

  function openGarage(fastTravel) {
    if (window.__diagOpen && typeof window.__closeDiagnostics === 'function') {
      window.__closeDiagnostics();
    }
    if (window.__radioTunerOpen && typeof window.__closeRadioTuner === 'function') {
      window.__closeRadioTuner();
    }
    if (typeof window.__openGarage === 'function') {
      window.__openGarage(!!fastTravel);
      haptic('medium');
      return true;
    }
    return false;
  }

  function openRadio() {
    if (typeof window.__openRadioTuner === 'function') {
      window.__openRadioTuner();
      return true;
    }
    return false;
  }

  function stepRadio(delta) {
    if (typeof window.__radioStep === 'function') {
      window.__radioStep(delta);
    }
  }

  function playRadioClip() {
    if (typeof window.__radioPlayClip === 'function') {
      window.__radioPlayClip();
    }
  }

  function toggleRadio() {
    if (typeof window.__radioToggle === 'function') {
      window.__radioToggle();
    }
  }

  function summonHitchhiker() {
    if (typeof window.__summonHitchhiker === 'function') {
      return !!window.__summonHitchhiker();
    }
    return false;
  }

  function openDiagnostics() {
    if (typeof window.__openDiagnostics === 'function') {
      window.__openDiagnostics();
      return true;
    }
    return false;
  }

  function toggleHighBeams() {
    if (typeof window.__toggleHighBeams === 'function') {
      return !!window.__toggleHighBeams();
    }
    return false;
  }

  function triggerBackseatEvent() {
    if (typeof window.__triggerBackseatEvent === 'function') {
      return !!window.__triggerBackseatEvent();
    }
    return false;
  }

  function getSummary() {
    var summary = {
      level: 1,
      xp: 0,
      cash: 0,
      solvedCount: 0,
      totalCases: 4,
      cluesFound: 0,
      onTitle: true,
      modalOpen: false,
      carPaint: 'Midnight Cobalt',
      carDecal: 'No Decal',
      garageOpen: false,
      radioFreq: '66.6 FM',
      radioStation: 'KRVN Dead Air',
      radioOn: true,
      activePassenger: '',
      passengerDest: '',
      passengerHostile: false,
      hitchCount: 0,
      hitchBanish: 0,
      engineHealth: 100,
      faultCount: 0,
      primaryFault: 'All Systems Nominal',
      highBeamsOn: false,
      markersFound: 0,
      markersTotal: 8
    };
    try {
      var raw = localStorage.getItem('blacktop3d_2');
      if (raw) {
        var data = JSON.parse(raw);
        if (data) {
          var xp = Number(data.xp || 0);
          summary.xp = xp;
          summary.level = 1 + Math.floor(xp / 100);
          summary.cash = Number(data.cash || 0);
          summary.solvedCount = Array.isArray(data.clear) ? data.clear.length : 0;
          summary.cluesFound = Array.isArray(data.clues) ? data.clues.length : 0;
          if (Array.isArray(data.files) && data.files.length > 0) {
            summary.totalCases = data.files.length;
          }
        }
      }
    } catch (_) {}
    try {
      if (typeof window.__getCarCustomSummary === 'function') {
        var cs = window.__getCarCustomSummary();
        summary.carPaint = cs.paintName || summary.carPaint;
        summary.carDecal = cs.decalName || summary.carDecal;
        summary.garageOpen = !!cs.garageOpen;
      }
    } catch (_) {}
    try {
      if (typeof window.__getRadioSummary === 'function') {
        var rs = window.__getRadioSummary();
        summary.radioFreq = rs.stationFreq || summary.radioFreq;
        summary.radioStation = rs.stationName || summary.radioStation;
        summary.radioOn = !!rs.radioOn;
      }
    } catch (_) {}
    try {
      if (typeof window.__getHitchSummary === 'function') {
        var hs = window.__getHitchSummary();
        summary.activePassenger = hs.activePassenger || '';
        summary.passengerDest = hs.passengerDest || '';
        summary.passengerHostile = !!hs.passengerHostile;
        summary.hitchCount = Number(hs.hitchCount || 0);
        summary.hitchBanish = Number(hs.hitchBanish || 0);
      }
    } catch (_) {}
    try {
      if (typeof window.__getDiagSummary === 'function') {
        var ds = window.__getDiagSummary();
        summary.engineHealth = Number(ds.engineHealth || 100);
        summary.faultCount = Number(ds.faultCount || 0);
        summary.primaryFault = ds.primaryFault || 'All Systems Nominal';
      }
    } catch (_) {}
    try {
      if (typeof window.__getHighBeamSummary === 'function') {
        var bs = window.__getHighBeamSummary();
        summary.highBeamsOn = !!bs.highBeamsOn;
        summary.markersFound = Number(bs.markersFound || 0);
        summary.markersTotal = Number(bs.markersTotal || 8);
      }
    } catch (_) {}
    var titleEl = document.getElementById('title');
    summary.onTitle = !!(titleEl && !titleEl.classList.contains('out'));
    var modal = document.getElementById('modal');
    summary.modalOpen = !!(modal && getComputedStyle(modal).display !== 'none');
    return JSON.stringify(summary);
  }

  function resetProgress() {
    try {
      localStorage.removeItem('blacktop3d_2');
    } catch (_) {}
    location.reload();
  }

  window.__blacktop = {
    _muted: false,
    setMuted: function (muted) {
      isMuted = !!muted;
      window.__blacktop._muted = isMuted;
      syncAudioState();
    },
    setAppPaused: function (paused) {
      isAppPaused = !!paused;
      syncAudioState();
    },
    setSafeInsets: setSafeInsets,
    handleBack: handleBack,
    openPanel: openPanel,
    openGarage: openGarage,
    openRadio: openRadio,
    stepRadio: stepRadio,
    playRadioClip: playRadioClip,
    toggleRadio: toggleRadio,
    summonHitchhiker: summonHitchhiker,
    openDiagnostics: openDiagnostics,
    toggleHighBeams: toggleHighBeams,
    triggerBackseatEvent: triggerBackseatEvent,
    getSummary: getSummary,
    resetProgress: resetProgress
  };

  window.addEventListener('error', function (evt) {
    var msg = (evt && evt.message) ? String(evt.message) : '';
    if (msg.indexOf('WebGL') !== -1) {
      try {
        if (window.BlacktopAndroid && typeof window.BlacktopAndroid.onWebGlError === 'function') {
          window.BlacktopAndroid.onWebGlError(msg);
        }
      } catch (_) {}
    }
  });

  window.addEventListener('DOMContentLoaded', function () {
    // Bind crisp native haptics to touch controls and interactive actions
    var hapticMap = {
      start: 'heavy',
      hit: 'heavy',
      ward: 'heavy',
      dodge: 'medium',
      scan: 'medium',
      act: 'medium',
      cases: 'light',
      map: 'light',
      log: 'light',
      cam: 'light'
    };

    Object.keys(hapticMap).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('pointerdown', function () {
          haptic(hapticMap[id]);
        }, { passive: true });
      }
    });

    // Trigger strong impact haptic when the damage flash fires
    var flashEl = document.getElementById('flash');
    if (flashEl && typeof MutationObserver !== 'undefined') {
      var lastImpact = 0;
      new MutationObserver(function () {
        var shadow = flashEl.style.boxShadow || '';
        var now = Date.now();
        if (shadow && shadow !== 'none' && now - lastImpact > 280) {
          lastImpact = now;
          haptic('impact');
        }
      }).observe(flashEl, { attributes: true, attributeFilter: ['style'] });
    }

    // Notify Android host once the WebGL canvas is ready
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        try {
          if (window.BlacktopAndroid && typeof window.BlacktopAndroid.onGameReady === 'function') {
            window.BlacktopAndroid.onGameReady();
          }
        } catch (_) {}
      });
    });
  });
})();
