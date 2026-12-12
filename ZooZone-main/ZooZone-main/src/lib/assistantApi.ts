import { apiUrl } from './api';

export type ChatRole = 'user' | 'assistant';
export type Source = { title: string; url: string; source: string; date: string };
export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  sources?: Source[];
  suggestions?: string[];
  mode?: 'ai' | 'fallback';
  error?: boolean;
};
export type AssistantResponse = {
  success: boolean;
  reply: string;
  sources: Source[];
  suggestions: string[];
  mode: 'ai' | 'fallback';
  error?: string;
};

export function isHttpsUrl(value: string): boolean {
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

export async function sendAssistantMessage(
  history: { role: ChatRole; content: string }[],
  signal?: AbortSignal,
): Promise<AssistantResponse> {
  let response: Response;
  try {
    response = await fetch(apiUrl('/api/assistant/chat'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-12).map(({ role, content }) => ({ role, content: content.slice(0, 2000) })) }),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('Không thể kết nối với trợ lý. Vui lòng kiểm tra mạng và thử lại.');
  }
  let data: Partial<AssistantResponse>;
  try { data = await response.json(); } catch {
    throw new Error('Phản hồi từ trợ lý không hợp lệ. Vui lòng thử lại.');
  }
  if (response.status === 429) {
    return { success: false, reply: '', sources: [], suggestions: [], mode: 'fallback', error: data?.error || 'Bạn gửi quá nhanh, vui lòng thử lại sau ít giây.' };
  }
  if (!data || typeof data.success !== 'boolean' || (data.success && typeof data.reply !== 'string')) {
    throw new Error('Phản hồi từ trợ lý không hợp lệ. Vui lòng thử lại.');
  }
  if (!response.ok) throw new Error(data.error || 'Trợ lý đang gặp sự cố. Vui lòng thử lại.');
  return {
    success: data.success,
    reply: typeof data.reply === 'string' ? data.reply : '',
    sources: Array.isArray(data.sources) ? data.sources.filter((s) => s && typeof s.url === 'string' && isHttpsUrl(s.url) && typeof s.title === 'string' && typeof s.source === 'string' && typeof s.date === 'string') : [],
    suggestions: Array.isArray(data.suggestions) ? data.suggestions.filter((s) => typeof s === 'string' && s.trim()) : [],
    mode: data.mode === 'fallback' ? 'fallback' : 'ai',
    error: typeof data.error === 'string' ? data.error : undefined,
  };
}
