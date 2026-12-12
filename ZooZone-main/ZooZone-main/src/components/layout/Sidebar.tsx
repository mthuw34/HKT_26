import {
  BellAlertIcon,
  BoltIcon,
  ChatBubbleLeftRightIcon,
  CircleStackIcon,
  HomeIcon,
  PhoneIcon,
  PuzzlePieceIcon,
  QrCodeIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { useState, type ComponentType, type FormEvent, type SVGProps } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { SHOW_SCAM_TRACKER } from '../../lib/features';
import { LogoMark } from './Logo';

type NavItem = {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  badge?: string;
};

const ALL_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Trang chủ', icon: HomeIcon },
  { to: '/check', label: 'Kiểm tra lừa đảo', icon: ShieldCheckIcon },
  { to: '/qr-guard', label: 'Quét mã QR / URL', icon: QrCodeIcon },
  { to: '/assistant', label: 'Trợ lý AI', icon: ChatBubbleLeftRightIcon },
  { to: '/tracker', label: 'Kho lừa đảo', icon: CircleStackIcon },
  { to: '/awareness', label: 'Cảnh báo & Kiến thức', icon: BellAlertIcon, badge: 'Mới' },
  { to: '/game', label: 'Trò chơi mô phỏng', icon: PuzzlePieceIcon },
];

const NAV_ITEMS = ALL_NAV_ITEMS.filter((item) => SHOW_SCAM_TRACKER || item.to !== '/tracker');

type QuickType = 'text' | 'email' | 'call';
const QUICK_TYPES: { key: QuickType; label: string; placeholder: string }[] = [
  { key: 'text', label: 'SMS', placeholder: 'Dán tin nhắn đáng ngờ…' },
  { key: 'email', label: 'Email', placeholder: 'Dán nội dung email…' },
  { key: 'call', label: 'Cuộc gọi', placeholder: 'Người gọi nói gì, yêu cầu gì…' },
];

/** Khung kiểm tra nhanh: dán nội dung → mở trang Kiểm tra với nội dung đã điền sẵn. */
function QuickCheck({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate();
  const [type, setType] = useState<QuickType>('text');
  const [content, setContent] = useState('');
  const current = QUICK_TYPES.find((t) => t.key === type)!;

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = content.trim();
    if (!text) return;
    navigate('/check', { state: { quickCheck: { type, content: text.slice(0, 5000) } } });
    setContent('');
    onNavigate?.();
  }

  return (
    <form onSubmit={submit} className="card-gradient relative mt-auto overflow-hidden rounded-2xl p-3.5 text-white" aria-label="Kiểm tra nhanh">
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-aqua/30 blur-xl" aria-hidden="true" />
      <p className="relative flex items-center gap-1.5 text-sm font-semibold">
        <BoltIcon className="h-4 w-4" />
        Kiểm tra nhanh
      </p>
      <div className="relative mt-2.5 flex gap-1 rounded-lg bg-black/20 p-0.5" role="radiogroup" aria-label="Loại nội dung">
        {QUICK_TYPES.map((t) => (
          <button
            key={t.key}
            type="button"
            role="radio"
            aria-checked={type === t.key}
            onClick={() => setType(t.key)}
            className={`flex-1 rounded-md px-1 py-1 text-[11px] font-semibold transition ${
              type === t.key ? 'bg-white/25 text-white shadow-sm' : 'text-white/70 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e);
        }}
        rows={3}
        maxLength={5000}
        aria-label={current.placeholder}
        placeholder={current.placeholder}
        className="relative mt-2 w-full resize-none rounded-lg bg-black/20 px-2.5 py-2 text-xs text-white placeholder:text-white/60 outline-none ring-1 ring-white/20 focus:ring-white/60"
      />
      <button type="submit" disabled={!content.trim()} className="btn-glow relative mt-2 w-full py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60">
        Kiểm tra ngay
      </button>
      <div className="relative mt-2.5 flex items-center justify-between gap-2 text-[11px]">
        <a href="tel:113" className="flex items-center gap-1 rounded-md px-1.5 py-1 font-semibold text-white/90 hover:bg-white/15">
          <PhoneIcon className="h-3.5 w-3.5" />
          Khẩn cấp: 113
        </a>
        <Link to="/assistant" onClick={onNavigate} className="flex items-center gap-1 rounded-md px-1.5 py-1 font-semibold text-white/90 hover:bg-white/15">
          <ChatBubbleLeftRightIcon className="h-3.5 w-3.5" />
          Hỏi AI
        </Link>
      </div>
    </form>
  );
}

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="theme-light sidebar-glass flex h-full flex-col overflow-y-auto p-4">
      {/* Khối thương hiệu */}
      <Link
        to="/"
        onClick={onNavigate}
        className="mb-6 flex shrink-0 items-center gap-3 rounded-2xl bg-gradient-to-br from-[#1b2a7a] to-[#2f63e8] p-3 text-white ring-1 ring-glow/30 shadow-[var(--shadow-float)] transition-transform hover:-translate-y-0.5"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0b1030] ring-1 ring-glow/30">
          <LogoMark className="h-9 w-9" />
        </span>
        <span className="leading-tight">
          <span className="block text-base font-bold">ZooZone</span>
          <span className="block text-xs text-white/80">Chống lừa đảo</span>
        </span>
      </Link>

      <nav aria-label="Điều hướng chính">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, badge }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand/10 text-brand ring-1 ring-brand/25 shadow-[0_6px_16px_-8px_rgba(47,99,232,0.6)]'
                      : 'text-ink-soft hover:bg-white/70 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-brand' : 'text-muted group-hover:text-ink-soft'}`} />
                    <span className="flex-1">{label}</span>
                    {badge && (
                      <span className="rounded-md bg-pink/20 px-1.5 py-0.5 text-[10px] font-semibold text-pink">
                        {badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Kiểm tra nhanh */}
      <QuickCheck onNavigate={onNavigate} />
    </div>
  );
}
