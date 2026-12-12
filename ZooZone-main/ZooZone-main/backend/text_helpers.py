"""
Hàm hỗ trợ phát hiện tin nhắn SMS lừa đảo — hỗ trợ tiếng Việt và tiếng Anh
"""
import re
import unicodedata
import numpy as np
import pandas as pd
import joblib
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models/text_model_pipeline.joblib")
try:
    sms_model = joblib.load(MODEL_PATH)
    print(f"✓ Đã nạp mô hình SMS từ {MODEL_PATH}")
except Exception as e:
    print(f"⚠ Cảnh báo: Không thể nạp mô hình SMS: {e}")
    sms_model = None

SPAM_THRESHOLD = 0.5
ALPHA = 0.60
RULE_OVERRIDE = 0.85


def normalize_text(s: str) -> str:
    """Chuẩn hóa văn bản đầu vào cho mô hình."""
    s = "" if pd.isna(s) else str(s)
    s = s.lower()
    s = re.sub(r"\s+", " ", s).strip()
    return s


def strip_accents(s: str) -> str:
    """Bỏ dấu tiếng Việt để nhận diện cả tin nhắn có dấu và không dấu."""
    s = s.lower().replace("đ", "d")
    decomposed = unicodedata.normalize("NFD", s)
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")


# Luật nhận diện lừa đảo SMS (tiếng Việt có dấu & không dấu + tiếng Anh)
GIFT = re.compile(r"(\bgift\s*cards?\b|the\s*cao|the\s*qua\s*tang)", re.I)
PAYAPP = re.compile(
    r"(\b(zelle|cash\s*app|venmo|apple\s*pay|google\s*pay|momo|zalopay|vietqr)\b|chuyen\s*khoan|chuyen\s*tien)",
    re.I,
)
ASK_SEND_CODE = re.compile(
    r"(\b(text|send|reply|share|enter)\b.*\b(code|otp|passcode|verification)\b|"
    r"(gui|nhap|cung\s*cap|doc|nhan).*(ma\s*otp|otp|ma\s*xac\s*thuc|ma\s*xac\s*nhan|mat\s*khau|ma\s*pin))",
    re.I,
)
DELIVERY = re.compile(
    r"(\b(parcel|package|delivery|shipment|customs|vnpost|dhl)\b|buu\s*dien|don\s*hang|giao\s*hang|buu\s*kien|hai\s*quan|shipper)",
    re.I,
)
HOLD = re.compile(
    r"(\b(on hold|awaiting|failed delivery|exception)\b|bi\s*giu|tam\s*giu|giao\s*khong\s*thanh\s*cong|thieu\s*phi|sai\s*dia\s*chi)",
    re.I,
)
VERIFY = re.compile(
    r"(\b(verify|confirm)\b|xac\s*minh|xac\s*thuc|cap\s*nhat\s*thong\s*tin|sinh\s*trac\s*hoc)",
    re.I,
)
FEE = re.compile(r"(\b(fee|pay|payment)\b|\bphi\b|thanh\s*toan|dong\s*tien|nop\s*phat)", re.I)
URGENCY = re.compile(
    r"(\b(today|urgent|immediately|within \d+)\b|hom\s*nay|khan\s*cap|ngay\s*lap\s*tuc|\bgap\b|trong\s*vong\s*\d+)",
    re.I,
)
AUTHORITY = re.compile(
    r"(cong\s*an|vien\s*kiem\s*sat|toa\s*an|phat\s*nguoi|cuc\s*thue|vneid|bao\s*hiem\s*xa\s*hoi|dien\s*luc|cat\s*dien)",
    re.I,
)
ACCOUNT_THREAT = re.compile(
    r"(\baccount\b.*\b(suspended|locked|verify)\b|"
    r"(tai\s*khoan|the\s*ngan\s*hang).*(bi\s*khoa|tam\s*khoa|dinh\s*chi|huy))",
    re.I,
)
SUSPICIOUS_LINK = re.compile(
    r"(https?://\S+|www\.\S+|\S+\.(xyz|top|click|vip|info|site|online)\b|bit\.ly|tinyurl|bam\s*(vao\s*)?link|duong\s*link)",
    re.I,
)


def sms_spam_probability(user_text: str) -> float:
    """Tính xác suất spam/lừa đảo bằng mô hình ML."""
    if sms_model is None:
        return 0.0
    user_text = normalize_text(user_text)
    return float(sms_model.predict_proba([user_text])[0][1])


def sms_rules_score(text: str) -> float:
    """Tính điểm theo bộ luật nhận diện kịch bản lừa đảo hiện đại (hỗ trợ cả tiếng Việt không dấu)."""
    t = strip_accents(text)
    s = 0.0

    if GIFT.search(t):
        s = max(s, 0.95)
    if ASK_SEND_CODE.search(t):
        s = max(s, 0.95)
    if PAYAPP.search(t) and (URGENCY.search(t) or FEE.search(t) or VERIFY.search(t)):
        s = max(s, 0.90)
    if DELIVERY.search(t) and (HOLD.search(t) or VERIFY.search(t)) and (URGENCY.search(t) or FEE.search(t) or SUSPICIOUS_LINK.search(t)):
        s = max(s, 0.90)
    if AUTHORITY.search(t) and (URGENCY.search(t) or FEE.search(t) or VERIFY.search(t) or SUSPICIOUS_LINK.search(t)):
        s = max(s, 0.92)
    if ACCOUNT_THREAT.search(t) and (VERIFY.search(t) or URGENCY.search(t) or SUSPICIOUS_LINK.search(t)):
        s = max(s, 0.90)

    return float(np.clip(s, 0.0, 1.0))


def sms_final_score(text: str, ml_score: float = None, alpha: float = ALPHA) -> float:
    """Kết hợp điểm ML và điểm luật nhận diện."""
    if ml_score is None:
        ml_score = sms_spam_probability(text)
    r = sms_rules_score(text)
    if r >= RULE_OVERRIDE:
        return r
    return float(np.clip(alpha * ml_score + (1 - alpha) * r, 0.0, 1.0))


def identify_scam_indicators(text: str) -> list:
    """Liệt kê các dấu hiệu lừa đảo phát hiện trong tin nhắn."""
    indicators = []
    text_lower = strip_accents(text)

    if GIFT.search(text_lower):
        indicators.append("Yêu cầu mua thẻ cào / thẻ quà tặng")
    if PAYAPP.search(text_lower):
        indicators.append("Đề cập chuyển khoản / ví điện tử")
    if ASK_SEND_CODE.search(text_lower) or re.search(r"\b(verify|confirm)\b.*\b(code|otp|passcode)\b", text_lower, re.I):
        indicators.append("Yêu cầu cung cấp mã OTP / mã xác thực")
    if URGENCY.search(text_lower):
        indicators.append("Ngôn ngữ thúc giục khẩn cấp")
    if DELIVERY.search(text_lower) and (HOLD.search(text_lower) or FEE.search(text_lower)):
        indicators.append("Giả mạo thông báo giao hàng / bưu điện")
    if ACCOUNT_THREAT.search(text_lower):
        indicators.append("Đe dọa khóa/đình chỉ tài khoản")
    if AUTHORITY.search(text_lower):
        indicators.append("Giả mạo cơ quan chức năng / điện lực / thuế")
    if SUSPICIOUS_LINK.search(text_lower):
        indicators.append("Chứa đường link đáng ngờ")

    return indicators


def predict_spam(text: str) -> dict:
    """
    Phân tích toàn diện mức độ lừa đảo của tin nhắn SMS.
    """
    ml_score = sms_spam_probability(text)
    rules_score = sms_rules_score(text)
    final_score = sms_final_score(text, ml_score)

    risk_score = int(final_score * 100)

    if risk_score >= 85:
        risk_level = "high"
        verdict = "Khả năng rất cao là tin nhắn lừa đảo. Tuyệt đối không trả lời, không bấm link và không chia sẻ mã OTP."
    elif risk_score >= 50:
        risk_level = "medium"
        verdict = "Tin nhắn có nhiều dấu hiệu đáng ngờ. Hãy hết sức cẩn trọng và tự kiểm tra qua kênh chính thức."
    elif risk_score >= 25:
        risk_level = "low"
        verdict = "Mức rủi ro thấp, nhưng bạn vẫn nên xác minh các tin nhắn bất ngờ từ số lạ."
    else:
        risk_level = "low"
        verdict = "Nội dung có vẻ tương đối an toàn dựa trên phân tích hiện tại."

    indicators = identify_scam_indicators(text)

    return {
        "is_spam": bool(final_score >= SPAM_THRESHOLD),
        "risk_score": risk_score,
        "risk_level": risk_level,
        "verdict": verdict,
        "matched_keywords": indicators,
        "ml_score": float(ml_score),
        "rules_score": float(rules_score),
        "final_score": float(final_score),
        "confidence": "high" if final_score > 0.85 or final_score < 0.15 else "medium",
    }
