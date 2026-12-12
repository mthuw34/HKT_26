import { useState, useMemo } from 'react';
import PostCard, {
  type PostCardData,
  type PostType,
  type RiskLevel,
} from '../components/PostCard';
import { useLiveNews } from '../lib/useLiveNews';

// ---------------------------------------------------------------------------
// Tin tức dự phòng: chỉ hiển thị khi chưa kết nối được API /api/news
// (tin trực tiếp được backend lấy từ RSS các báo chính thống và tự cập nhật)
// ---------------------------------------------------------------------------

const NEWS_ITEMS: PostCardData[] = [
  {
    id: '1',
    postType: 'news',
    title: 'Mạo danh công đoàn, tung deepfake lừa công nhân nhận hỗ trợ Tết',
    summary:
      'Công an Hà Nội cảnh báo các đối tượng giả mạo công đoàn, rao vé tàu xe và trợ cấp về quê miễn phí dịp Tết, thậm chí dùng video deepfake để tạo lòng tin rồi chiếm đoạt tiền của người lao động.',
    source: 'VTV',
    url: 'https://vtv.vn/mao-danh-cong-doan-tung-deepfake-lua-cong-nhan-nhan-ho-tro-tet-100261208050613605.htm',
    date: '2026-12-08T08:56:00+07:00',
    category: 'Deepfake & AI',
    risk: 'High',
    isFeatured: true,
    imageUrl: 'https://cdn-images.vtv.vn/fb_thumb_bn/66349b6076cb4dee98746cf1/2026/12/07/screenshot-2026-12-08-050426-87986509328057662654660-37774679227989586029741.png',
    tags: ['deepfake', 'mạo-danh', 'tết', 'người-lao-động'],
  },
  {
    id: '2',
    postType: 'news',
    title: 'Cảnh báo bẫy tiền thưởng, nhận hoa hồng từ ngân hàng',
    summary:
      'Ngoài tin nhắn giả danh ngân hàng báo trúng thưởng, hoàn tiền hay đổi điểm, kẻ gian còn chèn tin nhắn giả vào ngay luồng SMS thật của ngân hàng để người nhận mất cảnh giác.',
    source: 'Thanh Niên',
    url: 'https://thanhnien.vn/canh-bao-bay-tien-thuong-nhan-hoa-hong-tu-ngan-hang-185261125200239062.htm',
    date: '2026-11-26T06:00:00+07:00',
    category: 'Tin nhắn SMS',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://images2.thanhnien.vn/zoom/1200_630/528068263637045248/2026/11/25/h-giac-voi-nhung-cuoc-goi-tin-nhan-tri-an-trung-thuong-hoan-tien-cuoi-namanh-quang-thuan-tao-bang-ai-17956114962281969232618-0-50-576-972-crop-17956115099991746329717.jpg',
    tags: ['giả-mạo-ngân-hàng', 'sms-brandname', 'điểm-thưởng'],
  },
  {
    id: '3',
    postType: 'news',
    title: 'Bố mẹ muốn chuyển 700 triệu đồng cho kẻ lạ, đuổi con vì sợ lộ "chuyên án"',
    summary:
      'Một cặp vợ chồng ở Hà Tĩnh bị kẻ giả danh công an đe doạ qua điện thoại và suýt chuyển 700 triệu đồng tiền tiết kiệm. Đối tượng dặn giữ bí mật "chuyên án" nên người bố còn đuổi con gái khi bị khuyên can.',
    source: 'Dân trí',
    url: 'https://dantri.com.vn/phap-luat/bo-me-muon-chuyen-700-trieu-dong-cho-ke-la-duoi-con-vi-so-lo-chuyen-an-20261125093842075.htm',
    date: '2026-11-25T09:59:31+07:00',
    category: 'Cuộc gọi mạo danh',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://cdnphoto.dantri.com.vn/wj5Rq-DpERHkq4sDH2EVMY5J7_k=/zoom/1200_630/2026/11/25/dao2-cropped-1795574038341.jpg',
    tags: ['giả-danh-công-an', 'người-cao-tuổi', 'chuyển-tiền'],
  },
  {
    id: '4',
    postType: 'news',
    title: 'Cảnh báo chiêu nhắn tin lừa đảo nhưng chèn vào luồng tin nhắn của ngân hàng',
    summary:
      'Tin nhắn mời hưởng hoa hồng, đổi điểm thưởng kèm đường link không mới, nhưng nay kẻ gian dùng công nghệ để tin giả hiện chung luồng với tin nhắn chính thức của ngân hàng. Ngân hàng không gửi SMS có đường link cho khách hàng.',
    source: 'Tuổi Trẻ',
    url: 'https://tuoitre.vn/canh-bao-chieu-nhan-tin-lua-dao-nhung-chen-vao-luong-tin-nhan-cua-ngan-hang-100261122121836949.htm',
    date: '2026-11-22T20:17:00+07:00',
    category: 'Tin nhắn SMS',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://cdn2.tuoitre.vn/zoom/1200_630/471584752817336320/2026/11/22/1795324188532191102112990775327738560378301743084117b80a55f05931ab058f471373de0853d-17953244034211579541449-0-0-631-1206-crop-17953245383601162259788.jpg',
    tags: ['sms-giả-mạo', 'đường-link-lạ', 'ngân-hàng'],
  },
  {
    id: '5',
    postType: 'news',
    title: 'Bẫy lừa đảo từ mua hàng qua mạng',
    summary:
      'Đầu tháng 10/2026, cơ quan chức năng liên tục cảnh báo các thủ đoạn lừa đảo khi mua hàng trực tuyến. Chỉ sau vài thao tác theo hướng dẫn của kẻ gian, nhiều người có thể mất sạch tiền trong tài khoản.',
    source: 'Thanh Niên',
    url: 'https://thanhnien.vn/bay-lua-dao-tu-mua-hang-qua-mang-185261016203813573.htm',
    date: '2026-10-17T06:00:00+07:00',
    category: 'Mua bán online',
    risk: 'Medium',
    isFeatured: false,
    imageUrl: 'https://images2.thanhnien.vn/zoom/1200_630/528068263637045248/2026/10/16/1-online-1792157664702963002165-5-0-645-1024-crop-179215770840024019362.jpg',
    tags: ['mua-hàng-online', 'giao-hàng', 'chiếm-đoạt-tài-khoản'],
  },
  {
    id: '6',
    postType: 'news',
    title: 'Cảnh giác thủ đoạn giả danh Công an hướng dẫn thủ tục hành chính',
    summary:
      'Công an xã Cẩm Trung (Hà Tĩnh) kịp thời ngăn một người dân mắc bẫy cuộc gọi giả danh cán bộ công an "hướng dẫn" làm thủ tục hành chính, vốn là cái cớ để dụ cài ứng dụng lạ và chiếm đoạt tiền.',
    source: 'VTV',
    url: 'https://vtv.vn/canh-giac-thu-doan-gia-danh-cong-an-huong-dan-thu-tuc-hanh-chinh-100260930143109936.htm',
    date: '2026-09-30T15:14:00+07:00',
    category: 'Cuộc gọi mạo danh',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://cdn-images.vtv.vn/fb_thumb_bn/66349b6076cb4dee98746cf1/2026/09/30/articles-20260929105758-a4f6cd32-59ee-474a-bd73-02b6c3e3ec26-edited-image-07621136698931321021418-90652969071600091577560.png',
    tags: ['giả-danh-công-an', 'thủ-tục-hành-chính', 'cuộc-gọi'],
  },
  {
    id: '7',
    postType: 'news',
    title: 'Hàng loạt chiêu trò lừa đảo trực tuyến mới',
    summary:
      'Tội phạm mạng dùng AI tạo hình ảnh giả người quen để mượn tiền, gửi tin nhắn "phạt nguội" giả, giả danh cơ quan bảo hiểm… Người dân cần thận trọng cả với cuộc gọi, tin nhắn, không chỉ đường link lạ.',
    source: 'Thanh Niên',
    url: 'https://thanhnien.vn/hang-loat-chieu-tro-lua-dao-truc-tuyen-moi-185260915184444746.htm',
    date: '2026-09-16T06:00:00+07:00',
    category: 'Deepfake & AI',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://images2.thanhnien.vn/zoom/1200_630/528068263637045248/2026/9/15/a1-1789472503574322201826-76-0-933-1371-crop-1789472524071986489887.jpg',
    tags: ['ai', 'phạt-nguội', 'giả-danh-bảo-hiểm'],
  },
  {
    id: '8',
    postType: 'news',
    title: 'Nâng cao cảnh giác trước 25 kịch bản lừa đảo trên không gian mạng năm 2026',
    summary:
      'Công an tổng hợp 25 kịch bản lừa đảo phổ biến: từ giả danh công an, ngân hàng đến dùng AI, deepfake và mã QR độc hại, kèm khuyến cáo để người dân nhận diện.',
    source: 'VTV',
    url: 'https://vtv.vn/nang-cao-canh-giac-truoc-25-kich-ban-lua-dao-tren-khong-gian-mang-nam-2026-100260908163954854.htm',
    date: '2026-09-08T20:01:00+07:00',
    category: 'Tổng hợp thủ đoạn',
    risk: 'Medium',
    isFeatured: false,
    imageUrl: 'https://cdn-images.vtv.vn/fb_thumb_bn/66349b6076cb4dee98746cf1/2026/09/08/lua--ao-qua-mang-96942771471324177554736-04424054277352163626544.png',
    tags: ['kịch-bản-lừa-đảo', 'mã-qr', 'deepfake'],
  },
  {
    id: '9',
    postType: 'news',
    title: 'Công an Quảng Ninh cảnh báo lừa đảo bằng tin nhắn điểm thưởng',
    summary:
      'Kẻ gian mạo danh ngân hàng gửi SMS báo điểm thưởng sắp hết hạn, dụ người dân bấm vào đường link giả để đánh cắp thông tin đăng nhập và chiếm đoạt tiền trong tài khoản.',
    source: 'Dân trí',
    url: 'https://dantri.com.vn/phap-luat/cong-an-quang-ninh-canh-bao-lua-dao-bang-tin-nhan-diem-thuong-20260827214657290.htm',
    date: '2026-08-27T22:00:59+07:00',
    category: 'Tin nhắn SMS',
    risk: 'Medium',
    isFeatured: false,
    imageUrl: 'https://cdnphoto.dantri.com.vn/zYDIzRegH77OhuOEKUpEpPMWqRE=/zoom/1200_630/2026/08/27/tin-nhan-lua-dao-edited-cropped-1787842555583.jpg',
    tags: ['điểm-thưởng', 'website-giả', 'ngân-hàng'],
  },
  {
    id: '10',
    postType: 'news',
    title: 'Thủ đoạn lừa đảo giả mạo tuyển người mẫu, diễn viên... trên mạng xã hội',
    summary:
      'Lợi dụng kỳ nghỉ hè và sức hút của World Cup 2026, các đối tượng dựng chương trình tuyển dụng giả, từng bước dẫn dụ học sinh, sinh viên đóng phí xác minh, đặt cọc rồi chiếm đoạt.',
    source: 'Dân trí',
    url: 'https://dantri.com.vn/cong-nghe/thu-doan-lua-dao-gia-mao-tuyen-nguoi-mau-dien-vien-tren-mang-xa-hoi-20260608122849281.htm',
    date: '2026-06-08T14:07:00+07:00',
    category: 'Việc làm online',
    risk: 'Medium',
    isFeatured: false,
    imageUrl: 'https://cdnphoto.dantri.com.vn/C21Iga0C5ZZ3YHfSWM-nxQV80I4=/zoom/1200_630/2026/06/08/image19-cropped-1780896303407.jpg',
    tags: ['tuyển-dụng-giả', 'học-sinh-sinh-viên', 'đặt-cọc'],
  },
];

// ---------------------------------------------------------------------------
// Tài liệu & Kiến thức phòng chống lừa đảo
// ---------------------------------------------------------------------------

const RESOURCE_POSTS: PostCardData[] = [
  {
    id: 'r1',
    postType: 'guide',
    title: 'Cách nhận diện lừa đảo trong 1 phút: kiểm tra người gửi, đường link và ý định',
    summary:
      'Quy trình từng bước giúp đánh giá nhanh tin nhắn/email đáng ngờ: xác minh kênh gửi, kiểm tra tên miền an toàn, nhận diện chiêu trò tạo áp lực khẩn cấp và kiểm chứng qua kênh chính thức.',
    category: 'Nhận thức',
    tags: ['phishing', 'kỹ-thuật-xã-hội', 'đường-link', 'xác-minh'],
    estReadMins: 8,
    lastReviewedAt: '2026-02-15',
    richContent: null,
  },
  {
    id: 'r2',
    postType: 'checklist',
    title: 'Checklist kiểm tra link an toàn cho email, tin nhắn SMS và mã QR',
    summary:
      'Danh sách kiểm tra thực tế trước khi bấm, quét mã hoặc bỏ qua: xem trước tên miền, cảnh giác tên miền gần giống (lookalike), tránh link rút gọn và ưu tiên mở ứng dụng/trang chủ chính thức.',
    category: 'Phòng ngừa',
    tags: ['đường-link', 'qr-code', 'smishing', 'quishing'],
    estReadMins: 5,
    lastReviewedAt: '2026-01-28',
    richContent: null,
  },
  {
    id: 'r3',
    postType: 'guide',
    title: 'Cẩm nang phòng chống lừa đảo email doanh nghiệp (BEC) cho nhóm nhỏ',
    summary:
      'Giải thích các mô thức BEC phổ biến (giả hóa đơn, đổi số tài khoản thanh toán, đổi tài khoản nhận lương) và biện pháp ngăn chặn: xác minh ngoài luồng, kiểm soát phê duyệt chuyển tiền và bật MFA.',
    category: 'Phòng ngừa',
    tags: ['bec', 'giả-mạo-hóa-đơn', 'xác-minh', 'mfa'],
    estReadMins: 10,
    lastReviewedAt: '2025-12-05',
    richContent: null,
  },
  {
    id: 'r4',
    postType: 'checklist',
    title: 'Nếu bạn đã lỡ bấm link hoặc nhập thông tin: checklist xử lý khẩn cấp',
    summary:
      'Thứ tự ưu tiên xử lý sự cố cho cá nhân: ngắt mạng, đổi mật khẩu, đăng xuất mọi phiên, bật xác thực 2 lớp, gọi ngân hàng khóa thẻ/tài khoản và lưu bằng chứng để trình báo.',
    category: 'Phòng ngừa',
    tags: ['ứng-phó-sự-cố', 'chiếm-tài-khoản', 'mật-khẩu', 'báo-cáo'],
    estReadMins: 6,
    lastReviewedAt: '2025-11-22',
    richContent: null,
  },
  {
    id: 'r5',
    postType: 'case_study',
    title: 'Tình huống thực tế: Lừa đảo SMS thu phí/giao hàng và chiêu "trả lời Y để mở link"',
    summary:
      'Phân tích cách tin nhắn đòi phí giao hàng tạo cảm giác khẩn cấp, lừa người dùng nhắn lại để kích hoạt đường link trên điện thoại rồi dẫn vào trang đánh cắp thẻ thanh toán.',
    category: 'Tình huống thực tế',
    tags: ['smishing', 'di-động', 'khẩn-cấp', 'thẻ-ngân-hàng'],
    estReadMins: 9,
    lastReviewedAt: '2025-08-30',
    richContent: null,
  },
  {
    id: 'r6',
    postType: 'case_study',
    title: 'Tình huống thực tế: Cuộc gọi giả danh (Vishing) kết hợp đánh cắp mã OTP',
    summary:
      'Giải thích cách kẻ lừa đảo kết hợp giả mạo số hiển thị, thông báo giả và kịch bản thúc giục trực tiếp qua điện thoại để moi mã OTP chiếm đoạt tài khoản, cùng nguyên tắc "cúp máy gọi lại".',
    category: 'Tình huống thực tế',
    tags: ['vishing', 'otp', 'giả-mạo-số', 'chiếm-tài-khoản'],
    estReadMins: 12,
    lastReviewedAt: '2025-10-18',
    richContent: null,
  },
  {
    id: 'r7',
    postType: 'stats',
    title: 'Các chỉ số chống lừa đảo quan trọng: tỷ lệ bấm link, lộ mật khẩu và thời gian báo cáo',
    summary:
      'Hướng dẫn ngắn gọn cho chương trình nâng cao nhận thức: cần đo lường chỉ số nào, đọc xu hướng ra sao và yếu tố nào dự báo chính xác nguy cơ bị xâm nhập thực tế.',
    category: 'Thống kê',
    tags: ['chỉ-số', 'đào-tạo-nhận-thức', 'báo-cáo', 'rủi-ro'],
    estReadMins: 6,
    lastReviewedAt: '2026-02-01',
    richContent: null,
  },
];


const ALL_CONTENT_TYPES: { type: PostType; label: string }[] = [
  { type: 'news', label: 'Tin tức' },
  { type: 'guide', label: 'Hướng dẫn' },
  { type: 'checklist', label: 'Checklist' },
  { type: 'case_study', label: 'Tình huống' },
  { type: 'stats', label: 'Thống kê' },
];

const LEARN_TYPES = ALL_CONTENT_TYPES
  .map((c) => c.type)
  .filter((t): t is PostType => t !== 'news');

/** Số tin hiển thị thêm mỗi lần bấm "Xem thêm". */
const PAGE_SIZE = 12;

function formatClock(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

const ALL_RISKS: RiskLevel[] = ['High', 'Medium', 'Low'];

const RISK_FILTER_LABELS: Record<RiskLevel, string> = {
  High: 'Nguy cơ cao',
  Medium: 'Nguy cơ trung bình',
  Low: 'Nguy cơ thấp',
};

const RISK_ORDER: Record<string, number> = { High: 0, Medium: 1, Low: 2 };

function isWithinTimeRange(date: string | undefined, range: string): boolean {
  if (range === 'all' || !date) return true;
  const cutoff: Record<string, number> = { '24h': 86400000, '7d': 604800000, '30d': 2592000000 };
  return Date.now() - new Date(date).getTime() <= (cutoff[range] ?? Infinity);
}

type SortBy = 'newest' | 'highest-risk' | 'recommended' | 'recently-updated' | 'shortest-read';
const LEARN_SORT_VALUES: SortBy[] = ['recommended', 'recently-updated', 'shortest-read'];
const SORT_OPTIONS: Record<'all' | 'news' | 'learn', { value: SortBy; label: string }[]> = {
  all: [
    { value: 'newest', label: 'Mới nhất trước' },
    { value: 'highest-risk', label: 'Nguy cơ cao nhất' },
  ],
  news: [
    { value: 'newest', label: 'Mới nhất trước' },
    { value: 'highest-risk', label: 'Nguy cơ cao nhất' },
  ],
  learn: [
    { value: 'recommended', label: 'Đề xuất' },
    { value: 'recently-updated', label: 'Cập nhật gần đây' },
    { value: 'shortest-read', label: 'Đọc nhanh nhất' },
  ],
};

function Chevron({ open, className = '' }: { open: boolean; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''} ${className}`}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export default function Awareness() {
  const [search, setSearch] = useState('');
  const [riskFilters, setRiskFilters] = useState<Set<RiskLevel>>(new Set());
  const [categoryFilters, setCategoryFilters] = useState<Set<string>>(new Set());
  const [contentTypeFilters, setContentTypeFilters] = useState<Set<PostType>>(new Set());
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortBy>('newest');

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [guidanceOpen, setGuidanceOpen] = useState(true);
  const [alreadyClickedOpen, setAlreadyClickedOpen] = useState(false);

  // Tin trực tiếp từ backend; nếu chưa có thì dùng danh sách dự phòng
  const liveNews = useLiveNews();
  const hasLiveItems = liveNews.items !== null && liveNews.items.length > 0;
  // Có tin từ lần trước nhưng lần làm mới gần nhất bị lỗi → không gọi là "trực tiếp"
  const isStale = hasLiveItems && liveNews.error !== null;
  const isLive = hasLiveItems && !isStale;
  const newsItems = hasLiveItems ? liveNews.items! : NEWS_ITEMS;
  const allPosts = useMemo(() => [...newsItems, ...RESOURCE_POSTS], [newsItems]);
  const allCategories = useMemo(
    () => Array.from(new Set(newsItems.map((i) => i.category).filter(Boolean))) as string[],
    [newsItems],
  );
  const okSources = Array.from(new Set(liveNews.sources.filter((s) => s.ok && s.count > 0).map((s) => s.name)));

  const viewMode: 'all' | 'news' | 'learn' =
    contentTypeFilters.size === 0
      ? 'all'
      : contentTypeFilters.size === 1 && contentTypeFilters.has('news')
        ? 'news'
        : !contentTypeFilters.has('news')
          ? 'learn'
          : 'all';

  const filteredItems = useMemo(() => {
    let items = allPosts.filter((item) => {
      if (contentTypeFilters.size > 0 && !contentTypeFilters.has(item.postType)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          (item.source?.toLowerCase().includes(q) ?? false) ||
          (item.category?.toLowerCase().includes(q) ?? false);
        if (!hit) return false;
      }
      if (riskFilters.size > 0 && item.risk && !riskFilters.has(item.risk)) return false;
      if (categoryFilters.size > 0 && item.category && !categoryFilters.has(item.category))
        return false;
      if (item.postType === 'news' && !isWithinTimeRange(item.date, timeRange)) return false;
      return true;
    });
    if (sortBy === 'highest-risk') {
      items = [...items].sort(
        (a, b) => (RISK_ORDER[a.risk ?? ''] ?? 3) - (RISK_ORDER[b.risk ?? ''] ?? 3)
      );
    } else if (sortBy === 'recently-updated') {
      items = [...items].sort((a, b) =>
        (b.lastReviewedAt ?? '').localeCompare(a.lastReviewedAt ?? '')
      );
    } else if (sortBy === 'shortest-read') {
      items = [...items].sort((a, b) => (a.estReadMins ?? 999) - (b.estReadMins ?? 999));
    } else if (sortBy === 'newest') {
      // Tin tức xếp trước, mới nhất lên đầu; tài liệu giữ nguyên thứ tự
      items = [...items].sort((a, b) => {
        const ta = a.postType === 'news' ? 0 : 1;
        const tb = b.postType === 'news' ? 0 : 1;
        if (ta !== tb) return ta - tb;
        if (ta === 0) return (b.date ?? '').localeCompare(a.date ?? '');
        return 0;
      });
    }
    return items;
  }, [allPosts, search, riskFilters, categoryFilters, contentTypeFilters, timeRange, sortBy]);

  const toggleContentType = (t: PostType) =>
    setContentTypeFilters((prev) => {
      const next = new Set(prev);
      if (next.has(t)) {
        next.delete(t);
      } else {
        next.add(t);
      }
      return next;
    });

  const setNewsView = () => {
    setContentTypeFilters(new Set<PostType>(['news']));
    if (LEARN_SORT_VALUES.includes(sortBy)) setSortBy('newest');
  };
  const setLearnView = () => {
    setContentTypeFilters(new Set(LEARN_TYPES));
    setSortBy('recommended');
  };
  const setAllView = () => {
    setContentTypeFilters(new Set<PostType>());
    if (LEARN_SORT_VALUES.includes(sortBy)) setSortBy('newest');
  };

  const toggleRisk = (r: RiskLevel) =>
    setRiskFilters((prev) => {
      const next = new Set(prev);
      if (next.has(r)) {
        next.delete(r);
      } else {
        next.add(r);
      }
      return next;
    });

  const toggleCategory = (c: string) =>
    setCategoryFilters((prev) => {
      const next = new Set(prev);
      if (next.has(c)) {
        next.delete(c);
      } else {
        next.add(c);
      }
      return next;
    });

  const resetFilters = () => {
    setSearch('');
    setRiskFilters(new Set());
    setCategoryFilters(new Set());
    setContentTypeFilters(new Set());
    setTimeRange('all');
    setSortBy('newest');
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    riskFilters.size > 0 ||
    categoryFilters.size > 0 ||
    contentTypeFilters.size > 0 ||
    timeRange !== 'all' ||
    sortBy !== 'newest';

  const topNewsFiltered = filteredItems.filter((i) => i.postType === 'news');
  const leadStory = topNewsFiltered.find((n) => n.isFeatured) ?? topNewsFiltered[0] ?? null;
  const headlineStories = topNewsFiltered.filter((n) => n.id !== leadStory?.id).slice(0, 2);
  const topStoryIds = new Set(
    [leadStory?.id, ...headlineStories.map((h) => h.id)].filter(Boolean) as string[]
  );
  const allGridItems =
    viewMode === 'learn'
      ? filteredItems
      : filteredItems.filter((i) => !topStoryIds.has(i.id));

  // Phân trang "Xem thêm": tự về trang đầu khi bộ lọc thay đổi
  const filterKey = [search, [...riskFilters], [...categoryFilters], [...contentTypeFilters], timeRange, sortBy].join('|');
  const [paging, setPaging] = useState({ key: filterKey, count: PAGE_SIZE });
  const visibleCount = paging.key === filterKey ? paging.count : PAGE_SIZE;
  const gridItems = allGridItems.slice(0, visibleCount);
  const showMore = () => setPaging({ key: filterKey, count: visibleCount + PAGE_SIZE });

  return (
    <div>
      {/* ── Đầu trang (tiêu đề trang nằm ở TopBar) ───────────────────────── */}
      <header className="mb-6">
        <div className="flex flex-wrap items-start justify-end gap-4">

          <button
            onClick={() => setHelpOpen((o) => !o)}
            aria-expanded={helpOpen}
            className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold px-4 py-3 rounded-lg transition-all duration-200 min-h-11"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Cần hỗ trợ khẩn cấp?
            <Chevron open={helpOpen} />
          </button>
        </div>

        {helpOpen && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-5">
            <p className="text-base font-semibold text-red-700 mb-3">
              Nếu bạn nghi ngờ vừa nhận hoặc đã lỡ tương tác với tin nhắn lừa đảo:
            </p>
            <ol className="space-y-3">
              {[
                'Dừng lại ngay — không bấm thêm bất kỳ đường link nào và không cung cấp thêm thông tin hay mã OTP.',
                'Đổi mật khẩu ngay cho các tài khoản bạn đã nhập thông tin — ưu tiên thực hiện trên một thiết bị khác.',
                'Gọi ngay tổng đài ngân hàng để khóa thẻ/tài khoản nếu đã cung cấp thông tin thanh toán hoặc chuyển khoản.',
                'Phản ánh tới đầu số 156/5656, cổng canhbao.khonggianmang.vn hoặc trình báo cơ quan công an gần nhất.',
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-red-50 border border-red-200 text-red-700 text-sm font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-ink-soft text-base leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </header>

      {/* ── Bố cục 2 cột: thanh lọc bên trái + nội dung chính ──────────── */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* ── THANH LỌC BÊN TRÁI ──────────────────────────────────────── */}
        <aside aria-label="Bộ lọc bài viết" className="w-full md:w-64 shrink-0">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            aria-expanded={sidebarOpen}
            aria-controls="sidebar-filters"
            className="md:hidden w-full flex items-center justify-between card px-4 py-3 text-ink-soft font-semibold text-base mb-2 min-h-11"
          >
            <span className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="8" y1="12" x2="20" y2="12" />
                <line x1="12" y1="18" x2="20" y2="18" />
              </svg>
              Bộ lọc
              {hasActiveFilters && (
                <span className="text-xs bg-blue-50 text-brand border border-blue-200 px-1.5 py-0.5 rounded-full">
                  Đang lọc
                </span>
              )}
            </span>
            <Chevron open={sidebarOpen} />
          </button>

          <div
            id="sidebar-filters"
            className={`${sidebarOpen ? 'block' : 'hidden'} md:block card p-5 space-y-6`}
          >
            {/* Tìm kiếm */}
            <div>
              <label htmlFor="awareness-search" className="block text-sm font-semibold text-ink-soft mb-2">
                Tìm kiếm
              </label>
              <input
                id="awareness-search"
                type="search"
                placeholder="Từ khóa, nguồn, danh mục…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-2.5 bg-surface-soft border border-line rounded-lg text-ink-soft placeholder-ink-soft focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all text-base min-h-11"
              />
            </div>

            {/* Loại nội dung */}
            <fieldset>
              <legend className="text-sm font-semibold text-ink-soft mb-2">Loại nội dung</legend>
              <div className="space-y-1">
                {ALL_CONTENT_TYPES.map(({ type, label }) => (
                  <label key={type} className="flex items-center gap-2.5 cursor-pointer min-h-11">
                    <input
                      type="checkbox"
                      checked={contentTypeFilters.has(type)}
                      onChange={() => toggleContentType(type)}
                      className="w-4 h-4 rounded border-line bg-surface-soft accent-brand"
                    />
                    <span className="text-ink-soft text-base">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Mức độ rủi ro */}
            {viewMode !== 'learn' && (
              <fieldset>
                <legend className="text-sm font-semibold text-ink-soft mb-2">Mức độ rủi ro</legend>
                <div className="space-y-1">
                  {ALL_RISKS.map((r) => (
                    <label key={r} className="flex items-center gap-2.5 cursor-pointer min-h-11">
                      <input
                        type="checkbox"
                        checked={riskFilters.has(r)}
                        onChange={() => toggleRisk(r)}
                        className="w-4 h-4 rounded border-line bg-surface-soft accent-brand"
                      />
                      <span className="text-ink-soft text-base">{RISK_FILTER_LABELS[r]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Danh mục */}
            {allCategories.length > 0 && (
              <fieldset>
                <legend className="text-sm font-semibold text-ink-soft mb-2">Danh mục</legend>
                <div className="space-y-1">
                  {allCategories.map((cat) => (
                    <label key={cat} className="flex items-center gap-2.5 cursor-pointer min-h-11">
                      <input
                        type="checkbox"
                        checked={categoryFilters.has(cat)}
                        onChange={() => toggleCategory(cat)}
                        className="w-4 h-4 rounded border-line bg-surface-soft accent-brand"
                      />
                      <span className="text-ink-soft text-base">{cat}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Khoảng thời gian */}
            {viewMode !== 'learn' && (
              <fieldset>
                <legend className="text-sm font-semibold text-ink-soft mb-2">Khoảng thời gian</legend>
                <div className="space-y-1">
                  {(
                    [
                      ['all', 'Tất cả thời gian'],
                      ['24h', '24 giờ qua'],
                      ['7d', '7 ngày qua'],
                      ['30d', '30 ngày qua'],
                    ] as const
                  ).map(([val, label]) => (
                    <label key={val} className="flex items-center gap-2.5 cursor-pointer min-h-11">
                      <input
                        type="radio"
                        name="timeRange"
                        value={val}
                        checked={timeRange === val}
                        onChange={() => setTimeRange(val)}
                        className="w-4 h-4 border-line bg-surface-soft accent-brand"
                      />
                      <span className="text-ink-soft text-base">{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Sắp xếp */}
            <div>
              <label htmlFor="sort-select" className="block text-sm font-semibold text-ink-soft mb-2">
                Sắp xếp theo
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                className="w-full px-3 py-2.5 bg-surface-soft border border-line rounded-lg text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand text-base min-h-11"
              >
                {SORT_OPTIONS[viewMode].map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Đặt lại bộ lọc */}
            <button
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="w-full py-3 rounded-lg bg-surface-soft border border-line text-ink-soft hover:text-ink hover:bg-surface-soft font-semibold text-base transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed min-h-11"
            >
              Đặt lại tất cả bộ lọc
            </button>
          </div>
        </aside>

        {/* ── NỘI DUNG CHÍNH ────────────────────────────────────────────── */}
        <main className="flex-1 min-w-0 space-y-8">
          {/* ── Khung hướng dẫn xử lý ──────────────────────────────────── */}
          <section
            aria-label="Cần làm gì khi nhận được tin nhắn đáng ngờ"
            className="bg-blue-50 border border-blue-200 rounded-xl overflow-hidden"
          >
            <button
              onClick={() => setGuidanceOpen((o) => !o)}
              aria-expanded={guidanceOpen}
              className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-blue-100 transition-colors duration-200 min-h-11"
            >
              <span className="flex items-center gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand shrink-0" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span className="text-base font-bold text-ink">
                  Khi nhận được tin nhắn/email đáng ngờ — bạn cần làm gì?
                </span>
              </span>
              <Chevron open={guidanceOpen} />
            </button>

            {guidanceOpen && (
              <div className="px-5 pb-5 border-t border-blue-200">
                <ol className="mt-4 space-y-3">
                  {[
                    {
                      step: 'Không bấm vào đường link hoặc mở tệp đính kèm.',
                      detail: 'Ngay cả khi thông điệp trông giống thật, tuyệt đối không tương tác với nội dung bên trong.',
                    },
                    {
                      step: 'Không trả lời tin nhắn.',
                      detail: 'Việc phản hồi giúp kẻ xấu xác nhận số điện thoại/email của bạn đang hoạt động và tiếp tục tấn công.',
                    },
                    {
                      step: 'Tự xác minh qua kênh chính thức.',
                      detail: 'Tự gõ địa chỉ trang web chính thức hoặc gọi số tổng đài của tổ chức — không dùng link/số điện thoại trong tin nhắn.',
                    },
                    {
                      step: 'Báo cáo lừa đảo.',
                      detail: 'Dùng nút "Báo cáo spam / lừa đảo" trên điện thoại/email, hoặc phản ánh miễn phí qua đầu số 156 / 5656.',
                    },
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="shrink-0 w-7 h-7 rounded-full bg-blue-50 border border-blue-200 text-brand text-sm font-bold flex items-center justify-center mt-0.5">
                        {i + 1}
                      </span>
                      <div>
                        <span className="text-base font-semibold text-ink">{item.step}</span>
                        <span className="text-ink-soft text-base"> {item.detail}</span>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 border-t border-blue-200 pt-4">
                  <button
                    onClick={() => setAlreadyClickedOpen((o) => !o)}
                    aria-expanded={alreadyClickedOpen}
                    className="flex items-center gap-2 text-base text-yellow-700 font-semibold hover:text-yellow-700 transition-colors min-h-11"
                  >
                    <Chevron open={alreadyClickedOpen} />
                    Tôi đã lỡ bấm vào đường link — phải làm sao?
                  </button>
                  {alreadyClickedOpen && (
                    <ol className="mt-3 space-y-3 pl-2 border-l-2 border-yellow-200">
                      {[
                        'Giữ bình tĩnh nhưng xử lý thật nhanh.',
                        'Ngắt kết nối internet (tắt Wi-Fi/4G hoặc rút dây mạng) để chặn mã độc trao đổi dữ liệu.',
                        'Đổi mật khẩu cho mọi tài khoản đã nhập thông tin — thực hiện trên một thiết bị khác đáng tin cậy.',
                        'Bật xác thực đa yếu tố (2FA/MFA) cho tài khoản ngay lập tức.',
                        'Quét toàn bộ thiết bị bằng phần mềm diệt virus hoặc bảo mật uy tín.',
                        'Liên hệ ngân hàng ngay lập tức nếu bạn đã nhập thông tin thẻ, tài khoản hoặc mã OTP.',
                        'Trình báo sự việc tại cơ quan công an gần nhất hoặc gửi cảnh báo tại canhbao.khonggianmang.vn.',
                      ].map((step, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className="shrink-0 w-7 h-7 rounded-full bg-yellow-50 border border-yellow-200 text-yellow-700 text-sm font-bold flex items-center justify-center mt-0.5">
                            {i + 1}
                          </span>
                          <span className="text-ink-soft text-base leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* ── Trạng thái nguồn tin trực tiếp ─────────────────────────── */}
          {viewMode !== 'learn' && (
            <div className="card flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm" aria-live="polite">
              <span className="flex items-center gap-2 font-semibold text-ink">
                <span className={`relative flex h-2.5 w-2.5 ${isLive ? '' : 'opacity-60'}`}>
                  {isLive && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
                  <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${isLive ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                </span>
                {isLive
                  ? 'Tin trực tiếp'
                  : isStale
                    ? 'Mất kết nối máy chủ tin'
                    : liveNews.loading
                      ? 'Đang tải tin mới…'
                      : 'Đang hiển thị tin lưu sẵn'}
              </span>
              {hasLiveItems ? (
                <span className="text-ink-soft">
                  {isStale ? 'Đang hiển thị ' : ''}
                  {newsItems.length} tin từ {okSources.length > 0 ? okSources.join(', ') : 'các báo chính thống'}
                  {liveNews.updatedAt && <> · {isStale ? 'lần cập nhật cuối' : 'cập nhật lúc'} {formatClock(liveNews.updatedAt)}</>}
                </span>
              ) : (
                !liveNews.loading && liveNews.error && <span className="text-muted">{liveNews.error}</span>
              )}
              <button
                type="button"
                onClick={liveNews.refresh}
                disabled={liveNews.loading}
                className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-soft px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-surface-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={liveNews.loading ? 'animate-spin' : ''} aria-hidden="true">
                  <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                {liveNews.loading ? 'Đang cập nhật' : 'Làm mới'}
              </button>
            </div>
          )}

          {/* ── Tin nổi bật ─────────────────────────────────────────────── */}
          {viewMode !== 'learn' && leadStory && (
            <section aria-label="Tin nổi bật" className="mb-10">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-soft mb-3">
                Tin nổi bật
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className={headlineStories.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
                  <PostCard key={leadStory.id} item={leadStory} variant="lead" />
                </div>
                {headlineStories.length > 0 && (
                  <div className="flex flex-col gap-4">
                    {headlineStories.map((h) => (
                      <PostCard key={h.id} item={h} variant="headline" />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ── Lưới bài viết ───────────────────────────────────────────── */}
          <section aria-label="Cảnh báo lừa đảo và tài liệu học tập">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div role="group" aria-label="Chế độ xem" className="inline-flex flex-wrap gap-1.5 rounded-xl border border-line bg-surface p-1.5 text-sm font-semibold shadow-[var(--shadow-card)]">
                <button
                  onClick={setAllView}
                  aria-pressed={viewMode === 'all'}
                  className={`min-h-10 rounded-lg px-4 py-2 transition-colors duration-200 ${viewMode === 'all' ? 'bg-brand text-white shadow-[0_6px_14px_-6px_rgba(47,99,232,0.7)]' : 'text-ink-soft hover:bg-surface-soft hover:text-ink'}`}
                >
                  Tất cả
                </button>
                <button
                  onClick={setNewsView}
                  aria-pressed={viewMode === 'news'}
                  className={`min-h-10 rounded-lg px-4 py-2 transition-colors duration-200 ${viewMode === 'news' ? 'bg-brand text-white shadow-[0_6px_14px_-6px_rgba(47,99,232,0.7)]' : 'text-ink-soft hover:bg-surface-soft hover:text-ink'}`}
                >
                  Tin mới nhất
                </button>
                <button
                  onClick={setLearnView}
                  aria-pressed={viewMode === 'learn'}
                  className={`min-h-10 rounded-lg px-4 py-2 transition-colors duration-200 ${viewMode === 'learn' ? 'bg-brand text-white shadow-[0_6px_14px_-6px_rgba(47,99,232,0.7)]' : 'text-ink-soft hover:bg-surface-soft hover:text-ink'}`}
                >
                  Kiến thức
                </button>
              </div>
              {hasActiveFilters && (
                <span className="text-sm text-ink-soft">
                  Tìm thấy {filteredItems.length} /{' '}
                  {viewMode === 'news'
                    ? newsItems.length
                    : viewMode === 'learn'
                      ? RESOURCE_POSTS.length
                      : allPosts.length}{' '}
                  bài viết
                </span>
              )}
            </div>

            {gridItems.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-ink-soft text-base mb-3">Không có bài viết nào phù hợp với bộ lọc hiện tại.</p>
                <button
                  onClick={resetFilters}
                  className="text-brand hover:text-brand text-base font-semibold underline underline-offset-2"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {gridItems.map((item) => (
                  <PostCard key={item.id} item={item} />
                ))}
              </div>
            )}

            {allGridItems.length > gridItems.length && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={showMore}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-float)] transition hover:bg-brand-dark"
                >
                  Xem thêm ({allGridItems.length - gridItems.length} bài)
                </button>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
