import { useEffect, useRef } from 'react';

type Star = { x: number; y: number; r: number; base: number; speed: number; phase: number; tint: string };
type Meteor = { x: number; y: number; vx: number; vy: number; life: number; max: number; tail: number; width: number };
type Glint = { x: number; y: number; size: number; phase: number; speed: number };

const TINTS = ['255,255,255', '200,220,255', '170,190,255', '220,200,255'];

/** Độ cuộn → mức "trời sáng" (0 = đêm, 1 = ngày). */
function skyProgress() {
  const vh = window.innerHeight || 1;
  const start = vh * 0.35;
  const span = vh * 0.9;
  return Math.min(1, Math.max(0, (window.scrollY - start) / span));
}

/**
 * Nền bầu trời: đêm đầy sao + sao băng, cuộn xuống thì sáng dần thành trời ban ngày
 * với những ngôi sao 4 cánh lấp lánh. Cập nhật biến CSS --day (mượt) và
 * data-sky="day" (để card/chữ đổi màu) trên thẻ <html>.
 * Tự dừng khi tab bị ẩn; chỉ vẽ tĩnh nếu người dùng bật "giảm chuyển động".
 */
export default function Starfield({ forceDay = false }: { forceDay?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dayRef = useRef(0);

  // Theo dõi độ cuộn → cập nhật bầu trời
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let isDay = root.dataset.sky === 'day';

    function apply() {
      frame = 0;
      const day = forceDay ? 1 : skyProgress();
      if (Math.abs(day - dayRef.current) > 0.004 || day === 0 || day === 1) {
        dayRef.current = day;
        root.style.setProperty('--day', day.toFixed(3));
        // Lớp "bình minh" mạnh nhất ở giữa, để trời đi qua màu xanh thay vì xám
        root.style.setProperty('--dawn', (1 - Math.abs(day * 2 - 1)).toFixed(3));
      }
      // Ngưỡng có độ trễ để không nhấp nháy quanh điểm giữa
      if (!isDay && day > 0.55) {
        isDay = true;
        root.dataset.sky = 'day';
      } else if (isDay && day < 0.45) {
        isDay = false;
        delete root.dataset.sky;
      }
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(apply);
    }

    // Lần đầu tải trang: đặt màu ngay, không chạy hiệu ứng chuyển (tránh nháy tối → sáng)
    const firstLoad = !root.dataset.skyReady;
    if (firstLoad) root.style.transition = 'none';
    apply();
    if (firstLoad) {
      void root.offsetHeight; // ép trình duyệt áp dụng màu trước khi bật lại hiệu ứng
      root.style.removeProperty('transition');
      root.dataset.skyReady = '1';
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      root.style.removeProperty('--day');
      root.style.removeProperty('--dawn');
      delete root.dataset.sky;
    };
  }, [forceDay]);

  // Vẽ sao, sao băng và sao lấp lánh ban ngày
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stars: Star[] = [];
    let glints: Glint[] = [];
    let meteors: Meteor[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = performance.now();
    let nextMeteor = last + 900;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(420, Math.round((width * height) / 4200));
      stars = Array.from({ length: count }, () => {
        const big = Math.random() < 0.06;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: big ? 1.1 + Math.random() * 0.9 : 0.3 + Math.random() * 0.8,
          base: 0.25 + Math.random() * 0.6,
          speed: 0.4 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          tint: TINTS[Math.floor(Math.random() * TINTS.length)],
        };
      });
      const glintCount = Math.max(8, Math.round((width * height) / 90000));
      glints = Array.from({ length: glintCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 5 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.2,
      }));
    }

    function spawnMeteor() {
      const speed = 0.9 + Math.random() * 0.8;
      const angle = (20 + Math.random() * 25) * (Math.PI / 180);
      meteors.push({
        x: width * (0.25 + Math.random() * 0.85),
        y: -20 + Math.random() * height * 0.45,
        vx: -Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        max: 700 + Math.random() * 700,
        tail: 90 + Math.random() * 110,
        width: 1 + Math.random() * 1.4,
      });
    }

    function drawGlint(g: Glint, alpha: number) {
      const s = g.size;
      ctx!.save();
      ctx!.translate(g.x, g.y);
      ctx!.shadowColor = `rgba(120,170,255,${alpha.toFixed(3)})`;
      ctx!.shadowBlur = s * 1.2;
      ctx!.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx!.beginPath();
      ctx!.moveTo(0, -s);
      ctx!.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0);
      ctx!.quadraticCurveTo(s * 0.12, s * 0.12, 0, s);
      ctx!.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0);
      ctx!.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s);
      ctx!.fill();
      ctx!.restore();
    }

    function draw(now: number, animate: boolean) {
      const dt = Math.min(now - last, 64);
      last = now;
      const day = dayRef.current;
      const night = 1 - day;
      ctx!.clearRect(0, 0, width, height);

      // Sao đêm (mờ dần khi trời sáng)
      if (night > 0.02) {
        for (const s of stars) {
          if (animate) {
            s.y -= dt * 0.0015 * s.r;
            if (s.y < -2) {
              s.y = height + 2;
              s.x = Math.random() * width;
            }
          }
          const twinkle = animate ? 0.55 + 0.45 * Math.sin(now * 0.001 * s.speed + s.phase) : 0.8;
          const alpha = s.base * twinkle * night;
          ctx!.beginPath();
          ctx!.fillStyle = `rgba(${s.tint},${alpha.toFixed(3)})`;
          ctx!.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx!.fill();
          if (s.r > 1.1) {
            ctx!.beginPath();
            ctx!.fillStyle = `rgba(143,184,255,${(alpha * 0.18).toFixed(3)})`;
            ctx!.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2);
            ctx!.fill();
          }
        }
      }

      // Sao 4 cánh lấp lánh trên trời sáng
      if (day > 0.02) {
        for (const g of glints) {
          const twinkle = animate ? 0.35 + 0.65 * Math.max(0, Math.sin(now * 0.001 * g.speed + g.phase)) : 0.7;
          drawGlint(g, twinkle * day * 0.9);
        }
      }

      if (!animate) return;

      // Sao băng: dày hơn, đôi khi rơi thành chùm 2–3 ngôi
      if (now > nextMeteor) {
        const burst = Math.random() < 0.25 ? 2 + Math.floor(Math.random() * 2) : 1;
        for (let i = 0; i < burst; i++) spawnMeteor();
        nextMeteor = now + 1200 + Math.random() * 2600;
      }
      meteors = meteors.filter((m) => m.life < m.max);
      const head = day > 0.5 ? '90,140,255' : '235,242,255';
      const trail = day > 0.5 ? '120,170,255' : '143,184,255';
      for (const m of meteors) {
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const fade = Math.sin((m.life / m.max) * Math.PI) * (0.55 + 0.45 * night);
        const tx = m.x - m.vx * m.tail;
        const ty = m.y - m.vy * m.tail;
        const grad = ctx!.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, `rgba(${head},${(0.95 * fade).toFixed(3)})`);
        grad.addColorStop(0.3, `rgba(${trail},${(0.45 * fade).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${trail},0)`);
        ctx!.strokeStyle = grad;
        ctx!.lineWidth = m.width;
        ctx!.lineCap = 'round';
        ctx!.beginPath();
        ctx!.moveTo(m.x, m.y);
        ctx!.lineTo(tx, ty);
        ctx!.stroke();
        // Đầu sao băng phát sáng
        ctx!.beginPath();
        ctx!.fillStyle = `rgba(${head},${(0.35 * fade).toFixed(3)})`;
        ctx!.arc(m.x, m.y, m.width * 3, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function loop(now: number) {
      draw(now, true);
      frame = requestAnimationFrame(loop);
    }

    function start() {
      cancelAnimationFrame(frame);
      last = performance.now();
      if (document.hidden) return;
      if (reduceMotion.matches) {
        draw(last, false);
        // Vẫn vẽ lại khi cuộn để sao mờ/hiện theo trời
        window.addEventListener('scroll', redrawStatic, { passive: true });
      } else {
        window.removeEventListener('scroll', redrawStatic);
        frame = requestAnimationFrame(loop);
      }
    }

    function redrawStatic() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(performance.now(), false));
    }

    function onResize() {
      resize();
      start();
    }

    resize();
    start();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', start);
    reduceMotion.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', redrawStatic);
      document.removeEventListener('visibilitychange', start);
      reduceMotion.removeEventListener('change', start);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#04050d]" aria-hidden="true">
      {/* Tinh vân ban đêm */}
      <div
        className="absolute inset-0 bg-[radial-gradient(60%_50%_at_20%_15%,rgba(61,123,255,0.16),transparent_70%),radial-gradient(50%_45%_at_85%_30%,rgba(157,139,255,0.13),transparent_70%),radial-gradient(70%_50%_at_50%_100%,rgba(29,111,214,0.16),transparent_70%)]"
        style={{ opacity: 'calc(1 - var(--day, 0))' }}
      />
      {/* Bình minh: xanh đậm → xanh sáng, chỉ hiện quanh lúc chuyển trời */}
      <div
        className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_100%,rgba(140,180,255,0.55),transparent_70%),linear-gradient(180deg,#0b1f5c_0%,#2550b8_55%,#6f9cf0_100%)]"
        style={{ opacity: 'var(--dawn, 0)' }}
      />
      {/* Bầu trời ban ngày: xanh nhạt phía trên, trắng dần phía dưới */}
      <div
        className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,rgba(170,185,250,0.45),transparent_70%),linear-gradient(180deg,#d3dcf6_0%,#e2e7f7_45%,#eef0fa_100%)]"
        style={{ opacity: 'var(--day, 0)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

/** Ngôi sao 4 cánh lấp lánh dùng để trang trí. */
export function Sparkle({ className = 'h-6 w-6', delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={`sparkle ${className}`} style={{ animationDelay: `${delay}ms` }} aria-hidden="true">
      <path
        d="M12 0C12.6 6.4 14.6 10.3 24 12C14.6 13.7 12.6 17.6 12 24C11.4 17.6 9.4 13.7 0 12C9.4 10.3 11.4 6.4 12 0Z"
        fill="currentColor"
        style={{ filter: 'drop-shadow(0 0 4px rgba(143,184,255,0.9))' }}
      />
    </svg>
  );
}
