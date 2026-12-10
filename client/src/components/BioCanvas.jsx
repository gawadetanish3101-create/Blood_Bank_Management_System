import { useEffect, useRef } from 'react';

export default function BioCanvas({ active = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animId = 0;
    let width = 0;
    let height = 0;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = Math.min(54, Math.max(24, Math.floor((width * height) / 28000)));
    const cells = Array.from({ length: count }, (_, idx) => {
      const isCyan = idx % 5 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.55,
        vy: (Math.random() - 0.5) * 0.55 - 0.12,
        r: isCyan ? 2.2 + Math.random() * 2 : 3.2 + Math.random() * 4.8,
        phase: Math.random() * Math.PI * 2,
        isCyan,
      };
    });

    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const drawFrame = (time) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < cells.length; i += 1) {
        const c = cells[i];
        if (active && !prefersReduced) {
          c.x += c.vx;
          c.y += c.vy;
          c.phase += 0.025;

          const dxm = mouse.x - c.x;
          const dym = mouse.y - c.y;
          const distM = Math.hypot(dxm, dym);
          if (distM < 160 && distM > 1) {
            c.x -= (dxm / distM) * 0.35;
            c.y -= (dym / distM) * 0.35;
          }

          if (c.x < -20) c.x = width + 20;
          if (c.x > width + 20) c.x = -20;
          if (c.y < -20) c.y = height + 20;
          if (c.y > height + 20) c.y = -20;
        }

        // Draw connecting bio-telemetry filaments
        for (let j = i + 1; j < cells.length; j += 1) {
          const o = cells[j];
          const dx = c.x - o.x;
          const dy = c.y - o.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 135) {
            const alpha = (1 - dist / 135) * 0.14;
            ctx.strokeStyle = c.isCyan || o.isCyan
              ? `rgba(56, 189, 248, ${alpha})`
              : `rgba(148, 163, 184, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(o.x, o.y);
            ctx.stroke();
          }
        }

        // Draw subtle ambient telemetry node
        const pulse = 1 + Math.sin(c.phase + time * 0.001) * 0.14;
        const radius = c.r * pulse;
        const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, radius * 2.1);
        if (c.isCyan) {
          grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
          grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.14)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else {
          grad.addColorStop(0, 'rgba(225, 29, 72, 0.48)');
          grad.addColorStop(0.45, 'rgba(225, 29, 72, 0.12)');
          grad.addColorStop(1, 'rgba(225, 29, 72, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, radius * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = c.isCyan ? 'rgba(186, 230, 253, 0.65)' : 'rgba(248, 180, 196, 0.55)';
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.max(1.2, radius * 0.36), 0, Math.PI * 2);
        ctx.fill();
      }

      if (active && !prefersReduced) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(0);
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, [active]);

  return <canvas ref={canvasRef} className="bio-canvas" aria-hidden="true" />;
}
