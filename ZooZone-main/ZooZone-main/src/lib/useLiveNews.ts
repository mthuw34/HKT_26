import { useCallback, useEffect, useRef, useState } from 'react';
import type { PostCardData } from '../components/PostCard';
import { apiUrl } from './api';

/** Tự làm mới danh sách tin mỗi 10 phút (backend cache 15 phút). */
const POLL_MS = 10 * 60 * 1000;

export type NewsSource = { name: string; url: string; ok: boolean; count: number };

type NewsResponse = {
  items?: PostCardData[];
  updated_at?: string;
  sources?: NewsSource[];
  error?: string;
};

export type LiveNewsState = {
  /** null khi chưa lấy được tin trực tiếp lần nào */
  items: PostCardData[] | null;
  updatedAt: string | null;
  sources: NewsSource[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
};

/** Chỉ nhận tin có đường dẫn https hợp lệ (phòng dữ liệu lỗi từ backend). */
function isSafeNews(item: PostCardData): boolean {
  try {
    return !!item.id && !!item.title && !!item.url && new URL(item.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function useLiveNews(limit = 150): LiveNewsState {
  const [items, setItems] = useState<PostCardData[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (force: boolean) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setLoading(true);
      try {
        const res = await fetch(apiUrl(`/api/news?limit=${limit}${force ? '&refresh=true' : ''}`), {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: NewsResponse = await res.json();
        const list = (data.items ?? []).filter(isSafeNews).map((n) => ({ ...n, postType: 'news' as const }));
        // Kết quả rỗng hợp lệ cũng được nhận (trang sẽ chuyển sang tin dự phòng)
        setItems(list);
        setUpdatedAt(list.length > 0 ? (data.updated_at ?? new Date().toISOString()) : null);
        setError(list.length > 0 ? null : (data.error ?? 'Chưa có tin mới từ máy chủ'));
        setSources(data.sources ?? []);
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        setError('Không kết nối được máy chủ tin tức');
      } finally {
        if (controllerRef.current === controller) setLoading(false);
      }
    },
    [limit],
  );

  useEffect(() => {
    // Lần tải đầu tiên chạy sau khi render để tránh setState đồng bộ trong effect
    const first = window.setTimeout(() => void load(false), 0);
    const timer = window.setInterval(() => void load(false), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load(false);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      controllerRef.current?.abort();
    };
  }, [load]);

  const refresh = useCallback(() => void load(true), [load]);

  return { items, updatedAt, sources, loading, error, refresh };
}
