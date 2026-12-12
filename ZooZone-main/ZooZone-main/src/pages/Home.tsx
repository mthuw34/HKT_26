import {
  ArrowRightIcon,
  BanknotesIcon,
  BriefcaseIcon,
  ChatBubbleLeftRightIcon,
  ChevronRightIcon,
  DevicePhoneMobileIcon,
  EnvelopeIcon,
  GiftIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useMemo, useState, type ComponentType, type ReactNode, type SVGProps } from 'react';
import { Link } from 'react-router-dom';
import { LogoMark } from '../components/layout/Logo';
import { apiUrl } from '../lib/api';
import { SHOW_SCAM_TRACKER } from '../lib/features';

// Khi Kho lừa đảo bị ẩn, các liên kết chuyển sang trang Cảnh báo & Kiến thức.
const LIST_TARGET = SHOW_SCAM_TRACKER ? '/tracker' : '/awareness';

/* ------------------------------------------------------------------ */
/* Số liệu minh hoạ cho dashboard (chưa có API thống kê ở backend).    */
/* ------------------------------------------------------------------ */

type Channel = 'email' | 'text' | 'call';

const CHANNEL_TABS: { key: Channel; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { key: 'email', label: 'Email', icon: EnvelopeIcon },
  { key: 'text', label: 'SMS', icon: DevicePhoneMobileIcon },
  { key: 'call', label: 'Cuộc gọi', icon: PhoneIcon },
];

const CHANNEL_STATS: Record<Channel, { checks: number; flagged: number; safeScore: number }> = {
  email: { checks: 1284, flagged: 312, safeScore: 82 },
  text: { checks: 2051, flagged: 667, safeScore: 74 },
  call: { checks: 538, flagged: 141, safeScore: 79 },
};

const MONTHLY_DETECTIONS = [
  { month: 'T7', value: 140 },
  { month: 'T8', value: 210 },
  { month: 'T9', value: 180 },
  { month: 'T10', value: 312 },
  { month: 'T11', value: 240 },
  { month: 'T12', value: 275 },
];

const SCAM_TYPES = [
  { name: 'Giả mạo ngân hàng', desc: 'Yêu cầu OTP, khoá tài khoản', count: 428, icon: BanknotesIcon, tone: 'from-[#7fe3f4] to-[#5fb8f2]' },
  { name: 'Việc làm online', desc: 'Nhiệm vụ “like”, nạp tiền', count: 356, icon: BriefcaseIcon, tone: 'from-[#f3a6ef] to-[#e58cf2]' },
  { name: 'Mạo danh công an', desc: 'Đe doạ điều tra, phạt nguội', count: 241, icon: ShieldCheckIcon, tone: 'from-[#a993ff] to-[#7c63f2]' },
  { name: 'Trúng thưởng, quà tặng', desc: 'Phí nhận quà, link lạ', count: 187, icon: GiftIcon, tone: 'from-[#ffd08a] to-[#fbb46b]' },
];

const CHANNEL_SHARE = [
  { label: 'Tin nhắn SMS', value: 46, color: '#5fd9f2' },
  { label: 'Email', value: 27, color: '#8b6cf6' },
  { label: 'Cuộc gọi', value: 18, color: '#e58cf2' },
  { label: 'Mạng xã hội', value: 9, color: '#fbb46b' },
];

const QUICK_ACTIONS = [
  { label: 'Kiểm tra Email', desc: 'Dán nội dung thư đáng ngờ', icon: EnvelopeIcon },
  { label: 'Kiểm tra SMS', desc: 'Có dấu hoặc không dấu', icon: DevicePhoneMobileIcon },
  { label: 'Kiểm tra cuộc gọi', desc: 'Mô tả cuộc gọi bạn nhận', icon: PhoneIcon },
];

type RecentScam = { id: string; title: string; type: string; when: string; reports: number };

const FALLBACK_RECENT: RecentScam[] = [
  { id: 'f1', title: 'SMS báo khoá tài khoản ngân hàng', type: 'text', when: '5 phút trước', reports: 12 },
  { id: 'f2', title: 'Email giả mạo giao hàng quốc tế', type: 'email', when: '28 phút trước', reports: 7 },
  { id: 'f3', title: 'Cuộc gọi mạo danh cơ quan thuế', type: 'call', when: '1 giờ trước', reports: 5 },
  { id: 'f4', title: 'Tuyển cộng tác viên chốt đơn online', type: 'text', when: '3 giờ trước', reports: 21 },
  { id: 'f5', title: 'Thông báo trúng thưởng qua Zalo', type: 'text', when: 'Hôm qua', reports: 9 },
];

const TYPE_META: Record<string, { label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; bg: string; fg: string }> = {
  email: { label: 'Email', icon: EnvelopeIcon, bg: 'bg-violet/15', fg: 'text-violet' },
  text: { label: 'SMS', icon: DevicePhoneMobileIcon, bg: 'bg-aqua/20', fg: 'text-[#1596b3]' },
  call: { label: 'Cuộc gọi', icon: PhoneIcon, bg: 'bg-pink/20', fg: 'text-[#b23fc4]' },
};

/* ------------------------------------------------------------------ */

function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function formatRelative(iso: string | null): string {
  if (!iso) return 'Gần đây';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Gần đây';
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

/** Đường cong mượt qua các điểm (Catmull-Rom → Bézier). */
function smoothPath(points: { x: number; y: number }[]) {
  return points.reduce((d, p, i, arr) => {
    if (i === 0) return `M ${p.x},${p.y}`;
    const p0 = arr[i - 2] ?? arr[i - 1];
    const p1 = arr[i - 1];
    const p2 = p;
    const p3 = arr[i + 1] ?? p;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    return `${d} C ${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }, '');
}

function AreaChart() {
  const W = 320;
  const H = 150;
  const pad = { top: 22, bottom: 8, x: 6 };
  const max = Math.max(...MONTHLY_DETECTIONS.map((d) => d.value)) * 1.15;
  const points = MONTHLY_DETECTIONS.map((d, i) => ({
    x: pad.x + (i * (W - pad.x * 2)) / (MONTHLY_DETECTIONS.length - 1),
    y: pad.top + (1 - d.value / max) * (H - pad.top - pad.bottom),
  }));
  const line = smoothPath(points);
  const area = `${line} L ${points[points.length - 1].x},${H} L ${points[0].x},${H} Z`;
  const peakIndex = MONTHLY_DETECTIONS.reduce((best, d, i, arr) => (d.value > arr[best].value ? i : best), 0);
  const peak = points[peakIndex];

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label="Biểu đồ số vụ lừa đảo phát hiện theo tháng">
          <defs>
            <linearGradient id="home-area-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b6cf6" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#c7b8ff" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((t) => (
            <line key={t} x1="0" x2={W} y1={H * t} y2={H * t} stroke="#eceef7" strokeDasharray="3 4" />
          ))}
          <path d={area} fill="url(#home-area-fill)" />
          <path d={line} fill="none" stroke="#7c63f2" strokeWidth="2.5" strokeLinecap="round" />
          <line x1={peak.x} x2={peak.x} y1={peak.y} y2={H} stroke="#7c63f2" strokeOpacity="0.35" strokeDasharray="3 3" />
          <circle cx={peak.x} cy={peak.y} r="5" fill="#fff" stroke="#7c63f2" strokeWidth="2.5" />
        </svg>
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-violet px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-[var(--shadow-float)]"
          style={{ left: `${(peak.x / W) * 100}%`, top: `${(peak.y / H) * 100}%`, marginTop: -10 }}
        >
          Đỉnh: {MONTHLY_DETECTIONS[peakIndex].value} vụ
        </div>
      </div>
      <div className="mt-2 flex justify-between px-0.5 text-[11px] font-medium text-muted">
        {MONTHLY_DETECTIONS.map((d) => (
          <span key={d.month}>{d.month}</span>
        ))}
      </div>
    </div>
  );
}

function DonutChart() {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const total = CHANNEL_SHARE.reduce((s, d) => s + d.value, 0);
  const gap = 3;
  const segments = CHANNEL_SHARE.map((d, i) => ({
    ...d,
    length: (d.value / total) * circumference,
    offset: (CHANNEL_SHARE.slice(0, i).reduce((s, x) => s + x.value, 0) / total) * circumference,
  }));

  return (
    <div className="flex flex-col items-center gap-5 @[22rem]:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label="Tỉ lệ lừa đảo theo kênh">
          {segments.map((d) => (
            <circle
              key={d.label}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={d.color}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={`${Math.max(d.length - gap, 0)} ${circumference}`}
              strokeDashoffset={-d.offset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-ink">{total}%</span>
          <span className="text-[11px] text-muted">Theo kênh</span>
        </div>
      </div>
      <ul className="w-full space-y-2.5">
        {CHANNEL_SHARE.map((d) => (
          <li key={d.label} className="flex items-center gap-2.5 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="flex-1 whitespace-nowrap text-ink-soft">{d.label}</span>
            <span className="font-semibold text-ink">{d.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  const [channel, setChannel] = useState<Channel>('email');
  const [recent, setRecent] = useState<RecentScam[]>(FALLBACK_RECENT);
  const [recentIsLive, setRecentIsLive] = useState(false);
  const stats = CHANNEL_STATS[channel];
  const flaggedRate = useMemo(() => Math.round((stats.flagged / stats.checks) * 100), [stats]);

  // Lấy các báo cáo mới nhất từ backend; nếu backend chưa chạy thì dùng dữ liệu mẫu.
  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl('/api/scams'), { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        const list: Array<{ scam_id: string; title: string; type: string; first_reported: string | null; report_count: number }> =
          Array.isArray(data) ? data : Array.isArray(data?.scams) ? data.scams : [];
        if (list.length === 0) return;
        const sorted = [...list].sort(
          (a, b) => new Date(b.first_reported ?? 0).getTime() - new Date(a.first_reported ?? 0).getTime(),
        );
        setRecent(
          sorted.slice(0, 5).map((s) => ({
            id: s.scam_id,
            title: s.title,
            type: s.type,
            when: formatRelative(s.first_reported),
            reports: s.report_count ?? 0,
          })),
        );
        setRecentIsLive(true);
      })
      .catch(() => {
        /* giữ dữ liệu mẫu */
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-12">
      {/* ---------------- Cột 1 ---------------- */}
      <div className="space-y-6 xl:col-span-4">
        <section className="card p-5">
          <CardHeader
            title="Hoạt động kiểm tra"
            subtitle="Lượt kiểm tra trong 30 ngày qua"
            action={
              <Link to="/check" className="text-xs font-semibold text-brand hover:underline">
                Xem tất cả
              </Link>
            }
          />

          <div className="mb-4 flex gap-1 rounded-xl bg-surface-soft p-1" role="tablist" aria-label="Chọn kênh">
            {CHANNEL_TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={channel === key}
                onClick={() => setChannel(key)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold whitespace-nowrap transition ${
                  channel === key ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink-soft'
                }`}
              >
                <Icon className="hidden h-4 w-4 shrink-0 min-[400px]:block" />
                {label}
              </button>
            ))}
          </div>

          <div className="mb-4 rounded-2xl bg-surface-soft px-4 py-3">
            <p className="text-xs text-muted">Tổng lượt kiểm tra</p>
            <p className="mt-0.5 text-2xl font-bold text-ink">{stats.checks.toLocaleString('vi-VN')}</p>
          </div>

          {/* Thẻ gradient nổi bật */}
          <div className="card-gradient relative overflow-hidden rounded-2xl p-5 text-white shadow-[var(--shadow-float)]">
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/20 blur-2xl" aria-hidden="true" />
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium text-white/85">Chỉ số an toàn trung bình</p>
              <SparklesIcon className="h-5 w-5 text-white/90" />
            </div>
            <p className="mt-3 text-4xl font-bold tracking-tight">
              {stats.safeScore}
              <span className="text-lg font-medium text-white/80">/100</span>
            </p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/30">
              <div className="h-full rounded-full bg-white" style={{ width: `${stats.safeScore}%` }} />
            </div>
            <div className="mt-4 flex items-end justify-between text-xs">
              <div>
                <p className="text-white/75">Phát hiện đáng ngờ</p>
                <p className="font-semibold">{stats.flagged.toLocaleString('vi-VN')} lượt</p>
              </div>
              <div className="text-right">
                <p className="text-white/75">Tỉ lệ</p>
                <p className="font-semibold">{flaggedRate}%</p>
              </div>
            </div>
          </div>
        </section>

        <section className="card p-5">
          <CardHeader
            title="Thống kê phát hiện"
            subtitle="Số vụ lừa đảo ghi nhận theo tháng"
            action={<span className="rounded-lg bg-surface-soft px-2.5 py-1 text-[11px] font-medium text-ink-soft">6 tháng</span>}
          />
          <AreaChart />
        </section>
      </div>

      {/* ---------------- Cột 2 ---------------- */}
      <div className="space-y-6 xl:col-span-4">
        <section className="card p-5">
          <CardHeader
            title="Tổng quan"
            subtitle="Các hình thức lừa đảo phổ biến nhất"
            action={
              <Link to={LIST_TARGET} className="text-xs font-semibold text-brand hover:underline">
                Xem tất cả
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {SCAM_TYPES.map(({ name, desc, count, icon: Icon, tone }) => (
              <li key={name}>
                <Link to={LIST_TARGET} className="group flex items-center gap-3 py-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tone} text-white shadow-sm`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{name}</span>
                    <span className="block truncate text-xs text-muted">
                      {desc} · {count} báo cáo
                    </span>
                  </span>
                  <ChevronRightIcon className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to={LIST_TARGET}
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white shadow-[var(--shadow-float)] transition hover:bg-brand-dark"
          >
            {SHOW_SCAM_TRACKER ? 'Tra cứu kho lừa đảo' : 'Xem cảnh báo & kiến thức'}
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </section>

        <section className="card @container p-5">
          <CardHeader title="Phân bổ theo kênh" subtitle="Tỉ lệ báo cáo theo kênh tiếp cận" />
          <DonutChart />
        </section>
      </div>

      {/* ---------------- Cột 3 ---------------- */}
      <div className="space-y-6 lg:col-span-2 xl:col-span-4">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-1">
          <section className="card p-5">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet/15 to-aqua/20">
                <LogoMark className="h-12 w-12" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-ink">Trợ lý ZooZone</p>
                <p className="text-xs text-muted">Học máy + Gemini AI</p>
                <Link
                  to="/check"
                  className="mt-2 inline-flex items-center gap-1 rounded-lg bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand transition hover:bg-brand/15"
                >
                  <ChatBubbleLeftRightIcon className="h-3.5 w-3.5" />
                  Hỏi trợ lý
                </Link>
              </div>
            </div>

            <ul className="mt-5 space-y-2">
              {QUICK_ACTIONS.map(({ label, desc, icon: Icon }) => (
                <li key={label}>
                  <Link to="/check" className="group flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-surface-soft">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet/15 text-violet">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink">{label}</span>
                      <span className="block text-xs text-muted">{desc}</span>
                    </span>
                    <ChevronRightIcon className="h-4 w-4 text-muted group-hover:text-brand" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center gap-3 rounded-xl bg-rose-50 px-3 py-2.5">
              <PhoneIcon className="h-5 w-5 shrink-0 text-rose-500" />
              <p className="text-xs text-rose-700">
                Khẩn cấp? Gọi <span className="font-bold">113</span> (Công an) nếu đã bị chiếm đoạt tiền.
              </p>
            </div>
          </section>

          <section className="card p-5">
            <CardHeader
              title="Báo cáo gần đây"
              subtitle={recentIsLive ? 'Cập nhật từ kho dữ liệu' : 'Dữ liệu mẫu (backend chưa kết nối)'}
            />
            <ul className="space-y-1">
              {recent.map((item, index) => {
                const meta = TYPE_META[item.type] ?? { label: item.type, icon: UserIcon, bg: 'bg-surface-soft', fg: 'text-ink-soft' };
                const Icon = meta.icon;
                return (
                  <li
                    key={item.id}
                    className={`flex items-center gap-3 rounded-xl px-2 py-2.5 ${
                      index === 1 ? 'bg-surface-soft ring-1 ring-brand/15' : ''
                    }`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta.bg} ${meta.fg}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{item.title}</span>
                      <span className="block text-xs text-muted">
                        {meta.label} · {item.reports} báo cáo
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted">{item.when}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <p className="text-[11px] text-muted lg:col-span-2 xl:col-span-12">
        * Các biểu đồ thống kê hiện dùng số liệu minh hoạ.
      </p>
    </div>
  );
}
