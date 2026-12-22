(() => {
  'use strict';

  const GAME_W = 480;
  const GAME_H = 740;
  const TRACK_LEFT = 44;
  const TRACK_RIGHT = GAME_W - 44;
  const TRACK_W = TRACK_RIGHT - TRACK_LEFT;

  const LEVELS = {
    1: { id: 1, badge: 'LVL 1 · TRAINING', name: 'Training Sector', modeHint: 'NO TIME LIMIT', hasTimerLimit: false, timeLimit: 0, totalDistance: 9200, baseSpeed: 305, boostSpeed: 435, brakeSpeed: 200, gapMin: 102, gapMax: 122, waveSpacing: 340, allowMovers: false, accent: '#38e8ff', trackTint: '#0b1830' },
    2: { id: 2, badge: 'LVL 2 · GAUNTLET', name: 'Velocity Gauntlet', modeHint: 'BEAT THE CLOCK', hasTimerLimit: true, timeLimit: 55.0, totalDistance: 14600, baseSpeed: 385, boostSpeed: 535, brakeSpeed: 245, gapMin: 82, gapMax: 98, waveSpacing: 295, allowMovers: true, accent: '#ff476f', trackTint: '#16112a' }
  };

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const canvasStage = document.getElementById('canvasStage');
  const btnMute = document.getElementById('btnMute');
  const muteIcon = document.getElementById('muteIcon');

  const SoundFX = (() => {
    let audioCtx = null;
    let muted = false;

    function ensureCtx() {
      if (muted) return null;
      if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) audioCtx = new AudioCtor();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isMuted: () => muted,
      toggleMute() { muted = !muted; muteIcon.textContent = muted ? '🔇' : '🔊'; return muted; },
      unlock: ensureCtx,
      start() { playTone(420, 640, 0.12, 'triangle', 0.09, 0); playTone(640, 880, 0.16, 'triangle', 0.09, 0.08); },
      pickup() { playTone(660, 990, 0.09, 'sine', 0.08, 0); playTone(990, 1320, 0.12, 'sine', 0.07, 0.06); },
      boost() { playTone(220, 620, 0.22, 'sawtooth', 0.05, 0); },
      wall() { playTone(180, 95, 0.08, 'square', 0.04, 0); },
      hit() { playTone(170, 48, 0.28, 'sawtooth', 0.12, 0); playTone(110, 40, 0.24, 'square', 0.09, 0.02); },
      win() { playTone(523.25, 523.25, 0.12, 'triangle', 0.09, 0); playTone(659.25, 659.25, 0.12, 'triangle', 0.09, 0.1); playTone(783.99, 783.99, 0.14, 'triangle', 0.09, 0.2); playTone(1046.5, 1046.5, 0.3, 'triangle', 0.11, 0.31); },
      lose() { playTone(340, 240, 0.18, 'sawtooth', 0.08, 0); playTone(230, 120, 0.32, 'sawtooth', 0.09, 0.16); }
    };
  })();

  let selectedLevel = 1;
  let lastFrameTime = 0;
  const viewTransform = { width: GAME_W, height: GAME_H, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  const stars = Array.from({ length: 58 }, () => ({ x: Math.random() * GAME_W, y: Math.random() * GAME_H, size: 0.8 + Math.random() * 1.8, speed: 25 + Math.random() * 85, alpha: 0.2 + Math.random() * 0.6 }));

  function resizeCanvas() {
    const rect = canvasStage.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const scale = Math.min(w / GAME_W, h / GAME_H);
    viewTransform.width = w; viewTransform.height = h; viewTransform.scale = scale;
    viewTransform.offsetX = (w - GAME_W * scale) * 0.5;
    viewTransform.offsetY = (h - GAME_H * scale) * 0.5;
    viewTransform.dpr = dpr;
  }

  btnMute.addEventListener('click', () => SoundFX.toggleMute());
  window.addEventListener('resize', resizeCanvas);

  function frame(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
    lastFrameTime = timestamp;
    for (const s of stars) {
      s.y += s.speed * 0.65 * dt;
      if (s.y > GAME_H + 4) { s.y = -4; s.x = Math.random() * GAME_W; }
    }
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, viewTransform.width, viewTransform.height);
    ctx.save();
    ctx.translate(viewTransform.offsetX, viewTransform.offsetY);
    ctx.scale(viewTransform.scale, viewTransform.scale);
    ctx.fillStyle = LEVELS[selectedLevel].trackTint;
    ctx.fillRect(TRACK_LEFT, 0, TRACK_W, GAME_H);
    ctx.restore();
    requestAnimationFrame(frame);
  }

  resizeCanvas();
  requestAnimationFrame(frame);
})();