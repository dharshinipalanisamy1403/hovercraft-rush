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
      wall() { playTone(180, 95, 0.08, 'square', 0.04, 0); }
    };
  })();

  let gameState = 'playing';
  let selectedLevel = 1;
  let lastFrameTime = 0;
  const keys = { left: false, right: false, up: false, down: false };
  const viewTransform = { width: GAME_W, height: GAME_H, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  const stars = Array.from({ length: 58 }, () => ({ x: Math.random() * GAME_W, y: Math.random() * GAME_H, size: 0.8 + Math.random() * 1.8, speed: 25 + Math.random() * 85, alpha: 0.2 + Math.random() * 0.6 }));

  function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

  function createRunState(levelNum) {
    const cfg = LEVELS[levelNum];
    return {
      level: levelNum,
      cfg,
      elapsed: 0,
      distance: 0,
      speed: cfg.baseSpeed,
      wallCooldown: 0,
      craft: { x: GAME_W / 2, y: GAME_H - 126, vx: 0, tilt: 0, hoverPhase: 0 },
      particles: []
    };
  }

  let run = createRunState(1);

  function updatePhysics(dt) {
    const cfg = run.cfg;
    const craft = run.craft;
    run.elapsed += dt;
    if (run.wallCooldown > 0) run.wallCooldown = Math.max(0, run.wallCooldown - dt);

    let steerDir = 0;
    if (keys.left && !keys.right) steerDir = -1;
    else if (keys.right && !keys.left) steerDir = 1;

    const maxLatSpeed = run.level === 2 ? 395 : 355;
    const steerAccel = run.level === 2 ? 2350 : 2100;

    if (steerDir !== 0) {
      const reversing = (steerDir < 0 && craft.vx > 0) || (steerDir > 0 && craft.vx < 0);
      craft.vx = clamp(craft.vx + steerDir * (reversing ? steerAccel * 1.65 : steerAccel) * dt, -maxLatSpeed, maxLatSpeed);
    } else {
      craft.vx *= Math.exp(-9.5 * dt);
      if (Math.abs(craft.vx) < 4) craft.vx = 0;
    }

    craft.x += craft.vx * dt;
    craft.hoverPhase += dt * 7.5;

    let targetSpeed = cfg.baseSpeed;
    if (keys.up) targetSpeed = cfg.boostSpeed;
    else if (keys.down) targetSpeed = cfg.brakeSpeed;
    run.speed += (targetSpeed - run.speed) * Math.min(1, dt * 6.5);

    const targetCraftY = GAME_H - 126 + (keys.up ? -14 : keys.down ? 12 : 0);
    craft.y += (targetCraftY - craft.y) * Math.min(1, dt * 8);
    craft.tilt += ((craft.vx / maxLatSpeed) * 0.27 - craft.tilt) * Math.min(1, dt * 14);

    const halfVisualW = 18;
    if (craft.x - halfVisualW < TRACK_LEFT) {
      craft.x = TRACK_LEFT + halfVisualW;
      craft.vx = Math.abs(craft.vx) * 0.45 + 75;
      if (run.wallCooldown <= 0) { run.wallCooldown = 0.22; SoundFX.wall(); }
    } else if (craft.x + halfVisualW > TRACK_RIGHT) {
      craft.x = TRACK_RIGHT - halfVisualW;
      craft.vx = -Math.abs(craft.vx) * 0.45 - 75;
      if (run.wallCooldown <= 0) { run.wallCooldown = 0.22; SoundFX.wall(); }
    }

    run.distance += run.speed * dt;
  }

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
    if (gameState === 'playing') updatePhysics(dt);

    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, viewTransform.width, viewTransform.height);
    ctx.save();
    ctx.translate(viewTransform.offsetX, viewTransform.offsetY);
    ctx.scale(viewTransform.scale, viewTransform.scale);
    ctx.fillStyle = run.cfg.trackTint;
    ctx.fillRect(TRACK_LEFT, 0, TRACK_W, GAME_H);
    // Track grid & glowing guardrails
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.09)';
    ctx.lineWidth = 1;
    const gridOffset = run.distance % 74;
    ctx.beginPath();
    for (let y = gridOffset; y < GAME_H; y += 74) { ctx.moveTo(TRACK_LEFT, y); ctx.lineTo(TRACK_RIGHT, y); }
    ctx.stroke();

    ctx.fillStyle = run.cfg.accent;
    ctx.fillRect(TRACK_LEFT - 4, 0, 4, GAME_H);
    ctx.fillRect(TRACK_RIGHT, 0, 4, GAME_H);

    // Detailed delta hovercraft hull
    const craft = run.craft;
    ctx.save();
    ctx.translate(craft.x, craft.y + Math.sin(craft.hoverPhase) * 2.2);
    ctx.rotate(craft.tilt);
    ctx.fillStyle = '#38e8ff';
    for (const ex of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(ex - 3.5, 19);
      ctx.lineTo(ex, 31 + Math.random() * 5);
      ctx.lineTo(ex + 3.5, 19);
      ctx.closePath();
      ctx.fill();
    }
    const hullGrad = ctx.createLinearGradient(0, -25, 0, 22);
    hullGrad.addColorStop(0, '#eefaff');
    hullGrad.addColorStop(0.5, '#63d8ff');
    hullGrad.addColorStop(1, '#125488');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(0, -26); ctx.lineTo(17, 10); ctx.lineTo(13, 21);
    ctx.lineTo(6, 17); ctx.lineTo(-6, 17); ctx.lineTo(-13, 21); ctx.lineTo(-17, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
    requestAnimationFrame(frame);
  }

  resizeCanvas();
  requestAnimationFrame(frame);
})();