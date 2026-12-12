"""
Cơ sở dữ liệu SQLite cục bộ (dự phòng khi chưa cấu hình Firebase/Firestore)
Tự động khởi tạo bảng và nạp dữ liệu mẫu các vụ lừa đảo phổ biến tại Việt Nam & quốc tế.
"""
import hashlib
import os
import re
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

DB_DIR = os.path.join(os.path.dirname(__file__), "data")
DB_PATH = os.path.join(DB_DIR, "scams.db")

SEED_SCAMS = [
    # --- EMAIL ---
    {
        "type": "email",
        "title": "Giả mạo Vietcombank yêu cầu cập nhật sinh trắc học khẩn cấp",
        "content": "Thông báo khẩn từ Vietcombank: Tài khoản ngân hàng của Quý khách sẽ bị tạm khóa trong vòng 24 giờ nếu không xác thực sinh trắc học và nhập mã OTP qua đường link vcb-xacthuc-baomat.com ngay hôm nay.",
        "category": "Ngân hàng",
        "severity": 9,
        "report_count": 48,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 3,
    },
    {
        "type": "email",
        "title": "Giả mạo Cục Thuế thông báo hoàn thuế thu nhập cá nhân",
        "content": "Tổng cục Thuế thông báo bạn đủ điều kiện nhận khoản hoàn thuế TNCN 4.850.000 VNĐ. Vui lòng truy cập đường link bên dưới, cung cấp số CCCD, tài khoản ngân hàng và mã xác thực để nhận tiền ngay lập tức.",
        "category": "Cơ quan nhà nước",
        "severity": 9,
        "report_count": 34,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 6,
    },
    {
        "type": "email",
        "title": "Giả mạo PayPal cảnh báo tài khoản bị đình chỉ",
        "content": "URGENT: Tài khoản PayPal của bạn đã bị tạm khóa do phát hiện giao dịch bất thường. Hãy bấm vào đường link trong email để đăng nhập, xác minh mật khẩu và thông tin thẻ tín dụng trong vòng 12 giờ.",
        "category": "Thanh toán quốc tế",
        "severity": 8,
        "report_count": 29,
        "source": "PhishTank / Cộng đồng",
        "days_ago": 10,
    },
    {
        "type": "email",
        "title": "Giả mạo DHL / VNPost đòi đóng phí thông quan bưu kiện quốc tế",
        "content": "Bưu kiện quốc tế của bạn đang bị giữ tại hải quan do thiếu phí thông quan 65.000 VNĐ. Vui lòng nhấn vào liên kết đính kèm để thanh toán bằng thẻ Visa/Mastercard trong hôm nay trước khi hàng bị hoàn trả.",
        "category": "Giao hàng",
        "severity": 8,
        "report_count": 22,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 12,
    },
    {
        "type": "email",
        "title": "Giả mạo Microsoft 365 thông báo hết hạn mật khẩu công ty",
        "content": "Bộ phận IT thông báo mật khẩu email Microsoft 365 của bạn sẽ hết hạn sau 2 giờ nữa. Nhấn vào đường link 'Giữ nguyên mật khẩu hiện tại' và đăng nhập để tránh gián đoạn hộp thư công việc.",
        "category": "Doanh nghiệp (BEC)",
        "severity": 8,
        "report_count": 19,
        "source": "Cảnh báo an ninh mạng",
        "days_ago": 15,
    },
    # --- TIN NHẮN SMS ---
    {
        "type": "text",
        "title": "Tin nhắn giả mạo Bưu điện VNPost báo đơn hàng bị giữ do thiếu phí",
        "content": "VNPost: Đơn hàng của bạn đang bị giữ tại kho do sai địa chỉ và thiếu phí giao hàng 25.000đ. Truy cập vnpost-giaohang-vn.net để cập nhật địa chỉ, nhập thẻ ngân hàng và mã OTP xác nhận ngay hôm nay.",
        "category": "Giao hàng",
        "severity": 9,
        "report_count": 61,
        "source": "Phản ánh 156 / Cộng đồng",
        "days_ago": 2,
    },
    {
        "type": "text",
        "title": "Giả mạo SMS Brandname ngân hàng (Vietcombank / Techcombank / MBBank)",
        "content": "Tài khoản của bạn phát sinh giao dịch trừ 15.000.000đ tại nước ngoài. Nếu không phải bạn thực hiện, vui lòng bấm ngay link huy-giaodich-bank.com và cung cấp mã OTP để hủy giao dịch khẩn cấp.",
        "category": "Ngân hàng",
        "severity": 10,
        "report_count": 74,
        "source": "Phản ánh 156 / Cộng đồng",
        "days_ago": 1,
    },
    {
        "type": "text",
        "title": "Giả mạo ví MoMo / ZaloPay thông báo trúng thưởng tri ân khách hàng",
        "content": "Chúc mừng số điện thoại của bạn trúng gói quà tri ân 5.000.000đ từ ví MoMo! Nhấn link nhận thưởng và gửi mã OTP xác thực về hệ thống trong vòng 15 phút để nhận tiền vào ví.",
        "category": "Ví điện tử",
        "severity": 8,
        "report_count": 41,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 5,
    },
    {
        "type": "text",
        "title": "Giả mạo Điện lực EVN dọa cắt điện sau 2 giờ nếu chưa đóng tiền",
        "content": "EVN Thông báo: Hộ gia đình chưa thanh toán hóa đơn tiền điện tháng này và sẽ bị cắt điện sau 2 giờ. Liên hệ ngay Zalo nhân viên điện lực hoặc chuyển khoản gấp qua đường link evn-thanhtoan.xyz.",
        "category": "Tiện ích công",
        "severity": 8,
        "report_count": 37,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 7,
    },
    {
        "type": "text",
        "title": "Tin nhắn lừa đảo tuyển cộng tác viên Shopee / TikTok việc nhẹ lương cao",
        "content": "Shopee tuyển cộng tác viên làm việc tại nhà, chỉ cần bấm thích sản phẩm và chốt đơn ảo nhận hoa hồng 500.000đ - 2.000.000đ/ngày. Nhắn Telegram hoặc chuyển khoản trước để làm nhiệm vụ nhận thưởng.",
        "category": "Việc làm giả",
        "severity": 8,
        "report_count": 53,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 4,
    },
    # --- CUỘC GỌI ĐIỆN THOẠI ---
    {
        "type": "call",
        "title": "Cuộc gọi giả mạo Công an / Viện kiểm sát dọa liên quan đường dây rửa tiền",
        "content": "Kẻ xấu tự xưng cán bộ Công an hoặc Viện kiểm sát gọi điện thông báo bạn có lệnh bắt giữ vì liên quan đường dây rửa tiền, buôn bán ma túy. Chúng yêu cầu giữ bí mật tuyệt đối và chuyển toàn bộ tiền vào 'tài khoản tạm giữ' để xác minh trong sạch.",
        "category": "Giả mạo cơ quan chức năng",
        "severity": 10,
        "report_count": 89,
        "source": "Cảnh báo Bộ Công an / Cộng đồng",
        "days_ago": 1,
    },
    {
        "type": "call",
        "title": "Giả danh công an phường hướng dẫn cài app VNeID giả (file APK)",
        "content": "Người gọi tự xưng công an khu vực nói hồ sơ định danh điện tử VNeID mức 2 của bạn bị lỗi, yêu cầu kết bạn Zalo và gửi đường link tải ứng dụng Dịch vụ công / VNeID giả (file .apk) để chiếm quyền điều khiển điện thoại và rút sạch tiền ngân hàng.",
        "category": "Mã độc / Giả mạo VNeID",
        "severity": 10,
        "report_count": 77,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 2,
    },
    {
        "type": "call",
        "title": "Giả mạo nhân viên giao hàng (Shipper) lừa chuyển khoản rồi dụ hủy gói hội viên",
        "content": "Đối tượng gọi điện giả shipper báo có đơn hàng đã để ở cổng và yêu cầu chuyển khoản vài chục nghìn. Sau đó chúng báo bạn chuyển nhầm vào tài khoản đăng ký hội viên giao hàng bị trừ 3.500.000đ/tháng, rồi gửi link Facebook/web giả để lừa lấy mã OTP.",
        "category": "Giao hàng",
        "severity": 9,
        "report_count": 64,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 3,
    },
    {
        "type": "call",
        "title": "Giả mạo Cảnh sát giao thông báo phạt nguội và yêu cầu nộp phạt gấp",
        "content": "Người gọi tự xưng cán bộ CSGT thông báo xe của bạn gây tai nạn hoặc bị phạt nguội ở tỉnh khác, yêu cầu cung cấp số CCCD, tài khoản ngân hàng và chuyển tiền nộp phạt trong 2 giờ nếu không sẽ bị khởi tố.",
        "category": "Giả mạo cơ quan chức năng",
        "severity": 9,
        "report_count": 45,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 8,
    },
    {
        "type": "call",
        "title": "Giả mạo nhân viên ngân hàng mời nâng hạn mức thẻ tín dụng / hoàn phí thường niên",
        "content": "Kẻ lừa đảo gọi điện tự xưng nhân viên ngân hàng (VPBank, VIB, Techcombank, Vietcombank...) hỗ trợ miễn phí thường niên hoặc nâng hạn mức thẻ tín dụng, yêu cầu chụp 2 mặt thẻ (có số CVV) và đọc mã OTP gửi về điện thoại.",
        "category": "Ngân hàng",
        "severity": 9,
        "report_count": 51,
        "source": "Cảnh báo cộng đồng",
        "days_ago": 6,
    },
]


def _get_connection() -> sqlite3.Connection:
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_local_db() -> None:
    """Khởi tạo các bảng SQLite và nạp dữ liệu mẫu nếu cơ sở dữ liệu còn trống."""
    conn = _get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS scams (
                scam_id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                type TEXT NOT NULL,
                category TEXT,
                severity INTEGER DEFAULT 5,
                report_count INTEGER DEFAULT 1,
                source TEXT,
                first_reported TEXT,
                last_reported TEXT,
                created_at TEXT,
                updated_at TEXT,
                reporter_email TEXT DEFAULT ''
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS user_reports (
                report_id TEXT PRIMARY KEY,
                scam_id TEXT NOT NULL,
                scam_type TEXT NOT NULL,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                reporter_email TEXT,
                additional_info TEXT,
                reported_at TEXT,
                status TEXT DEFAULT 'demo_auto_added',
                verified INTEGER DEFAULT 0
            )
            """
        )

        cursor.execute("SELECT COUNT(*) FROM scams")
        count = cursor.fetchone()[0]
        if count == 0:
            now = datetime.now(timezone.utc)
            for item in SEED_SCAMS:
                scam_id = hashlib.md5(
                    f"{item['type']}:{item['content']}".encode("utf-8")
                ).hexdigest()[:16]
                reported_dt = (now - timedelta(days=item["days_ago"])).isoformat()
                cursor.execute(
                    """
                    INSERT OR IGNORE INTO scams (
                        scam_id, title, content, type, category, severity,
                        report_count, source, first_reported, last_reported,
                        created_at, updated_at, reporter_email
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        scam_id,
                        item["title"],
                        item["content"],
                        item["type"],
                        item["category"],
                        item["severity"],
                        item["report_count"],
                        item["source"],
                        reported_dt,
                        now.isoformat(),
                        reported_dt,
                        now.isoformat(),
                        "",
                    ),
                )
            print(f"[LOCAL_DB] Đã khởi tạo SQLite và nạp {len(SEED_SCAMS)} vụ lừa đảo mẫu tại {DB_PATH}")
        conn.commit()
    finally:
        conn.close()


def _row_to_scam_dict(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "scam_id": row["scam_id"],
        "title": row["title"],
        "content": row["content"],
        "type": row["type"],
        "category": row["category"],
        "severity": row["severity"],
        "report_count": row["report_count"],
        "source": row["source"],
        "first_reported": row["first_reported"],
    }


def _tokenize(text: str) -> set:
    cleaned = re.sub(r"[^\w\s]", " ", text.lower(), flags=re.UNICODE)
    words = [w for w in cleaned.split() if len(w) >= 2]
    tokens = set(words)
    # Bổ sung 2-gram giúp so khớp cụm từ tiếng Việt chính xác hơn (VD: "mã otp", "công an")
    for i in range(len(words) - 1):
        tokens.add(f"{words[i]} {words[i + 1]}")
    return tokens


def get_scams(scam_type: Optional[str] = None) -> List[Dict[str, Any]]:
    init_local_db()
    conn = _get_connection()
    try:
        cursor = conn.cursor()
        if scam_type:
            cursor.execute(
                "SELECT * FROM scams WHERE type = ? ORDER BY report_count DESC, severity DESC",
                (scam_type,),
            )
        else:
            cursor.execute(
                "SELECT * FROM scams ORDER BY report_count DESC, severity DESC"
            )
        return [_row_to_scam_dict(row) for row in cursor.fetchall()]
    finally:
        conn.close()


def find_similar_scams(content: str, scam_type: Optional[str] = None) -> List[Dict[str, Any]]:
    scams = get_scams(scam_type=scam_type)
    user_tokens = _tokenize(content)
    if not user_tokens:
        return []

    similar_scams = []
    for scam in scams:
        scam_text = f"{scam.get('title', '')} {scam.get('content', '')} {scam.get('category', '')}"
        scam_tokens = _tokenize(scam_text)
        if not scam_tokens:
            continue

        intersection = user_tokens.intersection(scam_tokens)
        union = user_tokens.union(scam_tokens)
        jaccard = len(intersection) / len(union) if union else 0.0
        # Tính thêm tỷ lệ phủ trên truy vấn ngắn của người dùng
        overlap_ratio = len(intersection) / max(len(user_tokens), 1)
        similarity = round(max(jaccard, 0.5 * overlap_ratio), 4)

        if similarity >= 0.08:
            scam_with_score = dict(scam)
            scam_with_score["similarity_score"] = min(similarity, 1.0)
            similar_scams.append(scam_with_score)

    similar_scams.sort(key=lambda x: x["similarity_score"], reverse=True)
    return similar_scams[:20]


def get_scams_by_company(company: str) -> List[Dict[str, Any]]:
    company_lower = company.strip().lower()
    if not company_lower:
        return []

    scams = get_scams()
    matching = []
    for scam in scams:
        haystack = f"{scam.get('title', '')} {scam.get('content', '')} {scam.get('category', '')}".lower()
        if company_lower in haystack:
            matching.append(scam)

    matching.sort(key=lambda x: x["report_count"], reverse=True)
    return matching


def report_scam(
    scam_type: str,
    title: str,
    content: str,
    reporter_email: Optional[str] = None,
    additional_info: Optional[str] = None,
) -> Dict[str, Any]:
    init_local_db()
    now = datetime.now(timezone.utc).isoformat()

    report_id = hashlib.md5(
        f"{scam_type}:{content}:{now}".encode("utf-8")
    ).hexdigest()[:16]
    scam_id = hashlib.md5(f"{scam_type}:{content}".encode("utf-8")).hexdigest()[:16]

    conn = _get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO user_reports (
                report_id, scam_id, scam_type, title, content,
                reporter_email, additional_info, reported_at, status, verified
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'demo_auto_added', 0)
            """,
            (
                report_id,
                scam_id,
                scam_type,
                title.strip(),
                content.strip(),
                (reporter_email or "").strip(),
                (additional_info or "").strip(),
                now,
            ),
        )

        cursor.execute("SELECT report_count FROM scams WHERE scam_id = ?", (scam_id,))
        existing = cursor.fetchone()

        if existing:
            new_count = (existing["report_count"] or 1) + 1
            cursor.execute(
                """
                UPDATE scams
                SET report_count = ?, last_reported = ?, updated_at = ?
                WHERE scam_id = ?
                """,
                (new_count, now, now, scam_id),
            )
            conn.commit()
            return {
                "success": True,
                "message": f"Đã ghi nhận báo cáo. Bản ghi lừa đảo trùng khớp hiện có {new_count} lượt báo cáo.",
                "report_id": report_id,
                "scam_id": scam_id,
                "duplicate": True,
                "report_count": new_count,
                "demo_note": "Báo cáo được lưu trực tiếp vào cơ sở dữ liệu SQLite cục bộ và chưa qua kiểm duyệt thủ công.",
            }
        else:
            content_lower = content.lower()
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

            cursor.execute(
                """
                INSERT INTO scams (
                    scam_id, title, content, type, category, severity,
                    report_count, source, first_reported, last_reported,
                    created_at, updated_at, reporter_email
                ) VALUES (?, ?, ?, ?, 'Người dùng báo cáo', ?, 1, 'Người dùng báo cáo', ?, ?, ?, ?, ?)
                """,
                (
                    scam_id,
                    title.strip(),
                    content.strip(),
                    scam_type,
                    severity,
                    now,
                    now,
                    now,
                    now,
                    (reporter_email or "").strip(),
                ),
            )
            conn.commit()
            return {
                "success": True,
                "message": "Đã lưu báo cáo và thêm vào kho dữ liệu lừa đảo.",
                "report_id": report_id,
                "scam_id": scam_id,
                "duplicate": False,
                "severity": severity,
                "demo_note": "Báo cáo được lưu trực tiếp vào cơ sở dữ liệu SQLite cục bộ và chưa qua kiểm duyệt thủ công.",
            }
    finally:
        conn.close()
