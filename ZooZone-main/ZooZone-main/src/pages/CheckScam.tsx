import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { EnvelopeIcon, DevicePhoneMobileIcon, PhoneIcon, ExclamationTriangleIcon, LockClosedIcon, CheckCircleIcon, PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { apiUrl } from "../lib/api";
import { SHOW_SCAM_TRACKER } from "../lib/features";

interface FollowupData {
  has_followup: boolean;
  questions: string[];
  message: string;
}

interface AnalysisResult {
  success: boolean;
  error?: string;
  session_id?: string;
  risk_score: number;
  risk_level: "low" | "medium" | "high";
  verdict: string;
  matched_keywords: string[];
  recommendations: string[];
  followup?: FollowupData;
  enhanced_by_ai?: boolean;
}

interface ReportResponseData {
  message?: string;
  scam_id?: string;
  duplicate?: boolean;
  report_count?: number;
  severity?: number;
  demo_note?: string;
}

const SCAM_TYPE_LABELS: Record<"email" | "text" | "call", string> = {
  email: "Email",
  text: "Tin nhắn SMS",
  call: "Cuộc gọi điện thoại",
};

const RISK_LEVEL_LABELS: Record<"low" | "medium" | "high", string> = {
  low: "Nguy cơ thấp",
  medium: "Nguy cơ trung bình",
  high: "Nguy cơ cao",
};

type QuickCheck = { type: "email" | "text" | "call"; content: string };
const options = [
  { type: "email", label: "Email", description: "Kiểm tra thư và liên kết", icon: EnvelopeIcon },
  { type: "text", label: "Tin nhắn SMS", description: "Kiểm tra tin nhắn nhận được", icon: DevicePhoneMobileIcon },
  { type: "call", label: "Cuộc gọi", description: "Phân tích lời nói, yêu cầu", icon: PhoneIcon },
] as const;
const signs = {
 email: ["Địa chỉ người gửi giả mạo", "Thúc giục xác minh tài khoản", "Tên miền lạ, sai chính tả", "Tệp đính kèm yêu cầu cấp quyền", "Yêu cầu mật khẩu hoặc OTP"],
 text: ["Mạo danh ngân hàng, giao hàng", "Đường dẫn rút gọn hoặc tên miền lạ", "Dọa khóa tài khoản trong 24 giờ", "Trúng thưởng nhưng phải trả phí", "Yêu cầu nhập OTP qua liên kết"],
 call: ["Tự xưng công an, ngân hàng", "Đe dọa liên quan vụ án", "Yêu cầu giữ bí mật cuộc gọi", "Hướng dẫn cài ứng dụng lạ", "Yêu cầu chuyển tiền hoặc đọc OTP"],
};
const samples = {
 email: [
 { label: "Mẫu đáng ngờ · Khóa tài khoản", subject: "Khẩn cấp: Xác minh tài khoản", content: "Tài khoản ngân hàng của quý khách sẽ bị khóa trong 24 giờ. Truy cập http://baomat-nganhang.top và nhập mật khẩu, OTP để xác minh ngay." },
 { label: "Mẫu thông thường · Lịch họp", subject: "Lịch họp nhóm tuần tới", content: "Chào bạn, nhóm mình họp lúc 9 giờ sáng thứ Hai tại phòng họp tầng 2. Bạn xem trước tài liệu đã thống nhất và phản hồi nếu cần đổi lịch nhé." }],
 text: [
 { label: "Mẫu đáng ngờ · Giả mạo ngân hàng", subject: "", content: "[VCB] Tai khoan cua quy khach se bi khoa sau 24h. Xac minh ngay tai http://vcb-xacthuc.top" },
 { label: "Mẫu thông thường · Hẹn gặp", subject: "", content: "Chiều nay mình gặp lúc 17 giờ ở quán cà phê cũ nhé. Nếu đến muộn thì nhắn mình biết nha." }],
 call: [
 { label: "Mẫu đáng ngờ · Mạo danh công an", subject: "", content: "Người gọi tự xưng công an, nói tôi liên quan vụ rửa tiền. Họ yêu cầu giữ bí mật, cài ứng dụng lạ và chuyển 20 triệu vào tài khoản an toàn để xác minh, nếu không sẽ bị bắt." },
 { label: "Mẫu thông thường · Xác nhận lịch", subject: "", content: "Nhân viên phòng khám gọi xác nhận lịch khám răng lúc 10 giờ ngày mai. Họ hỏi tôi có đến đúng giờ không, không yêu cầu chuyển tiền hoặc đọc OTP." }],
};
function CheckScamPage({ initial }: { initial?: QuickCheck }) {
  const safeInitial = initial && ["email", "text", "call"].includes(initial.type) && typeof initial.content === "string" ? initial : undefined;
  const [scamType, setScamType] = useState<"email" | "text" | "call">(() => safeInitial?.type ?? "email");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState(() => safeInitial?.type === "email" ? safeInitial.content.slice(0, 5000) : "");
  const [textMessage, setTextMessage] = useState(() => safeInitial?.type === "text" ? safeInitial.content.slice(0, 5000) : "");
  const [callDescription, setCallDescription] = useState(() => safeInitial?.type === "call" ? safeInitial.content.slice(0, 5000) : "");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Đang phân tích...");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [showFollowup, setShowFollowup] = useState(false);
  const [followupResponses, setFollowupResponses] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);

  // Trạng thái khung trò chuyện AI
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; message: string }>>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Trạng thái hộp thoại báo cáo lừa đảo
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportTitle, setReportTitle] = useState("");
  const [reportContent, setReportContent] = useState("");
  const [reportEmail, setReportEmail] = useState("");
  const [reportAdditionalInfo, setReportAdditionalInfo] = useState("");
  const [isReportSubmitting, setIsReportSubmitting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportResponseData, setReportResponseData] = useState<ReportResponseData | null>(null);

  const handleScamTypeChange = (newType: "email" | "text" | "call") => {
    setScamType(newType);
    setSubject("");
    setBody("");
    setTextMessage("");
    setCallDescription("");

    setError(null);
    setResult(null);
    setShowFollowup(false);
    setFollowupResponses([]);
    setSessionId(null);

    setChatMessages([]);
    setChatInput("");

    setShowReportModal(false);
    setReportSuccess(false);
    setReportError(null);
    setReportResponseData(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const analysisMessage =
      scamType === "call"
        ? "Đang phân tích nội dung cuộc gọi..."
        : "Đang chạy mô hình phân tích lừa đảo...";
    setLoadingMessage(analysisMessage);
    setError(null);
    setResult(null);
    setShowFollowup(false);
    setChatMessages([]);
    setSessionId(null);

    try {
      const response = await fetch(apiUrl("/api/analyze-scam"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          scam_type: scamType,
          subject: scamType === "email" ? subject : null,
          body: scamType === "email" ? body : null,
          text_message: scamType === "text" ? textMessage : null,
          call_description: scamType === "call" ? callDescription : null,
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể kết nối đến máy chủ phân tích");
      }

      setLoadingMessage("Đang tạo câu hỏi làm rõ...");
      const data: AnalysisResult = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Phân tích thất bại. Vui lòng kiểm tra lại dữ liệu đầu vào.");
      }

      setResult({
        ...data,
        matched_keywords: data.matched_keywords || [],
        recommendations: data.recommendations || [],
      });

      if (data.session_id) {
        setSessionId(data.session_id);
      }

      if (data.followup && data.followup.has_followup && data.followup.questions.length > 0) {
        setFollowupResponses(new Array(data.followup.questions.length).fill(""));
        setShowFollowup(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollowupSubmit = async () => {
    if (!sessionId || followupResponses.some((r) => !r.trim())) {
      setError("Vui lòng trả lời đầy đủ tất cả câu hỏi trước khi tiếp tục");
      return;
    }

    setIsLoading(true);
    setLoadingMessage("Đang nhận phân tích nâng cao từ AI...");
    setError(null);

    try {
      const response = await fetch(apiUrl("/api/continue-conversation"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session_id: sessionId,
          responses: followupResponses,
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể tiếp tục phân tích nâng cao");
      }

      const data: AnalysisResult = await response.json();
      if (!data.success) {
        throw new Error(data.error || "Không thể hoàn tất phân tích nâng cao");
      }

      setResult({
        ...data,
        matched_keywords: data.matched_keywords || [],
        recommendations: data.recommendations || [],
      });
      setShowFollowup(false);
      if (data.session_id) {
        setSessionId(data.session_id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !sessionId) return;

    const userMessage = chatInput.trim();
    setChatInput("");

    setChatMessages((prev) => [...prev, { role: "user", message: userMessage }]);
    setIsChatLoading(true);

    try {
      const response = await fetch(apiUrl("/api/chat"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session_id: sessionId,
          message: userMessage,
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể gửi tin nhắn");
      }

      const data = await response.json();

      if (data.success) {
        setChatMessages((prev) => [...prev, { role: "assistant", message: data.response }]);
      } else {
        setError(data.error || "Không nhận được phản hồi từ trợ lý");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định");
    } finally {
      setIsChatLoading(false);
    }
  };

  const updateFollowupResponse = (index: number, value: string) => {
    const newResponses = [...followupResponses];
    newResponses[index] = value;
    setFollowupResponses(newResponses);
  };

  const openReportModal = () => {
    if (scamType === "email") {
      setReportTitle(subject || "Email lừa đảo");
      setReportContent(body);
    } else if (scamType === "text") {
      setReportTitle("Tin nhắn SMS lừa đảo");
      setReportContent(textMessage);
    } else if (scamType === "call") {
      setReportTitle("Cuộc gọi lừa đảo");
      setReportContent(callDescription);
    }
    setReportError(null);
    setShowReportModal(true);
    setReportSuccess(false);
  };

  const handleReportSubmit = async () => {
    if (!reportTitle.trim() || !reportContent.trim()) {
      setReportError("Vui lòng nhập đầy đủ tiêu đề và nội dung báo cáo");
      return;
    }

    setIsReportSubmitting(true);
    setReportError(null);

    try {
      const response = await fetch(apiUrl("/api/report-scam"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          scam_type: scamType,
          title: reportTitle,
          content: reportContent,
          reporter_email: reportEmail || null,
          additional_info: reportAdditionalInfo || null,
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể gửi báo cáo lên máy chủ");
      }

      const data = await response.json();

      if (data.success) {
        setReportResponseData(data);
        setReportSuccess(true);
        setTimeout(() => {
          setShowReportModal(false);
          setReportTitle("");
          setReportContent("");
          setReportEmail("");
          setReportAdditionalInfo("");
          setReportResponseData(null);
        }, 4000);
      } else {
        throw new Error(data.error || "Gửi báo cáo thất bại");
      }
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định");
    } finally {
      setIsReportSubmitting(false);
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case "low":
        return "text-green-700 bg-green-50 border-green-200";
      case "medium":
        return "text-yellow-700 bg-yellow-50 border-yellow-200";
      case "high":
        return "text-red-700 bg-red-50 border-red-200";
      default:
        return "text-ink-soft bg-surface-soft border-line";
    }
  };

  const followupRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (showFollowup) followupRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (result) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result, showFollowup]);
  const reset = () => {
    handleScamTypeChange("email");
    setReportTitle(""); setReportContent(""); setReportEmail(""); setReportAdditionalInfo("");
    setIsChatLoading(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const step = showFollowup ? 2 : result ? 3 : 1;

  return (
    <div className="max-w-7xl w-full min-w-0 mx-auto text-ink [overflow-wrap:anywhere]">

      {/* Màn hình chờ khi đang phân tích */}
      {isLoading && (
        <div role="status" aria-live="polite" className="fixed inset-0 bg-canvas/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card p-5 sm:p-7 max-w-md w-full shadow-[var(--shadow-float)]">
            <div className="flex flex-col items-center">
              <div className="relative w-20 h-20 mb-6">
                <div className="absolute inset-0 border-4 border-line rounded-full"></div>
                <div className="absolute inset-0 border-4 border-brand rounded-full border-t-transparent animate-spin"></div>
              </div>

              <h3 className="text-xl font-bold text-ink mb-2">Đang phân tích...</h3>
              <p className="text-ink-soft text-center">{loadingMessage}</p>

              <div className="flex gap-2 mt-4">
                <div className="w-2 h-2 bg-brand rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-brand rounded-full animate-pulse" style={{ animationDelay: "0.2s" }}></div>
                <div className="w-2 h-2 bg-brand rounded-full animate-pulse" style={{ animationDelay: "0.4s" }}></div>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="mb-7"><p className="mb-2 text-sm font-semibold text-brand">Kiểm tra trước, an tâm hơn</p><h1 className="text-3xl font-bold sm:text-4xl">Nội dung này có lừa đảo không?</h1><p className="mt-3 text-ink-soft">Nhận diện dấu hiệu đáng ngờ và tìm cách xử lý an toàn.</p></header>
      <div className="grid gap-6 lg:grid-cols-12">
      <main className="min-w-0 lg:col-span-8">
      <ol aria-label="Tiến trình kiểm tra" className="mb-6 flex gap-2 rounded-2xl border border-line bg-surface p-3 sm:p-4">{["Nhập nội dung", "Làm rõ", "Kết quả"].map((label, i) => <li key={label} aria-current={step === i + 1 ? "step" : undefined} className={`flex flex-1 min-w-0 items-center gap-2 text-xs sm:text-sm ${step === i + 1 ? "text-brand font-semibold" : "text-muted"}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${step === i + 1 ? "bg-brand text-white" : "bg-surface-soft"}`}>{i + 1}</span><span>{label}{i === 1 && !showFollowup && <span className="block text-xs font-normal">Nếu cần</span>}</span>{i < 2 && <span aria-hidden="true" className="ml-auto">&rarr;</span>}</li>)}</ol>
      <form onSubmit={handleSubmit} className="card p-5 sm:p-7 shadow-[var(--shadow-card)]">
        {/* Chọn loại nội dung kiểm tra */}
        <div className="mb-8">
          <label className="block text-sm font-semibold text-ink-soft mb-4">Loại nội dung cần kiểm tra</label>
          <div role="radiogroup" aria-label="Loại nội dung cần kiểm tra" className="grid gap-3 sm:grid-cols-3">
            {options.map(({ type, label, description, icon: Icon }) => <button key={type} type="button" role="radio" aria-checked={scamType === type} onClick={() => handleScamTypeChange(type)} className={`min-w-0 rounded-xl border border-line p-4 text-left focus-visible:outline-2 focus-visible:outline-brand ${scamType === type ? "ring-2 ring-brand bg-brand/10" : "bg-surface-soft hover:border-brand"}`}><Icon className="mb-3 h-6 w-6 text-brand" /><span className="block font-semibold text-ink">{label}</span><span className="mt-1 block text-xs text-ink-soft">{description}</span></button>)}
          </div>
        </div>

        {/* Các trường nhập cho Email */}
        {scamType === "email" && (
          <div className="space-y-6">
            <div>
              <label htmlFor="subject" className="block text-sm font-semibold text-ink-soft mb-2">
                Tiêu đề Email
              </label>
              <input
                type="text"
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Nhập dòng tiêu đề email đáng ngờ"
                className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all"
                required
              />
            </div>
            <div>
              <label htmlFor="body" className="block text-sm font-semibold text-ink-soft mb-2">
                Nội dung Email
              </label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Dán toàn bộ nội dung email tại đây (nên xóa mật khẩu, số tài khoản hoặc thông tin nhạy cảm trước khi gửi)"
                rows={10}
                className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all resize-y"
                required
              />
                <p className="mt-1 text-right text-xs text-muted">{(body).length.toLocaleString("vi-VN")} ký tự</p>
            </div>
          </div>
        )}

        {/* Trường nhập cho tin nhắn SMS */}
        {scamType === "text" && (
          <div>
            <label htmlFor="textMessage" className="block text-sm font-semibold text-ink-soft mb-2">
              Nội dung tin nhắn SMS
            </label>
            <textarea
              id="textMessage"
              value={textMessage}
              onChange={(e) => setTextMessage(e.target.value)}
              placeholder="Dán nội dung tin nhắn bạn nhận được vào đây"
              rows={8}
              className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all resize-y"
              required
            />
                <p className="mt-1 text-right text-xs text-muted">{(textMessage).length.toLocaleString("vi-VN")} ký tự</p>
          </div>
        )}

        {/* Mô tả cuộc gọi điện thoại */}
        {scamType === "call" && (
          <div>
            <label htmlFor="callDescription" className="block text-sm font-semibold text-ink-soft mb-2">
              Mô tả cuộc gọi điện thoại
            </label>
            <textarea
              id="callDescription"
              value={callDescription}
              onChange={(e) => setCallDescription(e.target.value)}
              placeholder="Mô tả chi tiết cuộc gọi: người gọi tự xưng là ai, họ nói gì, yêu cầu bạn làm gì (cài app, cung cấp OTP, chuyển tiền...)?"
              rows={10}
              className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all resize-y"
              required
            />
                <p className="mt-1 text-right text-xs text-muted">{(callDescription).length.toLocaleString("vi-VN")} ký tự</p>
          </div>
        )}

        {/* Nút gửi phân tích */}
        <div className="mt-3 flex justify-end"><button type="button" onClick={() => { setSubject(""); setBody(""); setTextMessage(""); setCallDescription(""); }} className="text-sm font-medium text-brand hover:underline">Xoá nội dung</button></div>
        <p className="mt-5 flex items-start gap-2 text-xs text-ink-soft"><LockClosedIcon className="h-4 w-4 shrink-0" />Không gửi mật khẩu, OTP, số tài khoản</p>
        <div className="mt-8">
          <button
            type="submit"
            disabled={isLoading}
            className="btn-glow w-full py-3 px-6 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Đang phân tích...
              </span>
            ) : (
              "Phân tích mức độ lừa đảo"
            )}
          </button>
        </div>
      </form>

      {/* Hiển thị thông báo lỗi */}
      {error && (
        <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 font-medium">Lỗi: {error}</p>
        </div>
      )}

      {/* Các câu hỏi làm rõ tình huống */}
      {showFollowup && result && result.followup && (
        <div ref={followupRef} className="mt-8 card scroll-mt-6 p-5 sm:p-7">
          <h2 className="text-2xl font-bold text-ink mb-4">Cung cấp thêm ngữ cảnh để đánh giá chính xác hơn</h2>
          <p className="text-ink-soft mb-6">{result.followup.message}</p>

          <div className="space-y-6">
            {result.followup.questions.map((question, index) => (
              <div key={index}>
                <label className="block text-sm font-semibold text-ink-soft mb-2">
                  {index + 1}. {question}
                </label>
                <textarea
                  value={followupResponses[index] || ""}
                  onChange={(e) => updateFollowupResponse(index, e.target.value)}
                  placeholder="Nhập câu trả lời của bạn..."
                  rows={3}
                  className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all resize-y"
                  required
                />
                <p className="mt-1 text-right text-xs text-muted">{(followupResponses[index] || "").length.toLocaleString("vi-VN")} ký tự</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <button
              onClick={handleFollowupSubmit}
              disabled={isLoading}
              className="btn-glow w-full py-3 px-6 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Đang tạo phân tích nâng cao...
                </span>
              ) : (
                "Nhận phân tích nâng cao từ AI"
              )}
            </button>
            <button type="button" onClick={() => { setShowFollowup(false); setError(null); }} disabled={isLoading} className="mt-3 w-full rounded-xl border border-line bg-surface-soft py-3 text-sm font-semibold text-ink">Bỏ qua, xem kết quả ngay</button>
          </div>
        </div>
      )}

      {/* Hiển thị kết quả phân tích */}
      {result && !showFollowup && (
        <div ref={resultRef} className="mt-8 card scroll-mt-6 p-5 sm:p-7">
          <div className="mb-6 flex flex-wrap items-center gap-5">
            <div role="img" aria-label={`Điểm rủi ro: ${result.risk_score} trên 100`} className="relative h-32 w-32 shrink-0"><svg viewBox="0 0 120 120" fill="none" className="h-full w-full -rotate-90"><circle cx="60" cy="60" r="50" strokeWidth="9" className="stroke-line" /><circle cx="60" cy="60" r="50" strokeWidth="9" strokeLinecap="round" strokeDasharray={Math.PI * 100} strokeDashoffset={Math.PI * 100 * (1 - Math.max(0, Math.min(100, result.risk_score)) / 100)} className={result.risk_level === "low" ? "stroke-green-400" : result.risk_level === "medium" ? "stroke-yellow-400" : "stroke-red-400"} /></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-bold">{result.risk_score}</span><span className="text-xs text-muted">trên 100</span></div></div>
            <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold text-ink">Kết quả phân tích</h2>
            {result.enhanced_by_ai && (
              <span className="px-3 py-1 bg-purple-50 border border-purple-200 text-purple-700 rounded-full text-sm font-semibold">
                ✨ AI nâng cao
              </span>
            )}
              <div className="mt-3">            <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${getRiskColor(result.risk_level)}`}>{RISK_LEVEL_LABELS[result.risk_level]}</span></div>
            </div>
          </div>

          <div className={`mb-6 p-4 rounded-lg border ${getRiskColor(result.risk_level)}`}>
            <h3 className="font-semibold mb-2">Kết luận</h3>
            <p className="text-sm">{result.verdict}</p>
          </div>

          {/* Nút mở hộp thoại báo cáo lừa đảo */}
          <div className="mb-6">
            <button
              onClick={openReportModal}
              className="w-full bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 font-semibold py-3 px-6 rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Gửi báo cáo lừa đảo
            </button><div className="mt-3 flex flex-wrap gap-3"><Link to="/assistant" className="rounded-xl border border-line bg-surface-soft px-4 py-3 text-sm font-semibold text-brand">Hỏi Trợ lý AI</Link><button type="button" onClick={reset} className="rounded-xl border border-line bg-surface-soft px-4 py-3 text-sm font-semibold text-ink">Kiểm tra nội dung khác</button></div>
          </div>

          {/* Danh sách từ khóa / dấu hiệu đáng ngờ */}
          {result.matched_keywords.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold text-ink-soft mb-3">Dấu hiệu / Từ khóa đáng ngờ phát hiện được</h3>
              <div className="flex flex-wrap gap-2">
                {result.matched_keywords.map((keyword, index) => (
                  <span
                    key={index}
                    className="max-w-full px-3 py-1 bg-orange-50 border border-orange-200 text-orange-700 rounded-full text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Khuyến nghị an toàn */}
          <div>
            <h3 className="font-semibold text-ink-soft mb-3">Khuyến nghị an toàn</h3>
            <ul className="space-y-2">
              {result.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start text-ink-soft text-sm">
                  <CheckCircleIcon className="mr-2 h-5 w-5 shrink-0 text-green-600" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Khung hỏi đáp với trợ lý AI */}
          {sessionId && (
            <div className="mt-8 pt-8 border-t border-line">
              <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Hỏi đáp thêm với trợ lý AI
              </h3>
              <p className="text-ink-soft text-sm mb-4">Bạn có thắc mắc gì về kết quả phân tích này? Hãy đặt câu hỏi!</p>

              {chatMessages.length > 0 && (
                <div className="mb-4 space-y-3 max-h-64 overflow-y-auto">
                  {chatMessages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-lg px-4 py-2 ${
                          msg.role === "user"
                            ? "bg-brand text-white"
                            : "bg-surface-soft text-ink border border-line"
                        }`}
                      >
                        <p className="whitespace-pre-wrap text-sm">{msg.message}</p>
                      </div>
                    </div>
                  ))}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-surface-soft text-ink-soft border border-line rounded-lg px-4 py-2">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-muted rounded-full animate-pulse"></div>
                          <div className="w-2 h-2 bg-muted rounded-full animate-pulse" style={{ animationDelay: "0.2s" }}></div>
                          <div className="w-2 h-2 bg-muted rounded-full animate-pulse" style={{ animationDelay: "0.4s" }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleChatSubmit} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập câu hỏi về kết quả phân tích này..."
                  disabled={isChatLoading}
                  className="min-w-0 flex-1 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isChatLoading || !chatInput.trim()}
                  aria-label="Gửi câu hỏi"
                  className="rounded-xl bg-brand px-5 py-3 font-semibold text-white transition-all hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <PaperAirplaneIcon className="h-5 w-5" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Hộp thoại gửi báo cáo lừa đảo */}
      </main>
      <aside className="min-w-0 space-y-5 self-start lg:col-span-4 lg:sticky lg:top-6">
        <section className="card p-5 sm:p-7"><h2 className="mb-2 text-lg font-semibold">Dấu hiệu cần chú ý</h2><p className="mb-4 text-xs font-medium text-brand">{SCAM_TYPE_LABELS[scamType]}</p><ul className="space-y-4">{signs[scamType].map(sign => <li key={sign} className="flex items-start gap-3 text-sm text-ink-soft"><ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-peach" /><span>{sign}</span></li>)}</ul></section>
        <section className="card p-5 sm:p-7"><h2 className="mb-2 text-lg font-semibold">Thử với ví dụ mẫu</h2><p className="mb-4 text-sm text-ink-soft">Chọn mẫu để điền nội dung và thử phân tích.</p><div className="space-y-3">{samples[scamType].map(sample => <button type="button" key={sample.label} onClick={() => { handleScamTypeChange(scamType); setSubject(sample.subject); if (scamType === "email") setBody(sample.content); else if (scamType === "text") setTextMessage(sample.content); else setCallDescription(sample.content); }} className="w-full rounded-xl border border-line bg-surface-soft p-4 text-left hover:border-brand focus-visible:outline-2 focus-visible:outline-brand"><span className="text-sm font-semibold">{sample.label}</span><span className="mt-2 block line-clamp-2 text-xs text-ink-soft">{sample.content}</span></button>)}</div></section>
        <section className="rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-7"><ExclamationTriangleIcon className="mb-3 h-7 w-7 text-red-700" /><h2 className="text-lg font-bold text-red-700">Đã lỡ chuyển tiền / cung cấp OTP?</h2><a href="tel:113" className="my-4 inline-block rounded-xl border border-red-200 bg-red-100 px-4 py-2 font-bold text-red-700">Gọi 113</a><p className="text-sm text-red-700">Báo tin nhắn/cuộc gọi lừa đảo: 156 hoặc 5656</p><Link to="/assistant" className="mt-4 inline-block text-sm font-semibold text-brand underline">Hỏi Trợ lý AI</Link></section>
      </aside>
      </div>
      {showReportModal && (
        <div className="fixed inset-0 bg-canvas/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div role="dialog" aria-modal="true" aria-label="Gửi báo cáo lừa đảo" className="card max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-[var(--shadow-float)]">
            <div className="p-5 sm:p-7 border-b border-line">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-ink">Gửi báo cáo lừa đảo</h2>
                <button
                  onClick={() => setShowReportModal(false)}
                  aria-label="Đóng cửa sổ"
                  className="text-ink-soft hover:text-ink hover:bg-surface-soft transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-ink-soft text-sm mt-2">
                Đóng góp mẫu lừa đảo này vào kho dữ liệu cảnh báo. Vui lòng xóa mật khẩu, số tài khoản hoặc thông tin nhạy cảm trước khi gửi.
              </p>
            </div>

            <div className="p-5 sm:p-7 space-y-4">
              {reportError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-700 text-sm font-medium">Lỗi: {reportError}</p>
                </div>
              )}

              {reportSuccess ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                  <svg className="w-16 h-16 mx-auto text-green-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="text-xl font-bold text-green-700 mb-2">
                    {reportResponseData?.duplicate ? "Đã ghi nhận báo cáo trùng khớp" : "Đã lưu báo cáo thành công"}
                  </h3>
                  <p className="text-ink-soft mb-3">{reportResponseData?.message}</p>

                  <div className="bg-surface-soft rounded-lg p-4 mb-4 text-left">
                    <div className="text-sm space-y-2">
                      <div>
                        <span className="text-ink-soft">Mã vụ việc:</span>{" "}
                        <span className="text-brand font-mono">{reportResponseData?.scam_id}</span>
                      </div>
                      {reportResponseData?.duplicate && (
                        <div>
                          <span className="text-ink-soft">Tổng lượt báo cáo:</span>{" "}
                          <span className="text-yellow-700">{reportResponseData?.report_count}</span>
                        </div>
                      )}
                      {!reportResponseData?.duplicate && (
                        <div>
                          <span className="text-ink-soft">Mức độ nghiêm trọng:</span>{" "}
                          <span className="text-orange-700">{reportResponseData?.severity}/10</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {reportResponseData?.demo_note && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-xs text-yellow-700">
                        <span className="font-semibold">Lưu ý:</span> {reportResponseData.demo_note}
                      </p>
                    </div>
                  )}

                  {SHOW_SCAM_TRACKER && (
                    <p className="text-ink-soft text-sm mt-3">Bạn có thể vào mục Kho lừa đảo để xem bản ghi vừa gửi.</p>
                  )}
                </div>
              ) : (
                <>
                  {/* Tiêu đề */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-2">
                      Tiêu đề vụ lừa đảo *
                    </label>
                    <input
                      type="text"
                      value={reportTitle}
                      onChange={(e) => setReportTitle(e.target.value)}
                      placeholder="Mô tả ngắn gọn về vụ lừa đảo"
                      className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all"
                      required
                    />
                  </div>

                  {/* Nội dung */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-2">
                      Nội dung lừa đảo *
                    </label>
                    <textarea
                      value={reportContent}
                      onChange={(e) => setReportContent(e.target.value)}
                      placeholder="Nội dung email/tin nhắn/cuộc gọi lừa đảo (đã xóa thông tin cá nhân nhạy cảm)"
                      rows={6}
                      className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all resize-y"
                      required
                    />
                <p className="mt-1 text-right text-xs text-muted">{(reportContent).length.toLocaleString("vi-VN")} ký tự</p>
                  </div>

                  {/* Email liên hệ (không bắt buộc) */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-2">
                      Email liên hệ (Không bắt buộc)
                    </label>
                    <input
                      type="email"
                      value={reportEmail}
                      onChange={(e) => setReportEmail(e.target.value)}
                      placeholder="Không bắt buộc; không nên dùng email tài khoản ngân hàng nhạy cảm"
                      className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all"
                    />
                  </div>

                  {/* Thông tin bổ sung (không bắt buộc) */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-2">
                      Thông tin bổ sung (Không bắt buộc)
                    </label>
                    <textarea
                      value={reportAdditionalInfo}
                      onChange={(e) => setReportAdditionalInfo(e.target.value)}
                      placeholder="Thông tin người gửi, đường link hoặc bối cảnh nhận được (đã xóa thông tin nhạy cảm)"
                      rows={3}
                      className="w-full min-w-0 px-4 py-3 bg-surface-soft border border-line rounded-xl text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all resize-y"
                    />
                <p className="mt-1 text-right text-xs text-muted">{(reportAdditionalInfo).length.toLocaleString("vi-VN")} ký tự</p>
                  </div>

                  {/* Hiển thị loại hình lừa đảo */}
                  <div className="bg-surface-soft border border-line rounded-lg p-4">
                    <p className="text-sm text-ink-soft">
                      Loại hình lừa đảo:{" "}
                      <span className="text-orange-700 font-semibold">{SCAM_TYPE_LABELS[scamType]}</span>
                    </p>
                  </div>

                  {/* Các nút thao tác gửi báo cáo */}
                  <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                    <button
                      onClick={() => setShowReportModal(false)}
                      className="flex-1 px-6 py-3 bg-surface-soft hover:bg-line text-ink-soft border border-line font-semibold rounded-lg transition-all"
                    >
                      Hủy
                    </button>
                    <button
                      onClick={handleReportSubmit}
                      disabled={isReportSubmitting}
                      className="flex-1 px-6 py-3 bg-brand hover:bg-brand-dark text-white font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isReportSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Đang gửi...
                        </span>
                      ) : (
                        "Gửi báo cáo"
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckScam() {
  const location = useLocation();
  const quick = (location.state as { quickCheck?: QuickCheck } | null)?.quickCheck;
  return <CheckScamPage key={quick ? location.key : "default"} initial={quick} />;
}
