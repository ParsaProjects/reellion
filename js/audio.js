(function () {
  "use strict";

  window.Krillion = window.Krillion || {};

  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, delay) {
    const c = ensureContext();
    if (!c) return;
    const start = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume || 0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  window.Krillion.Audio = {
    setEnabled: function (val) {
      enabled = Boolean(val);
    },
    isEnabled: function () {
      return enabled;
    },
    playClick: function () {
      tone(520, 0.06, "square", 0.04, 0);
    },
    playDescend: function () {
      // Classic 35mm cinema film-leader countdown beep
      tone(1000, 0.09, "sine", 0.06, 0);
      tone(440, 0.14, "triangle", 0.04, 0.12);
    },
    playTick: function (urgent) {
      if (urgent) {
        tone(880, 0.05, "square", 0.04, 0);
      } else {
        tone(420, 0.03, "sine", 0.02, 0);
      }
    },
    playInvalid: function () {
      tone(190, 0.11, "sawtooth", 0.05, 0);
      tone(150, 0.14, "sawtooth", 0.05, 0.09);
    },
    playTimeout: function () {
      tone(260, 0.18, "triangle", 0.07, 0);
      tone(180, 0.28, "triangle", 0.07, 0.15);
    },
    playTierReveal: function (points) {
      if (points >= 100) {
        tone(523.25, 0.14, "triangle", 0.09, 0);
        tone(659.25, 0.14, "triangle", 0.09, 0.08);
        tone(783.99, 0.16, "triangle", 0.09, 0.16);
        tone(1046.5, 0.35, "sine", 0.1, 0.24);
      } else if (points >= 85) {
        tone(440, 0.14, "triangle", 0.08, 0);
        tone(554.37, 0.14, "triangle", 0.08, 0.09);
        tone(659.25, 0.26, "sine", 0.09, 0.18);
      } else if (points >= 60) {
        tone(392, 0.14, "triangle", 0.08, 0);
        tone(523.25, 0.22, "sine", 0.08, 0.1);
      } else if (points >= 30) {
        tone(349.23, 0.12, "sine", 0.07, 0);
        tone(440, 0.18, "sine", 0.07, 0.09);
      } else {
        tone(293.66, 0.18, "sine", 0.06, 0);
      }
    },
    playSurface: function () {
      // Warm end-credits theater chord
      tone(261.63, 0.16, "triangle", 0.06, 0);
      tone(329.63, 0.16, "triangle", 0.06, 0.08);
      tone(392.0, 0.18, "triangle", 0.06, 0.16);
      tone(523.25, 0.34, "sine", 0.07, 0.25);
    }
  };
})();
