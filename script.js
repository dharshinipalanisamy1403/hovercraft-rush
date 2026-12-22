(() => {
  'use strict';

  const GAME_W = 480;
  const GAME_H = 740;
  const TRACK_LEFT = 44;
  const TRACK_RIGHT = GAME_W - 44;
  const TRACK_W = TRACK_RIGHT - TRACK_LEFT;

  const LEVELS = {
    1: {
      id: 1,
      badge: 'LVL 1 · TRAINING',
      name: 'Training Sector',
      modeHint: 'NO TIME LIMIT',
      hasTimerLimit: false,
      timeLimit: 0,
      totalDistance: 9200,
      baseSpeed: 305,
      boostSpeed: 435,
      brakeSpeed: 200,
      gapMin: 102,
      gapMax: 122,
      waveSpacing: 340,
      allowMovers: false,
      accent: '#38e8ff',
      trackTint: '#0b1830'
    },
    2: {
      id: 2,
      badge: 'LVL 2 · GAUNTLET',
      name: 'Velocity Gauntlet',
      modeHint: 'BEAT THE CLOCK',
      hasTimerLimit: true,
      timeLimit: 55.0,
      totalDistance: 14600,
      baseSpeed: 385,
      boostSpeed: 535,
      brakeSpeed: 245,
      gapMin: 82,
      gapMax: 98,
      waveSpacing: 295,
      allowMovers: true,
      accent: '#ff476f',
      trackTint: '#16112a'
    }
  };

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const canvasStage = document.getElementById('canvasStage');

  let selectedLevel = 1;
  let lastFrameTime = 0;

  const viewTransform = { width: GAME_W, height: GAME_H, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

  const stars = Array.from({ length: 58 }, () => ({
    x: Math.random() * GAME_W,
    y: Math.random() * GAME_H,
    size: 0.8 + Math.random() * 1.8,
    speed: 25 + Math.random() * 85,
    alpha: 0.2 + Math.random() * 0.6
  }));

  function resizeCanvas() {
    const rect = canvasStage.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const scale = Math.min(w / GAME_W, h / GAME_H);
    viewTransform.width = w;
    viewTransform.height = h;
    viewTransform.scale = scale;
    viewTransform.offsetX = (w - GAME_W * scale) * 0.5;
    viewTransform.offsetY = (h - GAME_H * scale) * 0.5;
    viewTransform.dpr = dpr;
  }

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