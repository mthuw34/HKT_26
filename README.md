# ZooZone — Hệ thống Phòng chống Lừa đảo Trực tuyến

**ZooZone** là ứng dụng web phân tích và cảnh báo lừa đảo trực tuyến (Email, tin nhắn SMS và cuộc gọi điện thoại) bằng Học máy (scikit-learn), bộ luật nhận diện tiếng Việt/Anh, trợ lý hỏi đáp Gemini AI và kho dữ liệu lừa đảo SQLite/Firestore.

## Tính năng chính
- **Kiểm tra lừa đảo:** Phân tích Email, tin nhắn SMS (có dấu & không dấu) và cuộc gọi, trả về điểm rủi ro `0–100`, dấu hiệu đáng ngờ và khuyến nghị xử lý an toàn.
- **Tư vấn nâng cao bằng Gemini AI:** Đặt câu hỏi làm rõ theo ngữ cảnh, đánh giá lại rủi ro và hỗ trợ chat hỏi đáp trực tiếp bằng tiếng Việt.
- **Kho dữ liệu lừa đảo:** Duyệt danh sách, tra cứu theo tên tổ chức/ngân hàng, tìm kiếm vụ việc tương tự và gửi báo cáo lừa đảo (tự động dùng SQLite cục bộ khi chưa cấu hình Firebase).
- **Cảnh báo & Kiến thức:** Tin tức phishing và hướng dẫn ứng phó khẩn cấp.

## Chạy nhanh ở local
1. **Frontend:**
   ```bash
   cd ZooZone-main/ZooZone-main
   npm install
   npm run dev
   ```
   Truy cập: `http://127.0.0.1:5173/ZooZone/`

2. **Backend:**
   ```bash
   cd ZooZone-main/ZooZone-main/backend
   python -m venv venv
   venv\Scripts\activate
   python -m pip install -r requirements.txt
   python -m uvicorn main:app --host 127.0.0.1 --port 8001
   ```
