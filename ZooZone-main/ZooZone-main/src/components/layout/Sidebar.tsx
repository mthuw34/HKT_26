import {
  BellAlertIcon,
  ChatBubbleLeftRightIcon,
  CircleStackIcon,
  HomeIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import type { ComponentType, SVGProps } from 'react';
import { Link, NavLink } from 'react-router-dom';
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
  { to: '/assistant', label: 'Trợ lý AI', icon: ChatBubbleLeftRightIcon },
  { to: '/tracker', label: 'Kho lừa đảo', icon: CircleStackIcon },
  { to: '/awareness', label: 'Cảnh báo & Kiến thức', icon: BellAlertIcon, badge: 'Mới' },
];

const NAV_ITEMS = ALL_NAV_ITEMS.filter((item) => SHOW_SCAM_TRACKER || item.to !== '/tracker');

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="card flex h-full flex-col p-4">
      {/* Khối thương hiệu */}
      <Link
        to="/"
        onClick={onNavigate}
        className="mb-8 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-violet/90 to-pink/70 p-3 text-white shadow-[var(--shadow-float)] transition-transform hover:-translate-y-0.5"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white">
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
                      ? 'bg-brand/10 text-brand'
                      : 'text-ink-soft hover:bg-surface-soft hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-brand' : 'text-muted group-hover:text-ink-soft'}`} />
                    <span className="flex-1">{label}</span>
                    {badge && (
                      <span className="rounded-md bg-pink/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#b23fc4]">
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

      {/* Thẻ kêu gọi hành động, tương tự "Upgrade plan" trong mẫu */}
      <div className="card-gradient relative mt-auto overflow-hidden rounded-2xl p-4 text-white">
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/25 blur-xl" aria-hidden="true" />
        <MegaphoneIcon className="mb-2 h-6 w-6" />
        <p className="font-semibold">Gặp lừa đảo?</p>
        <p className="mt-1 text-xs text-white/85">Báo cáo để cảnh báo cộng đồng ngay hôm nay.</p>
        <Link
          to="/check"
          onClick={onNavigate}
          className="mt-4 block rounded-xl bg-white py-2 text-center text-sm font-semibold text-brand transition-colors hover:bg-white/90"
        >
          Báo cáo ngay
        </Link>
      </div>
    </div>
  );
}
