import {
  ArrowDownCircleIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import type { ScanResult } from '../../types/qrGuard';

interface AIExplanationProps {
  scan: ScanResult;
}

export default function AIExplanation({ scan }: AIExplanationProps) {
  const { aiSummary, aiRecommendation, reasons } = scan;
  const isHighRisk = scan.status === 'DANGEROUS' || scan.status === 'SUSPICIOUS';

  return (
    <div className="card relative overflow-hidden border border-line p-6">
      <div className="pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-full bg-brand/10 blur-3xl" />

      <div className="mb-4 flex items-center gap-2.5 border-b border-line pb-4">
        <SparklesIcon className="h-5 w-5 text-brand" />
        <div>
          <h3 id="ai-rep-hdr" className="text-sm font-extrabold tracking-tight text-ink">
            Báo cáo Phân tích An ninh Thông minh
          </h3>
          <p className="mt-0.5 text-[11px] text-muted">
            Đánh giá cấu trúc liên kết, dấu hiệu kỹ thuật và ngữ nghĩa mối đe dọa.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Khối tóm tắt kết quả */}
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-ink">
            <DocumentTextIcon className="h-4 w-4 text-brand" />
            <span className="text-xs font-bold">Tóm tắt kết quả kiểm tra:</span>
          </div>
          <div className="rounded-xl border border-line bg-surface-soft p-3.5 text-[13px] leading-relaxed text-ink-soft">
            {aiSummary || 'Đang tổng hợp báo cáo đánh giá rủi ro...'}
          </div>
        </div>

        {/* Khối khuyến nghị xử lý */}
        <div
          className={`rounded-xl border p-4 ${
            isHighRisk
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-green-200 bg-green-50 text-green-700'
          }`}
        >
          <div className="mb-1.5 flex items-center gap-2">
            {isHighRisk ? (
              <ShieldExclamationIcon className="h-4 w-4 shrink-0 text-red-600" />
            ) : (
              <ShieldCheckIcon className="h-4 w-4 shrink-0 text-green-700" />
            )}
            <span className="text-xs font-bold">Khuyến nghị xử lý ngay:</span>
          </div>
          <p className="text-xs leading-relaxed">
            {aiRecommendation || 'Luôn kiểm tra kỹ tên miền cuối cùng trên thanh địa chỉ trình duyệt trước khi thao tác.'}
          </p>
        </div>

        {/* Danh sách bằng chứng kỹ thuật & dấu hiệu ghi nhận */}
        {reasons.length > 0 && (
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-ink">
              <ArrowDownCircleIcon className="h-4 w-4 text-violet" />
              <span className="text-xs font-bold">Bằng chứng kỹ thuật & Dấu hiệu ghi nhận:</span>
            </div>
            <ul className="space-y-1.5">
              {reasons.map((reason, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-lg border border-line bg-surface-soft/70 px-3 py-2 text-xs leading-relaxed text-ink-soft"
                >
                  <span className="mt-0.5 font-bold text-brand">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[11px] text-muted">
        <span>Mã phiên quét: {scan.id}</span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
          Hoàn tất phân tích an toàn
        </span>
      </div>
    </div>
  );
}
