// Gentle synthesized Web Audio API sound effects for KidPaint
(function () {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', volume = 0.08, slideTo = null, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.KidSound = {
    setEnabled(flag) {
      enabled = Boolean(flag);
    },
    isEnabled() {
      return enabled;
    },
    click() {
      tone(520, 0.055, 'triangle', 0.045, 620);
    },
    pop() {
      tone(340, 0.09, 'sine', 0.09, 680);
    },
    stamp() {
      tone(290, 0.075, 'triangle', 0.09, 480);
      tone(580, 0.09, 'sine', 0.055, 760, 0.045);
    },
    fill() {
      tone(260, 0.14, 'sine', 0.07, 520);
      tone(440, 0.16, 'triangle', 0.05, 660, 0.06);
    },
    sparkle() {
      tone(784, 0.11, 'sine', 0.05, 1046, 0);
      tone(1046, 0.12, 'sine', 0.045, 1318, 0.05);
      tone(1318, 0.14, 'sine', 0.035, 1568, 0.1);
    },
    newPage() {
      tone(523.25, 0.1, 'triangle', 0.07, null, 0);
      tone(659.25, 0.1, 'triangle', 0.07, null, 0.07);
      tone(783.99, 0.16, 'triangle', 0.075, null, 0.14);
    },
    undo() {
      tone(440, 0.1, 'sine', 0.065, 290);
    },
    clear() {
      tone(480, 0.12, 'triangle', 0.07, 220);
      tone(300, 0.14, 'sine', 0.055, 150, 0.06);
    },
  };
})();
