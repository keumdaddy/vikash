/**
 * Lightweight Canvas Confetti Celebration
 */
window.ChoreConfetti = (function () {
  'use strict';

  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;

  const COLORS = ['#FF6B4A', '#14B8A6', '#F59E0B', '#8B5CF6', '#EC4899', '#3B82F6', '#10B981', '#FDE047'];

  function ensureCanvas() {
    if (canvas && document.body.contains(canvas)) return;
    canvas = document.createElement('canvas');
    canvas.id = 'confetti-canvas';
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function launch(options) {
    if (window.ChoreStore && !window.ChoreStore.getState().settings.confettiEnabled) {
      return;
    }
    ensureCanvas();
    const opts = options || {};
    const count = opts.count || 110;
    const originX = opts.x ?? window.innerWidth / 2;
    const originY = opts.y ?? window.innerHeight * 0.35;

    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * 2);
      const speed = 4 + Math.random() * 10;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (3 + Math.random() * 4),
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.28,
        gravity: 0.24 + Math.random() * 0.1,
        drag: 0.985,
        life: 1,
        decay: 0.008 + Math.random() * 0.008,
        shape: Math.random() > 0.35 ? 'rect' : 'circle'
      });
    }

    if (!rafId) {
      rafId = requestAnimationFrame(step);
    }
  }

  function step() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    particles = particles.filter(p => p.life > 0.02 && p.y < window.innerHeight + 40);

    for (const p of particles) {
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.life -= p.decay;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      rafId = null;
    }
  }

  return { launch };
})();
