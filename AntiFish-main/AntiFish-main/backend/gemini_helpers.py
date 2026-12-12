import os
import time
import json
from google import genai
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)
    print("[GEMINI] Đã nạp API key thành công")
else:
    client = None
    print("[GEMINI] CẢNH BÁO: Chưa cấu hình GEMINI_API_KEY trong biến môi trường")

last_request_time = 0
MIN_REQUEST_INTERVAL = 2


def rate_limit_check():
    """Kiểm tra giới hạn tần suất gọi API."""
    global last_request_time
    current_time = time.time()
    time_since_last = current_time - last_request_time

    if time_since_last < MIN_REQUEST_INTERVAL:
        wait_time = MIN_REQUEST_INTERVAL - time_since_last
        print(f"[GEMINI] Đang giới hạn tần suất - chờ {wait_time:.2f}s...")
        time.sleep(wait_time)

    last_request_time = time.time()


def _strip_json_fences(text: str) -> str:
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return text.strip()


def handle_gemini_error(e: Exception, context: str) -> dict:
    """Xử lý lỗi Gemini API với thông báo tiếng Việt thân thiện."""
    error_str = str(e)

    if "429" in error_str or "RESOURCE_EXHAUSTED" in error_str:
        print(f"[GEMINI] Vượt giới hạn tốc độ tại {context}")
        return {
            "error_type": "rate_limit",
            "message": "Hệ thống AI đang quá tải. Đang sử dụng kết quả phân tích dự phòng.",
        }

    if "quota" in error_str.lower():
        print(f"[GEMINI] Hết hạn mức API tại {context}")
        return {
            "error_type": "quota",
            "message": "Đã hết hạn mức API. Đang sử dụng kết quả phân tích tiêu chuẩn.",
        }

    print(f"[GEMINI] Lỗi tại {context}: {e}")
    return {
        "error_type": "generic",
        "message": "Dịch vụ AI tạm thời gián đoạn. Đang sử dụng kết quả phân tích tiêu chuẩn.",
    }


def generate_followup_questions(scam_type: str, ml_analysis: dict, original_content: str) -> dict:
    """Sử dụng Gemini tạo 2-4 câu hỏi làm rõ tình huống bằng tiếng Việt."""
    if not GEMINI_API_KEY or not client:
        return {
            "has_followup": False,
            "questions": [],
            "message": "Chưa cấu hình GEMINI_API_KEY",
        }

    try:
        prompt = f"""Bạn là chuyên gia phòng chống lừa đảo trực tuyến. Dựa trên kết quả phân tích dưới đây, hãy tạo 2-4 câu hỏi ngắn gọn bằng TIẾNG VIỆT để làm rõ tình huống của người dùng và đánh giá chính xác hơn.

Loại nội dung: {scam_type}
Mức độ rủi ro ban đầu: {ml_analysis.get('risk_level', 'unknown')}
Điểm rủi ro: {ml_analysis.get('risk_score', 0)}/100
Kết luận sơ bộ: {ml_analysis.get('verdict', '')}
Dấu hiệu phát hiện: {', '.join(ml_analysis.get('matched_keywords', []))}

Nội dung gốc:
{original_content[:500]}

Hãy đặt 2-4 câu hỏi cụ thể bằng tiếng Việt để làm rõ:
1. Tính xác thực của người gửi/người gọi
2. Bối cảnh nhận được thông điệp này
3. Người dùng đã thực hiện thao tác nào chưa (bấm link, nhập OTP, chuyển tiền...)
4. Các dấu hiệu bất thường cần kiểm chứng thêm

Chỉ trả về một mảng JSON chứa các chuỗi câu hỏi tiếng Việt. Ví dụ:
["Câu hỏi 1?", "Câu hỏi 2?", "Câu hỏi 3?"]

Không kèm theo bất kỳ văn bản giải thích nào khác."""

        print("[GEMINI] Đang gửi yêu cầu tạo câu hỏi làm rõ...")
        rate_limit_check()

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )
        questions_text = _strip_json_fences(response.text)
        print(f"[GEMINI] Phản hồi câu hỏi: {questions_text}")

        questions = json.loads(questions_text)

        return {
            "has_followup": True,
            "questions": questions,
            "message": "Vui lòng trả lời các câu hỏi sau để hệ thống đánh giá chính xác hơn tình huống của bạn:",
        }

    except Exception as e:
        error_info = handle_gemini_error(e, "generate_followup_questions")
        print(f"[GEMINI] {error_info['message']}")
        return generate_fallback_questions(scam_type, ml_analysis)


def generate_fallback_questions(scam_type: str, ml_analysis: dict) -> dict:
    """Tạo câu hỏi dự phòng bằng tiếng Việt khi Gemini API gặp sự cố."""
    questions = []

    if scam_type == "email":
        questions = [
            "Bạn có quen biết người gửi hoặc đã từng trao đổi với họ trước đây không?",
            "Bạn có đang chờ email này hay nội dung có liên quan đến dịch vụ bạn đang sử dụng không?",
            "Email có yêu cầu bạn bấm vào đường link, tải tệp đính kèm hoặc cung cấp thông tin cá nhân/mã OTP không?",
            "Bạn đã kiểm tra xem địa chỉ email người gửi có khớp với tên miền chính thức của tổ chức họ tự xưng chưa?",
        ]
    elif scam_type == "text":
        questions = [
            "Bạn có nhận ra số điện thoại hoặc tên thương hiệu gửi tin nhắn này không?",
            "Tin nhắn có liên quan đến giao dịch hoặc đơn hàng thực tế nào của bạn hiện tại không?",
            "Tin nhắn có chứa đường link lạ hoặc yêu cầu bạn cung cấp mã OTP / chuyển tiền không?",
            "Bạn đã kiểm tra lại qua tổng đài hoặc ứng dụng chính thức của tổ chức đó chưa?",
        ]
    elif scam_type == "call":
        questions = [
            "Số điện thoại hiển thị có trùng khớp với số tổng đài chính thức của cơ quan/tổ chức họ tự xưng không?",
            "Người gọi có yêu cầu cung cấp thông tin cá nhân, mật khẩu, mã OTP hoặc chuyển tiền không?",
            "Họ có cho bạn thời gian xác minh độc lập hay liên tục thúc giục, gây áp lực tâm lý?",
            "Họ có đe dọa bắt giữ, kiện tụng, khóa tài khoản hoặc hậu quả pháp lý nghiêm trọng không?",
        ]

    risk_level = ml_analysis.get("risk_level", "medium")
    if risk_level == "high":
        questions = questions[:4]
    elif risk_level == "medium":
        questions = questions[:3]
    else:
        questions = questions[:2]

    return {
        "has_followup": True,
        "questions": questions,
        "message": "Vui lòng trả lời các câu hỏi sau để hệ thống đánh giá chính xác hơn tình huống của bạn:",
    }


def analyze_with_gemini(
    scam_type: str,
    ml_analysis: dict,
    original_content: str,
    user_responses: list = None,
) -> dict:
    """Dùng Gemini phân tích nâng cao bằng tiếng Việt dựa trên kết quả ML và phản hồi người dùng."""
    if not GEMINI_API_KEY or not client:
        return ml_analysis

    try:
        context = f"""Bạn là chuyên gia phòng chống lừa đảo trực tuyến. Hãy đưa ra phân tích toàn diện bằng TIẾNG VIỆT dựa trên dữ liệu sau:

Loại nội dung: {scam_type}
Mức độ rủi ro ban đầu: {ml_analysis.get('risk_level', 'unknown')}
Điểm rủi ro: {ml_analysis.get('risk_score', 0)}/100
Kết luận ban đầu: {ml_analysis.get('verdict', '')}
Dấu hiệu đáng ngờ: {', '.join(ml_analysis.get('matched_keywords', []))}

Nội dung gốc:
{original_content[:800]}
"""

        if user_responses:
            context += "\nCâu trả lời của người dùng cho các câu hỏi làm rõ:\n"
            for i, response in enumerate(user_responses, 1):
                context += f"{i}. {response}\n"

        context += """
Dựa trên toàn bộ thông tin trên, hãy cung cấp:
1. Mức độ rủi ro cập nhật ("low" | "medium" | "high")
2. Kết luận rõ ràng, dễ hiểu bằng tiếng Việt (2-3 câu)
3. 3-5 khuyến nghị cụ thể, sát với tình huống bằng tiếng Việt

Trả về đúng định dạng JSON (chú ý risk_level vẫn dùng giá trị tiếng Anh "low", "medium", hoặc "high"):
{
  "risk_level": "low|medium|high",
  "risk_score": <số từ 0 đến 100>,
  "verdict": "Kết luận tiếng Việt của bạn",
  "recommendations": ["Khuyến nghị 1", "Khuyến nghị 2"]
}"""

        print("[GEMINI] Đang gửi yêu cầu phân tích nâng cao...")
        rate_limit_check()

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=context,
        )
        result_text = _strip_json_fences(response.text)
        print(f"[GEMINI] Nhận phản hồi phân tích nâng cao: {result_text[:200]}...")

        gemini_analysis = json.loads(result_text)

        enhanced_analysis = ml_analysis.copy()
        enhanced_analysis.update(
            {
                "risk_level": gemini_analysis.get("risk_level", ml_analysis["risk_level"]),
                "risk_score": gemini_analysis.get("risk_score", ml_analysis["risk_score"]),
                "verdict": gemini_analysis.get("verdict", ml_analysis["verdict"]),
                "recommendations": gemini_analysis.get(
                    "recommendations", ml_analysis.get("recommendations", [])
                ),
                "enhanced_by_ai": True,
            }
        )

        return enhanced_analysis

    except Exception as e:
        error_info = handle_gemini_error(e, "analyze_with_gemini")
        print(f"[GEMINI] {error_info['message']} - Trả về kết quả ML ban đầu")
        return ml_analysis


def chat_with_gemini(
    scam_type: str,
    original_content: str,
    ml_analysis: dict,
    chat_history: list,
    user_message: str,
) -> str:
    """Tiếp tục trò chuyện hỏi đáp bằng tiếng Việt với người dùng về kết quả phân tích."""
    if not GEMINI_API_KEY or not client:
        return "Xin lỗi, tính năng trò chuyện AI cần cấu hình GEMINI_API_KEY trong file backend/.env để hoạt động."

    try:
        context = f"""Bạn là trợ lý phòng chống lừa đảo thân thiện và am hiểu. Bạn vừa phân tích một nội dung đáng ngờ loại {scam_type} cho người dùng. Hãy trả lời hoàn toàn bằng TIẾNG VIỆT.

Nội dung gốc:
{original_content[:800]}

Kết quả phân tích:
- Mức độ rủi ro: {ml_analysis.get('risk_level', 'unknown')}
- Điểm rủi ro: {ml_analysis.get('risk_score', 0)}/100
- Kết luận: {ml_analysis.get('verdict', '')}
"""

        if chat_history:
            context += "\nLịch sử hội thoại gần đây:\n"
            for msg in chat_history[-6:]:
                role = "Người dùng" if msg["role"] == "user" else "Trợ lý"
                context += f"{role}: {msg['message']}\n"
            context += "\n"

        context += f"""Câu hỏi của người dùng: {user_message}

Hãy trả lời súc tích, dễ hiểu và hữu ích bằng tiếng Việt (2-4 câu):
- Giải đáp thắc mắc về kết quả phân tích
- Đưa ra lời khuyên an toàn thiết thực
- Giải thích rõ các dấu hiệu rủi ro nếu cần

Giữ văn phong tự nhiên, thân thiện và trực tiếp."""

        print("[GEMINI] Đang xử lý tin nhắn trò chuyện...")
        rate_limit_check()

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=context,
        )

        ai_response = response.text.strip()
        print(f"[GEMINI] Đã tạo phản hồi chat: {ai_response[:100]}...")

        return ai_response

    except Exception as e:
        error_info = handle_gemini_error(e, "chat_with_gemini")
        print(f"[GEMINI] {error_info['message']}")

        if "rate_limit" in error_info.get("error_type", ""):
            return (
                "Hệ thống AI hiện đang quá tải. Dựa trên kết quả phân tích ban đầu, nội dung của bạn được xếp mức rủi ro "
                + str(ml_analysis.get("risk_level", "không xác định"))
                + ". Vui lòng làm theo các khuyến nghị an toàn ở phía trên!"
            )

        return "Xin lỗi, đã có lỗi xảy ra khi xử lý câu hỏi của bạn. Bạn vui lòng tham khảo các khuyến nghị an toàn ở phía trên hoặc thử hỏi lại sau ít phút."
