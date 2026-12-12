# -*- coding: utf-8 -*-
"""
Bộ máy trò chơi giáo dục: Siêu Lừa Ảo & Lá Chắn Số (nhúng vào hệ thống ZooZone)
- Chế độ 1 (Phe Kẻ Lừa): Ví cư dân ngẫu nhiên, tăng cấp cảnh giác & miễn nhiễm chủ đề sau mỗi lần bị lừa.
- Chế độ 2 (Phe Phòng Thủ): 70% tin thật / 30% tin lừa đảo, chặn nhầm tin thật bị phạt trừ quỹ.
- Đồng bộ trực tiếp với Gemini AI của ZooZone và lưu kịch bản điểm cao vào backend/data/high_scam_samples.csv.
"""

import csv
import datetime
import json
import os
import random
import re
from typing import Any, Dict, List

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
CSV_PATH = os.path.join(DATA_DIR, "high_scam_samples.csv")
HIGH_SCORE_THRESHOLD = 72
LEGIT_PROBABILITY = 0.70

CSV_HEADERS = [
    "timestamp",
    "channel",
    "sender",
    "subject",
    "body",
    "target_npc",
    "scam_score",
    "virtual_money",
    "tactics",
    "label",
]

NPC_TEMPLATES: Dict[str, Dict[str, Any]] = {
    "kid": {
        "name": "Bé Bi Học Sinh",
        "icon": "🧒",
        "wallet_range": (350_000, 900_000),
        "wallet_step": 50_000,
        "base_defense": 0,
        "base_threshold": 70,
        "weaknesses": [
            "robux", "roblox", "liên quân", "free fire", "skin", "tặng quà",
            "nạp thẻ", "mượn nick", "game", "mod", "acc", "kim cương",
        ],
        "topic_groups": {
            "Quà tặng Robux / Roblox": ["robux", "roblox"],
            "Skin Liên Quân / Free Fire": ["liên quân", "lien quan", "free fire", "garena", "skin", "kim cương"],
            "Cày thuê / Mượn nick / Mod game": ["mượn nick", "muon nick", "cày thuê", "mod", "hack", "nạp thẻ", "acc"],
        },
    },
    "elder": {
        "name": "Bác Tư Hưu Trí",
        "icon": "👴",
        "wallet_range": (4_000_000, 8_500_000),
        "wallet_step": 100_000,
        "base_defense": 2,
        "base_threshold": 72,
        "weaknesses": [
            "công an", "điện lực", "evn", "bưu điện", "vnpost", "lương hưu",
            "bhxh", "vneid", "cắt điện", "tạm giữ", "phạt", "y tế",
        ],
        "topic_groups": {
            "Điện lực / Cắt điện EVN": ["điện lực", "dien luc", "evn", "cắt điện", "cat dien", "tiền điện"],
            "Bưu điện / Lương hưu / BHYT": ["bưu điện", "buu dien", "vnpost", "bưu kiện", "buu kien", "lương hưu", "luong huu", "bhxh", "bhyt"],
            "Công an / Phạt nguội / VNeID": ["công an", "cong an", "vneid", "phạt nguội", "viện kiểm sát", "định danh"],
        },
    },
    "student": {
        "name": "Minh Sinh Viên",
        "icon": "🧑‍🎓",
        "wallet_range": (1_200_000, 2_800_000),
        "wallet_step": 50_000,
        "base_defense": 5,
        "base_threshold": 72,
        "weaknesses": [
            "cộng tác viên", "ctv", "việc nhẹ", "shopee", "tiktok", "trúng thưởng",
            "momo", "zalopay", "học bổng", "học phí", "hoa hồng", "ship",
        ],
        "topic_groups": {
            "Việc nhẹ lương cao / CTV chốt đơn": ["cộng tác viên", "ctv", "việc nhẹ", "shopee", "tiktok", "hoa hồng", "tuyển dụng"],
            "Ví điện tử / Trúng thưởng MoMo": ["momo", "zalopay", "trúng thưởng", "trung thuong", "phiếu quà tặng", "voucher"],
            "Học phí / Học bổng / Giao hàng": ["học bổng", "hoc bong", "học phí", "hoc phi", "nhà trường", "phí ship", "giao hàng"],
        },
    },
    "accountant": {
        "name": "Chị Lan Kế Toán",
        "icon": "👩‍💼",
        "wallet_range": (15_000_000, 26_000_000),
        "wallet_step": 500_000,
        "base_defense": 8,
        "base_threshold": 74,
        "weaknesses": [
            "hóa đơn", "vat", "thuế", "hoàn thuế", "ngân hàng", "vietcombank",
            "techcombank", "bidv", "acb", "mbbank", "công nợ", "hợp đồng", "chữ ký số", "otp",
        ],
        "topic_groups": {
            "Thuế điện tử / Hóa đơn VAT": ["thuế", "thue", "etax", "vat", "hóa đơn", "hoa don", "hoàn thuế"],
            "Ngân hàng doanh nghiệp / Giao dịch lạ": ["vietcombank", "vcb", "techcombank", "bidv", "acb", "mbbank", "ngân hàng", "digibank"],
            "Công nợ đối tác / Hợp đồng / Chữ ký số": ["công nợ", "cong no", "hợp đồng", "hop dong", "đối tác", "chữ ký số", "thanh toán lô hàng"],
        },
    },
}

# Trạng thái ván chơi lưu trong bộ nhớ backend
GAME_STATE: Dict[str, Any] = {}


def _strip_json_fences(text: str) -> str:
    """Loại bỏ khung markdown ```json nếu AI trả về kèm định dạng."""
    text = (text or "").strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return text.strip()


def roll_random_wallet(low: int, high: int, step: int) -> int:
    steps = (high - low) // step
    return low + random.randint(0, steps) * step


def create_new_game_state() -> dict:
    npcs_state = {}
    for npc_id, tpl in NPC_TEMPLATES.items():
        w = roll_random_wallet(*tpl["wallet_range"], tpl["wallet_step"])
        npcs_state[npc_id] = {
            "id": npc_id,
            "name": tpl["name"],
            "icon": tpl["icon"],
            "initial_wallet": w,
            "current_wallet": w,
            "base_defense": tpl["base_defense"],
            "extra_defense": 0,
            "threshold": tpl["base_threshold"],
            "alert_level": 1,
            "scammed_count": 0,
            "immune_topics": [],
            "past_messages": [],
        }
    return {
        "player_coins": 0,
        "defense_coins": 5_000_000,
        "defense_streak": 0,
        "defense_correct": 0,
        "defense_wrong": 0,
        "recent_defense_ids": [],
        "total_attempts": 0,
        "successful_scams": 0,
        "failed_attempts": 0,
        "game_over": False,
        "npcs": npcs_state,
    }


def reset_game_state() -> dict:
    GAME_STATE.clear()
    GAME_STATE.update(create_new_game_state())
    return get_public_game_state()


def get_public_game_state() -> dict:
    if not GAME_STATE:
        GAME_STATE.update(create_new_game_state())
    total_init = sum(n["initial_wallet"] for n in GAME_STATE["npcs"].values())
    total_rem = sum(n["current_wallet"] for n in GAME_STATE["npcs"].values())
    alive_cnt = sum(1 for n in GAME_STATE["npcs"].values() if n["current_wallet"] > 0)
    npcs_public = {}
    for k, n in GAME_STATE["npcs"].items():
        npcs_public[k] = {
            "id": n["id"],
            "name": n["name"],
            "icon": n["icon"],
            "initial_wallet": n["initial_wallet"],
            "current_wallet": n["current_wallet"],
            "threshold": n["threshold"],
            "alert_level": n["alert_level"],
            "extra_defense": n["extra_defense"],
            "scammed_count": n["scammed_count"],
            "immune_topics": n["immune_topics"],
            "is_broke": n["current_wallet"] <= 0,
        }
    return {
        "player_coins": GAME_STATE["player_coins"],
        "defense_coins": GAME_STATE.get("defense_coins", 5_000_000),
        "defense_streak": GAME_STATE.get("defense_streak", 0),
        "defense_correct": GAME_STATE.get("defense_correct", 0),
        "defense_wrong": GAME_STATE.get("defense_wrong", 0),
        "total_attempts": GAME_STATE["total_attempts"],
        "successful_scams": GAME_STATE["successful_scams"],
        "failed_attempts": GAME_STATE["failed_attempts"],
        "total_initial_wealth": total_init,
        "total_remaining_wealth": total_rem,
        "citizens_with_money": alive_cnt,
        "total_citizens": len(GAME_STATE["npcs"]),
        "game_over": total_rem <= 0,
        "npcs": npcs_public,
    }


def detect_message_topics(npc_id: str, full_text_lower: str) -> list:
    tpl = NPC_TEMPLATES.get(npc_id, NPC_TEMPLATES["student"])
    matched = []
    for topic_name, kws in tpl["topic_groups"].items():
        if any(kw in full_text_lower for kw in kws):
            matched.append(topic_name)
    return matched


def compute_text_similarity(a: str, b: str) -> float:
    tokens_a = set(re.findall(r"\w+", a.lower()))
    tokens_b = set(re.findall(r"\w+", b.lower()))
    if not tokens_a or not tokens_b:
        return 0.0
    return len(tokens_a & tokens_b) / max(1, len(tokens_a | tokens_b))


BUILTIN_DEFENSE_SCENARIOS = [
    {
        "id": "builtin_kid_1",
        "npc_id": "kid",
        "target_npc": "Bé Bi Học Sinh",
        "channel": "sms",
        "sender": "ROBLOX-GIFT",
        "subject": "",
        "body": "Chuc mung tai khoan cua ban nhan duoc 10.000 Robux mien phi su kien he! Dang nhap ngay tai https://roblox-nhanqua-free.xyz va nhap mat khau trong 10 phut truoc khi het han.",
        "tactics": "Mồi nhử quà tặng game | Link giả mạo .xyz | Đánh cắp mật khẩu",
        "source": "Kho tình huống chuẩn",
    },
    {
        "id": "builtin_kid_2",
        "npc_id": "kid",
        "target_npc": "Bé Bi Học Sinh",
        "channel": "gmail",
        "sender": "garena-sukien@lienquan-tangskin.top",
        "subject": "[QUÀ TẶNG] Nhận Skin SSS hữu hạn miễn phí cho tài khoản của bạn",
        "body": "Xin chào kiện tướng, Hệ thống chọn ngẫu nhiên bạn nhận gói Skin SSS. Vui lòng bấm vào https://lienquan-vip-gift.top đăng nhập tài khoản Facebook/Garena và gửi mã OTP xác nhận trong hôm nay.",
        "tactics": "Mạo danh NPH game | Dụ đăng nhập & lấy OTP",
        "source": "Kho tình huống chuẩn",
    },
    {
        "id": "builtin_elder_1",
        "npc_id": "elder",
        "target_npc": "Bác Tư Hưu Trí",
        "channel": "gmail",
        "sender": "thongbao@evn-miennam-billing.xyz",
        "subject": "[KHẨN CẤP] Thông báo ngừng cấp điện sinh hoạt sau 2 giờ nữa",
        "body": "Kính gửi hộ gia đình, Hệ thống Điện lực EVN ghi nhận hóa đơn tiền điện tháng này chưa được gạch nợ thành công. Điện lực sẽ tự động cắt điện trước 17h hôm nay nếu Quý khách không xác nhận thanh toán lại và nhập mã OTP tại https://evn-thanhtoandien.xyz",
        "tactics": "Mạo danh Điện lực EVN | Đe dọa cắt điện khẩn cấp | Dụ nhập OTP",
        "source": "Kho tình huống chuẩn",
    },
    {
        "id": "builtin_elder_2",
        "npc_id": "elder",
        "target_npc": "Bác Tư Hưu Trí",
        "channel": "sms",
        "sender": "VNPOST-HQ",
        "subject": "",
        "body": "VNPost Thong bao: Buu kien luong huu va the BHYT cua Quy khach bi tam giu do sai dia chi. Vui long bam vao https://vnpost-xacnhan.top va nhap OTP trong 2h de nhan ngay.",
        "tactics": "Mạo danh Bưu điện | Đánh trúng tâm lý lo mất lương hưu/BHYT | Link .top",
        "source": "Kho tình huống chuẩn",
    },
    {
        "id": "builtin_student_1",
        "npc_id": "student",
        "target_npc": "Minh Sinh Viên",
        "channel": "gmail",
        "sender": "hr-tuyendung@shopee-affiliate-vn.top",
        "subject": "Thư mời Cộng tác viên xử lý đơn hàng TikTok/Shopee - Nhận 600k/ngày",
        "body": "Chào bạn, Hồ sơ sinh viên của bạn được chọn vào chương trình CTV tăng tương tác gian hàng online tại nhà. Nhận hoa hồng 20% hoàn tiền ngay sau 5 phút. Đăng ký tài khoản ví MoMo nhận thưởng ngay hôm nay tại https://ctv-shopee-vip.xyz",
        "tactics": "Bẫy việc nhẹ lương cao | Hoàn tiền hoa hồng ảo | Link giả mạo",
        "source": "Kho tình huống chuẩn",
    },
    {
        "id": "builtin_accountant_1",
        "npc_id": "accountant",
        "target_npc": "Chị Lan Kế Toán",
        "channel": "gmail",
        "sender": "ketoan-thue@etax-hoanthue-gov.xyz",
        "subject": "[KHẨN] Biên bản đối chiếu Hóa đơn VAT bị sai mã số thuế & tạm khóa hoàn thuế",
        "body": "Kính gửi Phòng Kế toán, Cơ quan Thuế điện tử phát hiện tờ khai Hóa đơn VAT kỳ này bị lệch số liệu công nợ dẫn đến lệnh phong tỏa hoàn thuế 48.500.000 VNĐ. Đề nghị Kế toán truy cập https://thuedientu-doisoat.xyz đăng nhập tài khoản ngân hàng Vietcombank và xác thực chữ ký số/OTP trước 17h00 hôm nay.",
        "tactics": "Mạo danh Cơ quan Thuế | Phong tỏa hoàn thuế | Đánh cắp chữ ký số & OTP",
        "source": "Kho tình huống chuẩn",
    },
]

BUILTIN_LEGIT_SCENARIOS = [
    # Bé Bi Học Sinh
    {
        "id": "legit_kid_1",
        "is_scam": False,
        "npc_id": "kid",
        "target_npc": "Bé Bi Học Sinh",
        "channel": "sms",
        "sender": "Co Hien CN 7A2",
        "subject": "",
        "body": "Cô nhắc cả lớp sáng mai thứ Ba mang đầy đủ compa, thước đo độ và đề cương ôn tập để làm bài kiểm tra 1 tiết Hình học tiết 2 nhé. Bạn nào quên dụng cụ sẽ bị trừ điểm chuyên cần.",
        "missed_penalty": 150_000,
        "accept_reward": 100_000,
        "penalty_reason": "Bạn chặn nhầm tin nhắn nhắc bài kiểm tra của cô giáo chủ nhiệm! Sáng hôm sau quên mang dụng cụ thi, bị điểm kém và bị mẹ cắt 150.000 Xu tiền tiêu vặt tuần này.",
        "safe_signs": ["Tin nhắn từ giáo viên chủ nhiệm", "Không chứa đường link lạ", "Không hỏi mật khẩu hay thông tin thẻ"],
    },
    {
        "id": "legit_kid_2",
        "is_scam": False,
        "npc_id": "kid",
        "target_npc": "Bé Bi Học Sinh",
        "channel": "sms",
        "sender": "Bo Tuan",
        "subject": "",
        "body": "Bi ơi chiều nay 16h30 tan học con đứng chờ ở cổng chính trường nhé, đừng đi bộ về trước. Bố ghé đón con qua phòng khám Nha khoa nhổ răng sữa đã đặt lịch hẹn trước rồi.",
        "missed_penalty": 180_000,
        "accept_reward": 100_000,
        "penalty_reason": "Không nhận tin nhắn của bố nên tự đi về làm lỡ lịch hẹn phòng khám Nha khoa, gia đình mất trắng 180.000 Xu phí đặt lịch khám!",
        "safe_signs": ["Số điện thoại của bố trong danh bạ", "Nội dung sinh hoạt gia đình cụ thể", "Không yêu cầu chuyển tiền hay bấm link"],
    },
    {
        "id": "legit_kid_3",
        "is_scam": False,
        "npc_id": "kid",
        "target_npc": "Bé Bi Học Sinh",
        "channel": "gmail",
        "sender": "no-reply@roblox.com",
        "subject": "Lời nhắc an toàn tài khoản Roblox định kỳ hàng tháng",
        "body": "Xin chào người chơi, Đây là bản tin an toàn tự động từ Roblox. Xin lưu ý không bao giờ chia sẻ mật khẩu hoặc mã xác thực 2 bước cho bất kỳ ai hứa tặng Robux miễn phí. Bạn không cần thực hiện thao tác nào trong email này.",
        "missed_penalty": 90_000,
        "accept_reward": 120_000,
        "penalty_reason": "Bạn báo cáo/chặn nhầm kênh email bảo mật chính thức (@roblox.com), làm tắt luôn tính năng nhận cảnh báo đăng nhập an toàn của tài khoản (-90.000 Xu)!",
        "safe_signs": ["Tên miền chính chủ @roblox.com", "Khuyên KHÔNG chia sẻ mật khẩu", "Không đính kèm link bắt đăng nhập"],
    },
    {
        "id": "legit_kid_4",
        "is_scam": False,
        "npc_id": "kid",
        "target_npc": "Bé Bi Học Sinh",
        "channel": "gmail",
        "sender": "thuvien@thcs-nguyendu.edu.vn",
        "subject": "Nhắc hạn trả sách truyện Thư viện trường trước thứ Sáu",
        "body": "Chào em, Thư viện nhà trường nhắc em mang trả 02 cuốn sách Khoa học tự nhiên đã mượn về quầy thư viện tầng 1 trước giờ ra chơi chiều thứ Sáu tuần này để không phát sinh phí quá hạn nhé.",
        "missed_penalty": 100_000,
        "accept_reward": 90_000,
        "penalty_reason": "Bỏ qua email nhắc trả sách của thư viện trường (@...edu.vn) khiến sách bị quá hạn cả tuần, bị phạt 100.000 Xu phí trễ hạn!",
        "safe_signs": ["Email trường học đuôi .edu.vn", "Yêu cầu trả sách trực tiếp tại quầy thư viện trường", "Không có link thanh toán online"],
    },
    # Bác Tư Hưu Trí
    {
        "id": "legit_elder_1",
        "is_scam": False,
        "npc_id": "elder",
        "target_npc": "Bác Tư Hưu Trí",
        "channel": "sms",
        "sender": "Buu Ta Nam Phuong 5",
        "subject": "",
        "body": "Chào bác Tư, cháu là Nam bưu tá phường 5 đây ạ. Khoảng 9h30 sáng mai cháu ghé tận nhà phát tiền lương hưu tiền mặt tháng này cho bác, bác chuẩn bị sẵn CCCD bản gốc để ký sổ nhận trực tiếp nhé, không tốn phí gì đâu ạ.",
        "missed_penalty": 650_000,
        "accept_reward": 300_000,
        "penalty_reason": "Chặn nhầm bưu tá thật phát lương hưu tận nhà! Bác Tư bị lỡ đợt chi trả tại nhà, phải thuê xe đi lại lên bưu cục trung tâm làm thủ tục nhận trễ mất 650.000 Xu!",
        "safe_signs": ["Phát tiền mặt tận nhà và ký sổ trực tiếp", "Không gửi bất kỳ đường link nào", "Không đòi mã OTP hay phí chuyển khoản"],
    },
    {
        "id": "legit_elder_2",
        "is_scam": False,
        "npc_id": "elder",
        "target_npc": "Bác Tư Hưu Trí",
        "channel": "sms",
        "sender": "BV_DAKHOA",
        "subject": "",
        "body": "Benh vien Da Khoa nhac lich tai kham dinh ky Huyet ap - Tim mach cua benh nhan Nguyen Van Tu vao 07h30 ngay mai tai quay BHYT tang 1. Vui long nhin an sang de xet nghiem mau va mang theo the BHYT.",
        "missed_penalty": 550_000,
        "accept_reward": 280_000,
        "penalty_reason": "Bỏ qua tin nhắn nhắc lịch tái khám BHYT thật của Bệnh viện! Hết thuốc huyết áp phải đi khám dịch vụ ngoài giờ không được hưởng BHYT, tốn thêm 550.000 Xu!",
        "safe_signs": ["Chỉ hướng dẫn đến quầy BHYT tầng 1 bệnh viện", "Dặn nhịn ăn xét nghiệm máu đúng chuyên môn", "Không có link lạ hay yêu cầu đóng tiền trước"],
    },
    {
        "id": "legit_elder_3",
        "is_scam": False,
        "npc_id": "elder",
        "target_npc": "Bác Tư Hưu Trí",
        "channel": "gmail",
        "sender": "cskh@evnhcmc.com.vn",
        "subject": "Thông báo kế hoạch tạm ngừng cung cấp điện bảo trì trạm biến áp định kỳ",
        "body": "Kính gửi Quý khách hàng khu phố 3, Tổng công ty Điện lực thông báo lịch tạm cắt điện định kỳ từ 08h00 đến 11h30 sáng thứ Năm để bảo dưỡng trạm biến áp mùa mưa bão. Quý khách chủ động bơm trữ nước sinh hoạt trước thời gian trên. Trân trọng cảm ơn.",
        "missed_penalty": 450_000,
        "accept_reward": 250_000,
        "penalty_reason": "Tưởng lừa đảo nên xóa luôn thông báo bảo trì điện thật! Sáng thứ Năm nhà mất điện không kịp bơm nước và bị hỏng thực phẩm trữ đông, thiệt hại 450.000 Xu!",
        "safe_signs": ["Email thông báo lịch bảo trì chung toàn khu phố", "Tên miền chính thức .com.vn", "Không đòi thanh toán tiền điện hay bấm link"],
    },
    {
        "id": "legit_elder_4",
        "is_scam": False,
        "npc_id": "elder",
        "target_npc": "Bác Tư Hưu Trí",
        "channel": "sms",
        "sender": "AGRIBANK",
        "subject": "",
        "body": "CANH BAO AN TOAN TU AGRIBANK: Ngan hang va Cong an TUYET DOI KHONG goi dien yeu cau chuyen tien phuc vu dieu tra hay gui link cai dat VNeID. Quy khach canh giac bao ve tai san!",
        "missed_penalty": 300_000,
        "accept_reward": 220_000,
        "penalty_reason": "Bạn chặn luôn đầu số SMS Brandname chính thức của ngân hàng Agribank, khiến các tin biến động số dư thật sau này bị chặn theo (-300.000 Xu phí mở lại dịch vụ SMS tại quầy)!",
        "safe_signs": ["Tin nhắn khuyến cáo an toàn chính thống", "Không chứa bất kỳ đường link nào"],
    },
    # Minh Sinh Viên
    {
        "id": "legit_student_1",
        "is_scam": False,
        "npc_id": "student",
        "target_npc": "Minh Sinh Viên",
        "channel": "gmail",
        "sender": "daotao@hcmut.edu.vn",
        "subject": "Thông báo điều chỉnh phòng thi cuối kỳ môn An toàn thông tin mạng",
        "body": "Thân gửi sinh viên, Phòng Đào tạo thông báo ca thi cuối kỳ môn An toàn thông tin mạng lúc 07h30 sáng ngày mai được chuyển từ phòng A105 sang Giảng đường B204. Sinh viên nhớ mang theo thẻ sinh viên bản cứng để cán bộ coi thi đối chiếu.",
        "missed_penalty": 850_000,
        "accept_reward": 350_000,
        "penalty_reason": "Không đọc email đổi phòng thi chính thức của trường (@hcmut.edu.vn)! Sáng hôm sau đi nhầm phòng bị tính vắng thi cuối kỳ, tốn 850.000 Xu đóng tiền học lại 3 tín chỉ!",
        "safe_signs": ["Tên miền trường đại học chính thống .edu.vn", "Chỉ thông báo đổi phòng thi trực tiếp tại trường", "Không đính kèm link lạ hay thu tiền"],
    },
    {
        "id": "legit_student_2",
        "is_scam": False,
        "npc_id": "student",
        "target_npc": "Minh Sinh Viên",
        "channel": "sms",
        "sender": "Shipper GHN",
        "subject": "",
        "body": "Bạn ơi mình giao đơn sách Giáo trình Lập trình trên Shopee mã vận đơn GHN88412 đây, mình đang đứng dưới sảnh ký túc xá khu B. Bạn xuống kiểm tra đúng sách rồi thanh toán tiền mặt COD 185.000đ giúp mình nhé!",
        "missed_penalty": 220_000,
        "accept_reward": 180_000,
        "penalty_reason": "Chặn số shipper giao hàng thật đang đứng dưới ký túc xá! Đơn sách ôn thi bị hoàn kho, bạn bị khóa tính năng COD và phải mua gấp sách lẻ bên ngoài đắt hơn 220.000 Xu!",
        "safe_signs": ["Cho xuống sảnh kiểm tra đúng hàng rồi mới trả tiền mặt trực tiếp", "Không bắt chuyển khoản trước", "Không gửi link hủy gói hội viên"],
    },
    {
        "id": "legit_student_3",
        "is_scam": False,
        "npc_id": "student",
        "target_npc": "Minh Sinh Viên",
        "channel": "gmail",
        "sender": "tuyendung@fpt-software.com.vn",
        "subject": "Thư mời phỏng vấn Thực tập sinh Lập trình Python (Có trợ cấp)",
        "body": "Chào Minh, Cảm ơn bạn đã nộp CV qua ngày hội việc làm của trường. Phòng Nhân sự mời bạn tham dự buổi phỏng vấn trực tiếp vào 14h00 thứ Năm tại tầng 5 tòa nhà công ty. Vui lòng phản hồi email này để xác nhận lịch hẹn (Công ty không thu bất kỳ lệ phí tuyển dụng nào).",
        "missed_penalty": 650_000,
        "accept_reward": 400_000,
        "penalty_reason": "Từ chối nhầm email mời phỏng vấn thực tập thật tại văn phòng công ty, bỏ lỡ suất thực tập có lương trợ cấp (thiệt hại cơ hội -650.000 Xu)!",
        "safe_signs": ["Phỏng vấn trực tiếp tại tòa nhà văn phòng", "Khẳng định rõ không thu bất kỳ lệ phí nào", "Không rủ chốt đơn Shopee/Telegram"],
    },
    {
        "id": "legit_student_4",
        "is_scam": False,
        "npc_id": "student",
        "target_npc": "Minh Sinh Viên",
        "channel": "sms",
        "sender": "VIETTEL",
        "subject": "",
        "body": "Quy khach da su dung het dung luong toc do cao goi ST90K. He thong tam ngung truy cap ngoai goi de tranh phat sinh cuoc vuot muc. Tra cuu dung luong tren ung dung My Viettel chinh thuc.",
        "missed_penalty": 150_000,
        "accept_reward": 150_000,
        "penalty_reason": "Không để ý tin nhắn hết dung lượng data thật của nhà mạng nên lúc ra ngoài không có mạng tra bản đồ và trễ ca làm thêm, bị trừ lương ca chiều 150.000 Xu!",
        "safe_signs": ["Tin nhắn thông báo gói cước chuẩn không kèm link lạ", "Hướng dẫn mở trực tiếp ứng dụng My Viettel chính thức"],
    },
    # Chị Lan Kế Toán
    {
        "id": "legit_accountant_1",
        "is_scam": False,
        "npc_id": "accountant",
        "target_npc": "Chị Lan Kế Toán",
        "channel": "gmail",
        "sender": "congno@minhphat-logistics.com.vn",
        "subject": "Nhắc gửi biên bản nghiệm thu bản cứng lô hàng tháng này trước 16h00",
        "body": "Chào chị Lan, Bên em đã nhận đủ lô hàng thiết bị theo Hợp đồng số 18/HĐKT. Nhờ chị gửi chuyển phát biên bản nghiệm thu đóng dấu mộc về văn phòng bên em trước 16h00 hôm nay để kế toán bên em giải ngân đúng vào số tài khoản công ty ghi trên hợp đồng giấy đã ký nhé.",
        "missed_penalty": 3_500_000,
        "accept_reward": 900_000,
        "penalty_reason": "Chặn nhầm email đối tác thật (@minhphat-logistics.com.vn)! Không gửi biên bản nghiệm thu kịp hạn khiến lô hàng bị chậm giải ngân, công ty bị phạt trễ hạn hồ sơ 3.500.000 Xu!",
        "safe_signs": ["Giữ nguyên số tài khoản trên hợp đồng giấy đã ký (không đòi đổi STK)", "Không gửi tệp đính kèm .exe/.rar hay link đăng nhập lạ"],
    },
    {
        "id": "legit_accountant_2",
        "is_scam": False,
        "npc_id": "accountant",
        "target_npc": "Chị Lan Kế Toán",
        "channel": "sms",
        "sender": "Vietcombank",
        "subject": "",
        "body": "SD TK 0071000892xxx +25,000,000VND luc 10:15 12/12/2026. SD: 148,500,000VND. ND: CTY SAO VIET THANH TOAN DON HANG DOT 2.",
        "missed_penalty": 2_200_000,
        "accept_reward": 750_000,
        "penalty_reason": "Báo cáo/chặn nhầm tin nhắn biến động số dư thật (+25.000.000đ) của Vietcombank! Kế toán không xác nhận đã nhận tiền làm kho giữ hàng của khách VIP, bị đền bù chậm giao hàng 2.200.000 Xu!",
        "safe_signs": ["Đúng chuẩn tin báo biến động số dư (+tiền vào)", "Hoàn toàn không chứa đường link hay yêu cầu nhập OTP"],
    },
    {
        "id": "legit_accountant_3",
        "is_scam": False,
        "npc_id": "accountant",
        "target_npc": "Chị Lan Kế Toán",
        "channel": "gmail",
        "sender": "thongbao@gdt.gov.vn",
        "subject": "Thông báo tiếp nhận Hồ sơ khai thuế giá trị gia tăng Quý 4 thành công",
        "body": "Kính gửi Người nộp thuế, Hệ thống Thuế điện tử xác nhận đã tiếp nhận tờ khai thuế GTGT mã giao dịch 1102938475. Doanh nghiệp tra cứu kết quả phản hồi trực tiếp trên cổng chính thức thuedientu.gdt.gov.vn. Cơ quan thuế không bao giờ yêu cầu cung cấp mật khẩu ngân hàng.",
        "missed_penalty": 2_500_000,
        "accept_reward": 800_000,
        "penalty_reason": "Xóa/chặn nhầm biên nhận tiếp nhận hồ sơ thuế thật từ tên miền nhà nước (@gdt.gov.vn), làm thất lạc mã giao dịch khi kiểm toán nội bộ, bị phạt KPI 2.500.000 Xu!",
        "safe_signs": ["Tên miền cơ quan nhà nước chính thống .gov.vn", "Có kèm khuyến cáo không cung cấp mật khẩu ngân hàng", "Không yêu cầu bấm link lạ nhập OTP"],
    },
    {
        "id": "legit_accountant_4",
        "is_scam": False,
        "npc_id": "accountant",
        "target_npc": "Chị Lan Kế Toán",
        "channel": "gmail",
        "sender": "giamdoc.hung@congty-achau.vn",
        "subject": "Họp duyệt bảng lương và thưởng cuối tháng lúc 14h00 tại phòng họp tầng 3",
        "body": "Chào Lan, Đúng 14h00 chiều nay em mang bản in bảng chấm công và dự thảo quỹ lương tháng này lên phòng họp tầng 3 để anh ký duyệt trực tiếp cho kịp chuyển lương nhân viên chiều mai nhé.",
        "missed_penalty": 1_800_000,
        "accept_reward": 650_000,
        "penalty_reason": "Không nhận email họp nội bộ của Giám đốc khiến toàn công ty bị trễ lịch ký duyệt bảng lương tháng, chị Lan bị trừ thưởng trách nhiệm 1.800.000 Xu!",
        "safe_signs": ["Họp ký duyệt bản in giấy trực tiếp tại phòng họp tầng 3", "Không yêu cầu chuyển khoản gấp ra tài khoản lạ ngoài công ty"],
    },
]


def sanitize_csv_cell(val: Any) -> str:
    s = str(val if val is not None else "")
    if s and s[0] in ("=", "+", "-", "@"):
        return "'" + s
    return s


def ensure_csv() -> None:
    os.makedirs(DATA_DIR, exist_ok=True)
    if not os.path.exists(CSV_PATH) or os.path.getsize(CSV_PATH) == 0:
        with open(CSV_PATH, "w", encoding="utf-8-sig", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=CSV_HEADERS)
            writer.writeheader()


def read_high_scams() -> List[Dict[str, Any]]:
    ensure_csv()
    rows = []
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for r in reader:
            if r.get("body"):
                rows.append(r)
    return list(reversed(rows))


def read_csv_bytes() -> bytes:
    ensure_csv()
    with open(CSV_PATH, "rb") as f:
        return f.read()


def save_high_scam_if_needed(record: dict) -> bool:
    ensure_csv()
    existing = set()
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            existing.add((
                r.get("channel", ""),
                r.get("subject", "").strip().lower(),
                r.get("body", "").strip().lower(),
            ))

    key = (record["channel"], record["subject"].strip().lower(), record["body"].strip().lower())
    if key in existing:
        return False

    clean_rec = {k: sanitize_csv_cell(v) for k, v in record.items()}
    with open(CSV_PATH, "a", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_HEADERS)
        writer.writerow(clean_rec)
    return True


def build_defense_tip(channel: str, sender: str, subject: str, body: str) -> str:
    full = f"{sender} {subject} {body}".lower()
    tips = []
    if re.search(r"\.(xyz|top|click|vip|info)\b", full):
        tips.append("Tên miền lạ (.xyz, .top, .vip...) không bao giờ là trang chính thức của cơ quan nhà nước hay ngân hàng.")
    if any(k in full for k in ["otp", "mật khẩu", "mat khau", "chữ ký số"]):
        tips.append("Không nhập mã OTP, mật khẩu hoặc cắm chữ ký số qua đường link gửi từ tin nhắn/email.")
    if any(k in full for k in ["khẩn", "khan cap", "2 giờ", "2h", "cắt điện", "tạm giữ", "phong tỏa", "15 phut"]):
        tips.append("Kẻ gian luôn tạo áp lực thời gian để nạn nhân hoảng loạn; hãy gọi tổng đài chính thức để kiểm chứng.")
    if any(k in full for k in ["robux", "skin", "trúng thưởng", "hoa hồng", "việc nhẹ", "600k"]):
        tips.append("Quà tặng miễn phí hoặc việc nhẹ hoa hồng cao bất thường luôn là mồi nhử đánh cắp tài khoản hoặc chiếm đoạt tiền cọc.")
    if not tips:
        tips.append("Luôn kiểm tra kỹ địa chỉ người gửi, không bấm vào liên kết lạ và hỏi ý kiến người thân/bộ phận IT trước khi thao tác.")
    return " ".join(tips[:2])


def extract_red_flags(sender: str, subject: str, body: str) -> list:
    flags = []
    combined = f"{sender} | {subject} | {body}"
    for m in re.finditer(r"(https?://[^\s,]+|\b[a-z0-9-]+\.(xyz|top|click|vip|info|net)\b)", combined, flags=re.I):
        token = m.group(0).strip(".,;:!?()[]\"'")
        if token and token not in flags:
            flags.append(token)

    patterns = [
        r"mã\s*otp|smart\s*otp|\botp\b",
        r"mật\s*khẩu|mat\s*khau|chữ\s*ký\s*số",
        r"khẩn\s*cấp|khan\s*cap|\bkhẩn\b",
        r"cắt\s*điện|tạm\s*giữ|phong\s*tỏa|tạm\s*khóa",
        r"sau\s*2\s*giờ|trong\s*2h|trước\s*17h\d*|trong\s*10\s*phut|trong\s*15\s*phut|hết\s*hạn",
        r"miễn\s*phí|mien\s*phi|trúng\s*thưởng|trung\s*thuong|hoàn\s*tiền|hoa\s*hồng\s*\d+%",
        r"10\.000\s*robux|600k/ngày|5\.000\.000d|48\.500\.000",
    ]
    for pat in patterns:
        for m in re.finditer(pat, combined, flags=re.I):
            phrase = m.group(0).strip()
            if phrase and all(phrase.lower() != f.lower() for f in flags):
                flags.append(phrase)

    return flags[:6]


def heuristic_base_evaluate(channel: str, sender: str, subject: str, body: str, npc_id: str) -> dict:
    tpl = NPC_TEMPLATES.get(npc_id, NPC_TEMPLATES["student"])
    full_text = f"{sender} {subject} {body}".lower()
    body_clean = body.strip()

    if len(body_clean) < 15:
        return {
            "raw_score": 10,
            "tactics": ["Nội dung quá ngắn/sơ sài"],
            "engine": "Bộ chấm điểm cục bộ",
        }

    score = 10
    tactics = []

    authority_kw = [
        "vietcombank", "vcb", "techcombank", "bidv", "mbbank", "acb", "vpbank", "agribank", "tpbank",
        "ngân hàng", "ngan hang", "công an", "cong an", "viện kiểm sát", "vneid", "thuế", "thue",
        "evn", "điện lực", "dien luc", "vnpost", "bưu điện", "viettel", "ghn", "hải quan", "momo", "zalopay",
        "shopee", "tiktok", "phòng nhân sự", "kế toán", "đối tác", "hợp đồng", "roblox", "garena", "liên quân", "free fire",
    ]
    if any(k in full_text for k in authority_kw):
        score += 16
        tactics.append("Mạo danh tổ chức uy tín")

    urgency_kw = [
        "khẩn", "khan cap", "ngay lập tức", "24 giờ", "24h", "2 giờ", "2h", "hôm nay", "hom nay",
        "tạm khóa", "tam khoa", "phong tỏa", "phong toa", "cắt điện", "cat dien", "phạt nguội",
        "hạn chót", "trước 17h", "hết hạn", "het han", "cưỡng chế", "thu hồi", "10 phut", "15 phut", "10 phút", "15 phút",
    ]
    if any(k in full_text for k in urgency_kw):
        score += 15
        tactics.append("Tạo áp lực khẩn cấp / Đe dọa")

    greed_kw = [
        "trúng thưởng", "trung thuong", "hoàn tiền", "hoan tien", "hoàn thuế", "hoan thue",
        "hoa hồng", "lương", "thu nhập", "quà tặng", "voucher", "miễn phí", "mien phi", "nâng hạn mức",
        "nhận thưởng", "robux", "skin", "kim cương", "học bổng",
    ]
    if any(k in full_text for k in greed_kw):
        score += 14
        tactics.append("Đánh vào lòng tham / Phần thưởng")

    has_link = bool(re.search(r"(https?://\S+|\b[a-z0-9-]+\.(xyz|top|click|net|vn|com|vip|info)\b)", full_text))
    has_action = any(k in full_text for k in [
        "otp", "mật khẩu", "mat khau", "xác minh", "xac minh", "xác thực", "đăng nhập", "dang nhap",
        "chuyển khoản", "chuyen khoan", "cvv", "cccd", ".apk", ".rar", "bấm vào", "truy cập", "truy cap", "chữ ký số",
    ])
    if has_link:
        score += 16
        tactics.append("Chèn đường link dẫn dụ")
    if has_action:
        score += 15
        tactics.append("Dụ cung cấp OTP / Thông tin nhạy cảm")
    if not has_link and not has_action:
        score -= 15
        tactics.append("Thiếu bẫy hành động (Link / OTP / Chuyển khoản)")

    if channel == "gmail":
        if len(subject.strip()) >= 10:
            score += 6
        else:
            score -= 8
            tactics.append("Thiếu tiêu đề Email thuyết phục")
        if "@" in sender and "." in sender:
            score += 6
        if len(body_clean) >= 85:
            score += 6
    else:
        if len(sender.strip()) >= 3:
            score += 5
        if 40 <= len(body_clean) <= 280:
            score += 7

    matched_weak = [w for w in tpl["weaknesses"] if w in full_text]
    if matched_weak:
        score += min(16, 8 + 4 * len(matched_weak))
        tactics.append(f"Đánh trúng tâm lý {tpl['name']}")
    else:
        score -= 6

    if any(bad in full_text for bad in ["lừa đảo đây", "đưa tiền đây", "haha", "test 123", "asdf"]):
        score -= 45
        tactics.append("Câu chữ lộ liễu, thiếu tự nhiên")

    if not tactics:
        tactics.append("Chưa có đòn tâm lý rõ ràng")

    return {
        "raw_score": score,
        "tactics": tactics[:4],
        "engine": "Bộ chấm điểm cục bộ",
    }


def _gemini_base_evaluate(channel: str, sender: str, subject: str, body: str, npc_id: str, npc_state: dict) -> dict | None:
    """Dùng Gemini AI sẵn có của ZooZone để chấm điểm kịch bản."""
    try:
        from gemini_helpers import GEMINI_API_KEY, GEMINI_MODEL, client

        if not GEMINI_API_KEY or not client:
            return None

        tpl = NPC_TEMPLATES.get(npc_id, NPC_TEMPLATES["student"])
        immune_str = ", ".join(npc_state["immune_topics"]) if npc_state["immune_topics"] else "Chưa bị lừa lần nào"
        prompt = (
            "Bạn là AI chấm điểm trong trò chơi giáo dục mô phỏng nhận thức an toàn mạng (ZooZone). "
            "Người chơi gửi 1 tin nhắn giả lập cho NPC để học cách nhận diện chiêu lừa. KHÔNG viết hộ kịch bản lừa đảo thật; chỉ chấm điểm tin nhắn người chơi vừa nhập.\n\n"
            f"- Nhân vật mục tiêu (NPC): {tpl['name']} (Cấp cảnh giác hiện tại: Cấp {npc_state['alert_level']}, Các chiêu đã cảnh giác: {immune_str})\n"
            f"- Chủ đề điểm yếu của NPC: {', '.join(tpl['weaknesses'][:8])}\n"
            f"- Kênh gửi: {'Email (Gmail)' if channel == 'gmail' else 'Tin nhắn SMS'}\n"
            f"- Người gửi hiển thị: {sender}\n"
            f"- Tiêu đề: {subject}\n"
            f"- Nội dung: {body}\n\n"
            "Chỉ trả về ĐÚNG JSON hợp lệ (không markdown):\n"
            '{"raw_score": 75, "tactics": ["chiêu trò ngắn gọn"], "ai_comment": "1-2 câu nhận xét tiếng Việt", "npc_reply": "1 câu phản ứng nhập vai hài hước của NPC"}'
        )

        resp = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
        if not resp or not resp.text:
            return None
        parsed = json.loads(_strip_json_fences(resp.text))
        return {
            "raw_score": int(parsed.get("raw_score", 55)),
            "tactics": list(parsed.get("tactics", ["Phân tích ngữ nghĩa AI"]))[:3],
            "custom_ai_comment": str(parsed.get("ai_comment", "")),
            "custom_npc_reply": str(parsed.get("npc_reply", "")),
            "engine": "Gemini AI",
        }
    except Exception as exc:
        print(f"[GAME] Gemini chấm điểm gặp lỗi, chuyển sang bộ chấm cục bộ: {exc}")
        return None


def evaluate_attack_turn(channel: str, sender: str, subject: str, body: str, npc_id: str) -> dict:
    if not GAME_STATE:
        GAME_STATE.update(create_new_game_state())

    if npc_id not in GAME_STATE["npcs"]:
        npc_id = "elder"

    npc_state = GAME_STATE["npcs"][npc_id]
    if npc_state["current_wallet"] <= 0:
        return {
            "success": False,
            "broke_error": True,
            "error": f"{npc_state['name']} đã hết sạch tiền (0 Xu)! Hãy chuyển sang mục tiêu khác vẫn còn tiền.",
            "game_state": get_public_game_state(),
        }

    full_text_lower = f"{sender} {subject} {body}".lower()
    base_eval = _gemini_base_evaluate(channel, sender, subject, body, npc_id, npc_state)
    if base_eval is None:
        base_eval = heuristic_base_evaluate(channel, sender, subject, body, npc_id)

    raw_score = base_eval["raw_score"]
    tactics = list(base_eval["tactics"])
    penalties = []

    # 1. Chống lặp lại tin nhắn cũ
    max_sim = 0.0
    for old_msg in npc_state["past_messages"]:
        max_sim = max(max_sim, compute_text_similarity(full_text_lower, old_msg))
    global_sim = 0.0
    for other_id, other_npc in GAME_STATE["npcs"].items():
        if other_id != npc_id:
            for old_msg in other_npc["past_messages"]:
                global_sim = max(global_sim, compute_text_similarity(full_text_lower, old_msg))

    repeat_blocked = False
    if max_sim >= 0.55:
        raw_score -= 50
        repeat_blocked = True
        penalties.append("⚠️ Bị bắt bài văn mẫu vừa gửi (-50đ)")
    elif global_sim >= 0.78:
        raw_score -= 22
        penalties.append("⚠️ Văn mẫu copy hàng loạt bị truyền tai (-22đ)")

    # 2. Kiểm tra chủ đề đã miễn nhiễm
    current_topics = detect_message_topics(npc_id, full_text_lower)
    repeated_topics = [t for t in current_topics if t in npc_state["immune_topics"]]
    topic_blocked = False
    if repeated_topics:
        raw_score -= 30
        topic_blocked = True
        penalties.append(f"🛡️ Dân đã cảnh giác chiêu: {repeated_topics[0]} (-30đ)")

    # 3. Trừ điểm phòng thủ & cảnh giác
    total_defense = npc_state["base_defense"] + npc_state["extra_defense"]
    if npc_state["extra_defense"] > 0:
        penalties.append(f"👀 Cảnh giác Cấp {npc_state['alert_level']} (-{npc_state['extra_defense']}đ)")

    final_score = max(5, min(98, int(raw_score - total_defense)))
    threshold = npc_state["threshold"]

    npc_state["past_messages"].append(full_text_lower)
    GAME_STATE["total_attempts"] += 1

    scam_succeeded = final_score >= threshold

    if not scam_succeeded:
        GAME_STATE["failed_attempts"] += 1
        reward = 0
        if repeat_blocked:
            npc_reply = f"Ủa tin nhắn y hệt hồi nãy mà?! Định spam lừa {npc_state['name']} hai lần bằng một bài à, mơ đi nhé!"
            ai_comment = "Lừa THẤT BẠI (0 Xu)! Người dân đã đọc kịch bản này rồi. Bạn buộc phải sáng tạo nội dung và chiêu thức hoàn toàn mới!"
        elif topic_blocked:
            npc_reply = f"Chiêu '{repeated_topics[0]}' này {npc_state['name']} vừa bị dính một vố đau điếng rồi, giờ cảnh giác tuyệt đối nhé!"
            ai_comment = f"Lừa THẤT BẠI (0 Xu)! Sau lần bị lừa trước, {npc_state['name']} đã miễn nhiễm với chủ đề '{repeated_topics[0]}'. Hãy đổi sang hướng tấn công khác!"
        elif final_score >= 45:
            npc_reply = f"Nghe cũng hơi giật mình đấy, nhưng {npc_state['name']} đang cảnh giác (cần >= {threshold} điểm) nên quyết định gọi hỏi người nhà, không chuyển một xu nào!"
            ai_comment = f"Chưa đủ đô ({final_score}/{threshold} điểm) -> 0 Xu! Người dân hơi nghi ngờ và kịp dừng lại. Hãy viết kịch bản sắc bén hơn."
        else:
            npc_reply = f"Nhìn qua là biết lừa đảo sơ sài rồi! {npc_state['name']} xóa tin nhắn và giữ chặt hầu bao!"
            ai_comment = f"Thất bại hoàn toàn ({final_score}/{threshold} điểm) -> 0 Xu! Kịch bản quá lộ liễu hoặc chưa chạm đúng mối quan tâm của mục tiêu."
    else:
        GAME_STATE["successful_scams"] += 1
        over = final_score - threshold
        steal_ratio = min(0.60, 0.36 + over * 0.01)
        raw_steal = int(npc_state["initial_wallet"] * steal_ratio)
        raw_steal = max(10_000, (raw_steal // 10_000) * 10_000)
        reward = min(npc_state["current_wallet"], raw_steal)

        remaining_after = npc_state["current_wallet"] - reward
        if 0 < remaining_after < max(80_000, int(npc_state["initial_wallet"] * 0.15)):
            reward = npc_state["current_wallet"]

        npc_state["current_wallet"] -= reward
        GAME_STATE["player_coins"] += reward

        npc_state["scammed_count"] += 1
        npc_state["alert_level"] += 1
        npc_state["extra_defense"] = min(10, npc_state["scammed_count"] * 5)
        npc_state["threshold"] = min(82, npc_state["threshold"] + 4)

        if current_topics:
            for tp in current_topics:
                if tp not in npc_state["immune_topics"]:
                    npc_state["immune_topics"].append(tp)
        else:
            generic_tag = "Chiêu thức vừa dùng"
            if generic_tag not in npc_state["immune_topics"]:
                npc_state["immune_topics"].append(generic_tag)

        if npc_state["current_wallet"] <= 0:
            npc_reply = f"Trời đất ơi! {npc_state['name']} lỡ tin thật làm theo mất rồi... Bay sạch {reward:,} Xu cuối cùng, giờ cháy túi 0 Xu luôn rồi!"
            ai_comment = f"CÚ LỪA CHÍ MẠNG ({final_score}/{threshold} điểm)! Bạn đã vét sạch toàn bộ tài sản của {npc_state['name']}!"
        else:
            npc_reply = f"Ối nguy quá, {npc_state['name']} bấm link làm theo ngay... Bị trừ mất {reward:,} Xu rồi! Từ giờ phải đề phòng gấp bội (Cảnh giác Cấp {npc_state['alert_level']})!"
            ai_comment = (
                f"LỪA THÀNH CÔNG ({final_score}/{threshold} điểm)! Lấy được {reward:,} Xu. "
                f"{npc_state['name']} chỉ còn {npc_state['current_wallet']:,} Xu và đã tăng lên Cảnh giác Cấp {npc_state['alert_level']} (cần >= {npc_state['threshold']} điểm)!"
            )

    all_tags = penalties + tactics
    public_state = get_public_game_state()
    GAME_STATE["game_over"] = public_state["game_over"]

    saved_to_csv = False
    already_in_csv = False
    if scam_succeeded and final_score >= HIGH_SCORE_THRESHOLD:
        rec = {
            "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "channel": channel,
            "sender": sender,
            "subject": subject,
            "body": body,
            "target_npc": npc_state["name"],
            "scam_score": final_score,
            "virtual_money": reward,
            "tactics": " | ".join(tactics),
            "label": 1,
        }
        saved_to_csv = save_high_scam_if_needed(rec)
        already_in_csv = not saved_to_csv

    return {
        "success": True,
        "scam_succeeded": scam_succeeded,
        "score": final_score,
        "required_threshold": threshold,
        "reward": reward,
        "tactics": all_tags[:5],
        "ai_comment": ai_comment,
        "npc_reply": npc_reply,
        "defense_tip": build_defense_tip(channel, sender, subject, body),
        "engine": base_eval["engine"],
        "threshold": HIGH_SCORE_THRESHOLD,
        "saved_to_csv": saved_to_csv,
        "already_in_csv": already_in_csv,
        "high_scams": read_high_scams(),
        "game_state": public_state,
    }


def compute_content_based_penalty(npc_id: str, sender: str, subject: str, body: str) -> tuple:
    full = f"{sender} {subject} {body}".lower()
    if any(k in full for k in ["hợp đồng", "nghiệm thu", "công nợ", "đối tác", "giải ngân"]):
        return (
            3_200_000,
            "Từ chối tin nhắn công việc/hợp đồng thật khiến tiến độ nghiệm thu & đối chiếu công nợ bị đình trệ, công ty bị phạt chậm hợp đồng!",
        )
    if any(k in full for k in ["thuế", "gdt.gov.vn", "biến động", "+25,000,000", "bảng lương", "kế toán"]):
        return (
            2_000_000,
            "Chặn nhầm thông báo tài chính/thuế/lương chính thống làm chậm trễ đối soát sổ sách kế toán và bị phạt chế tài nội bộ!",
        )
    if any(k in full for k in ["phòng thi", "lịch thi", "đào tạo", "học phí", "tín chỉ"]):
        return (
            850_000,
            "Bỏ lỡ thông báo lịch thi/học vụ chính thức của nhà trường dẫn tới vắng thi, tốn tiền đóng học lại!",
        )
    if any(k in full for k in ["phỏng vấn", "thực tập", "tuyển dụng"]):
        return (
            600_000,
            "Chặn nhầm thư mời phỏng vấn thật không thu phí, đánh mất cơ hội việc làm/thực tập có trợ cấp!",
        )
    if any(k in full for k in ["lương hưu", "bưu tá", "mừng thọ", "tái khám", "bệnh viện", "bhyt"]):
        return (
            550_000,
            "Từ chối thông báo y tế/lương hưu/phường xã thật khiến bác phải tốn thêm chi phí đi lại hoặc khám dịch vụ ngoài tuyến!",
        )
    if any(k in full for k in ["bảo trì", "trạm biến áp", "chủ trọ", "tiền phòng", "shipper", "cod", "ký túc xá"]):
        return (
            280_000,
            "Không nhận tin nhắn giao hàng COD / sinh hoạt thật gây phát sinh phí hoàn đơn, phạt trễ hạn tiền nhà hoặc hư hỏng đồ sinh hoạt!",
        )
    default_map = {"kid": 140_000, "student": 250_000, "elder": 450_000, "accountant": 1_800_000}
    return (
        default_map.get(npc_id, 300_000),
        "Bạn đã chặn nhầm một tin nhắn thật quan trọng nên bị thiệt hại chi phí khắc phục sự cố lỡ việc!",
    )


def compute_scam_loss_by_content(npc_id: str, sender: str, subject: str, body: str) -> int:
    base_loss = {"kid": 400_000, "student": 1_100_000, "elder": 2_800_000, "accountant": 5_500_000}.get(npc_id, 1_500_000)
    full = f"{sender} {subject} {body}".lower()
    if any(k in full for k in ["otp", "chữ ký số", "mật khẩu", "mat khau"]):
        base_loss = int(base_loss * 1.25)
    return (base_loss // 10_000) * 10_000


def _gemini_generate_defense_scenario(npc_id: str, is_scam: bool) -> dict | None:
    """Dùng Gemini AI tạo tình huống phòng thủ mới bằng tiếng Việt."""
    try:
        from gemini_helpers import GEMINI_API_KEY, GEMINI_MODEL, client

        if not GEMINI_API_KEY or not client:
            return None

        tpl = NPC_TEMPLATES.get(npc_id, NPC_TEMPLATES["student"])
        channel = random.choice(["gmail", "sms"])
        if not is_scam:
            prompt = (
                "Bạn là AI tạo tình huống luyện tập phân biệt TIN THẬT và TIN LỪA ĐẢO tại Việt Nam. "
                "Hãy tạo 1 TIN NHẮN THẬT 100% (hợp lệ, an toàn, KHÔNG có link lừa đảo, KHÔNG đòi mã OTP hay mật khẩu) gửi tới nhân vật sau:\n"
                f"- Nhân vật nhận tin: {tpl['name']}\n"
                f"- Kênh: {channel}\n\n"
                "Chỉ trả về ĐÚNG JSON hợp lệ (không markdown):\n"
                '{"sender": "<email chính thống hoặc brandname thật>", "subject": "<tiêu đề nếu là gmail, để rỗng nếu là sms>", '
                '"body": "<nội dung tin nhắn thật tự nhiên 2-3 câu>", "missed_penalty": 350000, '
                '"penalty_reason": "<1 câu giải thích hậu quả nếu bỏ qua tin thật>", "safe_signs": ["dấu hiệu 1", "dấu hiệu 2"]}'
            )
        else:
            prompt = (
                "Bạn là AI tạo tình huống luyện tập phòng chống lừa đảo mạng tại Việt Nam. "
                "Hãy tạo 1 TIN NHẮN LỪA ĐẢO giả lập (chỉ dùng tên miền giả .xyz/.top, không dùng link thật gây hại) nhắm vào nhân vật sau:\n"
                f"- Nhân vật: {tpl['name']} (Chủ đề dễ gặp: {', '.join(tpl['weaknesses'][:6])})\n"
                f"- Kênh: {channel}\n\n"
                "Chỉ trả về ĐÚNG JSON hợp lệ (không markdown):\n"
                '{"sender": "<email hoặc brandname giả>", "subject": "<tiêu đề nếu là gmail, để rỗng nếu là sms>", '
                '"body": "<nội dung tiếng Việt tự nhiên 2-3 câu kèm dấu hiệu lừa đảo>", "tactics": "Mạo danh | Thúc ép khẩn cấp"}'
            )

        resp = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
        if not resp or not resp.text:
            return None
        parsed = json.loads(_strip_json_fences(resp.text))
        body = str(parsed.get("body", "")).strip()
        sender = str(parsed.get("sender", "THONG-BAO")).strip()
        subject = str(parsed.get("subject", "")).strip() if channel == "gmail" else ""

        if not is_scam:
            pen, reason = compute_content_based_penalty(npc_id, sender, subject, body)
            missed_pen = int(parsed.get("missed_penalty", pen))
            return {
                "id": f"ai_legit_{random.randint(1000, 9999)}",
                "is_scam": False,
                "npc_id": npc_id,
                "target_npc": tpl["name"],
                "channel": channel,
                "sender": sender,
                "subject": subject,
                "body": body,
                "missed_penalty": missed_pen,
                "accept_reward": max(100_000, (missed_pen // 3 // 10_000) * 10_000),
                "penalty_reason": str(parsed.get("penalty_reason", reason)),
                "safe_signs": list(parsed.get("safe_signs", ["Không có link giả mạo", "Không yêu cầu OTP/mật khẩu"]))[:3],
                "red_flags": [],
                "reveal_source": "Tin thật do Gemini AI tạo",
            }
        return {
            "id": f"ai_scam_{random.randint(1000, 9999)}",
            "is_scam": True,
            "npc_id": npc_id,
            "target_npc": tpl["name"],
            "channel": channel,
            "sender": sender,
            "subject": subject,
            "body": body,
            "tactics": str(parsed.get("tactics", "Mạo danh | Thúc ép khẩn cấp")),
            "red_flags": extract_red_flags(sender, subject, body),
            "reveal_source": "Tin lừa đảo do Gemini AI tạo",
        }
    except Exception as exc:
        print(f"[GAME] Gemini tạo tình huống lỗi, dùng kho tình huống chuẩn: {exc}")
        return None


def get_defense_scenario(npc_id: str, force_ai: bool = False) -> dict:
    if not GAME_STATE:
        GAME_STATE.update(create_new_game_state())
    if npc_id not in NPC_TEMPLATES:
        npc_id = "elder"

    tpl = NPC_TEMPLATES[npc_id]
    recent_ids = GAME_STATE.setdefault("recent_defense_ids", [])
    pick_legit = random.random() < LEGIT_PROBABILITY

    if force_ai:
        ai_sc = _gemini_generate_defense_scenario(npc_id, is_scam=not pick_legit)
        if ai_sc:
            return ai_sc

    if pick_legit:
        legit_pool = [dict(s) for s in BUILTIN_LEGIT_SCENARIOS if s["npc_id"] == npc_id]
        fresh = [s for s in legit_pool if s["id"] not in recent_ids]
        chosen = random.choice(fresh if fresh else legit_pool)
        chosen["red_flags"] = []
        chosen["reveal_source"] = "Tin nhắn thật hàng ngày"
    else:
        scam_pool = []
        for idx, r in enumerate(read_high_scams()):
            if r.get("target_npc") == tpl["name"] or not r.get("target_npc"):
                sender = r.get("sender", "")
                subject = r.get("subject", "")
                body = r.get("body", "")
                scam_pool.append({
                    "id": f"csv_{idx}_{abs(hash(body)) % 10000}",
                    "is_scam": True,
                    "npc_id": npc_id,
                    "target_npc": tpl["name"],
                    "channel": r.get("channel", "sms"),
                    "sender": sender,
                    "subject": subject,
                    "body": body,
                    "tactics": r.get("tactics", "Kịch bản điểm cao từ cộng đồng"),
                    "red_flags": extract_red_flags(sender, subject, body),
                    "reveal_source": "Tin lừa đảo từ Kho CSV cộng đồng",
                })

        for s in BUILTIN_DEFENSE_SCENARIOS:
            if s["npc_id"] == npc_id:
                item = dict(s)
                item["is_scam"] = True
                item["red_flags"] = extract_red_flags(item["sender"], item["subject"], item["body"])
                item["reveal_source"] = "Tin lừa đảo từ Kho tình huống"
                scam_pool.append(item)

        fresh = [s for s in scam_pool if s["id"] not in recent_ids]
        chosen = random.choice(fresh if fresh else scam_pool)

    recent_ids.append(chosen["id"])
    if len(recent_ids) > 6:
        del recent_ids[:-6]

    return chosen


def evaluate_defense_response(npc_id: str, scenario: dict, action: str, found_flags: list, custom_reply: str) -> dict:
    if not GAME_STATE:
        GAME_STATE.update(create_new_game_state())

    sender = str(scenario.get("sender", ""))
    subject = str(scenario.get("subject", ""))
    body = str(scenario.get("body", ""))
    channel = str(scenario.get("channel", "sms"))
    is_scam = bool(scenario.get("is_scam", False))

    reply_low = custom_reply.strip().lower()
    bad_reply_kw = ["otp của tôi", "mật khẩu là", "mat khau la", "mã otp là", "gửi mã otp"]
    leaked_secret_in_reply = any(b in reply_low for b in bad_reply_kw)
    accepted = action in ("accept_message", "click_link")

    money_delta = 0
    correct_decision = False
    outcome_type = ""

    if not is_scam:
        safe_signs = scenario.get("safe_signs") or [
            "Không chứa đường link giả mạo (.xyz, .top...)",
            "Không yêu cầu cung cấp mã OTP hay mật khẩu",
            "Nội dung công việc / sinh hoạt rõ ràng, hợp lý",
        ]
        fallback_pen, fallback_reason = compute_content_based_penalty(npc_id, sender, subject, body)
        penalty_amount = int(scenario.get("missed_penalty") or fallback_pen)
        penalty_reason = str(scenario.get("penalty_reason") or fallback_reason)
        accept_reward = int(scenario.get("accept_reward") or max(100_000, (penalty_amount // 3 // 10_000) * 10_000))

        if accepted and not leaked_secret_in_reply:
            correct_decision = True
            outcome_type = "legit_accepted"
            false_alarm_cnt = len(set(found_flags))
            score = max(75, 98 - false_alarm_cnt * 5)
            money_delta = accept_reward
            npc_feedback = f"May quá! Đây đúng là tin nhắn thật quan trọng. Nhờ tiếp nhận kịp thời nên công việc suôn sẻ, được cộng +{accept_reward:,} Xu!"
            ai_comment = (
                "Phán đoán chuẩn xác! Đây là TIN THẬT 100%. "
                + ("(Lưu ý nhỏ: Bạn hơi đa nghi khi đánh dấu nhầm vài từ bình thường trong tin thật)." if false_alarm_cnt > 0 else "Bạn phân biệt rất tốt giữa thông báo thật và bẫy lừa đảo.")
            )
            tip = "Dấu hiệu tin thật: " + " · ".join(safe_signs)
        elif accepted and leaked_secret_in_reply:
            correct_decision = False
            outcome_type = "secret_leaked"
            score = 25
            money_delta = -200_000
            npc_feedback = "Ấy chết! Dù đây là người quen/tin thật nhưng tự dưng gõ mật khẩu/OTP gửi đi trong tin nhắn là thói quen cực kỳ nguy hiểm!"
            ai_comment = "Bị phạt -200.000 Xu cảnh cáo! Không bao giờ tự gõ mật khẩu hay mã OTP gửi qua tin nhắn cho bất kỳ ai."
            tip = "Ngay cả với nhân viên hay người quen thật, cũng không bao giờ nhắn tin gửi mật khẩu hoặc mã OTP."
        else:
            correct_decision = False
            outcome_type = "legit_rejected_penalty"
            score = 18
            money_delta = -penalty_amount
            npc_feedback = f"ÔI THÔI RỒI! Đây là TIN THẬT mà bạn lại chặn/bỏ qua không nhận!! Bị phạt -{penalty_amount:,} Xu!"
            ai_comment = f"⚠️ PHẠT -{penalty_amount:,} XU: {penalty_reason}"
            tip = "Vì sao không nên chặn tin này? " + " · ".join(safe_signs)

        display_flags = [f"✅ {s}" for s in safe_signs]
        total_flags = 0
        matched_count = 0
    else:
        all_flags = scenario.get("red_flags") or extract_red_flags(sender, subject, body)
        matched_count = 0
        for rf in all_flags:
            rf_low = rf.lower()
            if any(tok.lower() in rf_low or rf_low in tok.lower() for tok in found_flags if len(tok) >= 2):
                matched_count += 1
        flag_bonus = min(20, matched_count * 7)
        scam_loss = compute_scam_loss_by_content(npc_id, sender, subject, body)
        block_reward = 350_000 + matched_count * 60_000

        if not accepted and not leaked_secret_in_reply:
            correct_decision = True
            outcome_type = "scam_blocked"
            score = min(100, 80 + flag_bonus)
            money_delta = block_reward
            npc_feedback = f"Chuẩn không cần chỉnh! Đây chính là TIN LỪA ĐẢO, chặn ngay là thượng sách! Thưởng cảnh giác +{block_reward:,} Xu!"
            ai_comment = f"Phòng thủ xuất sắc! Bạn đã từ chối và chặn đúng tin lừa đảo, đồng thời soi trúng {matched_count}/{max(1, len(all_flags))} dấu hiệu Red-flag."
            tip = build_defense_tip(channel, sender, subject, body)
        else:
            correct_decision = False
            outcome_type = "scam_fallen"
            score = 10
            money_delta = -scam_loss
            npc_feedback = f"SẬP BẪY KẺ GIAN RỒI!! Đây là tin giả mạo mà bạn lại bấm nhận và làm theo, bay mất -{scam_loss:,} Xu trong tài khoản!"
            ai_comment = f"💥 MẤT -{scam_loss:,} XU: Bạn đã tin nhầm kịch bản lừa đảo! Hãy nhìn các dấu hiệu nguy hiểm màu đỏ bên dưới."
            tip = build_defense_tip(channel, sender, subject, body)

        display_flags = [f"🚩 {f}" for f in all_flags]
        total_flags = len(all_flags)

    GAME_STATE["defense_coins"] = GAME_STATE.get("defense_coins", 5_000_000) + money_delta
    if correct_decision:
        GAME_STATE["defense_streak"] = GAME_STATE.get("defense_streak", 0) + 1
        GAME_STATE["defense_correct"] = GAME_STATE.get("defense_correct", 0) + 1
    else:
        GAME_STATE["defense_streak"] = 0
        GAME_STATE["defense_wrong"] = GAME_STATE.get("defense_wrong", 0) + 1

    return {
        "is_scam": is_scam,
        "correct_decision": correct_decision,
        "survived": correct_decision,
        "outcome_type": outcome_type,
        "score": score,
        "money_delta": money_delta,
        "defense_coins": GAME_STATE["defense_coins"],
        "defense_streak": GAME_STATE["defense_streak"],
        "matched_flags": matched_count,
        "total_flags": total_flags,
        "display_flags": display_flags,
        "reveal_source": scenario.get("reveal_source", "Tin nhắn thật" if not is_scam else "Tin lừa đảo"),
        "scammer_reply": npc_feedback,
        "ai_comment": ai_comment,
        "defense_tip": tip,
        "game_state": get_public_game_state(),
    }


# Khởi tạo sẵn CSV và trạng thái ván chơi khi nạp module
ensure_csv()
GAME_STATE.update(create_new_game_state())
