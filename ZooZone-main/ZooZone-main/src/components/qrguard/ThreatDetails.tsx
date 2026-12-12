import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import type { ScanResult } from '../../types/qrGuard';

interface ThreatDetailsProps {
  scan: ScanResult;
}

export default function ThreatDetails({ scan }: ThreatDetailsProps) {
  const { isHttps, suspiciousKeywords } = scan;

  return (
    <div className="space-y-4">
      {/* 1. Trạng thái mã hóa kết nối SSL/TLS */}
      <div
        className={`flex items-center justify-between gap-2 rounded-2xl border p-4 ${
          isHttps ? 'border-green-200 bg-green-50 text-green-700' : 'border-red-200 bg-red-50 text-red-700'
        }`}
      >
        <div className="flex items-center gap-3">
          {isHttps ? (
            <CheckCircleIcon className="h-5 w-5 shrink-0 text-green-700" />
          ) : (
            <XCircleIcon className="h-5 w-5 shrink-0 text-red-600" />
          )}
          <div>
            <h4 id="ssl-hdr" className="text-xs font-bold">
              Mã hóa kết nối (SSL/TLS)
            </h4>
            <p className="mt-0.5 text-[11px] opacity-85">
              {isHttps
                ? 'Trang đích sử dụng giao thức HTTPS mã hóa an toàn để bảo vệ dữ liệu truyền tải.'
                : 'Cảnh báo! Liên kết không sử dụng HTTPS bảo mật. Dữ liệu nhập vào có thể bị nghe lén.'}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
            isHttps ? 'border-green-200 bg-surface text-green-700' : 'border-red-200 bg-surface text-red-700'
          }`}
        >
          {isHttps ? 'Có HTTPS' : 'Không mã hóa'}
        </span>
      </div>

      {/* 2. Cảnh báo từ khóa nhạy cảm trong URL */}
      {suspiciousKeywords.length > 0 && (
        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4">
          <div className="mb-2 flex items-center gap-2 text-yellow-700">
            <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
            <h4 id="keywords-hdr" className="text-xs font-bold">
              Từ khóa nhạy cảm phát hiện trong URL
            </h4>
          </div>
          <p className="mb-3 text-[11.5px] leading-relaxed text-ink-soft">
            Các từ khóa thường xuất hiện trong chiến dịch giả mạo đăng nhập, ngân hàng hoặc đánh cắp tài khoản:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suspiciousKeywords.map((word, index) => (
              <span
                key={index}
                className="rounded border border-yellow-200 bg-surface px-2 py-0.5 font-mono text-[11px] text-yellow-700"
              >
                {word}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
