import { useRef, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  CameraIcon,
  CheckCircleIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline';

interface QRScannerProps {
  onScanSuccess: (url: string, type: 'QR_IMAGE' | 'DIRECT_URL') => void;
  isLoading: boolean;
}

type Phase = 'idle' | 'decoding';

interface ErrorState {
  type: 'no-qr' | 'invalid-url' | 'file' | 'decode-fail';
  message: string;
}

interface BarcodeDetectorResult {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: ImageBitmap) => Promise<BarcodeDetectorResult[]>;
}

interface BarcodeDetectorConstructor {
  new (options: { formats: string[] }): BarcodeDetectorInstance;
}

const yieldToUI = () => new Promise((resolve) => requestAnimationFrame(resolve));

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      resolve(img);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/** Điều chỉnh độ tương phản, độ sáng và ngưỡng nhị phân giúp đọc ảnh QR mờ/thiếu sáng tốt hơn. */
function processImageData(
  imageData: ImageData,
  contrast: number,
  brightness: number,
  threshold: number | null = null
): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));

  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    let val = factor * (gray - 128) + 128 + brightness;
    if (threshold !== null) {
      val = val < threshold ? 0 : 255;
    }
    data[i] = data[i + 1] = data[i + 2] = val;
  }
  return new ImageData(data, imageData.width, imageData.height);
}

/** Giải mã mã QR cục bộ trên trình duyệt qua BarcodeDetector hoặc jsQR đa góc xoay. */
async function decodeQR(file: File): Promise<string | null> {
  try {
    const DetectorClass = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
    if (DetectorClass) {
      const detector = new DetectorClass({ formats: ['qr_code'] });
      const bitmap = await createImageBitmap(file);
      const results = await detector.detect(bitmap);
      if (results?.length > 0 && results[0].rawValue) return results[0].rawValue;
    }
  } catch {
    // Chuyển sang giải mã dự phòng bằng canvas + jsQR
  }

  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const rotations = [0, 90, 180, 270];
  const scales = [1, 0.7, 0.5];
  const maxDim = 800;

  for (const scaleMult of scales) {
    const scale = Math.min(maxDim / img.width, maxDim / img.height, 1) * scaleMult;
    const w = Math.max(1, Math.floor(img.width * scale));
    const h = Math.max(1, Math.floor(img.height * scale));

    for (const angle of rotations) {
      await yieldToUI();

      if (angle === 90 || angle === 270) {
        canvas.width = h;
        canvas.height = w;
      } else {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();

      const originalData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const passes = [
        () => originalData,
        () => processImageData(originalData, 50, 0),
        () => processImageData(originalData, 100, 0, 128),
      ];

      for (const getPassData of passes) {
        const data = getPassData();
        const result = jsQR(data.data, data.width, data.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (result?.data) return result.data;
      }
    }
  }

  return null;
}

export default function QRScanner({ onScanSuccess, isLoading }: QRScannerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<ErrorState | null>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setError({ type: 'file', message: 'Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WEBP...)' });
        return;
      }

      setError(null);
      setLastResult(null);
      setPhase('decoding');

      setTimeout(async () => {
        try {
          const text = await decodeQR(file);

          if (!text) {
            setError({
              type: 'no-qr',
              message: 'Không tìm thấy mã QR trong ảnh. Vui lòng thử ảnh rõ nét hoặc đủ sáng hơn.',
            });
          } else {
            setLastResult(text);
            onScanSuccess(text, 'QR_IMAGE');
          }
        } catch {
          setError({ type: 'decode-fail', message: 'Không thể xử lý tệp hình ảnh này.' });
        } finally {
          setPhase('idle');
        }
      }, 50);
    },
    [onScanSuccess]
  );

  const disabled = isLoading || phase !== 'idle';

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <div
        onClick={() => !disabled && fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (disabled) return;
          const file = e.dataTransfer.files?.[0];
          if (file) handleFile(file);
        }}
        className={`group relative rounded-3xl border-2 border-dashed p-8 text-center transition-all duration-300 ${
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-brand hover:bg-brand/5'
        } ${error ? 'border-red-400/60 bg-red-50' : 'border-line bg-surface-soft/50'}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
          }}
        />

        {phase === 'decoding' ? (
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="relative flex h-12 w-12 items-center justify-center">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-line border-t-brand" />
              <CameraIcon className="absolute h-5 w-5 text-brand" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-ink">Đang giải mã QR...</p>
              <p className="text-xs text-muted">Đang xử lý các lớp điểm ảnh cục bộ</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3.5">
            <div className="rounded-2xl bg-brand/10 p-4 text-brand transition-transform duration-300 group-hover:scale-110">
              <CameraIcon className="h-9 w-9" />
            </div>
            <div>
              <p className="text-base font-bold text-ink">Tải lên hoặc kéo thả ảnh Mã QR</p>
              <p className="mt-1 text-xs text-muted">
                Giải mã tức thì ảnh chụp màn hình hoặc ảnh chụp mã QR ngay trên trình duyệt
              </p>
            </div>
          </div>
        )}
      </div>

      {lastResult && (
        <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-3.5">
          <CheckCircleIcon className="h-5 w-5 shrink-0 text-green-700" />
          <p className="text-xs font-bold text-green-700">Đã giải mã ảnh QR thành công</p>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-3.5">
          <ShieldExclamationIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="text-xs font-bold text-red-700">
              {error.type === 'no-qr' ? 'Không đọc được mã QR' : 'Lỗi tệp ảnh'}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-red-600">{error.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}
