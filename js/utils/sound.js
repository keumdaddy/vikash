/**
 * Web Audio API sound effects synthesizer — zero external audio files required
 */
window.ChoreSound = (function () {
  'use strict';

  let audioCtx = null;

  function getContext() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function getPrefs() {
    if (!window.ChoreStore) return { enabled: true, volume: 0.6 };
    const s = window.ChoreStore.getState().settings;
    return { enabled: s.soundEnabled !== false, volume: Number(s.soundVolume ?? 0.6) };
  }

  function playTone(freq, duration, type, volumeScale, startDelay) {
    const prefs = getPrefs();
    if (!prefs.enabled || prefs.volume <= 0) return;
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime + (startDelay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const peak = Math.max(0.001, prefs.volume * (volumeScale || 0.18));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function tick(pitchFactor = 1) {
    const freq = 520 + Math.min(260, Math.max(0, pitchFactor * 160));
    playTone(freq, 0.045, 'triangle', 0.14, 0);
  }

  function spinStart() {
    playTone(330, 0.1, 'sine', 0.14, 0);
    playTone(440, 0.12, 'sine', 0.16, 0.06);
    playTone(554.37, 0.16, 'sine', 0.18, 0.12);
  }

  function win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.34, 'triangle', 0.18, idx * 0.09);
    });
  }

  function complete() {
    playTone(587.33, 0.18, 'sine', 0.18, 0);
    playTone(880, 0.32, 'sine', 0.2, 0.11);
  }

  function click() {
    playTone(420, 0.05, 'sine', 0.08, 0);
  }

  function undo() {
    playTone(440, 0.1, 'sine', 0.12, 0);
    playTone(320, 0.14, 'sine', 0.12, 0.08);
  }

  return {
    tick,
    spinStart,
    win,
    complete,
    click,
    undo
  };
})();
