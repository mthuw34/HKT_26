"""Test offline cho chatbox trợ lý (không gọi mạng, không gọi Gemini thật)."""

from pathlib import Path
import sys
import types as pytypes
import unittest
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import assistant_helpers as ah

NEWS = [
    {"title": "Cảnh báo tin nhắn giả mạo ngân hàng chèn vào luồng SMS", "summary": "Kẻ gian gửi đường link đổi điểm thưởng",
     "category": "Tin nhắn SMS", "url": "https://tuoitre.vn/a.htm", "source": "Tuổi Trẻ", "date": "2026-12-10T00:00:00Z"},
    {"title": "Giả danh công an gọi điện đe doạ người cao tuổi", "summary": "Yêu cầu chuyển tiền để chứng minh trong sạch",
     "category": "Cuộc gọi mạo danh", "url": "https://dantri.com.vn/b.htm", "source": "Dân trí", "date": "2026-12-11T00:00:00Z"},
    {"title": "Mạo danh công đoàn tung deepfake", "summary": "Video giả lừa công nhân nhận hỗ trợ Tết",
     "category": "Deepfake & AI", "url": "https://vtv.vn/c.htm", "source": "VTV", "date": "2026-12-08T00:00:00Z"},
]


def user(text):
    return {"role": "user", "content": text}


class AssistantTests(unittest.TestCase):
    def test_sanitize_messages(self):
        msgs = [{"role": "system", "content": "hack"}, {"role": "assistant", "content": "xin chào"},
                user("  câu 1 "), {"role": "assistant", "content": "trả lời"}, user("x" * 5000)]
        out = ah.sanitize_messages(msgs)
        self.assertEqual(out[0], user("câu 1"))           # bỏ system + assistant đứng đầu
        self.assertEqual(len(out[-1]["content"]), ah.MAX_CHARS)
        self.assertEqual(ah.sanitize_messages([{"role": "assistant", "content": "a"}]), [])
        self.assertEqual(len(ah.sanitize_messages([user(str(i)) for i in range(30)])), ah.MAX_MESSAGES)

    def test_rate_limit(self):
        key = "test-ip"
        ah._requests_by_ip.pop(key, None)
        self.assertTrue(all(ah.check_rate_limit(key, now=100 + i) for i in range(ah.RATE_LIMIT)))
        self.assertFalse(ah.check_rate_limit(key, now=110))
        self.assertTrue(ah.check_rate_limit(key, now=100 + ah.RATE_WINDOW + 10))

    def test_related_news(self):
        found = ah.find_related_news("Tin nhắn ngân hàng có đường link đổi điểm thưởng có phải lừa đảo?", NEWS)
        self.assertEqual(found[0]["url"], "https://tuoitre.vn/a.htm")
        recent = ah.find_related_news("Có thủ đoạn lừa đảo nào mới gần đây?", NEWS)
        self.assertTrue(recent)
        self.assertEqual(ah.find_related_news("Thời tiết hôm qua", NEWS), [])

    def test_fallback_topics(self):
        self.assertIn("phong toả", ah.fallback_answer("Tôi lỡ chuyển tiền cho kẻ lạ", [])["reply"])
        self.assertIn("Công an", ah.fallback_answer("Có người tự xưng công an gọi tôi", [])["reply"])
        self.assertIn("nguyên tắc chung", ah.fallback_answer("xin chào", [])["reply"])
        self.assertIn("Đổi ngay mật khẩu", ah.fallback_answer("Lỡ bấm vào link lạ thì phải làm sao?", [])["reply"])
        self.assertIn("phong toả", ah.fallback_answer("Đã nạp tiền làm nhiệm vụ thì làm gì?", [])["reply"])

    def test_parse_model_json(self):
        self.assertEqual(ah._parse_model_json('```json\n{"reply": "Chào", "suggestions": ["a", 1, "b"]}\n```'),
                         {"reply": "Chào", "suggestions": ["a", "b"]})
        self.assertIsNone(ah._parse_model_json("không phải json"))
        self.assertIsNone(ah._parse_model_json('{"reply": ""}'))

    def test_answer_without_ai_uses_fallback(self):
        fake = pytypes.SimpleNamespace(client=None)
        with patch.dict(sys.modules, {"gemini_helpers": fake}):
            result = ah.answer([user("Giả danh công an gọi điện bắt chuyển tiền")], NEWS)
        self.assertEqual(result["mode"], "fallback")
        self.assertTrue(result["success"])
        self.assertTrue(any(s["url"] == "https://dantri.com.vn/b.htm" for s in result["sources"]))

    def test_answer_with_ai(self):
        client = MagicMock()
        client.models.generate_content.return_value = pytypes.SimpleNamespace(
            text='{"reply": "Đây là lừa đảo [1].", "suggestions": ["Hỏi tiếp?"]}')
        fake = pytypes.SimpleNamespace(client=client, GEMINI_MODEL="m", rate_limit_check=lambda: None)
        with patch.dict(sys.modules, {"gemini_helpers": fake}):
            result = ah.answer([user("Tin nhắn ngân hàng có link đổi điểm thưởng")], NEWS)
        self.assertEqual(result["mode"], "ai")
        self.assertEqual(result["reply"], "Đây là lừa đảo [1].")
        kwargs = client.models.generate_content.call_args.kwargs
        self.assertIn("Trợ lý ZooZone", kwargs["config"].system_instruction)
        last = kwargs["contents"][-1].parts[0].text
        self.assertIn("BÀI BÁO THAM KHẢO", last)
        self.assertIn("<<<", last)

    def test_answer_ai_error_falls_back(self):
        client = MagicMock()
        client.models.generate_content.side_effect = RuntimeError("429 RESOURCE_EXHAUSTED")
        fake = pytypes.SimpleNamespace(client=client, GEMINI_MODEL="m", rate_limit_check=lambda: None)
        with patch.dict(sys.modules, {"gemini_helpers": fake}):
            result = ah.answer([user("Lừa đảo việc làm online")], NEWS)
        self.assertEqual(result["mode"], "fallback")
        self.assertIn("việc làm", result["reply"].lower())


if __name__ == "__main__":
    unittest.main()
