import {
  BuildingOffice2Icon,
  ChatBubbleLeftRightIcon,
  MagnifyingGlassIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-12 overflow-x-hidden">
      <div className="text-center mb-20">
        <h1 className="text-3xl sm:text-5xl lg:text-6xl leading-tight font-extrabold text-white tracking-tight mb-6 max-w-xs sm:max-w-6xl mx-auto">
          <span className="block sm:inline">Bảo vệ bản thân</span>
          <span className="block sm:inline sm:ml-3">khỏi</span>
          <span className="block sm:inline sm:ml-3 text-blue-500">Lừa đảo trực tuyến</span>
        </h1>
        <p className="text-base sm:text-xl text-slate-400 max-w-[18rem] sm:max-w-3xl mx-auto mb-8">
          Phân tích email, tin nhắn SMS và cuộc gọi đáng ngờ bằng Học máy (ML) kết hợp luật nhận diện.
          Kiểm tra dấu hiệu cảnh báo, xem điểm rủi ro và nhận hướng dẫn xử lý an toàn.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            to="/check"
            className="w-full max-w-[18rem] sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-lg text-lg transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            Kiểm tra lừa đảo ngay
          </Link>
          <Link
            to="/tracker"
            className="w-full max-w-[18rem] sm:w-auto bg-slate-800 hover:bg-slate-700 text-white font-bold py-4 px-8 rounded-lg text-lg transition-all border border-slate-600"
          >
            Tra cứu kho dữ liệu lừa đảo
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-20">
        <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-lg p-8 text-center">
          <div className="text-3xl sm:text-5xl font-bold text-blue-400 mb-2">ML + Luật</div>
          <p className="text-slate-300 font-semibold">Phát hiện dấu hiệu lừa đảo</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-lg p-8 text-center">
          <div className="text-3xl sm:text-5xl font-bold text-purple-400 mb-2">3 Kênh</div>
          <p className="text-slate-300 font-semibold">Email, Tin nhắn & Cuộc gọi</p>
        </div>
        <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-lg p-8 text-center">
          <div className="text-3xl sm:text-5xl font-bold text-green-400 mb-2">Trực tiếp</div>
          <p className="text-slate-300 font-semibold">Phân tích tức thì & Gợi ý xử lý</p>
        </div>
      </div>

      <div className="mb-20">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-12">Tính năng chính</h2>
        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700 hover:border-blue-500 transition-all">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300" aria-hidden="true">
              <ShieldExclamationIcon className="h-7 w-7" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">Chấm điểm rủi ro lừa đảo</h3>
            <p className="text-slate-400 mb-4">
              Email và tin nhắn SMS được phân tích bằng mô hình phân loại văn bản kết hợp các dấu hiệu lừa đảo.
              Mô tả cuộc gọi được đánh giá bằng bộ luật từ khóa kèm khuyến nghị an toàn rõ ràng.
            </p>
            <Link to="/check" className="text-blue-400 hover:text-blue-300 font-semibold">
              Dùng thử ngay &rarr;
            </Link>
          </div>

          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700 hover:border-blue-500 transition-all">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300" aria-hidden="true">
              <MagnifyingGlassIcon className="h-7 w-7" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">Tìm vụ lừa đảo tương tự</h3>
            <p className="text-slate-400 mb-4">
              Dán nội dung đáng ngờ để tìm kiếm các kịch bản lừa đảo tương tự đã được ghi nhận
              trong cơ sở dữ liệu cộng đồng.
            </p>
            <Link to="/tracker" className="text-blue-400 hover:text-blue-300 font-semibold">
              Tìm trong kho dữ liệu &rarr;
            </Link>
          </div>

          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700 hover:border-blue-500 transition-all">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300" aria-hidden="true">
              <BuildingOffice2Icon className="h-7 w-7" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">Tra cứu giả mạo tổ chức</h3>
            <p className="text-slate-400 mb-4">
              Tìm kiếm theo tên ngân hàng, công ty hoặc cơ quan (Vietcombank, MoMo, PayPal, Amazon, Công an...)
              để xem các hình thức giả mạo phổ biến.
            </p>
            <Link to="/tracker" className="text-blue-400 hover:text-blue-300 font-semibold">
              Tra cứu tổ chức &rarr;
            </Link>
          </div>

          <div className="bg-slate-800 rounded-lg p-8 border border-slate-700 hover:border-blue-500 transition-all">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300" aria-hidden="true">
              <ChatBubbleLeftRightIcon className="h-7 w-7" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">Hỏi đáp chuyên sâu với AI</h3>
            <p className="text-slate-400 mb-4">
              Trả lời các câu hỏi làm rõ và trò chuyện cùng trợ lý Gemini để nhận hướng dẫn xử lý
              phù hợp với tình huống cụ thể của bạn sau bước phân tích đầu tiên.
            </p>
            <Link to="/check" className="text-blue-400 hover:text-blue-300 font-semibold">
              Bắt đầu trò chuyện &rarr;
            </Link>
          </div>
        </div>
      </div>

      <div className="mb-20">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-12">Cách hệ thống hoạt động</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="bg-blue-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">1</div>
            <h3 className="text-xl font-bold text-white mb-2">Học máy & Bộ luật</h3>
            <p className="text-slate-400 mb-2">
              Nội dung Email, SMS và cuộc gọi được chấm điểm bằng mô hình phân loại và bộ luật nhận diện dấu hiệu lừa đảo.
            </p>
            <div className="inline-block px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-medium">
              Nhận diện mẫu lừa đảo
            </div>
          </div>
          <div className="text-center">
            <div className="bg-purple-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">2</div>
            <h3 className="text-xl font-bold text-white mb-2">AI Tạo sinh (Gemini)</h3>
            <p className="text-slate-400 mb-2">
              Gemini tạo câu hỏi làm rõ tình huống và hỗ trợ hỏi đáp chuyên sâu khi được cấu hình API key.
            </p>
            <div className="inline-block px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs font-medium">
              Tư vấn theo ngữ cảnh
            </div>
          </div>
          <div className="text-center">
            <div className="bg-green-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">3</div>
            <h3 className="text-xl font-bold text-white mb-2">Kết quả chi tiết</h3>
            <p className="text-slate-400 mb-2">
              Nhận điểm rủi ro, danh sách dấu hiệu đáng ngờ và các bước hành động cụ thể để tự bảo vệ.
            </p>
            <div className="inline-block px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-xs font-medium">
              Báo cáo rủi ro
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-red-500/10 to-orange-500/5 border border-red-500/20 rounded-lg p-6 sm:p-10 mb-20">
        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-6">Dấu hiệu phổ biến của lừa đảo (Phishing)</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-xl">-</span>
            <p className="text-slate-300">Thúc giục cung cấp gấp thông tin cá nhân, mã OTP hoặc tài khoản ngân hàng</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-xl">-</span>
            <p className="text-slate-300">Địa chỉ email người gửi hoặc số điện thoại lạ, giả mạo tên miền chính thức</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-xl">-</span>
            <p className="text-slate-300">Đe dọa khóa tài khoản, phạt nguội, lệnh bắt giữ hoặc kiện tụng pháp lý</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-xl">-</span>
            <p className="text-slate-300">Yêu cầu chuyển tiền vào tài khoản lạ, mua thẻ cào hoặc thẻ quà tặng</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-xl">-</span>
            <p className="text-slate-300">Lỗi chính tả, văn phong máy móc hoặc lời chào chung chung không rõ tên</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-xl">-</span>
            <p className="text-slate-300">Chứa đường dẫn rút gọn, mã QR lạ hoặc trang web đăng nhập giả mạo</p>
          </div>
        </div>
      </div>
    </div>
  );
}
