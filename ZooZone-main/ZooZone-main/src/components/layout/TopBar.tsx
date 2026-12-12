import {
  Bars3Icon,
  BellIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SHOW_SCAM_TRACKER } from '../../lib/features';

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/assistant': { title: 'Trợ lý AI', subtitle: 'Hỏi đáp, tra cứu thông tin về các hình thức lừa đảo' },
  '/': { title: 'Xin chào!', subtitle: 'Tổng quan tình hình lừa đảo trực tuyến hôm nay' },
  '/check': { title: 'Kiểm tra lừa đảo', subtitle: 'Gửi nội dung email, tin nhắn hoặc cuộc gọi đáng ngờ để phân tích mức độ rủi ro' },
  '/tracker': { title: 'Kho dữ liệu lừa đảo', subtitle: 'Duyệt, tra cứu theo tổ chức và tìm các vụ lừa đảo tương tự đã được ghi nhận' },
  '/awareness': { title: 'Cảnh báo & Kiến thức', subtitle: 'Chiến dịch phishing mới, thủ đoạn phổ biến và cách tự bảo vệ trên mạng' },
};

export default function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const page = PAGE_TITLES[pathname] ?? PAGE_TITLES['/'];

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    navigate('/tracker');
    setQuery('');
  };

  const iconBtn =
    'relative flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-ink-soft shadow-sm backdrop-blur transition hover:bg-white hover:text-brand';

  return (
    <header className="mb-6 flex flex-wrap items-center gap-4">
      <button
        type="button"
        onClick={onOpenMenu}
        className={`${iconBtn} lg:hidden`}
        aria-label="Mở menu điều hướng"
      >
        <Bars3Icon className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-bold text-white drop-shadow-sm sm:text-[28px]">{page.title}</h1>
        <p className="truncate text-sm text-white/85">{page.subtitle}</p>
      </div>

      {SHOW_SCAM_TRACKER && (
      <form onSubmit={handleSearch} className="order-last w-full sm:order-none sm:w-72" role="search">
        <label className="flex items-center gap-2 rounded-full bg-white/35 px-4 py-2 text-white ring-1 ring-white/40 backdrop-blur transition focus-within:bg-white/60 focus-within:text-ink">
          <MagnifyingGlassIcon className="h-4 w-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trong kho lừa đảo..."
            className="w-full bg-transparent text-sm placeholder-white/80 outline-none focus:placeholder-muted"
            aria-label="Tìm trong kho lừa đảo"
          />
        </label>
      </form>
      )}

      <div className="flex items-center gap-2">
        <Link to="/awareness" className={iconBtn} aria-label="Cảnh báo mới">
          <BellIcon className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </Link>
        <Link to="/assistant" className={iconBtn} aria-label="Hỏi trợ lý AI">
          <ChatBubbleOvalLeftEllipsisIcon className="h-5 w-5" />
        </Link>
        <Link to="/check" className={`${iconBtn} hidden sm:flex`} aria-label="Kiểm tra lừa đảo">
          <ShieldCheckIcon className="h-5 w-5" />
        </Link>
      </div>
    </header>
  );
}
