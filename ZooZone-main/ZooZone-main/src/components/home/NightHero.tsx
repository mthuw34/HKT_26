import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { LogoMark } from '../layout/Logo';
import { Sparkle } from '../layout/Starfield';

/* ------------------------------------------------------------------ */
/* Phần mở đầu trang chủ: chữ phát sáng trên nền trời đêm.            */
/* ------------------------------------------------------------------ */

const DECOR_SPARKLES = [
  { className: 'left-[6%] top-[14%] h-5 w-5 text-glow', delay: 0 },
  { className: 'left-[18%] bottom-[18%] h-3 w-3 text-aqua', delay: 900 },
  { className: 'right-[10%] top-[10%] h-7 w-7 text-glow', delay: 400 },
  { className: 'right-[22%] bottom-[24%] h-4 w-4 text-violet', delay: 1500 },
  { className: 'left-[40%] top-[6%] h-3 w-3 text-ink', delay: 2100 },
];

export function NightHero() {
  return (
    <section className="relative isolate mb-6 overflow-hidden rounded-[28px] px-5 py-14 text-center sm:py-20" aria-labelledby="hero-title">
      {/* Quầng sáng phía sau chữ */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-72 w-[min(720px,95%)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/25 blur-[90px]"
        aria-hidden="true"
      />
      {DECOR_SPARKLES.map((s, i) => (
        <span key={i} className={`pointer-events-none absolute ${s.className}`}>
          <Sparkle className="h-full w-full" delay={s.delay} />
        </span>
      ))}

      <div className="float-slow mx-auto mb-4 w-fit drop-shadow-[0_0_24px_rgba(61,123,255,0.7)]">
        <LogoMark className="h-16 w-16 sm:h-20 sm:w-20" />
      </div>

      <h2 id="hero-title" className="glow-text mx-auto w-fit px-2 pb-2 text-6xl font-black italic leading-none tracking-tight sm:text-8xl lg:text-[120px]">
        ZooZone
      </h2>

      <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
        Kiểm tra email, tin nhắn và cuộc gọi đáng ngờ chỉ trong vài giây. Cập nhật thủ đoạn lừa đảo mới nhất từ báo chí chính thống.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/check" className="btn-glow px-7 py-3 text-sm uppercase">
          Kiểm tra ngay
        </Link>
        <Link
          to="/assistant"
          className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-ink-soft ring-1 ring-line transition hover:text-ink hover:ring-brand/50"
        >
          <ChatBubbleLeftRightIcon className="h-4 w-4" />
          Hỏi trợ lý AI
        </Link>
      </div>

      <a
        href="#orbit"
        className="mx-auto mt-10 block w-fit animate-bounce text-glow/80 motion-reduce:animate-none"
        aria-label="Xem các tính năng"
      >
        <svg viewBox="0 0 20 14" className="h-3.5 w-5 drop-shadow-[0_0_6px_rgba(143,184,255,0.9)]" aria-hidden="true">
          <path d="M1 1h18L10 13z" fill="currentColor" />
        </svg>
      </a>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sơ đồ quỹ đạo: các tính năng/chủ đề là những ngôi sao trên 2 elip. */
/* ------------------------------------------------------------------ */

type OrbitNode = { label: string; tag: string; to: string; ring: 0 | 1; angle: number; size: 'lg' | 'sm'; side: 'top' | 'bottom' };

const VIEW_W = 1000;
const VIEW_H = 440;
const RINGS = [
  { cx: 500, cy: 225, rx: 450, ry: 120, rot: -6 },
  { cx: 520, cy: 215, rx: 360, ry: 150, rot: 9 },
];

const NODES: OrbitNode[] = [
  { label: 'Kiểm tra Email', tag: 'Email', to: '/check', ring: 0, angle: 195, size: 'lg', side: 'top' },
  { label: 'Kiểm tra SMS', tag: 'SMS', to: '/check', ring: 0, angle: 100, size: 'lg', side: 'bottom' },
  { label: 'Kiểm tra cuộc gọi', tag: 'Cuộc gọi', to: '/check', ring: 0, angle: 52, size: 'lg', side: 'bottom' },
  { label: 'Hỏi trợ lý AI', tag: 'Trợ lý', to: '/assistant', ring: 0, angle: 335, size: 'lg', side: 'top' },
  { label: 'Tin tức lừa đảo mới', tag: 'Tin tức', to: '/awareness', ring: 1, angle: 228, size: 'sm', side: 'top' },
  { label: 'Deepfake & AI', tag: 'Cảnh báo', to: '/awareness', ring: 1, angle: 300, size: 'sm', side: 'top' },
  { label: 'Mẹo phòng tránh', tag: 'Kiến thức', to: '/awareness', ring: 1, angle: 150, size: 'sm', side: 'bottom' },
];

function pointOn(ringIndex: 0 | 1, angleDeg: number) {
  const r = RINGS[ringIndex];
  const t = (angleDeg * Math.PI) / 180;
  const rot = (r.rot * Math.PI) / 180;
  const x = r.rx * Math.cos(t);
  const y = r.ry * Math.sin(t);
  return {
    x: r.cx + x * Math.cos(rot) - y * Math.sin(rot),
    y: r.cy + x * Math.sin(rot) + y * Math.cos(rot),
  };
}

export function FeatureOrbit() {
  return (
    <section id="orbit" className="relative mb-8 scroll-mt-6" aria-labelledby="orbit-title">
      <div className="mb-2 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-glow/80">Bản đồ an toàn</p>
        <h2 id="orbit-title" className="mt-1 text-xl font-bold text-ink sm:text-2xl">
          Bạn cần ZooZone giúp gì?
        </h2>
      </div>

      {/* Màn hình vừa và lớn: sơ đồ quỹ đạo */}
      <div className="relative mx-auto my-12 hidden aspect-[1000/440] max-w-5xl sm:block">
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <filter id="orbit-glow" x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {RINGS.map((r, i) => (
            <ellipse
              key={i}
              cx={r.cx}
              cy={r.cy}
              rx={r.rx}
              ry={r.ry}
              transform={`rotate(${r.rot} ${r.cx} ${r.cy})`}
              fill="none"
              stroke="#8fb8ff"
              strokeOpacity={i === 0 ? 0.55 : 0.35}
              strokeWidth="1.4"
              filter="url(#orbit-glow)"
            />
          ))}
        </svg>

        {/* Tâm quỹ đạo */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
          <p className="text-[11px] font-semibold tracking-widest text-glow/80">[24/7]</p>
          <p className="glow-text text-4xl font-black italic leading-tight lg:text-5xl">ZooZone</p>
          <p className="text-[11px] tracking-wide text-ink-soft">Lá chắn chống lừa đảo trực tuyến</p>
        </div>

        {NODES.map((node, i) => {
          const p = pointOn(node.ring, node.angle);
          const below = node.side === 'bottom';
          return (
            <Link
              key={node.label}
              to={node.to}
              className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-xl p-1 text-center focus-visible:outline-2 focus-visible:outline-glow"
              style={{ left: `${(p.x / VIEW_W) * 100}%`, top: `${(p.y / VIEW_H) * 100}%` }}
            >
              <Sparkle
                className={`${node.size === 'lg' ? 'h-9 w-9' : 'h-6 w-6'} text-[#dbe7ff] transition group-hover:scale-125`}
                delay={i * 450}
              />
              <span
                className={`pointer-events-none absolute left-1/2 w-36 -translate-x-1/2 ${below ? 'top-full mt-0.5' : 'bottom-full mb-0.5'}`}
              >
                <span className="block text-[10px] font-semibold tracking-widest text-glow/80">[{node.tag}]</span>
                <span className={`block font-bold uppercase leading-tight text-ink transition group-hover:text-glow ${node.size === 'lg' ? 'text-sm' : 'text-[11px]'}`}>
                  {node.label}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {/* Điện thoại: danh sách sao */}
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:hidden">
        {NODES.map((node, i) => (
          <li key={node.label}>
            <Link to={node.to} className="card flex h-full items-center gap-2.5 p-3">
              <Sparkle className="h-5 w-5 shrink-0 text-glow" delay={i * 450} />
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold tracking-widest text-glow/80">[{node.tag}]</span>
                <span className="block text-xs font-bold leading-tight text-ink">{node.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
