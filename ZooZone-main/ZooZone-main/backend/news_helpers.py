"""Tin tức trực tiếp từ RSS báo chí chính thống Việt Nam, lọc theo chủ đề lừa đảo trực tuyến."""

import calendar
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html
import json
import logging
import os
import re
import sqlite3
import threading
import time
import unicodedata
from urllib.parse import urlsplit, urlunsplit

from bs4 import BeautifulSoup
import feedparser
import requests

# Chỉ dùng RSS của các cơ quan báo chí chính thống.
FEEDS = [
    ("Tuổi Trẻ", "https://tuoitre.vn/rss/phap-luat.rss"),
    ("Tuổi Trẻ", "https://tuoitre.vn/rss/nhip-song-so.rss"),
    ("Thanh Niên", "https://thanhnien.vn/rss/thoi-su/phap-luat.rss"),
    ("Thanh Niên", "https://thanhnien.vn/rss/thoi-su.rss"),
    ("Dân trí", "https://dantri.com.vn/rss/phap-luat.rss"),
    ("Dân trí", "https://dantri.com.vn/rss/cong-nghe.rss"),
    ("VTV", "https://vtv.vn/rss/phap-luat.rss"),
    ("VTV", "https://vtv.vn/rss/cong-nghe.rss"),
    ("VietNamNet", "https://vietnamnet.vn/rss/phap-luat.rss"),
    ("VietNamNet", "https://vietnamnet.vn/rss/thong-tin-truyen-thong.rss"),
    ("VietNamNet", "https://vietnamnet.vn/rss/thoi-su.rss"),
    ("Nhân Dân", "https://nhandan.vn/rss/phapluat.rss"),
    ("Nhân Dân", "https://nhandan.vn/rss/congnghe.rss"),
    ("VOV", "https://vov.vn/rss/phap-luat.rss"),
    ("Tiền Phong", "https://tienphong.vn/rss/phap-luat-12.rss"),
    ("Người Lao Động", "https://nld.com.vn/rss/phap-luat.rss"),
    ("VnExpress", "https://vnexpress.net/rss/phap-luat.rss"),
    ("VnExpress", "https://vnexpress.net/rss/so-hoa.rss"),
]
ALLOWED_DOMAINS = {
    "tuoitre.vn", "thanhnien.vn", "dantri.com.vn", "vtv.vn", "vietnamnet.vn",
    "nhandan.vn", "vov.vn", "tienphong.vn", "nld.com.vn", "vnexpress.net",
}
# CDN ảnh của các báo trên (chỉ chấp nhận cho ảnh, không cho link bài).
IMAGE_CDN_DOMAINS = {"vnncdn.net", "vnecdn.net", "baotienphong.vn", "mediacdn.vn"}

VN_TZ = timezone(timedelta(hours=7))
MAX_AGE_DAYS = 180

# Phải có ít nhất một từ thể hiện hành vi lừa đảo...
CORE = (
    "lừa đảo", "giả danh", "mạo danh", "deepfake", "phishing", "chiếm đoạt tài sản",
    "tin nhắn giả", "cuộc gọi giả", "sập bẫy", "bắt cóc online", "bắt cóc trực tuyến", "lừa tiền",
)
# ...và ít nhất một từ cho thấy diễn ra qua mạng / viễn thông.
ONLINE = (
    "trực tuyến", "qua mạng", "không gian mạng", "mạng xã hội", "online", "zalo", "facebook",
    "telegram", "tiktok", "tin nhắn", "sms", "cuộc gọi", "gọi điện", "điện thoại", "otp",
    "đường link", "link", "ứng dụng", "app", "website", "trang web", "chuyển khoản",
    "tài khoản ngân hàng", "deepfake", "trí tuệ nhân tạo", "mã qr", "qr", "email",
    "vneid", "công nghệ cao", "hẹn hò",
)
# Tin hình sự thông thường không liên quan lừa đảo trực tuyến.
EXCLUDE = (
    "ma túy", "heroin", "đánh bạc", "cá độ", "trộm cắp", "trộm ", "cướp", "giết", "hàng giả",
    "thuốc giả", "buôn lậu", "lãi nặng", "tai nạn", "hiếp dâm", "mua bán đất", "bất động sản",
    "chất cấm",
)
# Cụm từ chứa từ khoá "online" nhưng không phải lừa đảo qua mạng.
IGNORE_PHRASES = ("xét xử trực tuyến", "phiên tòa trực tuyến", "họp trực tuyến", "điểm cầu trực tuyến")
WHOLE_WORDS = {"app", "link", "qr", "sms", "otp", "email", "sàn", "trộm "}
CACHE_TTL = 15 * 60
MIN_FETCH_INTERVAL = 60
USER_AGENT = "Mozilla/5.0 (compatible; ZooZoneNewsBot/1.0)"
# Kho lưu dồn tin: RSS chỉ giữ vài chục bài gần nhất, nên tin cũ được giữ lại trong SQLite.
ARCHIVE_PATH = os.path.join(os.path.dirname(__file__), "data", "news_archive.db")
ARCHIVE_LIMIT = 500
logger = logging.getLogger(__name__)
FEED_DEADLINE = 15            # giây tối đa cho một nguồn (kể cả khi máy chủ trả dữ liệu nhỏ giọt)
MAX_FEED_BYTES = 5 * 1024 * 1024
_state_lock = threading.Lock()    # bảo vệ _cache/_last_fetch (giữ rất ngắn)
_refresh_lock = threading.Lock()  # chỉ một luồng được tải lại tại một thời điểm
_cache = None
_last_fetch = None


def validate_url(value, image=False):
    """Trả về URL https thuộc tên miền tin cậy, hoặc None."""
    if not isinstance(value, str):
        return None
    try:
        parts = urlsplit(value.strip())
        host = (parts.hostname or "").lower()
        domains = ALLOWED_DOMAINS | (IMAGE_CDN_DOMAINS if image else set())
        if (parts.scheme.lower() not in {"http", "https"}
                or parts.username is not None or parts.password is not None
                or not any(host == d or host.endswith("." + d) for d in domains)):
            return None
        port = parts.port
        netloc = host + (":" + str(port) if port is not None else "")
        return urlunsplit(("https", netloc, parts.path, parts.query, parts.fragment))
    except ValueError:
        return None


def _text(value):
    raw = html.unescape(str(value or ""))
    text = html.unescape(BeautifulSoup(raw, "html.parser").get_text(" "))
    return unicodedata.normalize("NFC", " ".join(text.split()))


def _matches(text, keyword):
    if keyword in WHOLE_WORDS:
        return bool(re.search(r"\b" + re.escape(keyword.strip()) + r"\b", text))
    return keyword in text


def _has_ai(original_text):
    """'AI' viết hoa (trí tuệ nhân tạo) — tránh nhầm với chữ 'ai' trong tiếng Việt."""
    return bool(re.search(r"\bAI\b", original_text))


def parse_date(entry):
    """Đọc ngày đăng; hỗ trợ RFC 822, múi giờ '+07' và định dạng 'MM/DD/YYYY h:mm:ss AM' (Tuổi Trẻ)."""
    parsed = entry.get("published_parsed") or entry.get("updated_parsed")
    if parsed:
        return datetime.fromtimestamp(calendar.timegm(parsed), timezone.utc)
    raw = (entry.get("published") or entry.get("updated") or "").strip()
    if not raw:
        return None
    # "+07" / "+0700" / "+07:00" ở cuối chuỗi
    fixed = re.sub(r"([+-])(\d{2})(?::?(\d{2}))?$", lambda m: f"{m.group(1)}{m.group(2)}{m.group(3) or '00'}", raw)
    try:
        dt = parsedate_to_datetime(fixed)
        if dt is not None:
            return (dt if dt.tzinfo else dt.replace(tzinfo=VN_TZ)).astimezone(timezone.utc)
    except (TypeError, ValueError, IndexError):
        pass
    for fmt in ("%m/%d/%Y %I:%M:%S %p", "%m/%d/%Y %H:%M:%S", "%d/%m/%Y %H:%M"):
        try:
            return datetime.strptime(raw, fmt).replace(tzinfo=VN_TZ).astimezone(timezone.utc)
        except ValueError:
            continue
    return None


def _category(text, original):
    if "deepfake" in text or "trí tuệ nhân tạo" in text or "giả giọng" in text or "ghép mặt" in text or _has_ai(original):
        return "Deepfake & AI"
    if "bắt cóc online" in text or "bắt cóc trực tuyến" in text:
        return "Bắt cóc online"
    if ((any(k in text for k in ("giả danh", "mạo danh"))
         and any(k in text for k in ("công an", "viện kiểm sát", "tòa án", "cán bộ", "cơ quan", "bảo hiểm", "thuế")))
            or any(k in text for k in ("cuộc gọi", "gọi điện"))):
        return "Cuộc gọi mạo danh"
    for category, keywords in (
        ("Tin nhắn SMS", ("tin nhắn", "sms", "brandname")),
        ("Việc làm online", ("việc làm", "tuyển dụng", "cộng tác viên", "việc nhẹ lương cao", "làm nhiệm vụ")),
        ("Đầu tư & tiền ảo", ("đầu tư", "tiền ảo", "tiền điện tử", "crypto", "sàn", "chứng khoán")),
        ("Hẹn hò & tình cảm", ("hẹn hò", "tình cảm", "kết bạn", "giả gái")),
        ("Mua bán online", ("mua hàng", "bán hàng", "đặt hàng", "giao hàng", "shipper", "mua bán", "đặt phòng", "vé máy bay", "mã giảm giá")),
        ("Ngân hàng & tài khoản", ("ngân hàng", "otp", "thẻ tín dụng", "tài khoản")),
    ):
        if any(_matches(text, k) for k in keywords):
            return category
    return "Tổng hợp thủ đoạn"


def _risk(text):
    if any(k in text for k in ("chiếm đoạt", "tỷ đồng", "khởi tố", "triệt phá", "deepfake", "otp", "bắt cóc")):
        return "High"
    if any(k in text for k in ("cảnh báo", "thủ đoạn", "chiêu", "kịch bản")):
        return "Medium"
    return "Low"


def _image(entry):
    candidates = []
    for field in ("media_content", "media_thumbnail"):
        values = entry.get(field) or []
        if values:
            candidates.append(values[0].get("url"))
    candidates.extend(e.get("href") or e.get("url") for e in entry.get("enclosures", [])
                      if str(e.get("type", "")).lower().startswith("image/"))
    img = BeautifulSoup(html.unescape(entry.get("summary", "") or ""), "html.parser").find("img", src=True)
    if img:
        candidates.append(img["src"])
    for candidate in candidates:
        url = validate_url(candidate, image=True)
        if url:
            return url
    return None


def is_relevant(title, summary):
    original = f"{title} {summary}"
    text = original.lower()
    for phrase in IGNORE_PHRASES:
        text = text.replace(phrase, " ")
    if any(_matches(text, k) for k in EXCLUDE):
        return False
    if not any(_matches(text, k) for k in CORE):
        return False
    return any(_matches(text, k) for k in ONLINE) or _has_ai(original)


def filter_and_build(entries_by_source, now=None):
    """Tạo danh sách tin từ các cặp (tên nguồn, entries đã parse bởi feedparser)."""
    now = now or datetime.now(timezone.utc)
    oldest = now - timedelta(days=MAX_AGE_DAYS)
    newest = now + timedelta(days=1)
    items = []
    for source, entries in entries_by_source:
        for entry in entries:
            try:
                title = _text(entry.get("title"))
                summary = _text(entry.get("summary"))
                link = validate_url(entry.get("link"))
                published = parse_date(entry)
                if not title or not link or not published or not (oldest <= published <= newest):
                    continue
                if not is_relevant(title, summary):
                    continue
                original = f"{title} {summary}"
                text = original.lower()
                if len(summary) > 280:
                    cut = summary[:280]
                    if not summary[280].isspace() and not cut[-1].isspace():
                        cut = cut.rsplit(" ", 1)[0] if " " in cut else ""
                    summary = cut.rstrip() + "…"
                tags = list(dict.fromkeys(k.strip().replace(" ", "-") for k in CORE + ONLINE if _matches(text, k)))[:4]
                items.append(dict(
                    id=hashlib.sha1(link.encode()).hexdigest()[:16],
                    postType="news", title=title, summary=summary, source=source, url=link,
                    date=published.isoformat().replace("+00:00", "Z"),
                    category=_category(text, original), risk=_risk(text),
                    isFeatured=False, imageUrl=_image(entry), tags=tags,
                ))
            except (TypeError, ValueError, OverflowError, AttributeError):
                # Một bài lỗi không được làm hỏng cả nguồn.
                continue
    return dedupe_and_feature(items)


def dedupe_and_feature(items):
    """Sắp xếp mới nhất trước, bỏ trùng theo link/tiêu đề, đánh dấu tin nổi bật."""
    items = sorted(items, key=lambda item: item["date"], reverse=True)
    for item in items:
        item["isFeatured"] = False
    unique, links, titles = [], set(), set()
    for item in items:
        parts = urlsplit(item["url"])
        link_key = urlunsplit((parts.scheme, parts.netloc, parts.path.rstrip("/"), "", ""))
        title_key = " ".join(item["title"].lower().split())
        if link_key in links or title_key in titles:
            continue
        links.add(link_key)
        titles.add(title_key)
        unique.append(item)
    for item in unique:
        if item["imageUrl"]:
            item["isFeatured"] = True
            break
    return unique


def _archive_connect():
    os.makedirs(os.path.dirname(ARCHIVE_PATH), exist_ok=True)
    conn = sqlite3.connect(ARCHIVE_PATH, timeout=5)
    conn.execute("CREATE TABLE IF NOT EXISTS news (id TEXT PRIMARY KEY, date TEXT NOT NULL, data TEXT NOT NULL)")
    return conn


def archive_merge(fresh_items, now=None):
    """Lưu tin mới vào kho rồi trả về toàn bộ tin còn hạn (≤ MAX_AGE_DAYS). Lỗi kho → dùng tin mới."""
    now = now or datetime.now(timezone.utc)
    cutoff = (now - timedelta(days=MAX_AGE_DAYS)).isoformat().replace("+00:00", "Z")
    try:
        conn = _archive_connect()
        try:
            with conn:
                conn.executemany(
                    "INSERT OR REPLACE INTO news (id, date, data) VALUES (?, ?, ?)",
                    [(i["id"], i["date"], json.dumps(i, ensure_ascii=False)) for i in fresh_items],
                )
                conn.execute("DELETE FROM news WHERE date < ?", (cutoff,))
                # Giới hạn kích thước kho: chỉ giữ ARCHIVE_LIMIT tin mới nhất
                conn.execute(
                    "DELETE FROM news WHERE id NOT IN (SELECT id FROM news ORDER BY date DESC LIMIT ?)",
                    (ARCHIVE_LIMIT,),
                )
            rows = conn.execute(
                "SELECT data FROM news WHERE date >= ? ORDER BY date DESC LIMIT ?", (cutoff, ARCHIVE_LIMIT)
            ).fetchall()
        finally:
            conn.close()
    except (sqlite3.Error, OSError):
        logger.exception("Không đọc/ghi được kho tin tức")
        return dedupe_and_feature(fresh_items)
    archived = []
    for (raw,) in rows:
        try:
            item = json.loads(raw)
        except ValueError:
            continue
        # Kiểm tra lại link và độ liên quan để thay đổi bộ lọc áp dụng cả cho tin cũ
        if validate_url(item.get("url")) and is_relevant(item.get("title", ""), item.get("summary", "")):
            archived.append(item)
    return dedupe_and_feature(archived + fresh_items)


def _fetch_feed(feed):
    name, url = feed
    status = dict(name=name, url=url, ok=False, count=0)
    try:
        deadline = time.monotonic() + FEED_DEADLINE
        chunks, size = [], 0
        with requests.get(url, timeout=(5, 8), headers={"User-Agent": USER_AGENT}, stream=True) as response:
            response.raise_for_status()
            for chunk in response.iter_content(64 * 1024):
                size += len(chunk)
                if size > MAX_FEED_BYTES:
                    raise ValueError("RSS quá lớn")
                if time.monotonic() > deadline:
                    raise TimeoutError("RSS phản hồi quá chậm")
                chunks.append(chunk)
        parsed = feedparser.parse(b"".join(chunks))
        if parsed.get("bozo") and not parsed.entries:
            return [], status
        status.update(ok=True, count=len(filter_and_build([(name, parsed.entries)])))
        return parsed.entries, status
    except Exception:
        return [], status


def _merge_sources(results):
    """Gộp trạng thái theo tên báo (một báo có thể có nhiều chuyên mục RSS)."""
    merged = {}
    for status in results:
        entry = merged.setdefault(status["name"], dict(name=status["name"], ok=False, count=0, feeds=0))
        entry["ok"] = entry["ok"] or status["ok"]
        entry["count"] += status["count"]
        entry["feeds"] += 1
    return list(merged.values())


def _not_expired(items):
    cutoff = (datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)).isoformat().replace("+00:00", "Z")
    return [i for i in items if i.get("date", "") >= cutoff]


def get_news(force=False):
    """Lấy tin song song; có cache, giới hạn tần suất và giữ tin cũ (còn hạn) khi mọi nguồn lỗi.

    Trong lúc một luồng đang tải lại, các request khác được trả ngay bản cache hiện có
    thay vì phải chờ.
    """
    global _cache, _last_fetch
    with _state_lock:
        now = time.monotonic()
        seen_fetch = _last_fetch
        if _cache is not None and _last_fetch is not None:
            age = now - _last_fetch
            if age < MIN_FETCH_INTERVAL or (not force and age < CACHE_TTL):
                return deepcopy(_cache)
        has_cache = _cache is not None

    # Đã có cache → không chờ; chưa có → chờ lần tải đầu tiên.
    if not _refresh_lock.acquire(blocking=not has_cache):
        with _state_lock:
            return deepcopy(_cache)
    try:
        with _state_lock:
            if _last_fetch != seen_fetch and _cache is not None:
                return deepcopy(_cache)  # luồng khác vừa tải xong
            _last_fetch = now
            previous = _cache
        with ThreadPoolExecutor(max_workers=len(FEEDS)) as pool:
            results = list(pool.map(_fetch_feed, FEEDS))
        fresh = filter_and_build([(feed[0], result[0]) for feed, result in zip(FEEDS, results)])
        items = archive_merge(fresh)
        if not items and previous is not None:
            items = _not_expired(previous["items"])
            updated_at = previous["updated_at"]
        else:
            updated_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        new_cache = dict(items=items, count=len(items), updated_at=updated_at,
                         sources=_merge_sources([result[1] for result in results]))
        with _state_lock:
            _cache = new_cache
        return deepcopy(new_cache)
    finally:
        _refresh_lock.release()


def peek_news():
    """Trả về tin đang có (cache hoặc kho SQLite) mà KHÔNG tải RSS — dùng cho chatbox cần phản hồi nhanh."""
    with _state_lock:
        if _cache is not None and _cache.get("items"):
            return deepcopy(_cache["items"])
    try:
        return archive_merge([])
    except Exception:
        logger.exception("Không đọc được kho tin cho chatbox")
        return []
