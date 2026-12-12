import { useState, useMemo } from 'react';
import PostCard, {
  type PostCardData,
  type PostType,
  type RiskLevel,
} from '../components/PostCard';

// ---------------------------------------------------------------------------
// Dữ liệu tin tức cảnh báo
// ---------------------------------------------------------------------------

const NEWS_ITEMS: PostCardData[] = [
  {
    id: '1',
    postType: 'news',
    title: 'Cơ quan an ninh Đức cảnh báo chiến dịch lừa đảo Signal nhắm vào chính trị gia, quân đội và nhà báo',
    summary:
      'Cơ quan BSI và BfV của Đức cảnh báo các chiến dịch tấn công giả danh bộ phận hỗ trợ Signal để đánh cắp mã PIN hoặc lừa nạn nhân liên kết thiết bị của kẻ tấn công thông qua mã QR. Khi thành công, kẻ xấu có thể đọc toàn bộ tin nhắn và danh bạ của nạn nhân.',
    source: 'The Hacker News',
    url: 'https://thehackernews.com/2026/02/german-agencies-warn-of-signal-phishing.html',
    date: '2026-02-07T00:00:00Z',
    category: 'Mã QR (Quishing)',
    risk: 'High',
    isFeatured: true,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgZLxiSHzgB4jnGhqSTb5U-LmLyQn1DAEdjL73NAKb8oapBTIPlINZbiOL3pHZNBlOHYI9yuZgxV8aRvGefuo5OzaP8TVtvoHYznKe-5Lr493T9s7hOHGCqNqXhgm-4r_biXNbYjuaRGDTcfNNwqoZNVBkKwfdAud8ropOXgONMa7xizOHOWM0DCpDQaFZ9/s1700-e365/signal.jpg',
    tags: ['signal', 'qr-code', 'chiếm-tài-khoản', 'liên-kết-thiết-bị'],
  },
  {
    id: '2',
    postType: 'news',
    title: 'Microsoft: Tin tặc khai thác cấu hình định tuyến email phức tạp để giả mạo tên miền nội bộ',
    summary:
      'Microsoft ghi nhận kẻ tấn công lợi dụng các kịch bản định tuyến thư và cấu hình chống giả mạo lỏng lẻo để mạo danh tổ chức, gửi email trông giống thư nội bộ nhằm vượt qua bộ lọc bảo mật và đánh cắp thông tin đăng nhập.',
    source: 'Microsoft Security Blog',
    url: 'https://www.microsoft.com/en-us/security/blog/2026/01/06/phishing-actors-exploit-complex-routing-and-misconfigurations-to-spoof-domains/',
    date: '2026-01-06T00:00:00Z',
    category: 'Email',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://www.microsoft.com/en-us/security/blog/wp-content/uploads/2026/01/Featured-image-phishing-1.jpg',
    tags: ['giả-mạo-tên-miền', 'định-tuyến-email', 'microsoft-365', 'đánh-cắp-mật-khẩu'],
  },
  {
    id: '3',
    postType: 'news',
    title: 'FBI cảnh báo nhóm tin tặc Kimsuky dùng mã QR trong chiến dịch lừa đảo nhắm vào tổ chức',
    summary:
      'FBI cảnh báo nhóm Kimsuky gửi email lừa đảo có chủ đích kèm mã QR độc hại dẫn nạn nhân tới trang web giả mạo. Cách này giúp qua mặt nhiều lớp lọc đường link truyền thống để đánh cắp tài khoản.',
    source: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/news/security/fbi-warns-about-kimsuky-hackers-using-qr-codes-to-phish-us-orgs/',
    date: '2026-01-08T22:57:00Z',
    category: 'Mã QR (Quishing)',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://www.bleepstatic.com/content/hl-images/2026/01/08/nk-qr-code-phishing.jpg',
    tags: ['kimsuky', 'qr-code', 'spearphishing', 'đánh-cắp-tài-khoản'],
  },
  {
    id: '4',
    postType: 'news',
    title: 'Microsoft thu giữ hàng trăm trang web thuộc dịch vụ lừa đảo thuê bao Raccoon0365',
    summary:
      'Microsoft đã xin lệnh tòa án thu giữ hạ tầng của Raccoon0365 — dịch vụ bán bộ công cụ tạo trang đăng nhập Microsoft giả mạo quy mô lớn, giúp hạ thấp rào cản cho các chiến dịch đánh cắp tài khoản doanh nghiệp.',
    source: 'Reuters',
    url: 'https://www.reuters.com/sustainability/boards-policy-regulation/microsoft-seizes-340-websites-linked-growing-phishing-subscription-service-2025-09-16/',
    date: '2025-09-16T00:00:00Z',
    category: 'Email',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://www.reuters.com/resizer/v2/L4R7QGKFVFKTFN2OWWZJDVCXH4.jpg?auth=c0b01820180b0f5f0d24c61efa9d00f580d41d558ee087ef0056f42632565f11&height=1005&width=1920&quality=80&smart=true',
    tags: ['phishing-as-a-service', 'microsoft-login', 'đánh-cắp-mật-khẩu', 'triệt-phá'],
  },
  {
    id: '5',
    postType: 'news',
    title: 'Google khởi kiện nhằm đánh sập nền tảng lừa đảo tin nhắn SMS "Lighthouse" giả mạo giao hàng và thu phí',
    summary:
      'Google đệ đơn kiện nền tảng Lighthouse đứng sau hàng loạt tin nhắn smishing giả mạo bưu điện và trạm thu phí không dừng, điều hướng nạn nhân tới trang thanh toán giả để đánh cắp thông tin thẻ ngân hàng.',
    source: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/news/security/google-sues-to-dismantle-chinese-phishing-platform-behind-us-toll-scams/',
    date: '2025-11-12T20:59:00Z',
    category: 'Tin nhắn SMS',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://www.bleepstatic.com/content/hl-images/2022/08/23/phishing-hook.jpg',
    tags: ['smishing', 'lighthouse', 'thẻ-thanh-toán', 'bộ-công-cụ-lừa-đảo'],
  },
  {
    id: '6',
    postType: 'news',
    title: 'Tính năng "Direct Send" của Microsoft 365 bị lợi dụng để gửi email lừa đảo như người nội bộ',
    summary:
      'Nhiều chiến dịch lợi dụng tính năng Direct Send để gửi email giả dạng nhân sự nội bộ mà không cần xác thực, từ đó lừa người nhận đăng nhập vào trang giả mạo để chiếm đoạt tài khoản.',
    source: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/news/security/microsoft-365-direct-send-abused-to-send-phishing-as-internal-users/',
    date: '2025-06-26T13:00:00Z',
    category: 'Email',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://www.bleepstatic.com/content/hl-images/2023/10/06/Microsoft_365.jpg',
    tags: ['direct-send', 'microsoft-365', 'giả-mạo', 'đánh-cắp-tài-khoản'],
  },
  {
    id: '7',
    postType: 'news',
    title: 'Kẻ tấn công lạm dụng dịch vụ bọc đường link (link-wrapping) để đánh cắp tài khoản Microsoft 365',
    summary:
      'Các nhà nghiên cứu phát hiện kẻ xấu dùng dịch vụ bọc URL hợp pháp để che giấu liên kết độc hại dẫn tới trang thu thập mật khẩu, khiến người dùng và một số bộ lọc khó nhận ra đường dẫn giả.',
    source: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/news/security/attackers-exploit-link-wrapping-services-to-steal-microsoft-365-logins/',
    date: '2025-08-02T14:24:00Z',
    category: 'Email',
    risk: 'Medium',
    isFeatured: false,
    imageUrl: 'https://www.bleepstatic.com/content/hl-images/2023/09/06/Microsoft_365Phishing.png',
    tags: ['link-wrapping', 'microsoft-365', 'che-giấu-url'],
  },
  {
    id: '8',
    postType: 'news',
    title: 'Chiến dịch PoisonSeed tìm cách hạ cấp bảo mật FIDO2 bằng luồng đăng nhập đa thiết bị',
    summary:
      'Chiến dịch PoisonSeed tìm cách qua mặt xác thực chống phishing FIDO2 bằng cách lạm dụng đăng nhập chéo thiết bị WebAuthn, lừa nạn nhân phê duyệt yêu cầu đăng nhập do kẻ tấn công khởi tạo.',
    source: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/news/security/threat-actors-try-to-downgrade-fido2-mfa-auth-in-poisonseed-phishing-attack/',
    date: '2025-07-19T17:41:00Z',
    category: 'Mã QR (Quishing)',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://www.bleepstatic.com/content/hl-images/2024/05/07/hacker-card.jpg',
    tags: ['fido2', 'webauthn', 'vượt-mfa', 'qr-code'],
  },
  {
    id: '9',
    postType: 'news',
    title: 'Microsoft: Nhóm Storm-2372 thực hiện chiến dịch lừa đảo mã thiết bị (device code) kéo dài',
    summary:
      'Nhóm Storm-2372 sử dụng mồi nhử giả dạng ứng dụng nhắn tin để lừa nạn nhân nhập mã xác thực thiết bị và cấp quyền truy cập token mà không cần biết mật khẩu trực tiếp.',
    source: 'Microsoft Security Blog',
    url: 'https://www.microsoft.com/en-us/security/blog/2025/02/13/storm-2372-conducts-device-code-phishing-campaign/',
    date: '2025-02-13T00:00:00Z',
    category: 'Tấn công có chủ đích',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://www.microsoft.com/en-us/security/blog/wp-content/uploads/2025/02/Storm-2372.png',
    tags: ['device-code', 'oauth-token', 'chiếm-tài-khoản', 'storm-2372'],
  },
  {
    id: '10',
    postType: 'news',
    title: 'Công ty Orion thiệt hại khoảng 60 triệu USD vì lừa đảo giả mạo email doanh nghiệp (BEC)',
    summary:
      'Một nhân viên của Orion đã bị lừa thực hiện nhiều lệnh chuyển khoản quốc tế cho tội phạm trong kịch bản giả mạo email lãnh đạo và đối tác — cho thấy BEC gây thiệt hại cực lớn ngay cả khi không dùng mã độc.',
    source: 'The Record',
    url: 'https://therecord.media/orion-carbon-black-bec-scam-millions',
    date: '2024-08-13T00:00:00Z',
    category: 'Giả mạo doanh nghiệp (BEC)',
    risk: 'High',
    isFeatured: false,
    imageUrl: 'https://cms.therecord.media/uploads/Orion_plant_e224f86420.jpg',
    tags: ['chuyển-khoản', 'giả-mạo-hóa-đơn', 'mạo-danh', 'thiệt-hại-tài-chính'],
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

const ALL_POSTS: PostCardData[] = [...NEWS_ITEMS, ...RESOURCE_POSTS];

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

const ALL_CATEGORIES = Array.from(
  new Set(NEWS_ITEMS.map((i) => i.category).filter(Boolean))
) as string[];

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

  const viewMode: 'all' | 'news' | 'learn' =
    contentTypeFilters.size === 0
      ? 'all'
      : contentTypeFilters.size === 1 && contentTypeFilters.has('news')
        ? 'news'
        : !contentTypeFilters.has('news')
          ? 'learn'
          : 'all';

  const filteredItems = useMemo(() => {
    let items = ALL_POSTS.filter((item) => {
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
    } else if (sortBy === 'newest' && viewMode === 'all') {
      items = [...items].sort(
        (a, b) => (a.postType === 'news' ? 0 : 1) - (b.postType === 'news' ? 0 : 1)
      );
    }
    return items;
  }, [search, riskFilters, categoryFilters, contentTypeFilters, timeRange, sortBy, viewMode]);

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
  const gridItems =
    viewMode === 'learn'
      ? filteredItems
      : filteredItems.filter((i) => !topStoryIds.has(i.id));

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* ── Page header ──────────────────────────────────────────────────── */}
      <header className="mb-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold text-white tracking-tight">
              Cảnh báo &amp; Kiến thức chống lừa đảo
            </h1>
            <p className="mt-2 text-slate-400 text-base max-w-xl">
              Cập nhật các chiến dịch phishing mới nhất, thủ đoạn lừa đảo phổ biến và cách bảo vệ bản thân an toàn trên mạng.
            </p>
          </div>

          <button
            onClick={() => setHelpOpen((o) => !o)}
            aria-expanded={helpOpen}
            className="flex items-center gap-2 bg-red-500/10 border border-red-400/40 text-red-300 hover:bg-red-500/20 text-sm font-semibold px-4 py-3 rounded-lg transition-all duration-200 min-h-11"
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
          <div className="mt-4 bg-red-500/5 border border-red-400/30 rounded-xl p-5">
            <p className="text-base font-semibold text-red-300 mb-3">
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
                  <span className="shrink-0 w-7 h-7 rounded-full bg-red-400/20 border border-red-400/40 text-red-300 text-sm font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-slate-300 text-base leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </header>

      {/* ── 2-col layout: sidebar + main ─────────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* ── LEFT SIDEBAR ─────────────────────────────────────────────── */}
        <aside aria-label="Bộ lọc bài viết" className="w-full md:w-64 shrink-0 md:sticky md:top-20">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            aria-expanded={sidebarOpen}
            aria-controls="sidebar-filters"
            className="md:hidden w-full flex items-center justify-between bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 font-semibold text-base mb-2 min-h-11"
          >
            <span className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="8" y1="12" x2="20" y2="12" />
                <line x1="12" y1="18" x2="20" y2="18" />
              </svg>
              Bộ lọc
              {hasActiveFilters && (
                <span className="text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1.5 py-0.5 rounded-full">
                  Đang lọc
                </span>
              )}
            </span>
            <Chevron open={sidebarOpen} />
          </button>

          <div
            id="sidebar-filters"
            className={`${sidebarOpen ? 'block' : 'hidden'} md:block bg-slate-900/50 border border-slate-800 rounded-xl p-5 space-y-6`}
          >
            {/* Search */}
            <div>
              <label htmlFor="awareness-search" className="block text-sm font-semibold text-slate-300 mb-2">
                Tìm kiếm
              </label>
              <input
                id="awareness-search"
                type="search"
                placeholder="Từ khóa, nguồn, danh mục…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all text-base min-h-11"
              />
            </div>

            {/* Content Type */}
            <fieldset>
              <legend className="text-sm font-semibold text-slate-300 mb-2">Loại nội dung</legend>
              <div className="space-y-1">
                {ALL_CONTENT_TYPES.map(({ type, label }) => (
                  <label key={type} className="flex items-center gap-2.5 cursor-pointer min-h-11">
                    <input
                      type="checkbox"
                      checked={contentTypeFilters.has(type)}
                      onChange={() => toggleContentType(type)}
                      className="w-4 h-4 rounded border-slate-600 bg-slate-800 accent-blue-500"
                    />
                    <span className="text-slate-300 text-base">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Risk level */}
            {viewMode !== 'learn' && (
              <fieldset>
                <legend className="text-sm font-semibold text-slate-300 mb-2">Mức độ rủi ro</legend>
                <div className="space-y-1">
                  {ALL_RISKS.map((r) => (
                    <label key={r} className="flex items-center gap-2.5 cursor-pointer min-h-11">
                      <input
                        type="checkbox"
                        checked={riskFilters.has(r)}
                        onChange={() => toggleRisk(r)}
                        className="w-4 h-4 rounded border-slate-600 bg-slate-800 accent-blue-500"
                      />
                      <span className="text-slate-300 text-base">{RISK_FILTER_LABELS[r]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Category */}
            {ALL_CATEGORIES.length > 0 && (
              <fieldset>
                <legend className="text-sm font-semibold text-slate-300 mb-2">Danh mục</legend>
                <div className="space-y-1">
                  {ALL_CATEGORIES.map((cat) => (
                    <label key={cat} className="flex items-center gap-2.5 cursor-pointer min-h-11">
                      <input
                        type="checkbox"
                        checked={categoryFilters.has(cat)}
                        onChange={() => toggleCategory(cat)}
                        className="w-4 h-4 rounded border-slate-600 bg-slate-800 accent-blue-500"
                      />
                      <span className="text-slate-300 text-base">{cat}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Time range */}
            {viewMode !== 'learn' && (
              <fieldset>
                <legend className="text-sm font-semibold text-slate-300 mb-2">Khoảng thời gian</legend>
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
                        className="w-4 h-4 border-slate-600 bg-slate-800 accent-blue-500"
                      />
                      <span className="text-slate-300 text-base">{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Sort */}
            <div>
              <label htmlFor="sort-select" className="block text-sm font-semibold text-slate-300 mb-2">
                Sắp xếp theo
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-base min-h-11"
              >
                {SORT_OPTIONS[viewMode].map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Reset */}
            <button
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="w-full py-3 rounded-lg border border-slate-600 text-slate-300 hover:text-white hover:border-slate-400 font-semibold text-base transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed min-h-11"
            >
              Đặt lại tất cả bộ lọc
            </button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ─────────────────────────────────────────────── */}
        <main className="flex-1 min-w-0 space-y-8">
          {/* ── Guidance panel ─────────────────────────────────────────── */}
          <section
            aria-label="Cần làm gì khi nhận được tin nhắn đáng ngờ"
            className="bg-blue-500/5 border border-blue-400/20 rounded-xl overflow-hidden"
          >
            <button
              onClick={() => setGuidanceOpen((o) => !o)}
              aria-expanded={guidanceOpen}
              className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-blue-500/10 transition-colors duration-200 min-h-11"
            >
              <span className="flex items-center gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-400 shrink-0" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span className="text-base font-bold text-white">
                  Khi nhận được tin nhắn/email đáng ngờ — bạn cần làm gì?
                </span>
              </span>
              <Chevron open={guidanceOpen} />
            </button>

            {guidanceOpen && (
              <div className="px-5 pb-5 border-t border-blue-400/10">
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
                      <span className="shrink-0 w-7 h-7 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-300 text-sm font-bold flex items-center justify-center mt-0.5">
                        {i + 1}
                      </span>
                      <div>
                        <span className="text-base font-semibold text-white">{item.step}</span>
                        <span className="text-slate-400 text-base"> {item.detail}</span>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 border-t border-blue-400/10 pt-4">
                  <button
                    onClick={() => setAlreadyClickedOpen((o) => !o)}
                    aria-expanded={alreadyClickedOpen}
                    className="flex items-center gap-2 text-base text-yellow-300 font-semibold hover:text-yellow-200 transition-colors min-h-11"
                  >
                    <Chevron open={alreadyClickedOpen} />
                    Tôi đã lỡ bấm vào đường link — phải làm sao?
                  </button>
                  {alreadyClickedOpen && (
                    <ol className="mt-3 space-y-3 pl-2 border-l-2 border-yellow-400/30">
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
                          <span className="shrink-0 w-7 h-7 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-300 text-sm font-bold flex items-center justify-center mt-0.5">
                            {i + 1}
                          </span>
                          <span className="text-slate-300 text-base leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* ── Top stories ─────────────────────────────────────────────── */}
          {viewMode !== 'learn' && leadStory && (
            <section aria-label="Tin nổi bật" className="mb-0">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">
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

          {/* ── Post grid ──────────────────────────────────────────────── */}
          <section aria-label="Cảnh báo lừa đảo và tài liệu học tập">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div role="group" aria-label="Chế độ xem" className="flex rounded-lg border border-slate-700 overflow-hidden text-sm font-semibold">
                <button
                  onClick={setAllView}
                  aria-pressed={viewMode === 'all'}
                  className={`px-4 py-2 min-h-11 transition-colors duration-200 ${viewMode === 'all' ? 'bg-blue-500 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                >
                  Tất cả
                </button>
                <button
                  onClick={setNewsView}
                  aria-pressed={viewMode === 'news'}
                  className={`px-4 py-2 min-h-11 border-x border-slate-700 transition-colors duration-200 ${viewMode === 'news' ? 'bg-blue-500 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                >
                  Tin mới nhất
                </button>
                <button
                  onClick={setLearnView}
                  aria-pressed={viewMode === 'learn'}
                  className={`px-4 py-2 min-h-11 transition-colors duration-200 ${viewMode === 'learn' ? 'bg-blue-500 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                >
                  Kiến thức
                </button>
              </div>
              {hasActiveFilters && (
                <span className="text-sm text-slate-400">
                  Hiển thị {gridItems.length} /{' '}
                  {viewMode === 'news'
                    ? NEWS_ITEMS.length
                    : viewMode === 'learn'
                      ? RESOURCE_POSTS.length
                      : ALL_POSTS.length}{' '}
                  bài viết
                </span>
              )}
            </div>

            {gridItems.length === 0 ? (
              <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 text-center">
                <p className="text-slate-400 text-base mb-3">Không có bài viết nào phù hợp với bộ lọc hiện tại.</p>
                <button
                  onClick={resetFilters}
                  className="text-blue-400 hover:text-blue-300 text-base font-semibold underline underline-offset-2"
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
          </section>
        </main>
      </div>
    </div>
  );
}
