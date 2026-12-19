/**
 * High-DPI Interactive Canvas Spinning Wheel
 * Supports smooth physics deceleration, exact target alignment, peg ticks, sound, and spin lock.
 */
window.ChoreWheel = (function () {
  'use strict';

  const H = window.ChoreHelpers;

  function create({ canvas, pointerEl, initialRotation, onTick, onFinish }) {
    const ctx = canvas.getContext('2d');
    let segments = [];
    let rotation = Number.isFinite(initialRotation) ? initialRotation : 0; // radians
    let isSpinning = false;
    let lastPointerIndex = -1;
    let rafId = null;

    function setupSize() {
      const rect = canvas.getBoundingClientRect();
      const size = Math.max(260, Math.round(rect.width || 420));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return size;
    }

    function setSegments(nextSegments) {
      segments = Array.isArray(nextSegments) ? nextSegments : [];
      draw();
    }

    function getPointerSegmentIndex(rot) {
      const n = segments.length;
      if (n === 0) return -1;
      const slice = (Math.PI * 2) / n;
      // Top pointer is at -PI/2
      let angle = (-Math.PI / 2 - rot) % (Math.PI * 2);
      if (angle < 0) angle += Math.PI * 2;
      return Math.floor(angle / slice) % n;
    }

    function draw() {
      const size = setupSize();
      const cx = size / 2;
      const cy = size / 2;
      const outerR = size * 0.475;
      const wheelR = size * 0.43;

      ctx.clearRect(0, 0, size, size);

      // Outer decorative bezel ring
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      const bezelGrad = ctx.createRadialGradient(cx, cy, wheelR, cx, cy, outerR);
      bezelGrad.addColorStop(0, isDark ? '#2B3348' : '#2E3444');
      bezelGrad.addColorStop(1, isDark ? '#141824' : '#1B202C');
      ctx.fillStyle = bezelGrad;
      ctx.fill();
      ctx.restore();

      const n = segments.length;
      if (n === 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, wheelR, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#23293A' : '#EFECE6';
        ctx.fill();
        ctx.fillStyle = isDark ? '#9AA4B8' : '#6B7280';
        ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Add items to spin', cx, cy);
        ctx.restore();
        return;
      }

      const slice = (Math.PI * 2) / n;

      // Draw segments
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      for (let i = 0; i < n; i++) {
        const seg = segments[i];
        const start = i * slice;
        const end = start + slice;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, wheelR, start, end);
        ctx.closePath();

        ctx.fillStyle = seg.color || '#FF6B4A';
        ctx.fill();

        // Subtle radial highlight overlay for depth
        const segGrad = ctx.createRadialGradient(0, 0, wheelR * 0.2, 0, 0, wheelR);
        segGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
        segGrad.addColorStop(0.75, 'rgba(255,255,255,0)');
        segGrad.addColorStop(1, 'rgba(0,0,0,0.12)');
        ctx.fillStyle = segGrad;
        ctx.fill();

        // Crisp segment divider
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = Math.max(1.5, size * 0.0045);
        ctx.stroke();

        // Label & optional icon/emoji
        const mid = start + slice / 2;
        ctx.save();
        ctx.rotate(mid);

        const textColor = H.getContrastColor(seg.color || '#FF6B4A');
        ctx.fillStyle = textColor;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'right';

        const outerPad = Math.max(14, size * 0.042);
        const textRadius = wheelR - outerPad;
        const hubRadius = size * 0.135; // keep clear of center SPIN button
        const badgeRadius = hubRadius + size * 0.055;
        const labelMinX = seg.badge ? badgeRadius + size * 0.045 : hubRadius + size * 0.025;
        const maxLabelWidth = Math.max(48, textRadius - labelMinX);

        let fontSize = Math.max(11, Math.min(17, Math.round(size * (n > 9 ? 0.029 : n > 6 ? 0.033 : 0.038))));
        ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;

        let label = String(seg.label || '');
        const maxChars = n > 10 ? 12 : n > 6 ? 15 : 18;
        if (label.length > maxChars) label = label.slice(0, maxChars - 1) + '…';

        // Shrink font slightly if still wider than safe band
        while (fontSize > 10 && ctx.measureText(label).width > maxLabelWidth) {
          fontSize -= 1;
          ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
        }

        ctx.shadowColor = 'rgba(0,0,0,0.18)';
        ctx.shadowBlur = 3;
        ctx.fillText(label, textRadius, 0, maxLabelWidth);

        if (seg.badge) {
          ctx.shadowBlur = 0;
          ctx.font = `${Math.max(12, Math.round(size * (n > 8 ? 0.032 : 0.04)))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(seg.badge, badgeRadius, 1);
        }

        ctx.restore();
      }

      // Inner white ring around center hub
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.115, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fill();

      ctx.restore();

      // Rim lights / pegs at segment boundaries
      const pegR = (outerR + wheelR) / 2;
      const pegCount = Math.max(n, 8);
      const pegStep = (Math.PI * 2) / pegCount;
      for (let i = 0; i < pegCount; i++) {
        const ang = rotation + i * pegStep;
        const px = cx + Math.cos(ang) * pegR;
        const py = cy + Math.sin(ang) * pegR;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(3, size * 0.011), 0, Math.PI * 2);
        const lit = isSpinning ? (i % 2 === Math.floor(performance.now() / 120) % 2) : true;
        ctx.fillStyle = lit ? '#FDE68A' : 'rgba(255,255,255,0.45)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function animatePointerBounce() {
      if (!pointerEl) return;
      pointerEl.classList.remove('ticking');
      // Force reflow to restart animation
      void pointerEl.offsetWidth;
      pointerEl.classList.add('ticking');
    }

    function easeOutQuint(t) {
      return 1 - Math.pow(1 - t, 4.2);
    }

    function spinToIndex(targetIndex) {
      if (isSpinning || segments.length === 0) return false;
      const n = segments.length;
      const safeIdx = Math.max(0, Math.min(n - 1, targetIndex));
      const slice = (Math.PI * 2) / n;

      // Exact landing angle under top pointer (-PI/2) with small organic jitter inside the segment
      const jitter = (H.cryptoRandomFloat() - 0.5) * slice * 0.58;
      const targetMod = (-Math.PI / 2 - (safeIdx + 0.5) * slice + jitter) % (Math.PI * 2);

      const startRot = rotation;
      const currentMod = startRot % (Math.PI * 2);
      let deltaMod = targetMod - currentMod;
      if (deltaMod <= 0) deltaMod += Math.PI * 2;

      const fullTurns = H.cryptoRandomInt(6, 9) * Math.PI * 2;
      const totalDelta = fullTurns + deltaMod;
      const duration = 4200 + H.cryptoRandomInt(0, 800);

      isSpinning = true;
      lastPointerIndex = getPointerSegmentIndex(startRot);
      const startTime = performance.now();

      function frame(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        const eased = easeOutQuint(t);
        rotation = startRot + totalDelta * eased;

        const currentIdx = getPointerSegmentIndex(rotation);
        if (currentIdx !== lastPointerIndex) {
          lastPointerIndex = currentIdx;
          animatePointerBounce();
          if (typeof onTick === 'function') {
            onTick(1 - t);
          }
        }

        draw();

        if (t < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          isSpinning = false;
          rafId = null;
          draw();
          if (typeof onFinish === 'function') {
            onFinish(segments[safeIdx], safeIdx, rotation);
          }
        }
      }

      rafId = requestAnimationFrame(frame);
      return true;
    }

    function destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      isSpinning = false;
    }

    window.addEventListener('resize', draw);

    return {
      setSegments,
      draw,
      spinToIndex,
      getRotation: () => rotation,
      getIsSpinning: () => isSpinning,
      destroy: () => {
        destroy();
        window.removeEventListener('resize', draw);
      }
    };
  }

  return { create };
})();
