import { useState } from "react";
import { apiUrl } from "../lib/api";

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

export default function CheckScam() {
  const [scamType, setScamType] = useState<"email" | "text" | "call">("email");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [textMessage, setTextMessage] = useState("");
  const [callDescription, setCallDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Đang phân tích...");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [showFollowup, setShowFollowup] = useState(false);
  const [followupResponses, setFollowupResponses] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; message: string }>>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Report scam state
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
        return "text-green-400 bg-green-400/10 border-green-400/30";
      case "medium":
        return "text-yellow-400 bg-yellow-400/10 border-yellow-400/30";
      case "high":
        return "text-red-400 bg-red-400/10 border-red-400/30";
      default:
        return "text-slate-400 bg-slate-400/10 border-slate-400/30";
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <h1 className="text-4xl font-extrabold text-white tracking-tight">Kiểm tra lừa đảo</h1>
      <p className="mt-3 text-slate-400 mb-8">
        Gửi nội dung email, tin nhắn hoặc cuộc gọi đáng ngờ để hệ thống phân tích mức độ rủi ro.
      </p>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-slate-900 rounded-xl p-8 border border-slate-700 shadow-2xl max-w-md w-full mx-4">
            <div className="flex flex-col items-center">
              <div className="relative w-20 h-20 mb-6">
                <div className="absolute inset-0 border-4 border-slate-700 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
              </div>

              <h3 className="text-xl font-bold text-white mb-2">Đang phân tích...</h3>
              <p className="text-slate-400 text-center">{loadingMessage}</p>

              <div className="flex gap-2 mt-4">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: "0.2s" }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: "0.4s" }}></div>
              </div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-slate-900/50 rounded-xl p-8 border border-slate-800 shadow-xl">
        {/* Scam Type Selection */}
        <div className="mb-8">
          <label className="block text-sm font-semibold text-slate-300 mb-4">Loại nội dung cần kiểm tra</label>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center cursor-pointer group">
              <input
                type="radio"
                name="scamType"
                value="email"
                checked={scamType === "email"}
                onChange={(e) => handleScamTypeChange(e.target.value as "email")}
                className="w-4 h-4 text-blue-400 bg-slate-800 border-slate-600 focus:ring-blue-400 focus:ring-2"
              />
              <span className="ml-2 text-slate-300 group-hover:text-blue-400 transition-colors">Email</span>
            </label>
            <label className="flex items-center cursor-pointer group">
              <input
                type="radio"
                name="scamType"
                value="text"
                checked={scamType === "text"}
                onChange={(e) => handleScamTypeChange(e.target.value as "text")}
                className="w-4 h-4 text-blue-400 bg-slate-800 border-slate-600 focus:ring-blue-400 focus:ring-2"
              />
              <span className="ml-2 text-slate-300 group-hover:text-blue-400 transition-colors">Tin nhắn SMS</span>
            </label>
            <label className="flex items-center cursor-pointer group">
              <input
                type="radio"
                name="scamType"
                value="call"
                checked={scamType === "call"}
                onChange={(e) => handleScamTypeChange(e.target.value as "call")}
                className="w-4 h-4 text-blue-400 bg-slate-800 border-slate-600 focus:ring-blue-400 focus:ring-2"
              />
              <span className="ml-2 text-slate-300 group-hover:text-blue-400 transition-colors">Cuộc gọi điện thoại</span>
            </label>
          </div>
        </div>

        {/* Email Fields */}
        {scamType === "email" && (
          <div className="space-y-6">
            <div>
              <label htmlFor="subject" className="block text-sm font-semibold text-slate-300 mb-2">
                Tiêu đề Email
              </label>
              <input
                type="text"
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Nhập dòng tiêu đề email đáng ngờ"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                required
              />
            </div>
            <div>
              <label htmlFor="body" className="block text-sm font-semibold text-slate-300 mb-2">
                Nội dung Email
              </label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Dán toàn bộ nội dung email tại đây (nên xóa mật khẩu, số tài khoản hoặc thông tin nhạy cảm trước khi gửi)"
                rows={10}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all resize-y"
                required
              />
            </div>
          </div>
        )}

        {/* Text Message Field */}
        {scamType === "text" && (
          <div>
            <label htmlFor="textMessage" className="block text-sm font-semibold text-slate-300 mb-2">
              Nội dung tin nhắn SMS
            </label>
            <textarea
              id="textMessage"
              value={textMessage}
              onChange={(e) => setTextMessage(e.target.value)}
              placeholder="Dán nội dung tin nhắn bạn nhận được vào đây"
              rows={8}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all resize-y"
              required
            />
          </div>
        )}

        {/* Phone Call Description */}
        {scamType === "call" && (
          <div>
            <label htmlFor="callDescription" className="block text-sm font-semibold text-slate-300 mb-2">
              Mô tả cuộc gọi điện thoại
            </label>
            <textarea
              id="callDescription"
              value={callDescription}
              onChange={(e) => setCallDescription(e.target.value)}
              placeholder="Mô tả chi tiết cuộc gọi: người gọi tự xưng là ai, họ nói gì, yêu cầu bạn làm gì (cài app, cung cấp OTP, chuyển tiền...)?"
              rows={10}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all resize-y"
              required
            />
          </div>
        )}

        {/* Submit Button */}
        <div className="mt-8">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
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

      {/* Error Display */}
      {error && (
        <div className="mt-6 bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <p className="text-red-400 font-medium">Lỗi: {error}</p>
        </div>
      )}

      {/* Follow-up Questions */}
      {showFollowup && result && result.followup && (
        <div className="mt-8 bg-slate-900/50 rounded-xl p-8 border border-slate-800 shadow-xl">
          <h2 className="text-2xl font-bold text-white mb-4">Cung cấp thêm ngữ cảnh để đánh giá chính xác hơn</h2>
          <p className="text-slate-400 mb-6">{result.followup.message}</p>

          <div className="space-y-6">
            {result.followup.questions.map((question, index) => (
              <div key={index}>
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  {index + 1}. {question}
                </label>
                <textarea
                  value={followupResponses[index] || ""}
                  onChange={(e) => updateFollowupResponse(index, e.target.value)}
                  placeholder="Nhập câu trả lời của bạn..."
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all resize-y"
                  required
                />
              </div>
            ))}
          </div>

          <div className="mt-8">
            <button
              onClick={handleFollowupSubmit}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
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
          </div>
        </div>
      )}

      {/* Results Display */}
      {result && !showFollowup && (
        <div className="mt-8 bg-slate-900/50 rounded-xl p-8 border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Kết quả phân tích</h2>
            {result.enhanced_by_ai && (
              <span className="px-3 py-1 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/40 text-purple-300 rounded-full text-sm font-semibold">
                ✨ AI nâng cao
              </span>
            )}
          </div>

          {/* Risk Score */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-300">
                Điểm rủi ro ({RISK_LEVEL_LABELS[result.risk_level] || result.risk_level})
              </span>
              <span className={`text-2xl font-bold px-4 py-1 rounded-lg border ${getRiskColor(result.risk_level)}`}>
                {result.risk_score}/100
              </span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  result.risk_level === "low"
                    ? "bg-green-400"
                    : result.risk_level === "medium"
                    ? "bg-yellow-400"
                    : "bg-red-400"
                }`}
                style={{ width: `${result.risk_score}%` }}
              />
            </div>
          </div>

          {/* Verdict */}
          <div className={`mb-6 p-4 rounded-lg border ${getRiskColor(result.risk_level)}`}>
            <h3 className="font-semibold mb-2">Kết luận</h3>
            <p className="text-sm">{result.verdict}</p>
          </div>

          {/* Report Scam Button */}
          <div className="mb-6">
            <button
              onClick={openReportModal}
              className="w-full bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-400 font-semibold py-3 px-6 rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Gửi báo cáo lừa đảo
            </button>
          </div>

          {/* Matched Keywords */}
          {result.matched_keywords.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold text-slate-300 mb-3">Dấu hiệu / Từ khóa đáng ngờ phát hiện được</h3>
              <div className="flex flex-wrap gap-2">
                {result.matched_keywords.map((keyword, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-orange-400/10 border border-orange-400/30 text-orange-400 rounded-full text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          <div>
            <h3 className="font-semibold text-slate-300 mb-3">Khuyến nghị an toàn</h3>
            <ul className="space-y-2">
              {result.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start text-slate-400 text-sm">
                  <span className="text-blue-400 mr-2">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Chat Interface */}
          {sessionId && (
            <div className="mt-8 pt-8 border-t border-slate-700">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Hỏi đáp thêm với trợ lý AI
              </h3>
              <p className="text-slate-400 text-sm mb-4">Bạn có thắc mắc gì về kết quả phân tích này? Hãy đặt câu hỏi!</p>

              {chatMessages.length > 0 && (
                <div className="mb-4 space-y-3 max-h-64 overflow-y-auto">
                  {chatMessages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-lg px-4 py-2 ${
                          msg.role === "user"
                            ? "bg-blue-500 text-white"
                            : "bg-slate-800 text-slate-200 border border-slate-700"
                        }`}
                      >
                        <p className="text-sm">{msg.message}</p>
                      </div>
                    </div>
                  ))}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg px-4 py-2">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse"></div>
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse" style={{ animationDelay: "0.2s" }}></div>
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse" style={{ animationDelay: "0.4s" }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập câu hỏi về kết quả phân tích này..."
                  disabled={isChatLoading}
                  className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isChatLoading || !chatInput.trim()}
                  aria-label="Gửi câu hỏi"
                  className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Report Scam Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-xl border border-slate-700 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6 border-b border-slate-700">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Gửi báo cáo lừa đảo</h2>
                <button
                  onClick={() => setShowReportModal(false)}
                  aria-label="Đóng cửa sổ"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-slate-400 text-sm mt-2">
                Đóng góp mẫu lừa đảo này vào kho dữ liệu cảnh báo. Vui lòng xóa mật khẩu, số tài khoản hoặc thông tin nhạy cảm trước khi gửi.
              </p>
            </div>

            <div className="p-6 space-y-4">
              {reportError && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <p className="text-red-400 text-sm font-medium">Lỗi: {reportError}</p>
                </div>
              )}

              {reportSuccess ? (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-6 text-center">
                  <svg className="w-16 h-16 mx-auto text-green-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="text-xl font-bold text-green-400 mb-2">
                    {reportResponseData?.duplicate ? "Đã ghi nhận báo cáo trùng khớp" : "Đã lưu báo cáo thành công"}
                  </h3>
                  <p className="text-slate-300 mb-3">{reportResponseData?.message}</p>

                  <div className="bg-slate-800/50 rounded-lg p-4 mb-4 text-left">
                    <div className="text-sm space-y-2">
                      <div>
                        <span className="text-slate-400">Mã vụ việc:</span>{" "}
                        <span className="text-blue-400 font-mono">{reportResponseData?.scam_id}</span>
                      </div>
                      {reportResponseData?.duplicate && (
                        <div>
                          <span className="text-slate-400">Tổng lượt báo cáo:</span>{" "}
                          <span className="text-yellow-400">{reportResponseData?.report_count}</span>
                        </div>
                      )}
                      {!reportResponseData?.duplicate && (
                        <div>
                          <span className="text-slate-400">Mức độ nghiêm trọng:</span>{" "}
                          <span className="text-orange-400">{reportResponseData?.severity}/10</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {reportResponseData?.demo_note && (
                    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                      <p className="text-xs text-yellow-300">
                        <span className="font-semibold">Lưu ý:</span> {reportResponseData.demo_note}
                      </p>
                    </div>
                  )}

                  <p className="text-slate-400 text-sm mt-3">Bạn có thể vào mục Kho lừa đảo để xem bản ghi vừa gửi.</p>
                </div>
              ) : (
                <>
                  {/* Title */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">
                      Tiêu đề vụ lừa đảo *
                    </label>
                    <input
                      type="text"
                      value={reportTitle}
                      onChange={(e) => setReportTitle(e.target.value)}
                      placeholder="Mô tả ngắn gọn về vụ lừa đảo"
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all"
                      required
                    />
                  </div>

                  {/* Content */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">
                      Nội dung lừa đảo *
                    </label>
                    <textarea
                      value={reportContent}
                      onChange={(e) => setReportContent(e.target.value)}
                      placeholder="Nội dung email/tin nhắn/cuộc gọi lừa đảo (đã xóa thông tin cá nhân nhạy cảm)"
                      rows={6}
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all resize-y"
                      required
                    />
                  </div>

                  {/* Email (Optional) */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">
                      Email liên hệ (Không bắt buộc)
                    </label>
                    <input
                      type="email"
                      value={reportEmail}
                      onChange={(e) => setReportEmail(e.target.value)}
                      placeholder="Không bắt buộc; không nên dùng email tài khoản ngân hàng nhạy cảm"
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all"
                    />
                  </div>

                  {/* Additional Info (Optional) */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">
                      Thông tin bổ sung (Không bắt buộc)
                    </label>
                    <textarea
                      value={reportAdditionalInfo}
                      onChange={(e) => setReportAdditionalInfo(e.target.value)}
                      placeholder="Thông tin người gửi, đường link hoặc bối cảnh nhận được (đã xóa thông tin nhạy cảm)"
                      rows={3}
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all resize-y"
                    />
                  </div>

                  {/* Scam Type Display */}
                  <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
                    <p className="text-sm text-slate-400">
                      Loại hình lừa đảo:{" "}
                      <span className="text-orange-400 font-semibold">{SCAM_TYPE_LABELS[scamType]}</span>
                    </p>
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setShowReportModal(false)}
                      className="flex-1 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg transition-all"
                    >
                      Hủy
                    </button>
                    <button
                      onClick={handleReportSubmit}
                      disabled={isReportSubmitting}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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
