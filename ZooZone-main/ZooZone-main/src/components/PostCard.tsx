/**
 * PostCard — thẻ hiển thị thống nhất cho cả tin tức cảnh báo và tài liệu học tập.
 */

import { useState } from 'react';

// ─── Kiểu dữ liệu dùng chung ──────────────────────────────────────────────────

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface AlertCardData {
  id: string;
  title: string;
  summary: string;
  source?: string;
  sourceUrl?: string;
  url?: string;
  date?: string;
  updatedAt?: string;
  risk?: RiskLevel;
  category?: string;
  tags?: string[];
  isFeatured?: boolean;
}

// ─── Kiểu dữ liệu ─────────────────────────────────────────────────────────────

export type PostType = 'news' | 'guide' | 'checklist' | 'case_study' | 'stats';

export interface PostCardData extends AlertCardData {
  postType: PostType;
  imageUrl?: string;
  lastReviewedAt?: string;
  difficulty?: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  estReadMins?: number;
  richContent?: React.ReactNode;
}

// ─── Hằng số ──────────────────────────────────────────────────────────────────

const TYPE_META: Record<PostType, { label: string; color: string; chipClass: string }> = {
  news: {
    label: 'Tin tức',
    color: 'text-brand',
    chipClass: 'bg-blue-50 border-blue-200 text-brand',
  },
  guide: {
    label: 'Hướng dẫn',
    color: 'text-teal-700',
    chipClass: 'bg-teal-50 border-teal-200 text-teal-700',
  },
  checklist: {
    label: 'Checklist',
    color: 'text-orange-700',
    chipClass: 'bg-orange-50 border-orange-200 text-orange-700',
  },
  case_study: {
    label: 'Tình huống',
    color: 'text-purple-700',
    chipClass: 'bg-purple-50 border-purple-200 text-purple-700',
  },
  stats: {
    label: 'Thống kê',
    color: 'text-sky-700',
    chipClass: 'bg-sky-50 border-sky-200 text-sky-700',
  },
};

const RISK_LABEL: Record<RiskLevel, string> = {
  High: 'Nguy cơ cao',
  Medium: 'Nguy cơ trung bình',
  Low: 'Nguy cơ thấp',
};

const RISK_CHIP: Record<RiskLevel, string> = {
  High: 'bg-red-50 border-red-200 text-red-700',
  Medium: 'bg-yellow-50 border-yellow-200 text-yellow-700',
  Low: 'bg-green-50 border-green-200 text-green-700',
};

const CATEGORY_GUIDANCE: Record<string, { n: string; text: string }[]> = {
  email: [
    { n: '1', text: 'Không bấm vào bất kỳ đường link hay mở tệp đính kèm nào trong email.' },
    { n: '2', text: 'Không trả lời email — việc trả lời sẽ xác nhận địa chỉ email của bạn đang hoạt động.' },
    { n: '3', text: 'Tự truy cập trực tiếp vào trang web chính thức của tổ chức, không đi qua link trong email.' },
    { n: '4', text: 'Báo cáo bằng tính năng "Báo cáo lừa đảo / Spam" có sẵn trong hộp thư.' },
  ],
  'giả mạo doanh nghiệp (bec)': [
    { n: '1', text: 'Tuyệt đối không chuyển tiền hoặc gửi dữ liệu nhạy cảm chỉ dựa trên yêu cầu qua email.' },
    { n: '2', text: 'Gọi điện xác minh trực tiếp với người yêu cầu bằng số điện thoại đã biết trước — không dùng số trong email.' },
    { n: '3', text: 'Kiểm tra kỹ địa chỉ email người gửi — tên hiển thị rất dễ bị giả mạo.' },
    { n: '4', text: 'Báo ngay cho bộ phận CNTT/An ninh thông tin và liên hệ ngân hàng nếu đã lỡ chuyển tiền.' },
  ],
  'tin nhắn sms': [
    { n: '1', text: 'Không bấm vào đường link trong tin nhắn đáng ngờ.' },
    { n: '2', text: 'Không gọi lại các số điện thoại được cung cấp trong tin nhắn.' },
    { n: '3', text: 'Tự tra cứu số tổng đài chính thức của tổ chức để gọi xác minh.' },
    { n: '4', text: 'Phản ánh tin nhắn rác/lừa đảo miễn phí tới đầu số 156 hoặc 5656.' },
  ],
  'tấn công có chủ đích': [
    { n: '1', text: 'Không tương tác — ngay cả việc trả lời hay bấm link cũng giúp kẻ tấn công xác nhận mục tiêu.' },
    { n: '2', text: 'Xác minh lại yêu cầu qua một kênh liên lạc độc lập và đáng tin cậy.' },
    { n: '3', text: 'Cảnh báo ngay cho bộ phận CNTT/An toàn thông tin vì chiến dịch thường nhắm vào nhiều người trong tổ chức.' },
    { n: '4', text: 'Gửi báo cáo để những người khác kịp thời đề phòng.' },
  ],
  'mã qr (quishing)': [
    { n: '1', text: 'Không quét mã QR từ email, tin nhắn hoặc thư gửi bất ngờ không rõ nguồn gốc.' },
    { n: '2', text: 'Nếu đã lỡ quét, tuyệt đối không nhập mật khẩu, mã OTP hay thông tin cá nhân trên trang mở ra.' },
    { n: '3', text: 'Tự nhập địa chỉ trang web chính thức vào trình duyệt thay vì quét mã QR.' },
    { n: '4', text: 'Báo cáo email/tin nhắn chứa mã QR độc hại cho nhà cung cấp dịch vụ hoặc bộ phận an ninh mạng.' },
  ],
  default: [
    { n: '1', text: 'Không bấm vào bất kỳ đường link hay mở tệp đính kèm nào.' },
    { n: '2', text: 'Không trả lời tin nhắn hoặc cung cấp mã xác thực OTP.' },
    { n: '3', text: 'Tự kiểm tra qua trang web chính thức hoặc số tổng đài đáng tin cậy — không dùng thông tin liên hệ trong tin nhắn.' },
    { n: '4', text: 'Báo cáo lừa đảo qua tính năng báo spam, đầu số 156/5656 hoặc cổng canhbao.khonggianmang.vn.' },
  ],
};

// ─── Hàm hỗ trợ ───────────────────────────────────────────────────────────────

function timeAgo(isoString?: string): string {
  if (!isoString || isoString === 'TBD') return '';
  const diff = Date.now() - new Date(isoString).getTime();
  if (isNaN(diff) || diff < 0) return '';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(isoString).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}

// ─── Biểu tượng thay thế khi chưa có ảnh ──────────────────────────────────────

function MediaIcon({ postType }: { postType: PostType }) {
  const meta = TYPE_META[postType];
  return (
    <div className={`flex flex-col items-center justify-center gap-2 h-full ${meta.color}`}>
      {postType === 'news' && (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
          <path d="M18 14h-8" />
          <path d="M15 18h-5" />
          <path d="M10 6h8v4h-8V6Z" />
        </svg>
      )}
      {postType === 'guide' && (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      )}
      {postType === 'checklist' && (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      )}
      {postType === 'case_study' && (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Z" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      )}
      {postType === 'stats' && (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
          <line x1="2" y1="20" x2="22" y2="20" />
        </svg>
      )}
      <span className="text-xs font-semibold tracking-wide opacity-70 uppercase">
        {meta.label}
      </span>
    </div>
  );
}

// ─── Nhãn thẻ (Tag chips) ────────────────────────────────────────────────────

function Chip({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-semibold shrink-0 ${className}`}>
      {label}
    </span>
  );
}

function TagRow({ item }: { item: PostCardData }) {
  const chips: { label: string; cls: string }[] = [];

  chips.push({ label: TYPE_META[item.postType].label, cls: TYPE_META[item.postType].chipClass });

  if (item.risk) {
    chips.push({ label: RISK_LABEL[item.risk], cls: RISK_CHIP[item.risk] });
  }

  if (item.category) {
    chips.push({ label: item.category, cls: 'bg-surface-soft border-line text-ink-soft' });
  }

  const MAX_VISIBLE = 3;
  const visible = chips.slice(0, MAX_VISIBLE);
  const overflow = chips.length - MAX_VISIBLE;

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-line mt-auto">
      {visible.map((c) => (
        <Chip key={c.label} label={c.label} className={c.cls} />
      ))}
      {overflow > 0 && (
        <Chip label={`+${overflow}`} className="bg-surface-soft border-line text-ink-soft" />
      )}
    </div>
  );
}

// ─── Thành phần PostCard ──────────────────────────────────────────────────────

interface PostCardProps {
  item: PostCardData;
  variant?: 'default' | 'lead' | 'headline';
}

export default function PostCard({ item, variant = 'default' }: PostCardProps) {
  const [whatToDoOpen, setWhatToDoOpen] = useState(false);
  const [alreadyClickedOpen, setAlreadyClickedOpen] = useState(false);
  const [richOpen, setRichOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const isNews = item.postType === 'news';
  const isLead = variant === 'lead';
  const isHeadline = variant === 'headline';
  const domain = item.url ? getDomain(item.url) : null;
  const meta = TYPE_META[item.postType];

  const categoryKey = item.category?.toLowerCase() ?? '';
  const whatToDoSteps = CATEGORY_GUIDANCE[categoryKey] ?? CATEGORY_GUIDANCE.default;
  const whatToDoHeading = item.category
    ? `Nếu bạn nhận được thông điệp lừa đảo dạng ${item.category}:`
    : 'Nếu bạn nhận được thông điệp đáng ngờ loại này:';

  const showSummary = !isHeadline;
  const showTags = !isHeadline;
  const mediaH = isLead ? 'h-52' : isHeadline ? 'h-20' : 'h-36';

  const card = (
    <article
      id={item.id}
      className={`flex ${
        isHeadline ? 'flex-row' : 'flex-col'
      } card overflow-hidden transition-colors duration-200`}
      aria-label={item.title}
    >
      {/* ── Khu vực hình ảnh ──────────────────────────────────────────── */}
      <div
        className={`relative ${
          isHeadline ? 'w-24 shrink-0' : `${mediaH} shrink-0`
        } bg-surface-soft overflow-hidden`}
      >
        {item.imageUrl && !imgError ? (
          <img
            src={item.imageUrl}
            alt=""
            aria-hidden="true"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <MediaIcon postType={item.postType} />
        )}
        <div className="absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-surface/80 to-transparent pointer-events-none" />
      </div>

      {/* ── Nội dung thẻ ──────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 p-4 gap-2 min-w-0">
        <h3
          className={`font-bold text-ink leading-snug ${
            isLead ? 'text-xl line-clamp-2' : isHeadline ? 'text-sm line-clamp-2' : 'text-base line-clamp-2'
          }`}
        >
          {item.title}
        </h3>

        <p className="text-xs text-ink-soft leading-relaxed">
          {isNews ? (
            <>
              {item.source && <span>{item.source} &middot; </span>}
              <span>{timeAgo(item.date)}</span>
              {domain && <span> &middot; {domain}</span>}
            </>
          ) : (
            <>
              <span className={meta.color}>{meta.label}</span>
              {item.estReadMins && <span> &middot; {item.estReadMins} phút đọc</span>}
              {item.difficulty && <span> &middot; {item.difficulty}</span>}
              {item.lastReviewedAt && <span> &middot; Cập nhật {item.lastReviewedAt}</span>}
            </>
          )}
        </p>

        {showSummary && (
          <p className="text-ink-soft text-sm leading-relaxed line-clamp-3">
            {item.summary}
          </p>
        )}

        {showTags && <TagRow item={item} />}

        {!isHeadline && (
          <div className="flex flex-wrap gap-2 mt-3">
            {isNews ? (
              <>
                {item.url && (
                  <div className="flex flex-col gap-0.5">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-brand hover:bg-brand-dark text-white text-xs font-semibold px-3 py-2 rounded-lg transition-all duration-200 min-h-11"
                    >
                      Đọc bài viết gốc
                      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                    </a>
                    {domain && (
                      <span className="text-xs text-ink-soft pl-0.5">↗ {domain}</span>
                    )}
                  </div>
                )}
                <button
                  onClick={() => setWhatToDoOpen((o) => !o)}
                  aria-expanded={whatToDoOpen}
                  className="inline-flex items-center gap-1.5 bg-surface-soft border border-line text-ink-soft hover:text-ink hover:bg-surface-soft text-xs font-semibold px-3 py-2 rounded-lg transition-all duration-200 min-h-11"
                >
                  Cần làm gì?
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-200 ${whatToDoOpen ? 'rotate-180' : ''}`}>
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
              </>
            ) : item.richContent ? (
              <button
                onClick={() => setRichOpen((o) => !o)}
                aria-expanded={richOpen}
                className="inline-flex items-center gap-1.5 border border-teal-200 text-teal-700 hover:bg-teal-100 text-xs font-semibold px-3 py-2 rounded-lg transition-all duration-200 min-h-11"
              >
                Mở hướng dẫn
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-200 ${richOpen ? 'rotate-180' : ''}`}>
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            ) : null}
          </div>
        )}

        {whatToDoOpen && (
          <div className="border-t border-line pt-3 mt-1 space-y-2">
            <p className="text-xs font-semibold text-ink-soft">{whatToDoHeading}</p>
            <ol className="space-y-1.5" aria-label="Các bước cần thực hiện">
              {whatToDoSteps.map((step) => (
                <li key={step.n} className="flex items-start gap-2">
                  <span className="shrink-0 w-5 h-5 rounded-full bg-blue-50 border border-blue-200 text-brand text-xs font-bold flex items-center justify-center mt-0.5">
                    {step.n}
                  </span>
                  <span className="text-ink-soft text-xs leading-relaxed">{step.text}</span>
                </li>
              ))}
            </ol>
            <button
              onClick={() => setAlreadyClickedOpen((o) => !o)}
              aria-expanded={alreadyClickedOpen}
              className="flex items-center gap-1.5 text-xs text-yellow-700 font-semibold hover:text-yellow-700 transition-colors min-h-11"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-200 ${alreadyClickedOpen ? 'rotate-180' : ''}`}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
              Tôi đã lỡ bấm vào — xử lý ngay?
            </button>
            {alreadyClickedOpen && (
              <ol className="space-y-1.5 pl-2 border-l-2 border-yellow-200">
                {[
                  'Bình tĩnh nhưng hành động ngay lập tức.',
                  'Ngắt kết nối internet (tắt Wi-Fi/4G hoặc rút dây mạng) để ngăn mã độc truyền dữ liệu.',
                  'Đổi mật khẩu các tài khoản đã nhập thông tin — thực hiện trên một thiết bị khác đáng tin cậy.',
                  'Bật xác thực hai yếu tố (2FA/MFA) ngay lập tức.',
                  'Quét toàn bộ thiết bị bằng phần mềm diệt virus uy tín.',
                  'Liên hệ ngay ngân hàng để khóa thẻ/tài khoản nếu đã cung cấp thông tin tài chính.',
                  'Trình báo sự việc tới cơ quan công an gần nhất hoặc cổng canhbao.khonggianmang.vn.',
                ].map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-yellow-50 border border-yellow-200 text-yellow-700 text-xs font-bold flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-ink-soft text-xs leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {richOpen && item.richContent && (
          <div className="border-t border-line pt-3 mt-1 text-ink-soft text-sm leading-relaxed">
            {item.richContent}
          </div>
        )}
      </div>
    </article>
  );

  if (isHeadline && item.url) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20 rounded-xl"
      >
        {card}
      </a>
    );
  }

  return card;
}
