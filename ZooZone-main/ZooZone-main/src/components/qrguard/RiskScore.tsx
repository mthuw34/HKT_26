import {
  ExclamationTriangleIcon,
  QuestionMarkCircleIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline';
import type { ScanStatus } from '../../types/qrGuard';

interface RiskScoreProps {
  score: number;
  status: ScanStatus;
}

export default function RiskScore({ score, status }: RiskScoreProps) {
  let circleColor = 'stroke-green-400';
  let badgeBg = 'bg-green-50 text-green-700 border-green-200';
  let titleColor = 'text-green-700';
  let statusText = 'An toàn & Tin cậy';
  let StatusIcon = ShieldCheckIcon;

  if (status === 'DANGEROUS') {
    circleColor = 'stroke-red-400';
    badgeBg = 'bg-red-50 text-red-700 border-red-200';
    titleColor = 'text-red-700';
    statusText = 'Nguy hiểm / Độc hại';
    StatusIcon = ShieldExclamationIcon;
  } else if (status === 'SUSPICIOUS') {
    circleColor = 'stroke-yellow-400';
    badgeBg = 'bg-yellow-50 text-yellow-700 border-yellow-200';
    titleColor = 'text-yellow-700';
    statusText = 'Đáng ngờ / Cần cảnh giác';
    StatusIcon = ExclamationTriangleIcon;
  } else if (status === 'ERROR') {
    circleColor = 'stroke-line';
    badgeBg = 'bg-surface-soft text-ink-soft border-line';
    titleColor = 'text-ink-soft';
    statusText = 'Quét thất bại';
    StatusIcon = QuestionMarkCircleIcon;
  }

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="card flex flex-col items-center justify-center border border-line p-6 text-center">
      <div className="relative mb-4 flex h-40 w-40 items-center justify-center">
        <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 160 160">
          <circle
            cx="80"
            cy="80"
            r={radius}
            className="fill-none stroke-line"
            strokeWidth="10"
          />
          <circle
            cx="80"
            cy="80"
            r={radius}
            className={`fill-none transition-all duration-1000 ease-out ${circleColor}`}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-bold tracking-tight text-ink">{score}%</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Mức rủi ro</span>
        </div>
      </div>

      <div className={`mb-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badgeBg}`}>
        <StatusIcon className="h-3.5 w-3.5" />
        <span>{statusText}</span>
      </div>

      <div className="max-w-xs">
        <h3 className={`text-base font-bold ${titleColor}`}>
          {status === 'DANGEROUS'
            ? 'Tuyệt đối không mở liên kết này'
            : status === 'SUSPICIOUS'
            ? 'Hãy hết sức thận trọng'
            : 'Tên miền an toàn'}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {status === 'DANGEROUS'
            ? 'Phân tích phát hiện dấu hiệu giả mạo, lừa đảo hoặc bị gắn cờ độc hại cao. Không truy cập hoặc nhập mật khẩu.'
            : status === 'SUSPICIOUS'
            ? 'Phát hiện chuyển hướng bất thường, thiếu mã hóa hoặc chứa từ khóa nhạy cảm. Không nên cung cấp thông tin cá nhân.'
            : 'Hệ thống không ghi nhận dấu hiệu lừa đảo hay mã độc nào trên liên kết này.'}
        </p>
      </div>
    </div>
  );
}
