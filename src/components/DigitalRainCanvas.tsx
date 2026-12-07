import { useEffect, useRef } from 'react';

interface RainDrop {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
  width: number;
  isCyan: boolean;
}

interface FloatingParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
}

export function DigitalRainCanvas({ intensity = 'hero' }: { intensity?: 'hero' | 'subtle' }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let drops: RainDrop[] = [];
    let particles: FloatingParticle[] = [];

    const initEntities = () => {
      const isMobile = window.innerWidth < 768;
      const dropCount =
        intensity === 'hero' ? (isMobile ? 22 : 52) : isMobile ? 10 : 22;
      const particleCount =
        intensity === 'hero' ? (isMobile ? 16 : 36) : isMobile ? 12 : 24;

      drops = Array.from({ length: dropCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        length: 45 + Math.random() * 110,
        speed: intensity === 'hero' ? 45 + Math.random() * 85 : 22 + Math.random() * 40,
        opacity: intensity === 'hero' ? 0.14 + Math.random() * 0.34 : 0.06 + Math.random() * 0.14,
        width: Math.random() > 0.75 ? 1.5 : 1,
        isCyan: Math.random() > 0.7,
      }));

      particles = Array.from({ length: particleCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1 + Math.random() * 1.8,
        speedY: 14 + Math.random() * 24,
        speedX: (Math.random() - 0.5) * 6,
        opacity: intensity === 'hero' ? 0.25 + Math.random() * 0.45 : 0.12 + Math.random() * 0.22,
      }));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, rect.width);
      height = Math.max(300, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initEntities();
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (dt: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const drop of drops) {
        if (!prefersReducedMotion) {
          drop.y += drop.speed * dt;
          if (drop.y - drop.length > height) {
            drop.y = -drop.length - Math.random() * 60;
            drop.x = Math.random() * width;
          }
        }

        const grad = ctx.createLinearGradient(drop.x, drop.y - drop.length, drop.x, drop.y);
        const rgb = drop.isCyan ? '56, 189, 248' : '59, 130, 246';
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.7, `rgba(${rgb}, ${drop.opacity * 0.65})`);
        grad.addColorStop(1, `rgba(${rgb}, ${drop.opacity})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = drop.width;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y - drop.length);
        ctx.lineTo(drop.x, drop.y);
        ctx.stroke();

        // Glowing tip dot
        ctx.fillStyle = `rgba(147, 197, 253, ${Math.min(0.8, drop.opacity * 1.4)})`;
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, drop.width * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.y += p.speedY * dt;
          p.x += p.speedX * dt;
          if (p.y > height + 8) {
            p.y = -8;
            p.x = Math.random() * width;
          }
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
        }
        ctx.fillStyle = `rgba(96, 165, 250, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      let lastTime = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        drawFrame(dt);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={`digital-rain-${intensity}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

export function SubtleParticlesLayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dots: FloatingParticle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, rect.width);
      height = Math.max(200, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = window.innerWidth < 768 ? 14 : 28;
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1.5 + Math.random() * 2,
        speedY: 8 + Math.random() * 14,
        speedX: (Math.random() - 0.5) * 8,
        opacity: 0.12 + Math.random() * 0.2,
      }));
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const dot of dots) {
        if (!prefersReducedMotion) {
          dot.y += dot.speedY * dt;
          dot.x += dot.speedX * dt;
          if (dot.y > height + 8) {
            dot.y = -8;
            dot.x = Math.random() * width;
          }
        }
        ctx.fillStyle = `rgba(37, 99, 235, ${dot.opacity})`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (prefersReducedMotion) {
      draw(0);
    } else {
      let last = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        draw(dt);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
