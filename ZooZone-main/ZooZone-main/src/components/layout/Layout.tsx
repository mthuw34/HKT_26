import { XMarkIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Starfield from './Starfield';
import TopBar from './TopBar';

export default function Layout() {
  // Menu di động tự đóng khi chọn mục (Sidebar gọi onNavigate)
  const [menuOpen, setMenuOpen] = useState(false);
  // Chỉ Trang chủ có hiệu ứng trời đêm → trời sáng; các trang công cụ luôn dùng nền sáng.
  const { pathname } = useLocation();
  const isHome = pathname === '/' || pathname === '';

  return (
    <div className="relative isolate min-h-screen text-ink lg:p-6">
      <Starfield forceDay={!isHome} />
      <div className="relative mx-auto min-h-screen max-w-[1440px] overflow-clip lg:min-h-[calc(100vh-3rem)] lg:rounded-[28px] lg:bg-surface/35 lg:shadow-[var(--shadow-card)] transition-colors">
        {/* Dải tinh vân mờ phía trên */}
        <div className="hero-gradient pointer-events-none absolute inset-x-0 top-0 h-52 sm:h-60" aria-hidden="true" />

        <div className="relative flex gap-6 p-4 sm:p-6">
          {/* Sidebar cố định trên màn hình lớn */}
          <aside className="hidden w-60 shrink-0 lg:block">
            <div className="sticky top-6 h-[calc(100vh-6rem)]">
              <Sidebar />
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <TopBar onOpenMenu={() => setMenuOpen(true)} />
            <main>
              <Outlet />
            </main>
            <footer className="mt-10 pb-2 text-center text-xs text-muted">
              &copy; {new Date().getFullYear()} ZooZone &mdash; Bảo vệ bạn an toàn trước lừa đảo trực tuyến.
            </footer>
          </div>
        </div>
      </div>

      {/* Ngăn kéo menu cho di động */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu điều hướng">
          <button
            type="button"
            className="absolute inset-0 bg-canvas/70 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
            aria-label="Đóng menu"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] p-3">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute left-full top-5 z-10 -ml-1 flex h-9 w-9 items-center justify-center theme-light rounded-full bg-surface text-ink-soft shadow-md ring-1 ring-line hover:text-ink"
              aria-label="Đóng menu"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
