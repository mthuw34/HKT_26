"""
Hàm hỗ trợ phát hiện Email lừa đảo (Phishing) — hỗ trợ tiếng Việt và tiếng Anh
"""
import re
import pandas as pd
import joblib
import os

# Nạp mô hình phân loại email lừa đảo
MODEL_PATH = os.path.join(os.path.dirname(__file__), "models/email_model.joblib")
try:
    email_model = joblib.load(MODEL_PATH)
    print(f"✓ Đã nạp mô hình Email từ {MODEL_PATH}")
except Exception as e:
    print(f"⚠ Cảnh báo: Không thể nạp mô hình Email: {e}")
    email_model = None

_url_re = re.compile(r"(https?://\S+|www\.\S+)", re.IGNORECASE)


def normalize_text(s: str) -> str:
    """Chuẩn hóa văn bản đầu vào cho mô hình."""
    s = "" if pd.isna(s) else str(s)
    s = s.lower()
    s = re.sub(r"\s+", " ", s).strip()
    return s


def make_text(subject: str, body: str) -> str:
    """Gộp tiêu đề và nội dung email cho mô hình."""
    return f"{normalize_text(subject)} [SUBJECT_END] {normalize_text(body)}"


def email_risk_score(text: str) -> float:
    """Tính xác suất phishing từ mô hình ML (0 đến 1)."""
    if email_model is None:
        return 0.0
    text = normalize_text(text)
    return float(email_model.predict_proba([text])[0][1])


def risk_band(score: float) -> str:
    """Chuyển điểm số thành mức rủi ro."""
    if score >= 0.85:
        return "CAO"
    if score >= 0.50:
        return "ĐÁNG NGỜ"
    if score >= 0.25:
        return "THẤP - TRUNG BÌNH"
    return "THẤP"


def identify_phishing_indicators(subject: str, body: str) -> list:
    """Xác định các dấu hiệu lừa đảo trong email (tiếng Việt & tiếng Anh)."""
    indicators = []
    combined_text = f"{subject} {body}".lower()

    if re.search(
        r"(\b(verify|confirm)\b.*\b(account|identity|information)\b|"
        r"(xác minh|xác thực|cập nhật).*(tài khoản|danh tính|thông tin|sinh trắc học))",
        combined_text,
        re.I,
    ):
        indicators.append("Yêu cầu xác minh tài khoản")

    if re.search(
        r"(\b(suspended|locked|restricted|limited)\b.*\baccount\b|"
        r"(tài khoản|thẻ).*(bị khóa|tạm khóa|đình chỉ|hạn chế|đóng băng)|"
        r"(khóa|đình chỉ|hạn chế).*(tài khoản|thẻ))",
        combined_text,
        re.I,
    ):
        indicators.append("Đe dọa khóa/đình chỉ tài khoản")

    if re.search(
        r"(\b(urgent|immediate|immediately|act now|within \d+ hours?)\b|"
        r"(khẩn cấp|ngay lập tức|gấp|trong vòng \d+ (giờ|phút)|hết hạn hôm nay))",
        combined_text,
        re.I,
    ):
        indicators.append("Ngôn ngữ thúc giục khẩn cấp")

    if re.search(
        r"(\b(click here|click below|follow.*link)\b|"
        r"(bấm vào|nhấn vào|truy cập).*(đường link|liên kết|link|bên dưới|tại đây))",
        combined_text,
        re.I,
    ):
        indicators.append("Yêu cầu bấm đường link đáng ngờ")

    if re.search(
        r"(\b(password|credit card|ssn|social security|otp|cvv)\b|"
        r"(mật khẩu|mã otp|mã xác thực|số thẻ|cccd|căn cước|mã pin))",
        combined_text,
        re.I,
    ):
        indicators.append("Yêu cầu thông tin nhạy cảm / OTP")

    if re.search(
        r"(\b(prize|winner|won|claim|congratulations)\b|"
        r"(trúng thưởng|nhận quà|chúc mừng bạn|phần thưởng|tri ân khách hàng))",
        combined_text,
        re.I,
    ):
        indicators.append("Mồi nhử trúng thưởng / nhận quà")

    if re.search(
        r"(\b(invoice|payment|wire transfer|banking details)\b.*\b(changed|update|new)\b|"
        r"(chuyển khoản|thanh toán|hóa đơn|hoàn thuế|phí hải quan).*(ngay|gấp|tài khoản mới|thay đổi))",
        combined_text,
        re.I,
    ):
        indicators.append("Yêu cầu thanh toán / chuyển khoản bất thường")

    if re.search(
        r"(\b(gift card|amazon|itunes)\b.*\b(buy|purchase|send)\b|"
        r"(thẻ cào|thẻ quà tặng|mã thẻ).*(mua|gửi|nạp))",
        combined_text,
        re.I,
    ):
        indicators.append("Lừa đảo mua thẻ cào / thẻ quà tặng")

    if re.search(
        r"(công an|viện kiểm sát|tòa án|cục thuế|phạt nguội|lệnh bắt|rửa tiền|vneid)",
        combined_text,
        re.I,
    ):
        indicators.append("Giả mạo cơ quan nhà nước / pháp luật")

    return indicators


def predict_phishing(subject: str = "", body: str = "", combined_text: str = None) -> dict:
    """
    Phân tích toàn diện khả năng lừa đảo của một email.
    """
    if combined_text is None:
        text = make_text(subject, body)
    else:
        text = normalize_text(combined_text)

    ml_score = email_risk_score(text)
    indicators = identify_phishing_indicators(subject, body)

    # Tăng độ chính xác cho tiếng Việt khi mô hình ML tiếng Anh chưa phủ hết từ vựng
    rule_boost = 0.0
    if len(indicators) >= 3:
        rule_boost = 0.92
    elif len(indicators) == 2:
        rule_boost = 0.78
    elif len(indicators) == 1:
        rule_boost = 0.45

    score = max(ml_score, rule_boost)
    risk_score = int(score * 100)

    if risk_score >= 85:
        risk_level = "high"
        verdict = "Khả năng rất cao là email lừa đảo (phishing). Tuyệt đối không bấm vào đường link hay cung cấp thông tin."
    elif risk_score >= 50:
        risk_level = "medium"
        verdict = "Email có nhiều dấu hiệu đáng ngờ thường gặp trong các vụ lừa đảo. Hãy kiểm tra kỹ trước khi thao tác."
    elif risk_score >= 25:
        risk_level = "low"
        verdict = "Cần thận trọng. Hãy xác minh người gửi qua kênh liên hệ chính thức trước khi phản hồi."
    else:
        risk_level = "low"
        verdict = "Nội dung có vẻ tương đối an toàn dựa trên phân tích hiện tại, nhưng vẫn nên cảnh giác với người gửi lạ."

    if score > 0.85 or score < 0.15:
        confidence = "high"
    elif score > 0.70 or score < 0.30:
        confidence = "medium"
    else:
        confidence = "low"

    return {
        "is_phishing": bool(score >= 0.5),
        "risk_score": risk_score,
        "risk_level": risk_level,
        "risk_band": risk_band(score),
        "verdict": verdict,
        "matched_keywords": indicators,
        "confidence": confidence,
        "model_score": float(score),
    }
