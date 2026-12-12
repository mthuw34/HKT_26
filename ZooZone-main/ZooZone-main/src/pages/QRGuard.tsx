import { useState } from 'react';
import {
  ClipboardDocumentIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline';
import { apiUrl } from '../lib/api';
import type { ScanResult } from '../types/qrGuard';
import QRScanner from '../components/qrguard/QRScanner';
import URLInput from '../components/qrguard/URLInput';
import AIExplanation from '../components/qrguard/AIExplanation';
import RiskScore from '../components/qrguard/RiskScore';
import ThreatDetails from '../components/qrguard/ThreatDetails';

export default function QRGuard() {
  const [currentScan, setCurrentScan] = useState<ScanResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleScanRequest = async (urlStr: string, inputType: 'QR_IMAGE' | 'DIRECT_URL') => {
    setIsLoading(true);
    setErrorText(null);
    setStatusMessage('Đang phân tích đường dẫn, dò chuỗi chuyển hướng và đối chiếu cơ sở dữ liệu an ninh...');

    try {
      const response = await fetch(apiUrl('/api/qr-scan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlStr, inputType }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Quá trình phân tích thất bại.');
      }
      setCurrentScan(data as ScanResult);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Lỗi kết nối tới máy chủ phân tích.');
    } finally {
      setIsLoading(false);
      setStatusMessage(null);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* 1. Khối Quét & Kiểm tra An toàn Mã QR / Đường dẫn URL */}
      <section className="card space-y-6 border border-line p-6">
        <div>
          <h2 id="auditor-title" className="text-base font-extrabold text-ink">
            Quét &amp; Kiểm tra An toàn Mã QR / Đường dẫn URL
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Tải ảnh mã QR lên để giải mã an toàn hoặc dán trực tiếp đường link nghi ngờ để kiểm tra toàn bộ chuỗi chuyển hướng và nguy cơ lừa đảo.
          </p>
        </div>

        <QRScanner onScanSuccess={handleScanRequest} isLoading={isLoading} />

        <div className="relative my-2 flex items-center justify-center text-xs font-bold uppercase text-muted">
          <div className="absolute left-0 top-1/2 z-0 h-px w-full -translate-y-1/2 bg-line" />
          <span className="relative z-10 rounded-full bg-surface px-3 text-[10px] text-muted">
            Hoặc nhập đường link thủ công
          </span>
        </div>

        <URLInput onScanUrl={handleScanRequest} isLoading={isLoading} />
      </section>

      {/* Trạng thái đang phân tích */}
      {isLoading && statusMessage && (
        <div
          id="loading-alert"
          className="flex items-center justify-center gap-3 rounded-2xl border border-brand/25 bg-brand/10 p-4"
        >
          <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-brand/30 border-t-brand" />
          <p className="text-xs font-bold text-ink">{statusMessage}</p>
        </div>
      )}

      {/* Thông báo lỗi nếu có */}
      {errorText && (
        <div
          id="error-alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          <ShieldExclamationIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex-1">
            <h4 className="text-xs font-bold">Phát hiện sự cố kỹ thuật</h4>
            <p className="mt-1 text-xs leading-relaxed text-red-600">{errorText}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorText(null)}
            className="cursor-pointer text-xs font-bold text-red-600 hover:underline"
          >
            Đóng
          </button>
        </div>
      )}

      {/* 2. Tên miền đích đã kiểm tra & 3. Bảng báo cáo sau khi kiểm tra */}
      {currentScan ? (
        <div id="full-report-section" className="space-y-6">
          {/* Tên miền đích đã kiểm tra */}
          <section className="card flex flex-col items-start justify-between gap-4 border border-line p-6 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <span className="block text-[10px] font-black uppercase tracking-widest text-muted">
                Tên miền đích đã kiểm tra
              </span>
              <h3 className="mt-1 break-all font-mono text-base font-black text-brand">
                {currentScan.finalDomain}
              </h3>
              <p className="mt-0.5 max-w-2xl truncate break-all font-mono text-xs text-muted">
                {currentScan.url}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(currentScan.url, 'url')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-surface-soft px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:border-brand/40 hover:text-brand"
              >
                <ClipboardDocumentIcon className="h-4 w-4" />
                <span>{copiedKey === 'url' ? 'Đã sao chép!' : 'Sao chép URL'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentScan(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 transition-colors hover:opacity-85"
              >
                Đóng báo cáo
              </button>
            </div>
          </section>

          {/* Bảng báo cáo sau khi kiểm tra */}
          <section className="grid grid-cols-1 items-start gap-6 md:grid-cols-3">
            <div className="space-y-6 md:col-span-2">
              <AIExplanation scan={currentScan} />
            </div>
            <div className="space-y-6">
              <RiskScore score={currentScan.riskScore} status={currentScan.status} />
              <ThreatDetails scan={currentScan} />
            </div>
          </section>
        </div>
      ) : (
        <section className="card border border-line p-10 text-center">
          <ShieldCheckIcon className="mx-auto mb-3 h-11 w-11 text-brand opacity-80" />
          <h3 className="text-sm font-extrabold text-ink">Sẵn sàng kiểm tra</h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted">
            Hãy tải lên hình ảnh mã QR hoặc dán đường dẫn URL ở trên để xem tên miền đích đã kiểm tra và bảng báo cáo chi tiết.
          </p>
        </section>
      )}
    </div>
  );
}
