"""Offline tests for the news feed pipeline."""

from pathlib import Path
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

import feedparser

sys.path.insert(0, str(Path(__file__).resolve().parent))
import news_helpers as news

# Mốc thời gian gần hiện tại (bài cũ hơn 180 ngày bị loại)
T0 = int(time.time()) - 3600


def entry(title="Cảnh báo lừa đảo qua mạng", link="https://tuoitre.vn/story.htm", **fields):
    result = feedparser.FeedParserDict(
        title=title, link=link, summary="Cảnh báo thủ đoạn trên mạng xã hội",
        published_parsed=time.gmtime(T0))
    result.update(fields)
    return result


def build(*entries):
    return news.filter_and_build([("Tuổi Trẻ", entries)])


class NewsHelpersTests(unittest.TestCase):
    def setUp(self):
        # Không ghi vào kho tin thật khi chạy test
        self._tmp = tempfile.TemporaryDirectory()
        self._archive = patch.object(news, "ARCHIVE_PATH", str(Path(self._tmp.name) / "news.db"))
        self._archive.start()

    def tearDown(self):
        self._archive.stop()
        self._tmp.cleanup()

    def test_archive_keeps_articles_after_they_leave_rss(self):
        first = build(entry())
        self.assertEqual(len(news.archive_merge(first)), 1)
        newer = build(entry("Lừa đảo qua Zalo mới", "https://dantri.com.vn/new.htm",
                            published_parsed=time.gmtime(T0 + 600)))
        merged = news.archive_merge(newer)
        self.assertEqual([i["url"] for i in merged],
                         ["https://dantri.com.vn/new.htm", "https://tuoitre.vn/story.htm"])
        self.assertEqual([i["isFeatured"] for i in merged], [False, False])

    def test_relevance(self):
        items = build(entry(), entry("Bắt đối tượng trộm xe", "https://tuoitre.vn/crime.htm"),
                      entry("Lừa đảo bán đất", "https://tuoitre.vn/land.htm", summary="Vụ án tại địa phương"))
        self.assertEqual(len(items), 1)

    def test_domains(self):
        self.assertEqual(build(entry(link="https://evil.example/story")), [])
        for url in ("https://tuoitre.vn.evil.example/a", "javascript:alert(1)", "//tuoitre.vn/a"):
            self.assertIsNone(news.validate_url(url))
        self.assertEqual(news.validate_url("http://tuoitre.vn/a"), "https://tuoitre.vn/a")
        self.assertEqual(news.validate_url("http://static-images.vnncdn.net/a.jpg", image=True),
                         "https://static-images.vnncdn.net/a.jpg")
        self.assertIsNone(news.validate_url("https://vnncdn.net/a"))
        self.assertIsNone(build(entry(summary='<img src="https://evil.example/a.jpg"> Lừa đảo qua mạng'))[0]["imageUrl"])

    def test_title_entities(self):
        self.assertEqual(build(entry("<b>Lừa đảo</b> &amp; giả mạo &#34;online&#34;"))[0]["title"],
                         'Lừa đảo & giả mạo "online"')

    def test_classification(self):
        self.assertEqual(build(entry("Lừa đảo deepfake giả giọng"))[0]["category"], "Deepfake & AI")
        self.assertEqual(build(entry("Lừa đảo tin nhắn SMS ngân hàng"))[0]["category"], "Tin nhắn SMS")

    def test_dedupe(self):
        items = build(entry(), entry("Lừa đảo online mới", "https://tuoitre.vn/story.htm/?utm=a#top"),
                      entry("  CẢNH BÁO lừa đảo qua mạng  ", "https://dantri.com.vn/other.htm"))
        self.assertEqual(len(items), 1)

    def test_featured_newest_with_image(self):
        items = build(
            entry("Lừa đảo online hôm nay", published_parsed=time.gmtime(T0 + 300)),
            entry("Lừa đảo online có ảnh", "https://tuoitre.vn/image.htm",
                  published_parsed=time.gmtime(T0 + 200),
                  media_content=[{"url": "http://cdn2.tuoitre.vn/new.jpg"}]),
            entry("Lừa đảo online cũ", "https://tuoitre.vn/old.htm",
                  summary='<img src="https://images2.thanhnien.vn/old.jpg">',
                  published_parsed=time.gmtime(T0 + 100)))
        self.assertEqual([i["isFeatured"] for i in items], [False, True, False])
        self.assertEqual(items[1]["imageUrl"], "https://cdn2.tuoitre.vn/new.jpg")

    def test_word_boundaries_and_dates(self):
        for word in ("mail", "happy", "blink", "qrcode", "smsfoo", "otpfoo", "emailing"):
            self.assertEqual(build(entry("Lừa đảo " + word, summary="")), [])
        self.assertEqual(build(entry(published_parsed=None)), [])
        self.assertTrue(build(entry(published_parsed=None, updated_parsed=time.gmtime(T0)))[0]["date"].endswith("Z"))

    def test_summary_and_shape(self):
        item = build(entry(summary="<p>" + "cảnh báo " * 60 + "</p>"))[0]
        self.assertLessEqual(len(item["summary"]), 281)
        self.assertTrue(item["summary"].endswith("…"))
        self.assertEqual(set(item), {"id", "postType", "title", "summary", "source", "url",
                                     "date", "category", "risk", "isFeatured", "imageUrl", "tags"})

    def test_cache_rate_limit_and_stale_fallback(self):
        status = dict(name="Tuổi Trẻ", url=news.FEEDS[0][1], ok=True, count=1)
        with patch.object(news, "_cache", None), patch.object(news, "_last_fetch", None), \
                patch.object(news, "FEEDS", news.FEEDS[:1]), \
                patch.object(news.time, "monotonic", side_effect=[0, 30, 61, 1000]), \
                patch.object(news, "_fetch_feed", return_value=([entry()], status)) as fetch:
            first = news.get_news()
            first["items"].clear()
            self.assertEqual(news.get_news(force=True)["count"], 1)
            self.assertEqual(fetch.call_count, 1)
            self.assertEqual(news.get_news()["count"], 1)
            fetch.return_value = ([], {**status, "ok": False, "count": 0})
            stale = news.get_news()
            self.assertEqual(stale["count"], 1)
            self.assertFalse(stale["sources"][0]["ok"])
            self.assertEqual(stale["sources"][0]["feeds"], 1)
            self.assertEqual(fetch.call_count, 2)

    def test_vietnamese_date_formats(self):
        tt = news.parse_date({"published": "12/10/2026 5:46:00 PM"})  # MM/DD/YYYY, giờ VN
        self.assertEqual(tt.isoformat(), "2026-12-10T10:46:00+00:00")
        vtv = news.parse_date({"published": "Sat, 12 Dec 2026 06:03:00 +07"})
        self.assertEqual(vtv.isoformat(), "2026-12-11T23:03:00+00:00")
        self.assertIsNone(news.parse_date({"published": "không rõ"}))

    def test_old_and_future_articles_dropped(self):
        self.assertEqual(build(entry(published_parsed=time.gmtime(T0 - 200 * 86400))), [])
        self.assertEqual(build(entry(published_parsed=time.gmtime(T0 + 5 * 86400))), [])

    def test_vietnamese_ai_word_and_excludes(self):
        # "ai" (đại từ) không được coi là AI
        self.assertEqual(build(entry("Lừa đảo: ai cũng có thể là nạn nhân", summary="Vụ án ở địa phương")), [])
        self.assertEqual(build(entry("Kẻ lừa đảo dùng AI", summary=""))[0]["category"], "Deepfake & AI")
        self.assertEqual(build(entry("Lừa đảo qua mạng để buôn ma túy")), [])
        self.assertEqual(build(entry("Xét xử trực tuyến vụ lừa đảo", summary="Phiên tòa tại TAND")), [])

    def test_archive_size_is_capped(self):
        with patch.object(news, "ARCHIVE_LIMIT", 2):
            for k in range(4):
                news.archive_merge(build(entry(f"Lừa đảo qua mạng số {k}", f"https://tuoitre.vn/{k}.htm",
                                               published_parsed=time.gmtime(T0 + k))))
            conn = news._archive_connect()
            try:
                self.assertEqual(conn.execute("SELECT COUNT(*) FROM news").fetchone()[0], 2)
            finally:
                conn.close()

    def test_refresh_in_progress_serves_cache_without_waiting(self):
        cached = dict(items=[], count=0, updated_at="x", sources=[])
        with patch.object(news, "_cache", cached), patch.object(news, "_last_fetch", -10_000), \
                patch.object(news, "_fetch_feed") as fetch:
            self.assertTrue(news._refresh_lock.acquire())
            try:
                self.assertEqual(news.get_news(force=True), cached)
            finally:
                news._refresh_lock.release()
            fetch.assert_not_called()

    def test_expired_items_not_reused(self):
        old = dict(date="2000-01-01T00:00:00Z")
        self.assertEqual(news._not_expired([old]), [])


if __name__ == "__main__":
    unittest.main()
