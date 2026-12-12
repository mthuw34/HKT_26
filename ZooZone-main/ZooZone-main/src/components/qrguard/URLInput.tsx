import { useState, type FormEvent } from 'react';
import { GlobeAltIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';

interface URLInputProps {
  onScanUrl: (url: string, type: 'QR_IMAGE' | 'DIRECT_URL') => void;
  isLoading: boolean;
}

export default function URLInput({ onScanUrl, isLoading }: URLInputProps) {
  const [url, setUrl] = useState('');
  const [errorWord, setErrorWord] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorWord(null);

    const targetUrl = url.trim();
    if (!targetUrl) {
      setErrorWord('Vui lòng nhập đường dẫn hoặc tên miền cần kiểm tra.');
      return;
    }

    const isDomainOrUrl =
      /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,12})(\/.*)?$/i.test(targetUrl) ||
      /^(https?:\/\/)?(\d{1,3}\.){3}\d{1,3}(:\d+)?(\/.*)?$/i.test(targetUrl);

    if (!isDomainOrUrl) {
      setErrorWord('Định dạng liên kết chưa hợp lệ. Vui lòng nhập địa chỉ web thực tế (ví dụ: example.com).');
      return;
    }

    onScanUrl(targetUrl, 'DIRECT_URL');
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col gap-2">
        <label htmlFor="qr-url-field" className="ml-1 block text-xs font-bold text-ink-soft">
          Nhập trực tiếp đường dẫn hoặc tên miền (URL)
        </label>

        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-4 text-muted">
            <GlobeAltIcon className="h-5 w-5" />
          </div>

          <input
            id="qr-url-field"
            type="text"
            dir="ltr"
            placeholder="https://example.com/duong-dan"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (errorWord) setErrorWord(null);
            }}
            disabled={isLoading}
            className={`w-full rounded-2xl border bg-surface-soft py-3.5 pl-12 pr-36 font-mono text-sm text-ink placeholder:font-sans placeholder:text-muted transition-all focus:outline-none focus:ring-2 ${
              errorWord
                ? 'border-red-400 focus:ring-red-400/25'
                : 'border-line focus:border-brand focus:ring-brand/25'
            }`}
          />

          <div className="absolute right-2">
            <button
              id="submit-qr-scan-btn"
              type="submit"
              disabled={isLoading || !url.trim()}
              className="btn-glow cursor-pointer px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  <span>Đang quét...</span>
                </>
              ) : (
                <>
                  <PaperAirplaneIcon className="h-3.5 w-3.5" />
                  <span>Quét ngay</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorWord && (
          <p className="ml-1.5 mt-1 text-xs font-bold text-red-600">
            {errorWord}
          </p>
        )}

        {/* Các mẫu đường dẫn an toàn để kiểm thử nhanh */}
        <div className="mt-3 flex flex-wrap items-center justify-start gap-2">
          <span className="text-xs font-semibold text-muted">Mẫu thử nhanh (an toàn):</span>
          <button
            type="button"
            onClick={() => {
              setUrl('https://example.com');
              setErrorWord(null);
            }}
            className="cursor-pointer rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-700 transition-colors hover:opacity-85"
          >
            Mẫu An toàn
          </button>
          <button
            type="button"
            onClick={() => {
              setUrl('http://example.com/login/verify-account');
              setErrorWord(null);
            }}
            className="cursor-pointer rounded-lg border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-[11px] font-semibold text-yellow-700 transition-colors hover:opacity-85"
          >
            Mẫu Đáng ngờ
          </button>
          <button
            type="button"
            onClick={() => {
              setUrl('http://192.0.2.1/bank-login-verify-password-urgent');
              setErrorWord(null);
            }}
            className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 transition-colors hover:opacity-85"
          >
            Mẫu Nguy hiểm
          </button>
        </div>
      </div>
    </form>
  );
}
