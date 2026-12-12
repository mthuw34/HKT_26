import { PaperAirplaneIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LogoMark } from '../components/layout/Logo';
import { isHttpsUrl, sendAssistantMessage, type ChatMessage } from '../lib/assistantApi';

const STORAGE_KEY = 'zoozone-assistant-chat';
const MAX_STORED = 60;
const SUGGESTIONS = [
  'Làm sao nhận biết tin nhắn giả mạo ngân hàng?',
  'Bị lừa chuyển tiền thì phải làm gì ngay?',
  'Cuộc gọi tự xưng công an yêu cầu chuyển tiền có thật không?',
  'Dấu hiệu lừa đảo việc làm online',
  'Deepfake là gì và cách phòng tránh?',
  'Có những thủ đoạn lừa đảo nào mới gần đây?',
];

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function restoreMessages(): ChatMessage[] {
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(data)) return [];
    return data.filter((m): m is ChatMessage => m && typeof m.id === 'string' && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map((m) => ({
      ...m,
      sources: Array.isArray(m.sources) ? m.sources.filter((s) => s && typeof s.url === 'string' && isHttpsUrl(s.url) && typeof s.title === 'string' && typeof s.source === 'string' && typeof s.date === 'string') : [],
      suggestions: Array.isArray(m.suggestions) ? m.suggestions.filter((s) => typeof s === 'string') : [],
    }));
  } catch { return []; }
}

function bold(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part);
}

function MessageText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < lines.length;) {
    if (!lines[i].trim()) { i++; continue; }
    const kind = /^\s*[-*] /.test(lines[i]) ? 'ul' : /^\s*\d+\. /.test(lines[i]) ? 'ol' : 'p';
    const start = i;
    const items: string[] = [];
    while (i < lines.length && lines[i].trim()) {
      const nextKind = /^\s*[-*] /.test(lines[i]) ? 'ul' : /^\s*\d+\. /.test(lines[i]) ? 'ol' : 'p';
      if (kind !== nextKind) break;
      items.push(kind === 'p' ? lines[i] : lines[i].replace(/^\s*(?:[-*]|\d+\.) /, ''));
      i++;
    }
    if (kind === 'p') blocks.push(<p key={start} className="whitespace-pre-wrap">{bold(items.join('\n'))}</p>);
    else {
      const Tag = kind;
      blocks.push(<Tag key={start} start={kind === 'ol' ? Number(lines[start].trim().match(/^\d+/)?.[0]) : undefined} className={`space-y-1 pl-5 ${kind === 'ul' ? 'list-disc' : 'list-decimal'}`}>{items.map((item, j) => <li key={j}>{bold(item)}</li>)}</Tag>);
    }
  }
  return <div className="space-y-3">{blocks}</div>;
}

function sourceDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Chưa rõ ngày' : date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function Assistant() {
  const [messages, setMessages] = useState<ChatMessage[]>(restoreMessages);
  const [input, setInput] = useState('');
  const [waiting, setWaiting] = useState(false);
  const request = useRef<AbortController | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_STORED))); } catch { /* Bộ nhớ có thể bị tắt hoặc đầy. */ }
  }, [messages]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [messages, waiting]);
  useEffect(() => {
    if (textarea.current) {
      textarea.current.style.height = 'auto';
      textarea.current.style.height = `${Math.min(textarea.current.scrollHeight, 120)}px`;
    }
  }, [input]);
  useEffect(() => () => request.current?.abort(), []);

  async function send(text: string, retry = false) {
    const content = text.trim().slice(0, 2000);
    if (!content || request.current) return;
    const history = messages.filter((m) => !m.error).slice(-(MAX_STORED - 2));
    const next = retry ? history : [...history, { id: newId(), role: 'user' as const, content }];
    if (next.at(-1)?.role !== 'user') return;
    const controller = new AbortController();
    request.current = controller;
    setMessages(next);
    setInput('');
    setWaiting(true);
    try {
      const result = await sendAssistantMessage(next, controller.signal);
      if (controller.signal.aborted) return;
      if (!result.success) throw new Error(result.error || 'Không thể trả lời lúc này. Vui lòng thử lại.');
      setMessages([...next, { id: newId(), role: 'assistant', content: result.reply, sources: result.sources, suggestions: result.suggestions, mode: result.mode }]);
    } catch (error) {
      if (!controller.signal.aborted) setMessages([...next, { id: newId(), role: 'assistant', content: error instanceof Error ? error.message : 'Có lỗi xảy ra. Vui lòng thử lại.', error: true }]);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setWaiting(false);
        requestAnimationFrame(() => textarea.current?.focus());
      }
    }
  }

  function newChat() {
    request.current?.abort();
    request.current = null;
    setWaiting(false);
    setMessages([]);
    setInput('');
    textarea.current?.focus();
  }

  function chips(items: string[]) {
    return <div className="mt-3 flex flex-wrap gap-2">{items.map((item, i) => <button key={i} type="button" disabled={waiting} onClick={() => void send(item)} className="max-w-full rounded-xl border border-brand/20 bg-surface px-3 py-2 text-left text-xs text-brand transition hover:bg-brand/10 disabled:opacity-50 [overflow-wrap:anywhere]">{item}</button>)}</div>;
  }
  const lastAssistant = messages.reduce((last, m, index) => m.role === 'assistant' ? index : last, -1);
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');

  return (
    <section aria-label="Trò chuyện với trợ lý ZooZone" className="card flex h-[calc(100dvh-9rem)] min-h-[560px] min-w-0 flex-col overflow-hidden lg:h-[calc(100vh-11rem)] lg:min-h-[520px]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet/10"><LogoMark className="h-9 w-9" /></span>
          <div className="min-w-0"><h2 className="font-bold text-ink">Trợ lý ZooZone</h2><p className="text-xs text-muted">Hỏi đáp về lừa đảo trực tuyến · dựa trên tin tức chính thống</p></div>
        </div>
        <button type="button" onClick={newChat} className="flex items-center gap-1.5 rounded-xl bg-brand/10 px-3 py-2 text-xs font-semibold text-brand hover:bg-brand/15"><PlusIcon className="h-4 w-4" />Cuộc trò chuyện mới</button>
      </header>

      <div ref={list} role="log" aria-label="Nội dung trò chuyện" aria-live="polite" aria-busy={waiting} className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3 sm:p-5">
        {messages.length === 0 && <div className="flex items-start gap-2 sm:gap-3">
          <LogoMark className="h-8 w-8 shrink-0" />
          <div className="min-w-0 max-w-2xl"><div className="rounded-2xl rounded-bl-md bg-surface-soft p-4 text-sm leading-relaxed text-ink"><p className="font-semibold">Xin chào! Tôi là trợ lý ZooZone.</p><p className="mt-2">Bạn muốn tìm hiểu về thủ đoạn lừa đảo nào? Hãy đặt câu hỏi hoặc chọn một gợi ý bên dưới.</p></div>{chips(SUGGESTIONS)}</div>
        </div>}
        {messages.map((message, index) => <div key={message.id} className={`flex items-start gap-2 sm:gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}>
          {message.role === 'assistant' && <LogoMark className="h-8 w-8 shrink-0" />}
          <div className="min-w-0 max-w-[88%] sm:max-w-[85%]">
            <div className={`rounded-2xl p-3 text-sm leading-relaxed [overflow-wrap:anywhere] sm:p-4 ${message.role === 'user' ? 'rounded-br-md bg-brand text-white' : message.error ? 'rounded-bl-md bg-red-50 text-red-600' : 'rounded-bl-md bg-surface-soft text-ink'}`}>
              {message.role === 'assistant' ? <MessageText text={message.content} /> : <p className="whitespace-pre-wrap">{message.content}</p>}
              {message.error && index === messages.length - 1 && lastUser && <button type="button" disabled={waiting} onClick={() => void send(lastUser.content, true)} className="mt-3 rounded-lg border border-red-200 px-3 py-1.5 font-semibold hover:bg-red-100 disabled:opacity-50">Thử lại</button>}
              {message.mode === 'fallback' && !message.error && <p className="mt-3 text-[11px] text-muted">Trả lời tự động (AI tạm thời không khả dụng)</p>}
              {!!message.sources?.length && <div className="mt-4 border-t border-line pt-3"><p className="text-xs font-semibold">Nguồn tham khảo</p><ul className="mt-2 space-y-2">{message.sources.map((source, i) => <li key={i} className="flex gap-2"><span className="shrink-0 text-[11px] font-semibold text-muted">[{i + 1}]</span><div className="min-w-0"><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-brand hover:underline">{source.title}</a><p className="text-[11px] text-muted">{source.source} · {sourceDate(source.date)}</p></div></li>)}</ul></div>}
            </div>
            {index === lastAssistant && !message.error && !!message.suggestions?.length && chips(message.suggestions)}
          </div>
        </div>)}
        {waiting && <div role="status" className="flex items-center gap-3"><LogoMark className="h-8 w-8 shrink-0" /><div className="flex gap-1.5 rounded-2xl rounded-bl-md bg-surface-soft px-4 py-4"><span className="sr-only">Trợ lý đang trả lời…</span>{[0, 1, 2].map((dot) => <span key={dot} aria-hidden="true" style={{ animationDelay: `${dot * 150}ms` }} className="h-2 w-2 animate-bounce rounded-full bg-brand/60 motion-reduce:animate-none" />)}</div></div>}
      </div>

      <form onSubmit={(event) => { event.preventDefault(); void send(input); }} className="border-t border-line p-3 sm:p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface-soft p-2 focus-within:border-brand">
          <textarea ref={textarea} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(input); }
          }} disabled={waiting} maxLength={2000} rows={1} aria-label="Câu hỏi về lừa đảo" placeholder="Nhập câu hỏi về lừa đảo…" className="max-h-[120px] min-h-10 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-ink outline-none placeholder:text-muted disabled:opacity-60" />
          <button type="submit" disabled={waiting || !input.trim()} aria-label="Gửi câu hỏi" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"><PaperAirplaneIcon className="h-5 w-5" /></button>
        </div>
        {input.length > 1800 && <p className="mt-1 text-right text-xs text-muted">{input.length}/2000 ký tự</p>}
        <p className="mt-2 text-center text-[11px] leading-relaxed text-muted">Trợ lý AI có thể sai. Khẩn cấp hãy gọi 113 hoặc liên hệ ngân hàng của bạn ngay.</p>
      </form>
    </section>
  );
}
