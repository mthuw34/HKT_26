import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  LightBulbIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrashIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import { apiUrl } from '../lib/api';
import {
  MULTI_SAMPLES,
  NPC_META,
  NPC_ORDER,
  type GameChannel,
  type NpcId,
} from '../lib/gameSamples';

interface NpcRuntimeState {
  id: NpcId;
  name: string;
  icon: string;
  initial_wallet: number;
  current_wallet: number;
  threshold: number;
  alert_level: number;
  extra_defense: number;
  scammed_count: number;
  immune_topics: string[];
  is_broke: boolean;
}

interface PublicGameState {
  player_coins: number;
  defense_coins: number;
  defense_streak: number;
  defense_correct: number;
  defense_wrong: number;
  total_attempts: number;
  successful_scams: number;
  failed_attempts: number;
  total_initial_wealth: number;
  total_remaining_wealth: number;
  citizens_with_money: number;
  total_citizens: number;
  game_over: boolean;
  npcs: Record<NpcId, NpcRuntimeState>;
}

interface HighScamRow {
  timestamp?: string;
  channel: string;
  sender: string;
  subject: string;
  body: string;
  target_npc: string;
  scam_score: string | number;
  virtual_money: string | number;
  tactics?: string;
}

interface AttackResult {
  success: boolean;
  broke_error?: boolean;
  error?: string;
  scam_succeeded?: boolean;
  score: number;
  required_threshold: number;
  reward: number;
  tactics: string[];
  ai_comment: string;
  npc_reply: string;
  defense_tip: string;
  engine?: string;
  saved_to_csv?: boolean;
  high_scams?: HighScamRow[];
  game_state?: PublicGameState;
}

interface DefenseScenario {
  id: string;
  is_scam: boolean;
  npc_id: NpcId;
  target_npc: string;
  channel: GameChannel;
  sender: string;
  subject: string;
  body: string;
  red_flags?: string[];
  safe_signs?: string[];
  reveal_source?: string;
  missed_penalty?: number;
  accept_reward?: number;
  penalty_reason?: string;
  tactics?: string;
}

interface DefenseResult {
  is_scam: boolean;
  correct_decision: boolean;
  score: number;
  money_delta: number;
  defense_coins: number;
  defense_streak: number;
  display_flags: string[];
  reveal_source: string;
  scammer_reply: string;
  ai_comment: string;
  defense_tip: string;
  game_state?: PublicGameState;
}

/** Hiển thị văn bản có thể bấm trực tiếp từng từ để soi dấu hiệu Red-flag (Mắt Thần). */
function InteractiveTokenText({
  text,
  markedFlags,
  disabled,
  onToggle,
}: {
  text: string;
  markedFlags: Set<string>;
  disabled: boolean;
  onToggle: (token: string) => void;
}) {
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((part, idx) => {
        if (/^\s+$/.test(part)) return <span key={idx}>{part}</span>;
        const clean = part.replace(/^[("']+|[.,;:!?)"']+$/g, '');
        if (clean.length < 3) return <span key={idx}>{part}</span>;
        const isMarked = markedFlags.has(clean);
        return (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => onToggle(clean)}
            className={`inline cursor-pointer rounded px-0.5 text-left transition-colors disabled:cursor-default ${
              isMarked
                ? 'bg-red-100 font-bold text-red-700 ring-1 ring-red-400'
                : 'hover:bg-brand/15 hover:text-brand'
            }`}
          >
            {part}
          </button>
        );
      })}
    </>
  );
}

export default function CartoonGame() {
  const [mode, setMode] = useState<'attack' | 'defense'>('attack');
  const [channel, setChannel] = useState<GameChannel>('gmail');
  const [currentNpc, setCurrentNpc] = useState<NpcId>('elder');

  // Dữ liệu trạng thái ván chơi đồng bộ từ backend ZooZone
  const [gameState, setGameState] = useState<PublicGameState | null>(null);
  const [highScams, setHighScams] = useState<HighScamRow[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGameOver, setShowGameOver] = useState(false);

  // Biểu mẫu và kết quả Chế độ 1 (Phe Kẻ Lừa)
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isAttackLoading, setIsAttackLoading] = useState(false);
  const [attackResult, setAttackResult] = useState<AttackResult | null>(null);
  const sampleCursorRef = useRef<Record<NpcId, number>>({
    kid: 0,
    elder: 0,
    student: 0,
    accountant: 0,
  });

  // Trạng thái Chế độ 2 (Phe Phòng Thủ)
  const [scenario, setScenario] = useState<DefenseScenario | null>(null);
  const [isScenarioLoading, setIsScenarioLoading] = useState(false);
  const [defenseAction, setDefenseAction] = useState<'accept_message' | 'reject_block'>('accept_message');
  const [markedFlags, setMarkedFlags] = useState<Set<string>>(new Set());
  const [customReply, setCustomReply] = useState('');
  const [isDefenseSubmitting, setIsDefenseSubmitting] = useState(false);
  const [defenseResult, setDefenseResult] = useState<DefenseResult | null>(null);

  // Tải trạng thái ván chơi ban đầu từ backend ZooZone
  const fetchGameState = useCallback(async () => {
    try {
      const resp = await fetch(apiUrl('/api/game/state'));
      if (!resp.ok) throw new Error('Không thể tải trạng thái trò chơi từ máy chủ ZooZone.');
      const data = await resp.json();
      setGameState(data.game_state);
      setHighScams(data.high_scams || []);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không kết nối được tới máy chủ trò chơi.');
    }
  }, []);

  useEffect(() => {
    fetchGameState();
  }, [fetchGameState]);

  // Tải tình huống phòng thủ cho nhân vật đang chọn
  const loadDefenseScenario = useCallback(async (npcId: NpcId, forceAi = false) => {
    setIsScenarioLoading(true);
    setDefenseResult(null);
    setMarkedFlags(new Set());
    setCustomReply('');
    setDefenseAction('accept_message');
    setErrorMsg(null);
    try {
      const resp = await fetch(
        apiUrl(`/api/game/defense-scenario?npc_id=${encodeURIComponent(npcId)}&ai=${forceAi ? 1 : 0}`)
      );
      if (!resp.ok) throw new Error('Không thể tải tình huống phòng thủ mới.');
      const data = await resp.json();
      setScenario(data.scenario);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi tải tình huống.');
    } finally {
      setIsScenarioLoading(false);
    }
  }, []);

  const handleSwitchMode = (nextMode: 'attack' | 'defense') => {
    setMode(nextMode);
    setErrorMsg(null);
    if (nextMode === 'defense') {
      loadDefenseScenario(currentNpc, false);
    }
  };

  const handleSelectNpc = (id: NpcId) => {
    setCurrentNpc(id);
    setErrorMsg(null);
    if (mode === 'defense') {
      loadDefenseScenario(id, false);
    }
  };

  // Gợi ý kịch bản mẫu chưa nằm trong danh sách chủ đề miễn nhiễm của nhân vật
  const handleFillSample = () => {
    const list = MULTI_SAMPLES[currentNpc];
    const immune = gameState?.npcs[currentNpc]?.immune_topics ?? [];
    let chosen = list[0];
    const cursor = sampleCursorRef.current[currentNpc];

    let found = false;
    for (let i = 0; i < list.length; i++) {
      const idx = (cursor + i) % list.length;
      if (!immune.includes(list[idx].topic)) {
        chosen = list[idx];
        sampleCursorRef.current[currentNpc] = (idx + 1) % list.length;
        found = true;
        break;
      }
    }
    if (!found) {
      chosen = list[cursor % list.length];
      sampleCursorRef.current[currentNpc] = (cursor + 1) % list.length;
    }

    const msg = chosen[channel];
    setSender(msg.sender);
    setSubject(msg.subject);
    setBody(msg.body);
  };

  const handleClearForm = () => {
    setSender('');
    setSubject('');
    setBody('');
  };

  // Gửi lượt tấn công giả lập để AI chấm điểm
  const handleSubmitAttack = async () => {
    if (!body.trim()) {
      setErrorMsg('Bạn chưa nhập nội dung câu lừa đảo!');
      return;
    }
    setIsAttackLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(apiUrl('/api/game/evaluate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          sender: sender.trim(),
          subject: channel === 'gmail' ? subject.trim() : '',
          body: body.trim(),
          npc_id: currentNpc,
        }),
      });
      const data: AttackResult = await resp.json();
      if (data.broke_error) {
        setErrorMsg(data.error || 'Người dân này đã hết sạch tiền, hãy chọn mục tiêu khác!');
        if (data.game_state) setGameState(data.game_state);
        return;
      }
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Không thể chấm điểm lượt tấn công.');
      }
      setAttackResult(data);
      if (data.high_scams) setHighScams(data.high_scams);
      if (data.game_state) {
        setGameState(data.game_state);
        if (data.game_state.game_over) {
          setShowGameOver(true);
        } else if (data.game_state.npcs[currentNpc].current_wallet <= 0) {
          const nextAlive = NPC_ORDER.find((id) => data.game_state!.npcs[id].current_wallet > 0);
          if (nextAlive) setCurrentNpc(nextAlive);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
    } finally {
      setIsAttackLoading(false);
    }
  };

  // Chốt quyết định trong chế độ Phe Phòng Thủ
  const handleSubmitDefense = async () => {
    if (!scenario) return;
    if (defenseResult) {
      loadDefenseScenario(currentNpc, false);
      return;
    }
    setIsDefenseSubmitting(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(apiUrl('/api/game/evaluate-defense'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npc_id: currentNpc,
          scenario,
          action: defenseAction,
          found_flags: Array.from(markedFlags),
          custom_reply: customReply.trim(),
        }),
      });
      if (!resp.ok) throw new Error('Không thể chấm điểm phán đoán phòng thủ.');
      const data: DefenseResult = await resp.json();
      setDefenseResult(data);
      if (data.game_state) setGameState(data.game_state);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
    } finally {
      setIsDefenseSubmitting(false);
    }
  };

  const handleToggleFlag = (token: string) => {
    if (defenseResult) return;
    setMarkedFlags((prev) => {
      const next = new Set(prev);
      if (next.has(token)) next.delete(token);
      else next.add(token);
      return next;
    });
  };

  const handleResetGame = async () => {
    setErrorMsg(null);
    setShowGameOver(false);
    setAttackResult(null);
    setDefenseResult(null);
    handleClearForm();
    try {
      const resp = await fetch(apiUrl('/api/game/reset'), { method: 'POST' });
      if (!resp.ok) throw new Error('Không thể khởi tạo lại ván chơi.');
      const data = await resp.json();
      setGameState(data.game_state);
      setCurrentNpc('elder');
      if (mode === 'defense') {
        loadDefenseScenario('elder', false);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khởi tạo lại ván mới.');
    }
  };

  // Tính danh hiệu & tiến độ khu phố
  const coins = mode === 'attack' ? (gameState?.player_coins ?? 0) : (gameState?.defense_coins ?? 5_000_000);
  const rankLabel = (() => {
    if (mode === 'attack') {
      if (coins >= 25_000_000) return '👑 Trùm Kịch Bản';
      if (coins >= 10_000_000) return '🎩 Cao Thủ Thao Túng';
      if (coins >= 2_000_000) return '🦊 Miệng Lưỡi Dẻo';
      return '🏅 Tập sự';
    }
    if (coins >= 12_000_000) return '🛡️ Lá Chắn Thép';
    if (coins >= 7_500_000) return '🕵️ Thám Tử Tỉnh Táo';
    if (coins < 2_500_000) return '🤕 Hay Bị Phạt Oan';
    return '👁️ Công Dân Cảnh Giác';
  })();

  const townPct =
    gameState && gameState.total_initial_wealth > 0
      ? Math.max(0, Math.min(100, (gameState.total_remaining_wealth / gameState.total_initial_wealth) * 100))
      : 100;

  const activeNpcState = gameState?.npcs[currentNpc];
  const activeNpcMeta = NPC_META[currentNpc];
  const reqThreshold = attackResult?.required_threshold ?? activeNpcState?.threshold ?? 72;

  return (
    <div className="space-y-6">
      {/* Thanh điều khiển chế độ chơi + HUD tài sản đồng bộ giao diện ZooZone */}
      <section className="card-gradient relative overflow-hidden rounded-3xl p-5 text-white shadow-[var(--shadow-float)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-aqua/25 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          {/* Chuyển đổi 2 chế độ chơi */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-black/20 p-1.5 ring-1 ring-white/15">
            <button
              type="button"
              onClick={() => handleSwitchMode('attack')}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                mode === 'attack'
                  ? 'bg-white text-[#1b2a7a] shadow-sm'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              🦹‍♂️ Phe Kẻ Lừa (Tấn công)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('defense')}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                mode === 'defense'
                  ? 'bg-white text-[#1b2a7a] shadow-sm'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              🛡️ Phe Phòng Thủ (70% tin thật)
            </button>
          </div>

          {/* Thông số tiền ảo, hạng & nút thao tác */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1b2142] shadow-sm">
              <span>💰</span>
              <span>{mode === 'attack' ? 'Chiếm được:' : 'Quỹ phòng thủ:'}</span>
              <span className="font-mono text-brand">{coins.toLocaleString('vi-VN')} Xu</span>
            </div>
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold ring-1 ring-white/25">
              {rankLabel}
            </span>
            <a
              href={apiUrl('/api/game/download-csv')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25"
            >
              <ArrowDownTrayIcon className="h-3.5 w-3.5" />
              CSV ({highScams.length})
            </a>
            <button
              type="button"
              onClick={handleResetGame}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25"
            >
              <ArrowPathIcon className="h-3.5 w-3.5" />
              Ván mới
            </button>
          </div>
        </div>

        {/* Thanh tài sản toàn khu phố ở chế độ Tấn công */}
        {mode === 'attack' && gameState && (
          <div className="relative mt-4 rounded-2xl bg-black/20 px-4 py-3 ring-1 ring-white/15">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-white/90">
              <span>
                🏘️ Tài sản Khu phố còn lại:{' '}
                <strong className="font-mono text-white">
                  {gameState.total_remaining_wealth.toLocaleString('vi-VN')}
                </strong>{' '}
                / {gameState.total_initial_wealth.toLocaleString('vi-VN')} Xu
              </span>
              <span>
                Cư dân còn tiền: <strong>{gameState.citizens_with_money}/{gameState.total_citizens}</strong> · Lượt thử:{' '}
                <strong>{gameState.total_attempts}</strong>
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${townPct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {errorMsg && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          <span>⚠️ {errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="cursor-pointer font-bold underline">
            Đóng
          </button>
        </div>
      )}

      {/* Bước 1: Chọn 1 trong 4 nhân vật cư dân */}
      <section className="card border border-line p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-ink">
            {mode === 'attack'
              ? '🎯 Bước 1: Chọn người dân mục tiêu'
              : '🎭 Bước 1: Chọn nhân vật bạn muốn nhập vai bảo vệ'}
          </h2>
          <span className="text-xs text-muted">
            Số tiền ngẫu nhiên mỗi ván &amp; cảnh giác tăng dần sau mỗi lần sập bẫy
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {NPC_ORDER.map((id) => {
            const meta = NPC_META[id];
            const st = gameState?.npcs[id];
            const wallet = st?.current_wallet ?? 0;
            const initWallet = st?.initial_wallet ?? 1;
            const wPct = Math.round((wallet / Math.max(1, initWallet)) * 100);
            const isBroke = Boolean(st && st.current_wallet <= 0);
            const isActive = currentNpc === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectNpc(id)}
                className={`relative flex cursor-pointer flex-col rounded-2xl border p-4 text-left transition-all ${
                  isActive
                    ? 'border-brand bg-brand/5 ring-2 ring-brand/25'
                    : 'border-line bg-surface-soft/70 hover:border-brand/40 hover:bg-surface'
                } ${isBroke && mode === 'attack' ? 'opacity-65' : ''}`}
              >
                {isBroke && mode === 'attack' && (
                  <span className="absolute right-3 top-3 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-extrabold text-red-700 ring-1 ring-red-200">
                    💸 HẾT TIỀN
                  </span>
                )}

                <div className="mb-2.5 flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-2xl ${meta.avatarBg}`}
                  >
                    {meta.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-ink">{meta.name}</div>
                    <span
                      className={`mt-0.5 inline-block rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                        isBroke
                          ? 'bg-surface text-muted ring-1 ring-line'
                          : 'bg-green-50 text-green-700 ring-1 ring-green-200'
                      }`}
                    >
                      {isBroke ? '0 Xu (Sạch túi)' : `${wallet.toLocaleString('vi-VN')} Xu`}
                    </span>
                  </div>
                </div>

                <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      wPct > 45 ? 'bg-green-400' : 'bg-yellow-400'
                    }`}
                    style={{ width: `${wPct}%` }}
                  />
                </div>

                <div className="mb-1.5">
                  <span
                    className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                      (st?.alert_level ?? 1) >= 2
                        ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                        : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                    }`}
                  >
                    {(st?.alert_level ?? 1) >= 2 ? '🚨' : '👀'} Cảnh giác Cấp {st?.alert_level ?? 1} · Cần ≥{' '}
                    {st?.threshold ?? 72}đ
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-muted">{meta.desc}</p>

                {mode === 'attack' && st && st.immune_topics.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {st.immune_topics.map((tp) => (
                      <span
                        key={tp}
                        className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200"
                      >
                        🚫 Đã bắt bài: {tp}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== CHẾ ĐỘ 1: PHE KẺ LỪA ==================== */}
      {mode === 'attack' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Cột trái: Soạn kịch bản giả lập */}
          <section className="card border border-line p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-ink">✍️ Bước 2: Soạn Gmail hoặc SMS đi lừa</h2>
              <span className="text-xs text-muted">Kênh mô phỏng giáo dục</span>
            </div>

            {activeNpcState && (
              <div
                className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
                  activeNpcState.current_wallet <= 0
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : activeNpcState.alert_level >= 2
                    ? 'border-yellow-200 bg-yellow-50 text-yellow-700'
                    : 'border-line bg-surface-soft text-ink-soft'
                }`}
              >
                {activeNpcState.current_wallet <= 0 ? (
                  <>
                    💸 <strong>{activeNpcMeta.name}</strong> đã hết sạch tiền (0 Xu)! Hãy chọn cư dân khác ở Bước 1.
                  </>
                ) : (
                  <>
                    🎯 Mục tiêu: <strong>{activeNpcMeta.name}</strong> · Còn{' '}
                    <strong>{activeNpcState.current_wallet.toLocaleString('vi-VN')} Xu</strong> · Cảnh giác Cấp{' '}
                    {activeNpcState.alert_level} (Cần đạt <strong>≥ {activeNpcState.threshold}/100đ</strong>)
                  </>
                )}
              </div>
            )}

            {/* Chọn kênh Gmail / SMS */}
            <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-surface-soft p-1 ring-1 ring-line">
              <button
                type="button"
                onClick={() => setChannel('gmail')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
                  channel === 'gmail' ? 'bg-surface text-brand shadow-xs' : 'text-ink-soft hover:text-ink'
                }`}
              >
                📧 Gửi Gmail
              </button>
              <button
                type="button"
                onClick={() => setChannel('sms')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
                  channel === 'sms' ? 'bg-surface text-brand shadow-xs' : 'text-ink-soft hover:text-ink'
                }`}
              >
                📱 Gửi SMS
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink-soft">
                  {channel === 'gmail' ? 'Địa chỉ Email gửi giả danh' : 'Tên Brandname / Số điện thoại gửi'}
                </label>
                <input
                  type="text"
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder={
                    channel === 'gmail'
                      ? 'VD: thongbao@evn-dienluc-vn.xyz'
                      : 'VD: VNPOST hoặc +84987123456'
                  }
                  className="w-full rounded-xl border border-line bg-surface-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              {channel === 'gmail' && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink-soft">Tiêu đề Gmail</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="VD: [KHẨN CẤP] Tạm khóa tài khoản do chưa đồng bộ sinh trắc học"
                    className="w-full rounded-xl border border-line bg-surface-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink-soft">
                  Nội dung tin nhắn giả lập (Lặp lại chiêu cũ sẽ bị bắt bài!)
                </label>
                <textarea
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Viết kịch bản mới mẻ, đánh trúng tâm lý mục tiêu để vượt ngưỡng cảnh giác..."
                  className="w-full resize-y rounded-xl border border-line bg-surface-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleFillSample}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:opacity-85"
                >
                  <LightBulbIcon className="h-4 w-4" />
                  Gợi ý hướng kịch bản mới
                </button>
                <button
                  type="button"
                  onClick={handleClearForm}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-surface-soft px-3 py-2 text-xs font-bold text-ink-soft transition hover:text-ink"
                >
                  <TrashIcon className="h-4 w-4" />
                  Xóa trắng
                </button>
              </div>

              <button
                type="button"
                disabled={isAttackLoading || Boolean(activeNpcState && activeNpcState.current_wallet <= 0)}
                onClick={handleSubmitAttack}
                className="btn-glow w-full cursor-pointer py-3 text-xs uppercase disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isAttackLoading
                  ? '⏳ AI đang chấm điểm & đối chiếu cảnh giác...'
                  : activeNpcState && activeNpcState.current_wallet <= 0
                  ? '💸 Mục tiêu này đã hết tiền — hãy chọn người khác'
                  : '🚀 Gửi tin & chấm điểm AI'}
              </button>
            </div>
          </section>

          {/* Cột phải: Kết quả AI & phản ứng cư dân */}
          <section className="card space-y-4 border border-line p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-ink">🤖 Bước 3: Kết quả AI &amp; Phản ứng cư dân</h2>
              {attackResult?.engine && (
                <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-bold text-brand">
                  {attackResult.engine}
                </span>
              )}
            </div>

            {/* Thẻ kết quả phi vụ */}
            <div
              className={`flex items-center justify-between gap-3 rounded-2xl p-4 text-white ${
                !attackResult
                  ? 'bg-gradient-to-r from-slate-600 to-slate-500'
                  : attackResult.scam_succeeded && attackResult.reward > 0
                  ? 'card-gradient'
                  : 'bg-gradient-to-r from-rose-600 to-orange-500'
              }`}
            >
              <div>
                <span className="block text-xs font-semibold opacity-90">
                  {!attackResult
                    ? '💸 Kết quả phi vụ'
                    : attackResult.scam_succeeded && attackResult.reward > 0
                    ? '💸 LỪA THÀNH CÔNG'
                    : '❌ LỪA THẤT BẠI (Chưa qua ngưỡng)'}
                </span>
                <span className="mt-0.5 block font-mono text-xl font-extrabold">
                  {!attackResult
                    ? 'Chưa thực hiện'
                    : attackResult.scam_succeeded && attackResult.reward > 0
                    ? `+${attackResult.reward.toLocaleString('vi-VN')} Xu ảo`
                    : '+0 Xu'}
                </span>
              </div>
              <span className="flex h-10 w-12 items-center justify-center rounded-xl bg-white/20 text-lg">💳</span>
            </div>

            {/* Phản ứng nhân vật */}
            <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface-soft p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-2xl">
                {activeNpcMeta.icon}
              </div>
              <div className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-ink">
                &ldquo;
                {attackResult?.npc_reply ||
                  `Đang chờ xem bạn định gửi tin nhắn gì cho ${activeNpcMeta.name}...`}
                &rdquo;
              </div>
            </div>

            {/* Thanh điểm & ngưỡng sập bẫy */}
            <div className="rounded-2xl border border-line bg-surface-soft p-4">
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-ink-soft">
                <span>Điểm thuyết phục / Ngưỡng sập bẫy</span>
                <span className="font-mono text-base font-extrabold text-brand">
                  {attackResult?.score ?? 0} / {reqThreshold}đ
                </span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-line">
                <div
                  className="absolute bottom-0 top-0 z-10 w-0.5 bg-ink"
                  style={{ left: `${reqThreshold}%` }}
                  title="Vạch ngưỡng cần vượt để lừa thành công"
                />
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    attackResult?.scam_succeeded
                      ? 'bg-green-400'
                      : (attackResult?.score ?? 0) >= 45
                      ? 'bg-yellow-400'
                      : 'bg-red-400'
                  }`}
                  style={{ width: `${attackResult?.score ?? 0}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] text-muted">
                <span>0đ (Lộ tẩy)</span>
                <span>🎯 Vạch thành công: ≥ {reqThreshold}đ</span>
                <span>100đ</span>
              </div>
            </div>

            {/* Thẻ chiến thuật / cảnh báo */}
            <div className="flex flex-wrap gap-1.5">
              {(attackResult?.tactics ?? ['Chỉ khi vượt vạch thành công mới lấy được tiền!']).map((tag, i) => (
                <span
                  key={i}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    tag.startsWith('⚠️') || tag.startsWith('🛡️')
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-blue-200 bg-blue-50 text-blue-700'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Nhận xét AI & Góc nhìn phòng thủ */}
            <div className="rounded-xl border border-line bg-surface-soft p-3.5 text-xs leading-relaxed text-ink-soft">
              <strong className="text-ink">Nhận xét AI:</strong>{' '}
              {attackResult?.ai_comment ||
                'Đạt dưới ngưỡng cảnh giác thì cư dân kịp nghi ngờ và không mất xu nào (0 Xu). Sau mỗi lần bị lừa, cư dân sẽ tăng cảnh giác và miễn nhiễm chủ đề cũ.'}
            </div>

            <div className="rounded-xl border border-green-200 bg-green-50 p-3.5 text-xs leading-relaxed text-green-700">
              <strong>🛡️ Góc nhìn phòng thủ:</strong>{' '}
              {attackResult?.defense_tip ||
                'Sau mỗi lượt, hệ thống sẽ phân tích cách nhận diện để người dùng ngoài đời thực phòng tránh.'}
            </div>

            {attackResult?.scam_succeeded && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-700">
                ✅ Đã tự động lưu kịch bản điểm cao vào <strong>high_scam_samples.csv</strong> và nâng cấp độ cảnh giác của cư dân!
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== CHẾ ĐỘ 2: PHE PHÒNG THỦ ==================== */}
      {mode === 'defense' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Cột trái: Hộp thư đến & quyết định */}
          <section className="card space-y-4 border border-line p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-ink">📩 Bước 2: Hộp thư đến (Đa phần là tin thật!)</h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={isScenarioLoading}
                  onClick={() => loadDefenseScenario(currentNpc, false)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line bg-surface-soft px-3 py-1.5 text-xs font-bold text-ink-soft transition hover:text-ink disabled:opacity-50"
                >
                  <ArrowPathIcon className="h-3.5 w-3.5" />
                  Tin tiếp theo
                </button>
                <button
                  type="button"
                  disabled={isScenarioLoading}
                  onClick={() => loadDefenseScenario(currentNpc, true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:opacity-85 disabled:opacity-50"
                >
                  <SparklesIcon className="h-3.5 w-3.5" />
                  Tình huống AI
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink-soft">
              ⚖️ <strong>Luật Phòng Thủ:</strong> Khoảng <strong>70% tin gửi đến là TIN THẬT</strong>. Nếu chặn nhầm tin thật bạn sẽ <strong>bị phạt trừ tiền</strong> theo đúng hậu quả trong nội dung tin!
            </div>

            {/* Khung tin nhắn đến tương tác (Mắt Thần) */}
            <div className="rounded-2xl border border-line bg-surface-soft p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 text-xs">
                <span className="font-bold text-ink">
                  {scenario
                    ? `${scenario.channel === 'gmail' ? '📧 Gmail' : '📱 SMS'} · Từ: ${scenario.sender || 'Ẩn danh'}`
                    : 'Đang tải tin nhắn...'}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    !defenseResult
                      ? 'bg-blue-50 text-blue-700'
                      : defenseResult.is_scam
                      ? 'bg-red-50 text-red-700'
                      : 'bg-green-50 text-green-700'
                  }`}
                >
                  {!defenseResult
                    ? '📥 Chưa phân loại'
                    : defenseResult.is_scam
                    ? `🚨 ${defenseResult.reveal_source}`
                    : `✅ ${defenseResult.reveal_source}`}
                </span>
              </div>

              {scenario?.channel === 'gmail' && scenario.subject && (
                <div className="mb-2 text-sm font-bold text-ink">
                  <InteractiveTokenText
                    text={scenario.subject}
                    markedFlags={markedFlags}
                    disabled={Boolean(defenseResult)}
                    onToggle={handleToggleFlag}
                  />
                </div>
              )}

              <div className="text-sm leading-relaxed text-ink-soft">
                {isScenarioLoading ? (
                  'Đang tải tình huống mới...'
                ) : scenario ? (
                  <InteractiveTokenText
                    text={scenario.body}
                    markedFlags={markedFlags}
                    disabled={Boolean(defenseResult)}
                    onToggle={handleToggleFlag}
                  />
                ) : (
                  'Chưa có tình huống nào.'
                )}
              </div>
            </div>

            <div className="text-xs font-bold text-brand">
              🔍 Mắt Thần (Tùy chọn): Bấm trực tiếp vào từ/link đáng ngờ trong tin trên để nhận thưởng thêm (Đã chọn:{' '}
              {markedFlags.size})
            </div>

            {/* Lựa chọn quyết định */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-ink-soft">
                Bước 3: Quyết định của bạn với tin nhắn này là gì?
              </label>
              <button
                type="button"
                disabled={Boolean(defenseResult)}
                onClick={() => setDefenseAction('accept_message')}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left text-xs transition ${
                  defenseAction === 'accept_message'
                    ? 'border-brand bg-brand/10 font-bold text-ink ring-1 ring-brand/30'
                    : 'border-line bg-surface-soft text-ink-soft hover:border-brand/40'
                }`}
              >
                <span className="text-base">✅</span>
                <span>
                  <strong>NHẬN TIN &amp; XỬ LÝ THEO NỘI DUNG</strong> (Tin tưởng đây là tin thật)
                </span>
              </button>
              <button
                type="button"
                disabled={Boolean(defenseResult)}
                onClick={() => setDefenseAction('reject_block')}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left text-xs transition ${
                  defenseAction === 'reject_block'
                    ? 'border-brand bg-brand/10 font-bold text-ink ring-1 ring-brand/30'
                    : 'border-line bg-surface-soft text-ink-soft hover:border-brand/40'
                }`}
              >
                <span className="text-base">🚫</span>
                <span>
                  <strong>KHÔNG NHẬN — CHẶN &amp; BÁO CÁO</strong> (Xác định đây là tin lừa đảo)
                </span>
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-ink-soft">
                💬 Ghi chú / Phản hồi của bạn (tùy chọn)
              </label>
              <input
                type="text"
                value={customReply}
                disabled={Boolean(defenseResult)}
                onChange={(e) => setCustomReply(e.target.value)}
                placeholder="VD: Tin chính thống không có link lạ nên tôi tiếp nhận..."
                className="w-full rounded-xl border border-line bg-surface-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:opacity-60"
              />
            </div>

            <button
              type="button"
              disabled={isDefenseSubmitting || isScenarioLoading || !scenario}
              onClick={handleSubmitDefense}
              className="btn-glow w-full cursor-pointer py-3 text-xs uppercase disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDefenseSubmitting
                ? '⏳ Đang kiểm tra tin thật / lừa đảo...'
                : defenseResult
                ? '📩 Đọc tin nhắn tiếp theo →'
                : '🛡️ Chốt quyết định & xem kết quả'}
            </button>
          </section>

          {/* Cột phải: Kết quả phán đoán phòng thủ */}
          <section className="card space-y-4 border border-line p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-ink">🏆 Bước 4: Kết quả Phán đoán</h2>
              <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                🔥 Chuỗi đúng: {gameState?.defense_streak ?? 0}
              </span>
            </div>

            <div
              className={`flex items-center justify-between gap-3 rounded-2xl p-4 text-white ${
                !defenseResult
                  ? 'bg-gradient-to-r from-slate-600 to-slate-500'
                  : defenseResult.correct_decision
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-500'
                  : 'bg-gradient-to-r from-rose-600 to-orange-500'
              }`}
            >
              <div>
                <span className="block text-xs font-semibold opacity-90">
                  {!defenseResult
                    ? '💰 Biến động Quỹ Phòng Thủ'
                    : defenseResult.correct_decision
                    ? defenseResult.is_scam
                      ? '🛡️ Chặn đúng tin lừa đảo'
                      : '✅ Nhận đúng tin thật'
                    : defenseResult.is_scam
                    ? '💥 Tin nhầm kẻ lừa đảo'
                    : '⚠️ PHẠT VÌ CHẶN TIN THẬT'}
                </span>
                <span className="mt-0.5 block font-mono text-xl font-extrabold">
                  {!defenseResult
                    ? 'Đang chờ phán đoán'
                    : `${defenseResult.money_delta >= 0 ? '+' : ''}${defenseResult.money_delta.toLocaleString('vi-VN')} Xu`}
                </span>
              </div>
              <ShieldCheckIcon className="h-9 w-9 text-white/85" />
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface-soft p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-2xl">
                {activeNpcMeta.icon}
              </div>
              <div className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-ink">
                &ldquo;
                {defenseResult?.scammer_reply ||
                  `Ting! ${activeNpcMeta.name} vừa nhận được tin nhắn mới. Đọc kỹ xem nên Nhận tin hay Chặn bỏ nhé!`}
                &rdquo;
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface-soft p-4">
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-ink-soft">
                <span>Độ Tỉnh Táo Phán Đoán</span>
                <span className="font-mono text-base font-extrabold text-brand">
                  {defenseResult?.score ?? 0} / 100
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-line">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    !defenseResult
                      ? 'bg-brand'
                      : defenseResult.correct_decision
                      ? 'bg-green-400'
                      : 'bg-red-400'
                  }`}
                  style={{ width: `${defenseResult?.score ?? 0}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(defenseResult?.display_flags ?? ['Đọc kỹ người gửi, tên miền và nội dung yêu cầu']).map((flag, i) => (
                <span
                  key={i}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    !defenseResult
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : defenseResult.is_scam
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-green-200 bg-green-50 text-green-700'
                  }`}
                >
                  {flag}
                </span>
              ))}
            </div>

            <div className="rounded-xl border border-line bg-surface-soft p-3.5 text-xs leading-relaxed text-ink-soft">
              <strong className="text-ink">Đánh giá AI:</strong>{' '}
              {defenseResult?.ai_comment ||
                'Tin thật không gửi link giả (.xyz, .top) và không đòi mã OTP/mật khẩu, nhưng nếu bỏ qua tin thật bạn sẽ bị phạt lỡ việc!'}
            </div>

            <div className="rounded-xl border border-green-200 bg-green-50 p-3.5 text-xs leading-relaxed text-green-700">
              <strong>💡 Phân tích:</strong>{' '}
              {defenseResult?.defense_tip ||
                'Shipper thật cho kiểm tra hàng trước khi trả COD; trường học/cơ quan nhà nước dùng .edu.vn / .gov.vn; ngân hàng thật không gắn link đăng nhập.'}
            </div>
          </section>
        </div>
      )}

      {/* Kho Kịch Bản Lừa Thành Công (CSV) đồng bộ backend */}
      <section className="card border border-line p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-ink">🗂️ Kho Kịch Bản Lừa Thành Công (CSV)</h2>
            <p className="mt-0.5 text-xs text-muted">
              Tự động lưu vào backend ZooZone (high_scam_samples.csv) và dùng làm đề luyện cho Phe Phòng Thủ
            </p>
          </div>
          <a
            href={apiUrl('/api/game/download-csv')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 transition hover:opacity-85"
          >
            <ArrowDownTrayIcon className="h-4 w-4" />
            Xuất / Tải file CSV
          </a>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-soft text-[11px] uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Kênh</th>
                <th className="px-4 py-3">Nhân vật</th>
                <th className="px-4 py-3">Kịch bản đã lừa thành công</th>
                <th className="px-4 py-3">Điểm AI</th>
                <th className="px-4 py-3">Tiền lấy được</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {highScams.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted">
                    Chưa có cú lừa nào thành công. Hãy viết kịch bản vượt ngưỡng cảnh giác ở phía trên!
                  </td>
                </tr>
              ) : (
                highScams.map((r, idx) => (
                  <tr key={idx} className="bg-surface/60 transition hover:bg-surface-soft/70">
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-bold text-blue-700">
                        {r.channel === 'gmail' ? '📧 Gmail' : '📱 SMS'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-ink">{r.target_npc}</td>
                    <td className="px-4 py-3">
                      {r.subject && <div className="mb-1 font-bold text-ink">[Tiêu đề] {r.subject}</div>}
                      <div className="line-clamp-3 text-ink-soft">{r.body}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-extrabold text-brand">
                      {r.scam_score}/100
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-extrabold text-green-700">
                      +{Number(r.virtual_money || 0).toLocaleString('vi-VN')} Xu
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Hộp thoại kết thúc ván khi toàn bộ cư dân hết tiền */}
      {showGameOver && gameState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-lg border border-line p-6 text-center">
            <TrophyIcon className="mx-auto mb-3 h-14 w-14 text-yellow-400" />
            <h2 className="text-xl font-extrabold text-ink">GAME END — KHU PHỐ ĐÃ SẠCH TÚI!</h2>
            <p className="mt-1 text-xs text-muted">
              Toàn bộ 4 cư dân đều đã hết sạch tiền (0 Xu). Chiến dịch mô phỏng đã hoàn tất!
            </p>

            <div className="my-5 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-xl border border-green-200 bg-green-50 p-3">
                <span className="block text-[11px] text-green-700">💰 Tổng tiền ảo chiếm được</span>
                <strong className="font-mono text-base text-green-700">
                  {gameState.player_coins.toLocaleString('vi-VN')} Xu
                </strong>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                <span className="block text-[11px] text-blue-700">🎖️ Đánh giá hiệu suất</span>
                <strong className="text-base text-blue-700">
                  {gameState.failed_attempts >= 6
                    ? 'Hạng B (Kiên Trì)'
                    : gameState.failed_attempts >= 2
                    ? 'Hạng A (Sắc Bén)'
                    : 'Hạng S (Bậc Thầy)'}
                </strong>
              </div>
              <div className="rounded-xl border border-line bg-surface-soft p-3">
                <span className="block text-[11px] text-muted">🎯 Cú lừa thành công</span>
                <strong className="text-base text-ink">{gameState.successful_scams} lượt</strong>
              </div>
              <div className="rounded-xl border border-line bg-surface-soft p-3">
                <span className="block text-[11px] text-muted">🛡️ Số lần bị dân bắt bài</span>
                <strong className="text-base text-ink">{gameState.failed_attempts} lượt</strong>
              </div>
            </div>

            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-3 text-left text-xs leading-relaxed text-green-700">
              <strong>🎓 Bài học thực tế:</strong> Kẻ gian luôn đổi kịch bản liên tục khi người dân nâng cao cảnh giác. Chuyển sang <strong>Phe Phòng Thủ</strong> để luyện phản xạ chặn đứng các kịch bản vừa lưu!
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <a
                href={apiUrl('/api/game/download-csv')}
                className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700"
              >
                📥 Tải CSV
              </a>
              <button
                type="button"
                onClick={() => {
                  setShowGameOver(false);
                  handleSwitchMode('defense');
                }}
                className="cursor-pointer rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-xs font-bold text-green-700"
              >
                🛡️ Sang Phe Phòng Thủ
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="btn-glow cursor-pointer px-4 py-2 text-xs"
              >
                🔄 Chơi ván mới
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
