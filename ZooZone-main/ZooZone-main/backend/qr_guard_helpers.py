"""
Bộ máy quét và phân tích an toàn mã QR / đường dẫn URL cho ZooZone
(Nhúng và chuyển đổi từ hệ thống QR Guard: dò chuyển hướng, DNS, từ khóa, URLhaus, VirusTotal, Safe Browsing và AI).
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import ipaddress
import json
import os
import re
import socket
import uuid
from typing import Any, Dict, List, Optional
from urllib.parse import quote, urljoin, urlparse

import requests
from dotenv import load_dotenv

load_dotenv()

# Danh sách từ khóa nhạy cảm thường xuất hiện trong đường dẫn lừa đảo
SUSPICIOUS_KEYWORDS = [
    "login", "signin", "sign-in", "log-in", "verify", "verification",
    "confirm", "validate", "wallet", "bank", "paypal", "payment", "billing",
    "password", "account", "credential", "ssn", "update", "urgent", "suspended",
    "locked", "security", "secure", "support", "helpdesk", "claim", "refund",
    "free", "gift", "prize", "winner", "bonus", "cash", "reward", "crypto", "coin",
    "dang-nhap", "dangnhap", "xac-minh", "xacminh", "xac-thuc", "mat-khau", "matkhau",
    "ngan-hang", "nganhang", "nhan-thuong", "trung-thuong", "khoa-tai-khoan", "khan-cap",
    "otp", "vneid", "sinh-trac-hoc", "phat-nguoi", "hoan-thue",
]

_IP_HOST_RE = re.compile(r"^(\d{1,3}\.){3}\d{1,3}$")


def _strip_json_fences(text: str) -> str:
    """Loại bỏ khung markdown ```json nếu AI trả về kèm định dạng code."""
    text = (text or "").strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return text.strip()


def _is_private_or_reserved_host(hostname: str) -> bool:
    """Chặn dò kết nối tới địa chỉ nội bộ (SSRF protection) nhưng vẫn cho phân tích cú pháp."""
    host = (hostname or "").lower().strip("[]")
    if host in {"localhost", "127.0.0.1", "0.0.0.0", "::1"}:
        return True
    try:
        ip_obj = ipaddress.ip_address(host)
        return (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_reserved
            or ip_obj.is_multicast
        )
    except ValueError:
        return False


def follow_redirect_chain(url_str: str, limit: int = 8) -> Dict[str, Any]:
    """Dò chuỗi chuyển hướng HTTP (tối đa 8 chặng) mà không tải toàn bộ trang độc hại."""
    chain: List[str] = [url_str]
    current_url = url_str
    count = 0

    try:
        initial_parsed = urlparse(url_str)
        initial_domain = (initial_parsed.hostname or "").lower().removeprefix("www.")

        while count < limit:
            parsed_cur = urlparse(current_url)
            if not parsed_cur.hostname or _is_private_or_reserved_host(parsed_cur.hostname):
                break
            try:
                resp = requests.get(
                    current_url,
                    allow_redirects=False,
                    timeout=4,
                    stream=True,
                    headers={
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ZooZoneQRGuard/1.0"
                    },
                )
                status_code = resp.status_code
                location = resp.headers.get("location")
                resp.close()

                if 300 <= status_code < 400 and location:
                    next_url = urljoin(current_url, location)
                    if next_url in chain:
                        chain.append(f"{next_url} (Vòng lặp chuyển hướng)")
                        break
                    chain.append(next_url)
                    current_url = next_url
                    count += 1
                else:
                    break
            except Exception:
                break

        final_parsed = urlparse(current_url)
        final_domain = (final_parsed.hostname or url_str).lower().removeprefix("www.")
        domain_changed = bool(initial_domain and final_domain != initial_domain)

        return {
            "chain": chain,
            "finalUrl": current_url,
            "finalDomain": final_domain,
            "hasRedirects": count > 0,
            "redirectCount": count,
            "domainChanged": domain_changed,
        }
    except Exception as exc:
        return {
            "chain": chain,
            "finalUrl": current_url,
            "finalDomain": url_str,
            "hasRedirects": False,
            "redirectCount": 0,
            "domainChanged": False,
            "error": str(exc),
        }


def scan_suspicious_keywords(url_str: str) -> List[str]:
    """Quét các từ khóa nhạy cảm thường gặp trong đường dẫn lừa đảo."""
    lower_url = (url_str or "").lower()
    return [kw for kw in SUSPICIOUS_KEYWORDS if kw in lower_url]


def get_dns_records(domain: str) -> Optional[Dict[str, Any]]:
    """Phân giải bản ghi DNS IPv4 của tên miền đích."""
    if not domain or _is_private_or_reserved_host(domain):
        return None
    ip_address: Optional[str] = None
    try:
        infos = socket.getaddrinfo(domain, None, socket.AF_INET)
        if infos:
            ip_address = infos[0][4][0]
    except Exception:
        ip_address = None

    return {
        "ipAddress": ip_address,
        "nameServers": None,
        "mailServers": None,
    }


def check_virustotal(url_str: str) -> Optional[Dict[str, Any]]:
    """Kiểm tra URL trên VirusTotal nếu đã cấu hình VIRUSTOTAL_API_KEY."""
    api_key = (os.getenv("VIRUSTOTAL_API_KEY") or "").strip()
    if not api_key or api_key == "your-virustotal-api-key":
        return None

    try:
        req_url = (
            f"https://www.virustotal.com/vtapi/v2/url/report"
            f"?apikey={quote(api_key)}&resource={quote(url_str, safe='')}"
        )
        resp = requests.get(req_url, timeout=4)
        if not resp.ok:
            return None
        data = resp.json()
        positives = int(data.get("positives") or 0)
        total = int(data.get("total") or 0)
        return {
            "flagged": positives > 0,
            "positives": positives,
            "total": total,
            "permalink": data.get("permalink"),
        }
    except Exception as exc:
        print(f"[QR_GUARD] Lỗi tra cứu VirusTotal: {exc}")
        return None


def check_safe_browsing(url_str: str) -> Optional[Dict[str, Any]]:
    """Kiểm tra URL qua Google Safe Browsing v4 nếu đã cấu hình GOOGLE_SAFE_BROWSING_API_KEY."""
    api_key = (os.getenv("GOOGLE_SAFE_BROWSING_API_KEY") or "").strip()
    if not api_key or api_key == "your-google-safe-browsing-api-key":
        return None

    try:
        req_url = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={quote(api_key)}"
        payload = {
            "client": {"clientId": "zoozone-qrguard", "clientVersion": "1.0.0"},
            "threatInfo": {
                "threatTypes": [
                    "MALWARE",
                    "SOCIAL_ENGINEERING",
                    "UNWANTED_SOFTWARE",
                    "POTENTIALLY_HARMFUL_APPLICATION",
                ],
                "platformTypes": ["ANY_PLATFORM"],
                "threatEntryTypes": ["URL"],
                "threatEntries": [{"url": url_str}],
            },
        }
        resp = requests.post(req_url, json=payload, timeout=4)
        if not resp.ok:
            return None
        data = resp.json()
        matches = data.get("matches") or []
        threats = [m.get("threatType") for m in matches if m.get("threatType")]
        return {
            "flagged": len(threats) > 0,
            "threats": threats,
        }
    except Exception as exc:
        print(f"[QR_GUARD] Lỗi tra cứu Google Safe Browsing: {exc}")
        return None


def check_urlhaus(url_str: str) -> Optional[Dict[str, Any]]:
    """Đối chiếu URL với cơ sở dữ liệu mã độc URLhaus (abuse.ch)."""
    try:
        resp = requests.post(
            "https://urlhaus-api.abuse.ch/v1/url/",
            data={"url": url_str},
            headers={
                "Accept": "application/json",
                "User-Agent": "ZooZoneQRGuard/1.0",
            },
            timeout=5,
        )
        data = resp.json()
        query_status = data.get("query_status") or ("ok" if resp.ok else "error")
        if query_status == "ok":
            return {
                "flagged": True,
                "status": query_status,
                "threat": data.get("threat") or data.get("malware_family"),
                "urlhausReference": data.get("urlhaus_reference") or data.get("url_id"),
                "urlStatus": data.get("url_status"),
            }
        return {
            "flagged": False,
            "status": query_status,
            "threat": None,
            "urlhausReference": None,
            "urlStatus": None,
        }
    except Exception as exc:
        print(f"[QR_GUARD] Lỗi tra cứu URLhaus: {exc}")
        return None


def _enhance_with_ai(
    sanitized_url: str,
    redirection: Dict[str, Any],
    is_https: bool,
    keywords: List[str],
    is_ip_host: bool,
    virus_total: Optional[Dict[str, Any]],
    safe_browsing: Optional[Dict[str, Any]],
    url_haus: Optional[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    """Tăng cường báo cáo bằng Groq hoặc Gemini AI (nếu có khóa API hợp lệ)."""
    system_prompt = """Bạn là chuyên gia phân tích an ninh mạng thông minh của hệ thống ZooZone.
Hãy phân tích dữ liệu kỹ thuật của đường dẫn URL / mã QR được cung cấp và trả về đánh giá bảo mật hoàn toàn bằng TIẾNG VIỆT tự nhiên, rõ ràng, dễ hiểu.
Bắt buộc trả về đúng định dạng JSON theo cấu trúc sau:
{
  "riskScore": 0,
  "status": "SAFE" | "SUSPICIOUS" | "DANGEROUS",
  "aiSummary": "chuỗi tiếng Việt mô tả chi tiết tình trạng an toàn của liên kết",
  "aiRecommendation": "chuỗi tiếng Việt đưa ra lời khuyên hành động cụ thể cho người dùng",
  "additionalReasons": ["danh sách các phát hiện kỹ thuật bằng tiếng Việt"]
}"""

    vt_desc = (
        f"Cảnh báo độc hại ({virus_total['positives']}/{virus_total['total']})"
        if virus_total and virus_total.get("flagged")
        else ("Sạch" if virus_total else "Chưa cấu hình khóa API")
    )
    sb_desc = (
        ("Nằm trong danh sách đe dọa" if safe_browsing.get("flagged") else "An toàn")
        if safe_browsing
        else "Chưa cấu hình khóa API"
    )
    uh_desc = (
        (f"Phát hiện mối đe dọa: {url_haus.get('threat') or 'malware'}" if url_haus.get("flagged") else "Sạch")
        if url_haus
        else "Không kết nối được"
    )

    user_prompt = f"""Dữ liệu kỹ thuật quét được của liên kết:
- URL gốc: {sanitized_url}
- URL cuối sau chuyển hướng: {redirection['finalUrl']}
- Tên miền đích: {redirection['finalDomain']}
- Kết nối mã hóa HTTPS: {'Có (Đã mã hóa)' if is_https else 'Không (Chưa mã hóa)'}
- Số chặng chuyển hướng: {redirection['redirectCount']}
- Chuỗi chuyển hướng đầy đủ: {' -> '.join(redirection['chain'])}
- Đổi tên miền giữa chừng: {'Có' if redirection['domainChanged'] else 'Không'}
- Từ khóa nhạy cảm phát hiện: {', '.join(keywords) if keywords else 'Không có'}
- Sử dụng địa chỉ IP trực tiếp: {'Có' if is_ip_host else 'Không'}
- Báo cáo từ cơ sở dữ liệu ngoài:
  + VirusTotal: {vt_desc}
  + Google Safe Browsing: {sb_desc}
  + URLhaus: {uh_desc}

Dựa trên dữ liệu trên, hãy tính điểm rủi ro chính xác từ 0 đến 100 (riskScore), phân loại trạng thái (SAFE, SUSPICIOUS hoặc DANGEROUS), viết bản tóm tắt (aiSummary) và khuyến nghị (aiRecommendation) bằng tiếng Việt chuyên nghiệp."""

    # Ưu tiên Groq nếu người dùng đã cấu hình GROQ_API_KEY
    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if groq_key and groq_key != "your-groq-api-key":
        try:
            resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {groq_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "llama-3.3-70b-versatile",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.2,
                },
                timeout=10,
            )
            if resp.ok:
                content = resp.json().get("choices", [{}])[0].get("message", {}).get("content")
                if content:
                    return json.loads(_strip_json_fences(content))
        except Exception as exc:
            print(f"[QR_GUARD] Lỗi gọi Groq AI: {exc}")

    # Dự phòng bằng Gemini AI sẵn có trong ZooZone
    try:
        from gemini_helpers import GEMINI_API_KEY, GEMINI_MODEL, client

        if GEMINI_API_KEY and client:
            full_prompt = f"{system_prompt}\n\n{user_prompt}\n\nChỉ trả về JSON hợp lệ, không kèm văn bản thừa."
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=full_prompt,
            )
            if response and response.text:
                return json.loads(_strip_json_fences(response.text))
    except Exception as exc:
        print(f"[QR_GUARD] Lỗi gọi Gemini AI, dùng phân tích cục bộ: {exc}")

    return None


def scan_qr_or_url(url: str, input_type: str = "DIRECT_URL") -> Dict[str, Any]:
    """Phân tích toàn diện độ an toàn của một đường dẫn URL hoặc nội dung giải mã từ mã QR."""
    sanitized_url = (url or "").strip()
    if not sanitized_url:
        raise ValueError("Vui lòng cung cấp một đường dẫn URL hợp lệ để phân tích.")

    if not re.match(r"^https?://", sanitized_url, re.IGNORECASE):
        sanitized_url = "http://" + sanitized_url

    parsed = urlparse(sanitized_url)
    if not parsed.hostname:
        raise ValueError("Định dạng liên kết chưa hợp lệ. Vui lòng nhập địa chỉ web thực tế (ví dụ: example.com).")

    domain = parsed.hostname.lower().removeprefix("www.")
    redirection = follow_redirect_chain(sanitized_url)
    final_url = redirection["finalUrl"]
    final_domain = redirection["finalDomain"]
    keywords = scan_suspicious_keywords(final_url)
    is_https = final_url.lower().startswith("https://")
    is_ip_host = bool(_IP_HOST_RE.match(final_domain))

    # Chạy song song các kiểm tra bên ngoài và DNS
    with ThreadPoolExecutor(max_workers=4) as executor:
        fut_vt = executor.submit(check_virustotal, final_url)
        fut_sb = executor.submit(check_safe_browsing, final_url)
        fut_uh = executor.submit(check_urlhaus, final_url)
        fut_dns = None if is_ip_host else executor.submit(get_dns_records, final_domain)

        virus_total = fut_vt.result()
        safe_browsing = fut_sb.result()
        url_haus = fut_uh.result()
        dns_data = fut_dns.result() if fut_dns else None

    reasons: List[str] = []
    base_score = 0

    if not is_https:
        base_score += 15
        reasons.append("Liên kết không sử dụng giao thức mã hóa an toàn HTTPS.")

    if redirection["redirectCount"] > 2:
        base_score += 15
        reasons.append(
            f"Phát hiện nhiều chặng chuyển hướng liên tiếp ({redirection['redirectCount']} chặng), thường dùng để che giấu tên miền đích thực sự."
        )

    if redirection["domainChanged"]:
        base_score += 20
        reasons.append(
            f"Liên kết tự động chuyển đổi tên miền từ ({domain}) sang ({final_domain}), có khả năng gây nhầm lẫn cho người dùng."
        )

    if keywords:
        base_score += min(len(keywords) * 10, 30)
        reasons.append(
            f"Đường dẫn chứa các từ khóa nhạy cảm thường gặp trong lừa đảo: {', '.join(keywords[:5])}."
        )

    if is_ip_host:
        base_score += 30
        reasons.append(
            "Liên kết truy cập trực tiếp bằng địa chỉ IP thay vì tên miền chính thức — hành vi rất phổ biến ở máy chủ phát tán mã độc và lừa đảo."
        )
    elif dns_data is not None and not dns_data.get("ipAddress"):
        base_score += 25
        reasons.append(
            "Tên miền đích không phân giải được sang địa chỉ IP hoạt động nào (thiếu bản ghi DNS A)."
        )

    if virus_total and virus_total.get("flagged"):
        base_score += 40
        reasons.append(
            f"Bị gắn cờ độc hại trên cơ sở dữ liệu VirusTotal bởi {virus_total['positives']}/{virus_total['total']} bộ quét bảo mật."
        )
    if safe_browsing and safe_browsing.get("flagged"):
        base_score += 45
        reasons.append("Phát hiện mối đe dọa đang hoạt động trong danh sách đen của Google Safe Browsing.")
    if url_haus and url_haus.get("flagged"):
        base_score += 35
        reasons.append(
            f"Liên kết nằm trong danh sách đen mã độc của URLhaus (phân loại: {url_haus.get('threat') or 'mã độc / lừa đảo'})."
        )

    risk_score = min(base_score, 100)
    if risk_score >= 70:
        status = "DANGEROUS"
    elif risk_score >= 30:
        status = "SUSPICIOUS"
    else:
        status = "SAFE"

    ai_summary = "Liên kết có cấu trúc bình thường. Quá trình kiểm tra ban đầu không phát hiện cờ cảnh báo an ninh nghiêm trọng hay dấu hiệu mã độc nào."
    ai_recommendation = "Bạn có thể truy cập liên kết này, tuy nhiên vẫn nên kiểm tra đúng tên miền và không cung cấp mật khẩu hoặc mã OTP nếu trang web yêu cầu bất thường."

    if status == "DANGEROUS":
        ai_summary = "Cảnh báo rủi ro cao! Liên kết này có nhiều dấu hiệu đặc trưng của trang lừa đảo (phishing) hoặc phát tán mã độc. Tuyệt đối tránh mở liên kết này."
        ai_recommendation = "Không truy cập trang web, không tải bất kỳ tệp đính kèm nào và tuyệt đối không nhập tài khoản, mật khẩu, thông tin ngân hàng hay mã OTP."
    elif status == "SUSPICIOUS":
        ai_summary = "Phát hiện một số dấu hiệu bất thường trong cấu trúc đường dẫn, giao thức bảo mật hoặc lộ trình chuyển hướng khiến liên kết trở nên đáng ngờ."
        ai_recommendation = "Hãy kiểm tra thật kỹ tên miền cuối cùng trên thanh địa chỉ và tránh nhập thông tin cá nhân, mật khẩu hoặc dữ liệu thanh toán."

    ai_data = _enhance_with_ai(
        sanitized_url=sanitized_url,
        redirection=redirection,
        is_https=is_https,
        keywords=keywords,
        is_ip_host=is_ip_host,
        virus_total=virus_total,
        safe_browsing=safe_browsing,
        url_haus=url_haus,
    )
    if isinstance(ai_data, dict):
        if isinstance(ai_data.get("riskScore"), (int, float)):
            risk_score = max(0, min(100, int(ai_data["riskScore"])))
        if ai_data.get("status") in {"SAFE", "SUSPICIOUS", "DANGEROUS"}:
            status = ai_data["status"]
        if ai_data.get("aiSummary"):
            ai_summary = str(ai_data["aiSummary"])
        if ai_data.get("aiRecommendation"):
            ai_recommendation = str(ai_data["aiRecommendation"])
        extra = ai_data.get("additionalReasons")
        if isinstance(extra, list):
            for item in extra:
                if isinstance(item, str) and item.strip() and item not in reasons:
                    reasons.append(item.strip())

    scan_id = f"quet_{uuid.uuid4().hex[:9]}"
    return {
        "id": scan_id,
        "url": sanitized_url,
        "inputType": input_type or "DIRECT_URL",
        "status": status,
        "riskScore": risk_score,
        "reasons": reasons,
        "isHttps": is_https,
        "domain": final_domain,
        "domainAge": None,
        "redirectCount": redirection["redirectCount"],
        "redirectChain": redirection["chain"],
        "finalDomain": final_domain,
        "suspiciousKeywords": keywords,
        "aiSummary": ai_summary,
        "aiRecommendation": ai_recommendation,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "virusTotalResult": virus_total,
        "safeBrowsingResult": safe_browsing,
        "urlHausResult": url_haus,
        "dnsRecords": dns_data,
    }
