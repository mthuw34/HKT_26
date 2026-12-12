import asyncio
import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field
from typing import Any, Dict, Optional, List
from datetime import datetime, timezone
import uuid

from text_helpers import ALPHA, RULE_OVERRIDE, SPAM_THRESHOLD, predict_spam, sms_model
from email_helpers import predict_phishing, email_model
from gemini_helpers import generate_followup_questions, analyze_with_gemini
import local_db
from news_helpers import get_news, peek_news
import assistant_helpers
from qr_guard_helpers import scan_qr_or_url
import game_helpers

# Tự động khởi tạo SQLite local + dữ liệu mẫu khi chưa dùng Firebase
local_db.init_local_db()

app = FastAPI()


def get_allowed_origins() -> List[str]:
    configured_origins = os.getenv("BACKEND_CORS_ORIGINS")
    if configured_origins:
        return [
            origin.strip()
            for origin in configured_origins.split(",")
            if origin.strip()
        ]

    return [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "https://chrisnapcode.github.io",
    ]


app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

sessions = {}

DEFAULT_RECOMMENDATIONS = {
    "email": [
        "Tuyệt đối không bấm vào đường link trong các email bất ngờ hoặc đáng ngờ",
        "Kiểm tra kỹ địa chỉ email người gửi — chú ý các lỗi chính tả hoặc tên miền giả mạo",
        "Không cung cấp thông tin cá nhân, mật khẩu, mã OTP hoặc dữ liệu tài chính qua email",
        "Chủ động liên hệ trực tiếp với tổ chức qua website hoặc số tổng đài chính thức",
        "Cảnh giác với các lời đe dọa khóa tài khoản hoặc thúc giục hành động gấp",
        "Kiểm tra các lỗi chính tả, ngữ pháp hoặc lời chào chung chung bất thường",
    ],
    "text": [
        "Tuyệt đối không chia sẻ mã xác thực OTP hoặc mật khẩu qua tin nhắn",
        "Không bấm vào đường link trong các tin nhắn lạ hoặc bất ngờ",
        "Tự xác minh danh tính người gửi thông qua kênh liên lạc chính thức",
        "Cảnh giác với các yêu cầu đóng phí, nộp phạt hoặc chuyển khoản gấp",
        "Không mua thẻ cào, thẻ quà tặng hoặc chuyển tiền cho người không quen biết",
    ],
    "call": [
        "Tuyệt đối không cung cấp thông tin cá nhân, CCCD, mật khẩu hay mã OTP qua cuộc gọi lạ",
        "Cơ quan công an, viện kiểm sát, tòa án không làm việc hay ra lệnh bắt giữ qua điện thoại",
        "Cúp máy ngay và tự gọi lại theo số tổng đài chính thức nếu cần xác minh",
        "Không tin hoàn toàn vào số hiển thị (Caller ID) vì số điện thoại có thể bị giả mạo",
        "Cảnh giác trước mọi lời đe dọa pháp lý hoặc yêu cầu chuyển tiền vào 'tài khoản tạm giữ'",
    ],
}


class ScamAnalysisRequest(BaseModel):
    scam_type: str
    subject: Optional[str] = None
    body: Optional[str] = None
    text_message: Optional[str] = None
    call_description: Optional[str] = None


class ConversationResponse(BaseModel):
    session_id: str
    responses: List[str]


class ChatMessage(BaseModel):
    session_id: str
    message: str


class ScamReport(BaseModel):
    scam_type: str
    title: str
    content: str
    reporter_email: Optional[str] = None
    additional_info: Optional[str] = None

    @property
    def is_valid(self):
        title = self.title.strip()
        content = self.content.strip()
        reporter_email = (self.reporter_email or "").strip()
        additional_info = (self.additional_info or "").strip()

        return (
            0 < len(title) <= 200
            and 0 < len(content) <= 5000
            and len(reporter_email) <= 320
            and len(additional_info) <= 1000
            and self.scam_type in ["email", "text", "call"]
        )


class SimilarScamRequest(BaseModel):
    content: str
    type: Optional[str] = None


class QRScanRequest(BaseModel):
    url: str
    inputType: Optional[str] = "DIRECT_URL"


class GameAttackRequest(BaseModel):
    channel: str = "sms"
    sender: str = ""
    subject: str = ""
    body: str = ""
    npc_id: str = "elder"


class GameDefenseRequest(BaseModel):
    npc_id: str = "elder"
    scenario: Dict[str, Any] = Field(default_factory=dict)
    action: str = "reject_block"
    found_flags: List[str] = Field(default_factory=list)
    custom_reply: str = ""


@app.get("/api/hello")
def read_root():
    return {"message": "Xin chào từ máy chủ Python ZooZone!"}


@app.get("/health")
def health_check():
    return {
        "ok": True,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": "1.0.0",
    }


@app.post("/api/qr-scan")
@app.post("/api/scan")
async def qr_scan_endpoint(request: QRScanRequest):
    """Quét và phân tích an toàn mã QR / đường dẫn URL."""
    try:
        result = await asyncio.to_thread(
            scan_qr_or_url,
            request.url,
            request.inputType or "DIRECT_URL",
        )
        return result
    except ValueError as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})
    except Exception as exc:
        print(f"[QR_GUARD] Lỗi quét URL: {exc}")
        return JSONResponse(
            status_code=500,
            content={"error": f"Đã xảy ra lỗi kỹ thuật trong quá trình phân tích URL: {exc}"},
        )


@app.get("/api/game/state")
async def game_state_endpoint():
    """Lấy trạng thái ván chơi mô phỏng và kho kịch bản CSV."""
    return {
        "success": True,
        "game_state": game_helpers.get_public_game_state(),
        "high_scams": game_helpers.read_high_scams(),
    }


@app.post("/api/game/reset")
async def game_reset_endpoint():
    """Khởi tạo lại ván chơi mới với ví cư dân ngẫu nhiên."""
    return {
        "success": True,
        "game_state": game_helpers.reset_game_state(),
    }


@app.post("/api/game/evaluate")
async def game_evaluate_endpoint(request: GameAttackRequest):
    """Chấm điểm lượt tấn công giả lập trong trò chơi Siêu Lừa Ảo."""
    body = request.body.strip()
    if not body:
        return JSONResponse(
            status_code=400,
            content={"success": False, "error": "Vui lòng nhập nội dung tin nhắn!"},
        )
    channel = request.channel.lower()
    subject = request.subject.strip() if channel == "gmail" else ""
    result = await asyncio.to_thread(
        game_helpers.evaluate_attack_turn,
        channel,
        request.sender.strip(),
        subject,
        body,
        request.npc_id.strip(),
    )
    status_code = 400 if (not result.get("success") and not result.get("broke_error")) else 200
    return JSONResponse(status_code=status_code, content=result)


@app.get("/api/game/defense-scenario")
async def game_defense_scenario_endpoint(npc_id: str = "elder", ai: int = 0):
    """Lấy một tình huống hộp thư đến cho chế độ Phe Phòng Thủ."""
    scenario = await asyncio.to_thread(
        game_helpers.get_defense_scenario,
        npc_id,
        ai == 1,
    )
    return {"success": True, "scenario": scenario}


@app.post("/api/game/evaluate-defense")
async def game_evaluate_defense_endpoint(request: GameDefenseRequest):
    """Chấm điểm quyết định Nhận tin / Chặn tin trong chế độ Phe Phòng Thủ."""
    result = await asyncio.to_thread(
        game_helpers.evaluate_defense_response,
        request.npc_id.strip(),
        request.scenario,
        request.action.strip(),
        request.found_flags,
        request.custom_reply.strip(),
    )
    return {"success": True, **result}


@app.get("/api/game/download-csv")
async def game_download_csv_endpoint():
    """Tải tệp CSV lưu các kịch bản lừa đảo điểm cao."""
    data = game_helpers.read_csv_bytes()
    return Response(
        content=data,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="high_scam_samples.csv"'},
    )


@app.get("/api/news")
async def list_news(limit: int = 60, category: Optional[str] = None, refresh: bool = False):
    from fastapi.concurrency import run_in_threadpool
    import logging

    try:
        data = await run_in_threadpool(get_news, force=refresh)
        items = data["items"]
        if category is not None:
            items = [item for item in items if item["category"] == category]
        items = items[:max(1, min(limit, 200))]
        return {**data, "items": items, "count": len(items)}
    except Exception:
        logging.getLogger(__name__).exception("Failed to load news")
        return {"items": [], "count": 0, "error": "Không thể tải tin tức"}


class AssistantTurn(BaseModel):
    role: str = Field(max_length=20)
    content: str = Field(max_length=8000)


class AssistantRequest(BaseModel):
    messages: List[AssistantTurn] = Field(max_length=40)


@app.post("/api/assistant/chat")
async def assistant_chat(payload: AssistantRequest, request: Request):
    """Chatbox tra cứu thông tin lừa đảo (không cần phiên phân tích)."""
    from fastapi.concurrency import run_in_threadpool
    from fastapi.responses import JSONResponse
    import logging

    client_ip = request.client.host if request.client else "unknown"
    if not assistant_helpers.check_rate_limit(client_ip):
        return JSONResponse(
            status_code=429,
            content={"success": False, "error": "Bạn gửi quá nhanh, vui lòng thử lại sau ít giây."},
        )

    messages = assistant_helpers.sanitize_messages(payload.messages)
    if not messages:
        return {"success": False, "error": "Vui lòng nhập câu hỏi.", "reply": "", "sources": [], "suggestions": []}

    try:
        news_items = await run_in_threadpool(peek_news)
        return await run_in_threadpool(assistant_helpers.answer, messages, news_items)
    except Exception:
        logging.getLogger(__name__).exception("Lỗi chatbox trợ lý")
        return {
            "success": False,
            "error": "Trợ lý đang gặp sự cố, vui lòng thử lại sau.",
            "reply": "",
            "sources": [],
            "suggestions": [],
        }


@app.get("/api/model-status")
def model_status():
    return {
        "success": True,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "models": {
            "email": {
                "loaded": email_model is not None,
                "type": "TF-IDF + Logistic Regression kết hợp luật dấu hiệu Việt/Anh",
                "artifact": "backend/models/email_model.joblib",
                "notebook": "modeling/email_model.ipynb",
                "evaluation": {
                    "test_pr_auc": 0.9984,
                    "test_accuracy": 0.9830,
                    "test_size": 7831,
                    "split_note": "Kết quả đánh giá trên tập kiểm thử theo nhóm trong notebook",
                },
            },
            "sms": {
                "loaded": sms_model is not None,
                "type": "TF-IDF + Logistic Regression kết hợp bộ luật Việt/Anh",
                "artifact": "backend/models/text_model_pipeline.joblib",
                "notebook": "modeling/text_model.ipynb",
                "thresholds": {
                    "spam_threshold": SPAM_THRESHOLD,
                    "ml_rule_blend_alpha": ALPHA,
                    "rule_override": RULE_OVERRIDE,
                },
                "evaluation": {
                    "test_pr_auc": 0.9801,
                    "test_accuracy": 0.9864,
                    "test_size": 516,
                    "edge_case_accuracy": 0.8667,
                    "edge_case_size": 30,
                },
            },
            "call": {
                "loaded": True,
                "type": "Bộ luật từ khóa nhận diện cuộc gọi lừa đảo (Việt/Anh)",
                "artifact": None,
                "notebook": None,
                "evaluation": None,
            },
        },
        "similarity_search": {
            "implementation": "So khớp từ vựng + cụm 2 từ (Jaccard) trên Firestore hoặc SQLite cục bộ",
            "storage": "SQLite cục bộ (dự phòng tự động khi chưa cấu hình Firestore)",
            "vector_search": False,
        },
        "limitations": [
            "Các chỉ số trong notebook chỉ mang tính minh họa dự án, không thay thế giải pháp bảo mật chuyên dụng.",
            "Phân tích cuộc gọi hiện sử dụng bộ luật từ khóa thay vì mô hình học máy.",
            "Tìm kiếm vụ việc tương tự hiện dùng độ trùng lặp từ (Jaccard), chưa dùng tìm kiếm vector.",
            "Phiên hội thoại lưu trong bộ nhớ RAM và sẽ bị xóa khi khởi động lại backend.",
        ],
    }


@app.post("/api/count")
async def count_event(request: Request):
    data = await request.json()
    print(f"Đã ghi nhận sự kiện count: {data}")
    return {"status": "printed"}


@app.post("/api/analyze-scam")
async def analyze_scam(request: ScamAnalysisRequest):
    """Phân tích nội dung có nguy cơ lừa đảo bằng mô hình ML / bộ luật và tạo câu hỏi làm rõ."""
    print(f"Đang phân tích loại {request.scam_type}...")

    session_id = str(uuid.uuid4())

    # Phân tích Email
    if request.scam_type == "email" and request.subject and request.body:
        try:
            analysis = predict_phishing(request.subject, request.body)
            print(f"Kết quả phân tích Email: {analysis}")

            original_content = f"Tiêu đề: {request.subject}\n\nNội dung: {request.body}"
            sessions[session_id] = {
                "scam_type": request.scam_type,
                "ml_analysis": analysis,
                "original_content": original_content,
            }

            followup = generate_followup_questions(request.scam_type, analysis, original_content)

            return {
                "success": True,
                "session_id": session_id,
                "risk_score": analysis["risk_score"],
                "risk_level": analysis["risk_level"],
                "verdict": analysis["verdict"],
                "matched_keywords": analysis["matched_keywords"],
                "recommendations": DEFAULT_RECOMMENDATIONS["email"],
                "followup": followup,
            }
        except Exception as e:
            print(f"Lỗi khi phân tích Email: {e}")
            return {
                "success": False,
                "error": str(e),
            }

    # Phân tích tin nhắn SMS
    elif request.scam_type == "text" and request.text_message:
        try:
            analysis = predict_spam(request.text_message)
            print(f"Kết quả phân tích SMS: {analysis}")

            original_content = request.text_message
            sessions[session_id] = {
                "scam_type": request.scam_type,
                "ml_analysis": analysis,
                "original_content": original_content,
            }

            followup = generate_followup_questions(request.scam_type, analysis, original_content)

            return {
                "success": True,
                "session_id": session_id,
                "risk_score": analysis["risk_score"],
                "risk_level": analysis["risk_level"],
                "verdict": analysis["verdict"],
                "matched_keywords": analysis["matched_keywords"],
                "recommendations": DEFAULT_RECOMMENDATIONS["text"],
                "followup": followup,
            }
        except Exception as e:
            print(f"Lỗi khi phân tích SMS: {e}")
            return {
                "success": False,
                "error": str(e),
            }

    # Phân tích cuộc gọi (bộ luật từ khóa Việt + Anh)
    elif request.scam_type == "call" and request.call_description:
        content_lower = request.call_description.lower()

        scam_keywords = [
            # Tiếng Việt
            "công an", "viện kiểm sát", "tòa án", "lệnh bắt", "bắt giữ",
            "rửa tiền", "tài khoản tạm giữ", "chuyển tiền", "chuyển khoản",
            "khẩn cấp", "xác minh", "tài khoản", "bị khóa", "đình chỉ",
            "thuế", "phạt nguội", "bảo hiểm xã hội", "vneid", "định danh",
            "mã otp", "otp", "mã xác thực", "thẻ cào", "thẻ quà tặng",
            "trúng thưởng", "hoàn tiền", "ngân hàng", "điện lực", "cắt điện",
            "cài app", "cài ứng dụng", "đường link", "cccd",
            # Tiếng Anh
            "urgent", "verify", "account", "suspended", "irs", "taxes",
            "warrant", "arrest", "legal action", "social security", "medicare",
            "gift card", "wire transfer", "bank", "refund", "prize", "winner",
        ]

        keyword_matches = [keyword for keyword in scam_keywords if keyword in content_lower]
        risk_score = min(len(keyword_matches) * 20, 100)

        if risk_score >= 60:
            risk_level = "high"
            verdict = "Khả năng rất cao là cuộc gọi lừa đảo. Hãy cúp máy ngay và tuyệt đối không cung cấp bất kỳ thông tin nào."
        elif risk_score >= 30:
            risk_level = "medium"
            verdict = "Cuộc gọi có nhiều dấu hiệu đáng ngờ. Hãy cúp máy và tự xác minh qua số tổng đài chính thức."
        else:
            risk_level = "low"
            verdict = "Mức rủi ro thấp, tuy nhiên hãy luôn thận trọng và xác minh danh tính người gọi qua kênh chính thức."

        analysis = {
            "risk_score": risk_score,
            "risk_level": risk_level,
            "verdict": verdict,
            "matched_keywords": keyword_matches,
        }

        original_content = request.call_description
        sessions[session_id] = {
            "scam_type": request.scam_type,
            "ml_analysis": analysis,
            "original_content": original_content,
        }

        followup = generate_followup_questions(request.scam_type, analysis, original_content)

        return {
            "success": True,
            "session_id": session_id,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "verdict": verdict,
            "matched_keywords": keyword_matches,
            "recommendations": DEFAULT_RECOMMENDATIONS["call"],
            "followup": followup,
        }

    return {
        "success": False,
        "error": "Yêu cầu không hợp lệ hoặc thiếu trường thông tin bắt buộc",
    }


@app.post("/api/continue-conversation")
async def continue_conversation(request: ConversationResponse):
    """Xử lý câu trả lời bổ sung của người dùng và trả về phân tích nâng cao."""
    session_id = request.session_id

    if session_id not in sessions:
        return {
            "success": False,
            "error": "Mã phiên không hợp lệ hoặc đã hết hạn",
        }

    session_data = sessions[session_id]
    scam_type = session_data.get("scam_type", "email")

    try:
        enhanced_analysis = analyze_with_gemini(
            scam_type=scam_type,
            ml_analysis=session_data["ml_analysis"],
            original_content=session_data["original_content"],
            user_responses=request.responses,
        )

        recommendations = enhanced_analysis.get(
            "recommendations",
            DEFAULT_RECOMMENDATIONS.get(scam_type, []),
        )
        enhanced_analysis["recommendations"] = recommendations

        sessions[session_id]["enhanced_analysis"] = enhanced_analysis
        sessions[session_id]["chat_history"] = []

        return {
            "success": True,
            "session_id": session_id,
            "risk_score": enhanced_analysis["risk_score"],
            "risk_level": enhanced_analysis["risk_level"],
            "verdict": enhanced_analysis["verdict"],
            "matched_keywords": enhanced_analysis.get("matched_keywords", []),
            "recommendations": recommendations,
            "enhanced_by_ai": enhanced_analysis.get("enhanced_by_ai", False),
        }

    except Exception as e:
        print(f"Lỗi khi tiếp tục hội thoại: {e}")

        recommendations = session_data["ml_analysis"].get(
            "recommendations",
            DEFAULT_RECOMMENDATIONS.get(scam_type, []),
        )

        return {
            "success": True,
            "session_id": session_id,
            "risk_score": session_data["ml_analysis"]["risk_score"],
            "risk_level": session_data["ml_analysis"]["risk_level"],
            "verdict": session_data["ml_analysis"]["verdict"],
            "matched_keywords": session_data["ml_analysis"].get("matched_keywords", []),
            "recommendations": recommendations,
            "error": "Không thể tạo phân tích nâng cao từ AI, đang hiển thị kết quả phân tích ban đầu",
        }


@app.post("/api/chat")
async def chat(request: ChatMessage):
    """Tiếp tục hỏi đáp với AI về kết quả phân tích lừa đảo."""
    session_id = request.session_id

    if session_id not in sessions:
        return {
            "success": False,
            "error": "Mã phiên không hợp lệ hoặc đã hết hạn",
        }

    session_data = sessions[session_id]

    try:
        from gemini_helpers import chat_with_gemini

        ai_response = chat_with_gemini(
            scam_type=session_data["scam_type"],
            original_content=session_data["original_content"],
            ml_analysis=session_data.get("enhanced_analysis", session_data["ml_analysis"]),
            chat_history=session_data.get("chat_history", []),
            user_message=request.message,
        )

        if "chat_history" not in session_data:
            session_data["chat_history"] = []

        session_data["chat_history"].append({"role": "user", "message": request.message})
        session_data["chat_history"].append({"role": "assistant", "message": ai_response})

        return {
            "success": True,
            "response": ai_response,
        }

    except Exception as e:
        print(f"Lỗi khi chat với AI: {e}")
        return {
            "success": False,
            "error": str(e),
        }


@app.get("/api/scams")
async def get_scams_by_type(type: Optional[str] = None):
    """Lấy danh sách các vụ lừa đảo, có thể lọc theo loại (email, text, call)."""
    try:
        from firebase_config import get_firestore_client

        db = get_firestore_client()
        if not db:
            scams = local_db.get_scams(scam_type=type)
            return {
                "success": True,
                "scams": scams,
                "count": len(scams),
                "storage": "sqlite",
            }

        scams = []
        scams_ref = db.collection("scams")
        query = scams_ref.where("type", "==", type) if type else scams_ref

        for doc in query.stream():
            scam_data = doc.to_dict()
            scams.append(
                {
                    "scam_id": scam_data.get("scam_id"),
                    "title": scam_data.get("title"),
                    "content": scam_data.get("content", ""),
                    "type": scam_data.get("type"),
                    "category": scam_data.get("category"),
                    "severity": scam_data.get("severity", 5),
                    "report_count": scam_data.get("report_count", 1),
                    "source": scam_data.get("source"),
                    "first_reported": scam_data.get("first_reported").isoformat()
                    if scam_data.get("first_reported")
                    else None,
                }
            )

        scams.sort(key=lambda x: x["report_count"], reverse=True)

        return {
            "success": True,
            "scams": scams,
            "count": len(scams),
        }

    except Exception as e:
        print(f"Lỗi khi tải danh sách lừa đảo: {e}")
        return {
            "success": False,
            "error": str(e),
        }


@app.post("/api/scams/find-similar")
async def find_similar_scams(request: SimilarScamRequest):
    """Tìm các vụ lừa đảo tương tự bằng so khớp từ khóa Jaccard."""
    try:
        from firebase_config import get_firestore_client

        db = get_firestore_client()
        if not db:
            similar_scams = local_db.find_similar_scams(
                content=request.content,
                scam_type=request.type,
            )
            return {
                "success": True,
                "scams": similar_scams,
                "count": len(similar_scams),
                "storage": "sqlite",
            }

        user_content_lower = request.content.lower()
        scams_ref = db.collection("scams")
        query = scams_ref.where("type", "==", request.type) if request.type else scams_ref

        similar_scams = []
        for doc in query.stream():
            scam_data = doc.to_dict()
            scam_content = f"{scam_data.get('title', '')} {scam_data.get('content', '')}".lower()

            user_words = set(user_content_lower.split())
            scam_words = set(scam_content.split())

            if len(user_words) > 0:
                intersection = user_words.intersection(scam_words)
                union = user_words.union(scam_words)
                similarity = len(intersection) / len(union) if len(union) > 0 else 0

                if similarity > 0.1:
                    similar_scams.append(
                        {
                            "scam_id": scam_data.get("scam_id"),
                            "title": scam_data.get("title"),
                            "content": scam_data.get("content", ""),
                            "type": scam_data.get("type"),
                            "category": scam_data.get("category"),
                            "severity": scam_data.get("severity", 5),
                            "report_count": scam_data.get("report_count", 1),
                            "source": scam_data.get("source"),
                            "first_reported": scam_data.get("first_reported").isoformat()
                            if scam_data.get("first_reported")
                            else None,
                            "similarity_score": similarity,
                        }
                    )

        similar_scams.sort(key=lambda x: x["similarity_score"], reverse=True)

        return {
            "success": True,
            "scams": similar_scams[:20],
            "count": len(similar_scams),
        }

    except Exception as e:
        print(f"Lỗi khi tìm vụ lừa đảo tương tự: {e}")
        return {
            "success": False,
            "error": str(e),
        }


@app.get("/api/scams/by-company")
async def get_scams_by_company(company: str):
    """Tra cứu tất cả các vụ lừa đảo có nhắc tới tên tổ chức / công ty."""
    try:
        from firebase_config import get_firestore_client

        db = get_firestore_client()
        if not db:
            matching_scams = local_db.get_scams_by_company(company=company)
            return {
                "success": True,
                "scams": matching_scams,
                "count": len(matching_scams),
                "company": company,
                "storage": "sqlite",
            }

        company_lower = company.lower()
        scams_ref = db.collection("scams")

        matching_scams = []
        for doc in scams_ref.stream():
            scam_data = doc.to_dict()
            title = scam_data.get("title", "").lower()
            content = scam_data.get("content", "").lower()

            if company_lower in title or company_lower in content:
                matching_scams.append(
                    {
                        "scam_id": scam_data.get("scam_id"),
                        "title": scam_data.get("title"),
                        "content": scam_data.get("content", ""),
                        "type": scam_data.get("type"),
                        "category": scam_data.get("category"),
                        "severity": scam_data.get("severity", 5),
                        "report_count": scam_data.get("report_count", 1),
                        "source": scam_data.get("source"),
                        "first_reported": scam_data.get("first_reported").isoformat()
                        if scam_data.get("first_reported")
                        else None,
                    }
                )

        matching_scams.sort(key=lambda x: x["report_count"], reverse=True)

        return {
            "success": True,
            "scams": matching_scams,
            "count": len(matching_scams),
            "company": company,
        }

    except Exception as e:
        print(f"Lỗi khi tra cứu theo tổ chức: {e}")
        return {
            "success": False,
            "error": str(e),
        }


@app.post("/api/report-scam")
async def report_scam(report: ScamReport):
    """Gửi báo cáo vụ lừa đảo mới từ người dùng vào cơ sở dữ liệu."""
    try:
        from firebase_config import get_firestore_client
        import hashlib

        if not report.is_valid:
            return {
                "success": False,
                "error": "Dữ liệu không hợp lệ: cần có tiêu đề (<= 200 ký tự), nội dung (<= 5000 ký tự) và loại hình là email/text/call",
            }

        db = get_firestore_client()
        if not db:
            return local_db.report_scam(
                scam_type=report.scam_type,
                title=report.title,
                content=report.content,
                reporter_email=report.reporter_email,
                additional_info=report.additional_info,
            )

        now = datetime.now(timezone.utc)
        report_id = hashlib.md5(
            f"{report.scam_type}:{report.content}:{now.isoformat()}".encode()
        ).hexdigest()[:16]

        scam_id = hashlib.md5(
            f"{report.scam_type}:{report.content}".encode()
        ).hexdigest()[:16]

        report_data = {
            "report_id": report_id,
            "scam_type": report.scam_type,
            "title": report.title,
            "content": report.content,
            "reporter_email": report.reporter_email,
            "additional_info": report.additional_info,
            "reported_at": now,
            "status": "demo_auto_added",
            "verified": False,
            "scam_id": scam_id,
        }

        db.collection("user_reports").document(report_id).set(report_data)

        scam_ref = db.collection("scams").document(scam_id)
        existing_scam = scam_ref.get()

        if existing_scam.exists:
            existing_data = existing_scam.to_dict()
            current_count = existing_data.get("report_count", 1)
            scam_ref.update(
                {
                    "report_count": current_count + 1,
                    "last_reported": now,
                    "updated_at": now,
                }
            )

            print(f"[REPORT] Phát hiện vụ lừa đảo trùng khớp, tăng số báo cáo lên {current_count + 1}")

            return {
                "success": True,
                "message": f"Đã ghi nhận báo cáo. Bản ghi lừa đảo trùng khớp hiện có {current_count + 1} lượt báo cáo.",
                "report_id": report_id,
                "scam_id": scam_id,
                "duplicate": True,
                "report_count": current_count + 1,
                "demo_note": "Báo cáo thử nghiệm được lưu tự động và chưa qua kiểm duyệt thủ công.",
            }
        else:
            content_lower = report.content.lower()
            severity = 5
            if any(
                word in content_lower
                for word in [
                    "urgent", "immediately", "suspended", "locked", "verify",
                    "khẩn cấp", "ngay lập tức", "bị khóa", "xác minh", "otp", "công an", "lệnh bắt",
                ]
            ):
                severity = 8
            elif any(
                word in content_lower
                for word in ["warning", "important", "action required", "cảnh báo", "quan trọng"]
            ):
                severity = 7

            scam_doc = {
                "scam_id": scam_id,
                "title": report.title,
                "content": report.content,
                "type": report.scam_type,
                "source": "Người dùng báo cáo",
                "category": "user_reported",
                "url": "",
                "report_count": 1,
                "severity": severity,
                "keywords": [],
                "created_at": now,
                "updated_at": now,
                "first_reported": now,
                "reporter_email": report.reporter_email or "",
            }

            scam_ref.set(scam_doc)

            print(f"[REPORT] Đã thêm vụ lừa đảo mới vào cơ sở dữ liệu: {report.title}")

            return {
                "success": True,
                "message": "Đã lưu báo cáo và thêm vào kho dữ liệu lừa đảo.",
                "report_id": report_id,
                "scam_id": scam_id,
                "duplicate": False,
                "severity": severity,
                "demo_note": "Báo cáo thử nghiệm được lưu tự động và chưa qua kiểm duyệt thủ công.",
            }

    except Exception as e:
        print(f"Lỗi khi gửi báo cáo: {e}")
        return {
            "success": False,
            "error": str(e),
        }
