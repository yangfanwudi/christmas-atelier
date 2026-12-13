import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Gift,
  KeyRound,
  Lock,
  Music,
  Palette,
  Printer,
  Share2,
  Snowflake,
  Sparkles,
  Trash2,
  TreePine,
  X,
} from 'lucide-react';
import {
  HINT_PRESETS,
  MELODY_OPTIONS,
  ORNAMENTS,
  THEMES,
  getOrnament,
  type MelodyId,
  type OrnamentCategory,
  type TreeTheme,
} from '../lib/ornaments';
import {
  deleteOrnament,
  fetchTreeRoom,
  getOwnedTrees,
  getOwnerToken,
  hangOrnament,
  peekOrnament,
  saveClaimedToken,
  updateTreeSettings,
  type OrnamentItem,
  type TreeRoomResponse,
} from '../lib/treeApi';
import { generateInvitePoster, generateReportPoster } from '../lib/posterGenerator';
import { audioEngine } from '../lib/audioEngine';

function formatCountdown(targetIso: string) {
  const diff = Math.max(0, Date.parse(targetIso) - Date.now());
  if (diff <= 0) return '已解锁拆封 ✨';
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  if (d > 0) return `${d}天 ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getGrowthStage(count: number, isFireplace: boolean) {
  if (count >= 10) return { lv: 'Lv.4', label: isFireplace ? '壁炉狂欢夜 ✨' : '满树星雪盛放 ✨' };
  if (count >= 6) return { lv: 'Lv.3', label: isFireplace ? '冬青花环点亮' : '树顶大金星加冕' };
  if (count >= 3) return { lv: 'Lv.2', label: '暖黄串灯已亮起' };
  return { lv: 'Lv.1', label: isFireplace ? '空荡荡的铜挂钩' : '有点秃的小树苗' };
}

export function TreeRoomPage() {
  const { id = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [data, setData] = useState<TreeRoomResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [countdownText, setCountdownText] = useState('');
  const [toast, setToast] = useState('');

  // Modals
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedOrnament, setSelectedOrnament] = useState<OrnamentItem | null>(null);
  const [postHangInfo, setPostHangInfo] = useState<{
    ornamentType: string;
    unlockedTicket: boolean;
  } | null>(null);
  const [posterModal, setPosterModal] = useState<{ title: string; url: string; filename: string } | null>(null);
  const [posterBusy, setPosterBusy] = useState(false);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);
  const [peeking, setPeeking] = useState(false);

  // Composer form state
  const [ornCategory, setOrnCategory] = useState<OrnamentCategory>('quirky');
  const [pickedOrnType, setPickedOrnType] = useState('sweetpotato');
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [senderName, setSenderName] = useState('');
  const [hint, setHint] = useState('');
  const [melody, setMelody] = useState<MelodyId>('silent_night');
  const [isPublicAfterUnlock, setIsPublicAfterUnlock] = useState(false);
  const [attachMyTree, setAttachMyTree] = useState(false);
  const [hanging, setHanging] = useState(false);
  const [formErr, setFormErr] = useState('');

  const myOtherTree = useMemo(
    () => getOwnedTrees().find((t) => t.id !== id) || null,
    [id]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2800);
  }, []);

  // Support restoring owner identity via ?claim=<ownerToken> magic link
  const loadRoom = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const claimToken = searchParams.get('claim');
      if (claimToken) {
        saveClaimedToken(id, claimToken);
        const next = new URLSearchParams(searchParams);
        next.delete('claim');
        setSearchParams(next, { replace: true });
      }
      const room = await fetchTreeRoom(id, claimToken || undefined);
      setData(room);
      if (room.isOwner && claimToken) {
        saveClaimedToken(id, claimToken, {
          ownerName: room.tree.ownerName,
          title: room.tree.title,
          theme: room.tree.theme,
        });
        showToast('🔑 树主身份已同步到这台设备！');
      }
      if (searchParams.get('justCreated') === '1') {
        const next = new URLSearchParams(searchParams);
        next.delete('justCreated');
        setSearchParams(next, { replace: true });
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 }, colors: ['#f7d683', '#c63b32', '#faf3e6'] });
        showToast('🎄 领树成功！快生成邀请海报发朋友圈/群里摇人吧～');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载圣诞树失败');
    } finally {
      setLoading(false);
    }
  }, [id, searchParams, setSearchParams, showToast]);

  useEffect(() => {
    void loadRoom();
  }, [loadRoom]);

  useEffect(() => {
    if (!data?.tree.unlockAt) return;
    const tick = () => setCountdownText(formatCountdown(data.tree.unlockAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [data?.tree.unlockAt]);

  const shareUrl = `${window.location.origin}/tree/${id}`;

  const copyText = async (text: string, okMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
    } catch {
      window.prompt('长按复制下面链接：', text);
    }
  };

  const handleOpenPoster = async (kind: 'invite' | 'report') => {
    if (!data) return;
    setPosterBusy(true);
    try {
      const url =
        kind === 'invite'
          ? await generateInvitePoster(data.tree, data.ornaments, shareUrl, data.peekThreshold)
          : await generateReportPoster(data.tree, data.ornaments, shareUrl);
      setPosterModal({
        title: kind === 'invite' ? '9:16 微信朋友圈 / 群聊邀请海报' : '2026 圣诞收获成分战报卡',
        url,
        filename: `${data.tree.ownerName}-${kind === 'invite' ? '圣诞树邀请海报' : '2026圣诞战报'}.png`,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : '海报生成失败');
    } finally {
      setPosterBusy(false);
    }
  };

  const handleHangSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setFormErr('写一句悄悄话再挂上去吧 ✨');
      return;
    }
    setFormErr('');
    setHanging(true);
    try {
      const res = await hangOrnament(id, {
        ornamentType: pickedOrnType,
        senderName: isAnonymous ? '神秘圣诞老人' : senderName.trim() || '一位朋友',
        isAnonymous,
        hint: hint.trim(),
        message: message.trim(),
        melody,
        replyTreeId: attachMyTree && myOtherTree ? myOtherTree.id : '',
        isPublicAfterUnlock,
      });
      audioEngine.playShakeChime();
      confetti({
        particleCount: 85,
        spread: 80,
        origin: { y: 0.62 },
        colors: ['#f7d683', '#c63b32', '#2f855a', '#faf3e6'],
      });
      setComposerOpen(false);
      setMessage('');
      setHint('');
      await loadRoom();
      // Jump to page containing newly hung ornament
      if (data) {
        const themeMeta = THEMES[data.tree.theme] ?? THEMES.pine;
        setPage(Math.floor(res.slotIndex / themeMeta.pageSize));
      }
      setPostHangInfo({
        ornamentType: pickedOrnType,
        unlockedTicket: res.unlockedNewPeekTicket,
      });
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : '挂件发送失败');
    } finally {
      setHanging(false);
    }
  };

  const handlePeek = async (orn: OrnamentItem) => {
    setPeeking(true);
    try {
      const res = await peekOrnament(id, orn.id);
      audioEngine.playUnwrapChime();
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.55 }, colors: ['#f7d683', '#c63b32', '#faf3e6'] });
      await loadRoom();
      setSelectedOrnament({
        ...orn,
        isPeeked: true,
        canReveal: true,
        message: res.message,
        replyTreeId: res.replyTreeId,
      });
      showToast('✨ 提前剧透拆封成功！');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '拆封失败');
    } finally {
      setPeeking(false);
    }
  };

  const handleDelete = async (orn: OrnamentItem) => {
    if (!window.confirm('确定要从树上移除这枚挂件吗？移除后不可恢复。')) return;
    try {
      await deleteOrnament(id, orn.id);
      setSelectedOrnament(null);
      await loadRoom();
      showToast('已移除该挂件');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '移除失败');
    }
  };

  const handleThemeSwitch = async (nextTheme: TreeTheme) => {
    if (!data || !data.isOwner) return;
    try {
      await updateTreeSettings(id, { theme: nextTheme });
      setThemeDrawerOpen(false);
      setPage(0);
      await loadRoom();
      showToast(`已切换为「${THEMES[nextTheme].name}」`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '切换主题失败');
    }
  };

  if (loading) {
    return (
      <main className="relative z-20 flex min-h-[70vh] items-center justify-center px-4">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-[#e2b055]/30 border-t-[#f7d683]" />
          <p className="mt-4 text-sm text-[#faf3e6]/75">正在推开冬日阁楼的木门…</p>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="relative z-20 mx-auto max-w-lg px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <TreePine className="mx-auto h-12 w-12 text-[#e2b055]" />
          <h1 className="mt-4 text-xl font-bold text-[#faf3e6]">{error || '圣诞树走丢啦'}</h1>
          <p className="mt-2 text-sm text-[#faf3e6]/70">
            可能是链接不完整，或者你可以 5 秒领一棵属于自己的圣诞树！
          </p>
          <Link to="/tree" className="wax-btn mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">
            <span>去领一棵我的圣诞树</span>
          </Link>
        </div>
      </main>
    );
  }

  const themeMeta = THEMES[data.tree.theme] ?? THEMES.pine;
  const total = data.ornaments.length;
  const pageCount = Math.max(1, Math.ceil(total / themeMeta.pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageOrnaments = data.ornaments.slice(
    safePage * themeMeta.pageSize,
    (safePage + 1) * themeMeta.pageSize
  );
  const growth = getGrowthStage(total, themeMeta.isFireplace);
  const progressMod = total % data.peekThreshold;
  const needForNextPeek = data.peekThreshold - progressMod;
  const filteredPickerOrns = ORNAMENTS.filter((o) => o.category === ornCategory);

  return (
    <div
      className="relative z-20 min-h-[calc(100vh-56px)] pb-24 transition-colors duration-700"
      style={{ backgroundColor: themeMeta.bgColor }}
    >
      {/* Floating Toast */}
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full border border-[#e2b055]/60 bg-[#0b1b15]/95 px-4 py-2 text-xs font-medium text-[#f7d683] shadow-2xl backdrop-blur-md">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-4xl px-4 pt-5 sm:px-6 sm:pt-8">
        {/* Demo Banner */}
        {data.tree.isDemo && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e2b055]/40 bg-[#e2b055]/15 px-4 py-2.5 text-xs text-[#f7d683]">
            <span>✨ 你正在逛「工坊示范树」——点击挂件可预览拆封与锁定线索效果！</span>
            <Link to="/tree" className="rounded-full bg-[#c63b32] px-3 py-1 font-semibold text-[#faf3e6]">
              5 秒领我自己的树 →
            </Link>
          </div>
        )}

        {/* Top Header + Viral Status Bar */}
        <div className="flex flex-col items-center text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-[#e2b055]/35 bg-black/30 px-3 py-1 text-xs text-[#f7d683]">
              {growth.lv} · {growth.label}
            </span>
            <span className="font-mono-retro rounded-full border border-white/15 bg-black/30 px-3 py-1 text-xs text-[#faf3e6]/85">
              {data.isUnlocked ? '✨ 全部拆封' : `🔒 ${countdownText}`}
            </span>
            {data.isOwner && (
              <span className="rounded-full bg-[#c63b32]/90 px-2.5 py-1 text-[11px] font-semibold text-[#faf3e6]">
                👑 树主视角
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-bold text-[#faf3e6] sm:text-3xl">
            {data.tree.title}
          </h1>
          <p className="mt-1 text-xs text-[#faf3e6]/70 sm:text-sm">
            已有 <strong className="text-[#f7d683]">{total}</strong> 位朋友挂上了圣诞挂件与悄悄话
            {!data.isUnlocked && ' · 点击挂件可查看神秘线索或提前拆封'}
          </p>
        </div>

        {/* Main Grid: Interactive Tree Stage + Right Control Rail */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          {/* Interactive 3:4 Storybook Tree / Fireplace Stage */}
          <div className="lg:col-span-7">
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[460px] overflow-hidden rounded-[28px] border border-[#e2b055]/35 shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
              <img
                src={themeMeta.image}
                alt={themeMeta.name}
                className="h-full w-full object-cover select-none"
              />

              {/* Lv.2 Twinkling Fairy Light Orbs (>= 3 ornaments) */}
              {total >= 3 && (
                <div className="pointer-events-none absolute inset-0">
                  {(themeMeta.isFireplace
                    ? [
                        { x: 22, y: 29 }, { x: 35, y: 31 }, { x: 48, y: 30 },
                        { x: 62, y: 31 }, { x: 76, y: 29 },
                      ]
                    : [
                        { x: 46, y: 22 }, { x: 56, y: 31 }, { x: 37, y: 42 },
                        { x: 64, y: 46 }, { x: 32, y: 57 }, { x: 54, y: 58 },
                        { x: 70, y: 60 }, { x: 42, y: 71 },
                      ]
                  ).map((pt, i) => (
                    <span
                      key={i}
                      className="animate-twinkle absolute h-2.5 w-2.5 rounded-full bg-[#ffe8a3] shadow-[0_0_12px_4px_rgba(247,214,131,0.85)]"
                      style={{
                        left: `${pt.x}%`,
                        top: `${pt.y}%`,
                        animationDelay: `${i * 0.35}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Lv.3 Glowing Star Topper (>= 6 ornaments on trees) */}
              {!themeMeta.isFireplace && total >= 6 && (
                <img
                  src="/assets/ornaments/goldstar.png"
                  alt="树顶之星"
                  className="animate-star-pulse pointer-events-none absolute left-1/2 top-[9.5%] h-14 w-14 object-contain sm:h-16 sm:w-16"
                />
              )}

              {/* Empty state playful callout */}
              {total === 0 && (
                <div className="absolute inset-x-6 bottom-6 rounded-2xl border border-[#e2b055]/35 bg-[#0b1b15]/85 p-3.5 text-center backdrop-blur-md">
                  <p className="text-xs font-medium text-[#f7d683]">
                    {data.isOwner
                      ? '这棵树还有点秃！快点下方「生成邀请海报」发朋友圈摇朋友来装饰 🎄'
                      : `快来成为第一位装饰 ${data.tree.ownerName} 圣诞树的朋友吧！`}
                  </p>
                </div>
              )}

              {/* Hung Ornaments */}
              {pageOrnaments.map((orn, idx) => {
                const slot = themeMeta.slots[idx % themeMeta.slots.length];
                const def = getOrnament(orn.ornamentType);
                const revealed = orn.canReveal;
                return (
                  <button
                    key={orn.id}
                    type="button"
                    onClick={() => {
                      setSelectedOrnament(orn);
                      if (revealed) {
                        audioEngine.playSnippet(orn.melody);
                      } else {
                        audioEngine.playShakeChime();
                      }
                    }}
                    className={`group absolute z-10 flex flex-col items-center focus:outline-none ${
                      themeMeta.isFireplace ? 'animate-sway-hook' : 'animate-sway'
                    }`}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      animationDelay: `${slot.delay}s`,
                    }}
                    title={`${def.name} · 来自 ${orn.senderName}`}
                  >
                    <div className="relative">
                      <img
                        src={def.image}
                        alt={def.name}
                        className={`object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-120 ${
                          themeMeta.isFireplace
                            ? 'h-10 w-10 sm:h-[52px] sm:w-[52px]'
                            : 'h-10 w-10 sm:h-[58px] sm:w-[58px]'
                        }`}
                      />
                      <span
                        className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] shadow sm:h-5 sm:w-5 sm:text-[10px] ${
                          revealed
                            ? 'bg-[#f7d683] text-[#1f140c]'
                            : 'bg-[#0b1b15]/90 text-[#f7d683] ring-1 ring-[#e2b055]/60'
                        }`}
                      >
                        {revealed ? '✨' : '🔒'}
                      </span>
                    </div>
                    <span
                      className={`mt-0.5 truncate rounded-full bg-black/75 px-1.5 py-0.5 text-[9px] font-medium text-[#faf3e6] backdrop-blur-sm transition group-hover:bg-[#c63b32] sm:text-[10px] ${
                        themeMeta.isFireplace ? 'max-w-[46px] sm:max-w-[54px]' : 'max-w-[52px] sm:max-w-[66px]'
                      }`}
                    >
                      {orn.senderName}
                    </span>
                  </button>
                );
              })}

              {/* Pagination Overlay (when > 1 page) */}
              {pageCount > 1 && (
                <div className="absolute inset-x-4 bottom-3.5 z-20 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e2b055]/45 bg-[#0b1b15]/85 text-[#f7d683] backdrop-blur disabled:opacity-35"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono-retro rounded-full border border-white/15 bg-[#0b1b15]/85 px-3 py-1 text-xs text-[#faf3e6] backdrop-blur">
                    第 {safePage + 1} / {pageCount} 页
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= pageCount - 1}
                    onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e2b055]/45 bg-[#0b1b15]/85 text-[#f7d683] backdrop-blur disabled:opacity-35"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Action & Viral Progress Panel */}
          <div className="space-y-4 lg:col-span-5">
            {/* Primary Action Card */}
            <div className="glass-panel rounded-3xl p-5">
              {!data.isOwner ? (
                <>
                  <h2 className="text-lg font-bold text-[#faf3e6]">
                    {data.tree.isDemo
                      ? '喜欢这棵圣诞树吗？'
                      : `给 ${data.tree.ownerName} 挂一枚怪奇挂件`}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#faf3e6]/75">
                    {data.tree.isDemo
                      ? '点树上的烤红薯和铜铃铛可以直接看拆封信纸，点其他挂件体验神秘线索！'
                      : '不用注册，20 秒挑一枚烤红薯 / 摸鱼鱼 / 冰美式留一句悄悄话，还可以附带神秘线索钓足 TA 的胃口！'}
                  </p>
                  <div className="mt-4 flex flex-col gap-2.5">
                    {!data.tree.isDemo ? (
                      <button
                        type="button"
                        onClick={() => setComposerOpen(true)}
                        className="wax-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold"
                      >
                        <Gift className="h-4 w-4" />
                        <span>帮 TA 挂挂件写悄悄话</span>
                      </button>
                    ) : null}

                    <Link
                      to="/tree"
                      className={`${
                        data.tree.isDemo ? 'wax-btn' : 'gold-btn'
                      } flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold`}
                    >
                      <TreePine className="h-4 w-4" />
                      <span>我也要 5 秒领一棵自己的树</span>
                    </Link>

                    <button
                      type="button"
                      disabled={posterBusy}
                      onClick={() => void handleOpenPoster('invite')}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#e2b055]/35 bg-white/5 py-2.5 text-xs font-medium text-[#f7d683] transition hover:bg-white/10"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{posterBusy ? '正在绘制海报…' : '帮 TA 生成朋友圈邀请海报'}</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-bold text-[#faf3e6]">发给朋友，把树挂满！</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#faf3e6]/75">
                    微信群/朋友圈发「带二维码的邀请海报」最容易让人扫码来挂，每集满 {data.peekThreshold} 个挂件还能提前偷看 1 条！
                  </p>

                  <div className="mt-4 flex flex-col gap-2.5">
                    <button
                      type="button"
                      disabled={posterBusy}
                      onClick={() => void handleOpenPoster('invite')}
                      className="wax-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>{posterBusy ? '正在合成高清海报…' : '生成 9:16 微信邀请海报 📸'}</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void copyText(shareUrl, '🔗 邀请链接已复制，快发给朋友吧！')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#e2b055]/40 bg-[#e2b055]/15 py-2.5 text-xs font-semibold text-[#f7d683] hover:bg-[#e2b055]/25"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制邀请链接</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setThemeDrawerOpen(true)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-medium text-[#faf3e6] hover:bg-white/10"
                      >
                        <Palette className="h-3.5 w-3.5 text-[#f7d683]" />
                        <span>切换树/壁炉皮肤</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={posterBusy}
                        onClick={() => void handleOpenPoster('report')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-medium text-[#faf3e6] hover:bg-white/10"
                      >
                        <Award className="h-3.5 w-3.5 text-[#f7d683]" />
                        <span>圣诞成分战报卡</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setComposerOpen(true)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-medium text-[#faf3e6] hover:bg-white/10"
                      >
                        <Gift className="h-3.5 w-3.5 text-[#f7d683]" />
                        <span>自己先挂一个</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const tk = getOwnerToken(id);
                        if (tk) {
                          void copyText(
                            `${shareUrl}?claim=${tk}`,
                            '🔑 树主钥匙链接已复制！请只发给自己（如微信文件传输助手）防丢失'
                          );
                        }
                      }}
                      className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-[#faf3e6]/60 underline decoration-white/25 underline-offset-4 hover:text-[#f7d683]"
                    >
                      <KeyRound className="h-3 w-3" />
                      <span>备份「树主管理钥匙链接」（换手机/微信登录不丢管理权）</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Viral Peek-Ticket Progress Card */}
            {!data.isUnlocked && (
              <div className="glass-panel rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#f7d683]">
                    <Eye className="h-4 w-4" />
                    <span>提前剧透券</span>
                  </div>
                  <span className="font-mono-retro rounded-full bg-[#e2b055]/20 px-2.5 py-0.5 text-xs font-bold text-[#f7d683]">
                    可用 {data.peekCreditsRemaining} 张
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#faf3e6]/75">
                  每集满 <strong className="text-[#f7d683]">{data.peekThreshold}</strong> 个挂件获得 1 张剧透券，可任选 1 个心痒痒的挂件立刻拆封偷看！
                </p>

                <div className="mt-3">
                  <div className="flex justify-between text-[11px] text-[#faf3e6]/65">
                    <span>下一张剧透券进度</span>
                    <span className="font-mono-retro">
                      {progressMod} / {data.peekThreshold}（还差 {needForNextPeek} 个）
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#c63b32] via-[#e8823a] to-[#f7d683] transition-all duration-500"
                      style={{ width: `${Math.max(8, (progressMod / data.peekThreshold) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Cross-Atelier Gift Flow */}
            <div className="rounded-3xl border border-white/10 bg-black/25 p-4">
              <div className="text-xs font-semibold text-[#f7d683]">✦ 工坊联动小彩蛋</div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <Link
                  to={`/globe?for=${encodeURIComponent(data.tree.ownerName)}`}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs text-[#faf3e6]/85 transition hover:border-[#9bd3ff]/50 hover:text-white"
                >
                  <Snowflake className="h-4 w-4 shrink-0 text-[#9bd3ff]" />
                  <span>给 TA 装 3D 雪景球</span>
                </Link>
                <Link
                  to={`/riso?tree=${encodeURIComponent(id)}`}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs text-[#faf3e6]/85 transition hover:border-[#ffb980]/50 hover:text-white"
                >
                  <Printer className="h-4 w-4 shrink-0 text-[#ffb980]" />
                  <span>印带树码的 Riso 贺卡</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* MODAL 1: Ornament Composer (Friend hangs a note) */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={handleHangSubmit}
            className="glass-panel max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-4 pb-8 sm:max-h-[92vh] sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#faf3e6]">
                给 {data.tree.ownerName} 挂一枚圣诞挂件
              </h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-full p-1.5 text-[#faf3e6]/70 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Category Tabs */}
            <div className="mt-4 flex gap-2">
              {[
                { id: 'quirky' as const, label: '🔥 怪奇玩梗挂件 (9)' },
                { id: 'classic' as const, label: '🎄 经典绘本挂件 (9)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setOrnCategory(tab.id);
                    const first = ORNAMENTS.find((o) => o.category === tab.id);
                    if (first) setPickedOrnType(first.id);
                  }}
                  className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                    ornCategory === tab.id
                      ? 'bg-[#e2b055]/25 text-[#f7d683] ring-1 ring-[#e2b055]/60'
                      : 'bg-black/30 text-[#faf3e6]/65 hover:text-[#faf3e6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* 9-item Sticker Picker */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {filteredPickerOrns.map((orn) => {
                const active = pickedOrnType === orn.id;
                return (
                  <button
                    key={orn.id}
                    type="button"
                    onClick={() => setPickedOrnType(orn.id)}
                    className={`flex flex-col items-center rounded-2xl border p-2 text-center transition ${
                      active
                        ? 'border-[#f7d683] bg-[#e2b055]/18'
                        : 'border-white/10 bg-black/25 hover:border-white/30'
                    }`}
                  >
                    <img src={orn.image} alt={orn.name} className="h-14 w-14 object-contain" />
                    <span className="mt-1 text-xs font-semibold text-[#faf3e6]">{orn.name}</span>
                    <span className="text-[10px] text-[#e2b055]/85">{orn.tag}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-center text-[11px] text-[#f7d683]/85">
              ✦ {getOrnament(pickedOrnType).blurb}
            </p>

            {/* Secret Message */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="secret-msg" className="font-semibold text-[#f7d683]">
                  写一句悄悄话 <span className="text-[#c63b32]">*</span>
                </label>
                <span className="font-mono-retro text-[#faf3e6]/50">{message.length}/360</span>
              </div>
              <textarea
                id="secret-msg"
                rows={4}
                maxLength={360}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="写下今年没来得及说出口的感谢、吐槽、祝福或小秘密…（平安夜前严格保密！）"
                className="mt-1.5 w-full rounded-2xl border border-[#e2b055]/30 bg-[#0a1813]/90 p-3.5 text-base leading-relaxed text-[#faf3e6] placeholder:text-[#faf3e6]/35 focus:border-[#f7d683] focus:outline-none sm:text-sm"
              />
            </div>

            {/* Anonymous / Name */}
            <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
                <input
                  id="anon-check"
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 accent-[#c63b32]"
                />
                <label htmlFor="anon-check" className="cursor-pointer text-xs text-[#faf3e6]">
                  匿名显示为「神秘圣诞老人」
                </label>
              </div>
              <input
                type="text"
                maxLength={20}
                disabled={isAnonymous}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={isAnonymous ? '已开启神秘匿名模式' : '写下你的署名 / 外号'}
                className="rounded-xl border border-[#e2b055]/25 bg-[#0a1813]/90 px-3.5 py-2.5 text-base text-[#faf3e6] placeholder:text-[#faf3e6]/35 disabled:opacity-45 focus:border-[#f7d683] focus:outline-none sm:text-xs"
              />
            </div>

            {/* Mystery Clue (visible BEFORE unlock!) */}
            <div className="mt-3.5">
              <label htmlFor="mystery-hint" className="block text-xs font-semibold text-[#f7d683]">
                留一句「神秘线索」（拆封前树主就能看到，用来钓胃口 😏）
              </label>
              <input
                id="mystery-hint"
                type="text"
                maxLength={36}
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                placeholder="选填，比如：和你吃过火锅的人"
                className="mt-1.5 w-full rounded-xl border border-[#e2b055]/25 bg-[#0a1813]/90 px-3.5 py-2.5 text-base text-[#faf3e6] placeholder:text-[#faf3e6]/35 focus:border-[#f7d683] focus:outline-none sm:text-xs"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {HINT_PRESETS.slice(0, 5).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setHint(preset)}
                    className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] text-[#faf3e6]/75 hover:border-[#e2b055]/50 hover:text-[#f7d683]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Music Box Song Picker */}
            <div className="mt-3.5">
              <label className="block text-xs font-semibold text-[#f7d683]">
                附带一首拆封八音盒旋律 🎵
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {MELODY_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMelody(m.id);
                      audioEngine.playSnippet(m.id);
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                      melody === m.id
                        ? 'border-[#f7d683] bg-[#e2b055]/18 text-[#faf3e6]'
                        : 'border-white/10 bg-black/25 text-[#faf3e6]/70'
                    }`}
                  >
                    <span className="truncate">{m.name}</span>
                    <Music className="ml-1.5 h-3.5 w-3.5 shrink-0 text-[#f7d683]" />
                  </button>
                ))}
              </div>
            </div>

            {/* Extra Toggles */}
            <div className="mt-3.5 space-y-2 text-xs text-[#faf3e6]/80">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPublicAfterUnlock}
                  onChange={(e) => setIsPublicAfterUnlock(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#e2b055]"
                />
                <span>解锁后允许其他来访朋友也看到这条祝福（不勾则仅树主可见）</span>
              </label>

              {myOtherTree && (
                <label className="flex cursor-pointer items-center gap-2 text-[#f7d683]">
                  <input
                    type="checkbox"
                    checked={attachMyTree}
                    onChange={(e) => setAttachMyTree(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#c63b32]"
                  />
                  <span>顺手把「{myOtherTree.title}」塞进回信里，等 TA 拆封来回挂！</span>
                </label>
              )}
            </div>

            {formErr && (
              <p className="mt-3 rounded-xl border border-[#c63b32]/60 bg-[#c63b32]/15 px-3 py-2 text-xs text-[#ffb4ae]">
                {formErr}
              </p>
            )}

            <button
              type="submit"
              disabled={hanging}
              className="wax-btn mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>{hanging ? '正在把挂件系上树枝…' : `挂上「${getOrnament(pickedOrnType).name}」并封存悄悄话`}</span>
            </button>
          </form>
        </div>
      )}

      {/* MODAL 2: Selected Ornament Wax-Sealed Letter / Locked Mystery Card */}
      {selectedOrnament && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedOrnament(null)}
        >
          <div
            className="paper-card relative w-full max-w-md rounded-3xl p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedOrnament(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#5c4638]/70 hover:bg-black/10"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <img
                src={getOrnament(selectedOrnament.ornamentType).image}
                alt={getOrnament(selectedOrnament.ornamentType).name}
                className="h-24 w-24 object-contain drop-shadow-[0_10px_18px_rgba(42,29,23,0.3)]"
              />
              <span className="font-mono-retro mt-2 text-[11px] tracking-widest text-[#972620]">
                {getOrnament(selectedOrnament.ornamentType).name} · FROM {selectedOrnament.senderName}
              </span>
            </div>

            {selectedOrnament.hint && (
              <div className="mt-4 rounded-xl border border-[#c63b32]/25 bg-[#c63b32]/8 px-3.5 py-2 text-center text-xs text-[#7a231d]">
                🕵️ 神秘线索：「{selectedOrnament.hint}」
              </div>
            )}

            {selectedOrnament.canReveal && selectedOrnament.message ? (
              <div className="stamp-frame mt-4 rounded-2xl bg-white/55 p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#2a1d17]">
                  {selectedOrnament.message}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#2a1d17]/10 pt-3">
                  <button
                    type="button"
                    onClick={() => audioEngine.playSnippet(selectedOrnament.melody)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#153227] px-3 py-1.5 text-xs font-medium text-[#f7d683]"
                  >
                    <Music className="h-3.5 w-3.5" />
                    <span>播一曲八音盒</span>
                  </button>

                  {selectedOrnament.replyTreeId && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedOrnament.replyTreeId;
                        setSelectedOrnament(null);
                        navigate(`/tree/${target}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#c63b32] px-3 py-1.5 text-xs font-semibold text-[#faf3e6]"
                    >
                      <TreePine className="h-3.5 w-3.5" />
                      <span>去回挂 TA 的树 →</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-[#8b6234]/40 bg-[#e9d8bc]/55 p-5 text-center">
                <Lock className="mx-auto h-7 w-7 text-[#972620]" />
                <p className="mt-2 text-sm font-bold text-[#2a1d17]">这封悄悄话正在火漆封印中</p>
                <p className="mt-1 text-xs text-[#5c4638]">
                  {data.isUnlocked
                    ? '此悄悄话设为「仅树主可见」，只有树主本人能拆封阅读哦'
                    : `服务端严格锁定，距统一拆封还剩：${countdownText}`}
                </p>

                {data.isOwner && !data.isUnlocked && (
                  <div className="mt-4">
                    {data.peekCreditsRemaining > 0 ? (
                      <button
                        type="button"
                        disabled={peeking}
                        onClick={() => void handlePeek(selectedOrnament)}
                        className="wax-btn inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold"
                      >
                        <Eye className="h-4 w-4" />
                        <span>
                          {peeking
                            ? '正在火漆拆封…'
                            : `消耗 1 张剧透券立刻偷看（剩余 ${data.peekCreditsRemaining} 张）`}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrnament(null);
                          void handleOpenPoster('invite');
                        }}
                        className="gold-btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>再集 {needForNextPeek} 个挂件获剧透券 · 立刻生成海报摇人！</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {data.isOwner && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleDelete(selectedOrnament)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#7a231d]/70 hover:text-[#c63b32]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>移除该挂件</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: Post-Hang Viral Conversion Loop! */}
      {postHangInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPostHangInfo(null)}
        >
          <div
            className="paper-card relative w-full max-w-md rounded-3xl p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={getOrnament(postHangInfo.ornamentType).image}
              alt=""
              className="animate-float-gentle mx-auto h-24 w-24 object-contain drop-shadow-lg"
            />
            <h3 className="mt-2 text-xl font-bold text-[#2a1d17]">挂好啦！火漆已封存 ✨</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#5c4638]">
              你把「<strong>{getOrnament(postHangInfo.ornamentType).name}</strong>」稳稳挂在了{' '}
              <strong>{data.tree.ownerName}</strong> 的树上！
              {postHangInfo.unlockedTicket && (
                <span className="mt-1 block font-semibold text-[#c63b32]">
                  🎁 叮咚！你刚刚帮 TA 凑满挂件，解锁了 1 张提前剧透券！
                </span>
              )}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                to="/tree"
                className="wax-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold"
              >
                <TreePine className="h-4 w-4" />
                <span>我也要领一棵，看谁给我挂烤红薯 →</span>
              </Link>

              <Link
                to={`/globe?for=${encodeURIComponent(data.tree.ownerName)}`}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#153227] py-3 text-xs font-semibold text-[#f7d683]"
              >
                <Snowflake className="h-4 w-4" />
                <span>顺手再给 {data.tree.ownerName} 装一颗 3D 雪景球</span>
              </Link>

              <button
                type="button"
                onClick={() => setPostHangInfo(null)}
                className="py-1.5 text-xs text-[#5c4638]/75 hover:text-[#2a1d17]"
              >
                先留在树下看看
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: High-Res Poster / Report Preview */}
      {posterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPosterModal(null)}
        >
          <div
            className="glass-panel flex max-h-[92vh] w-full max-w-md flex-col items-center overflow-y-auto rounded-3xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-between">
              <h3 className="text-sm font-bold text-[#f7d683]">{posterModal.title}</h3>
              <button
                type="button"
                onClick={() => setPosterModal(null)}
                className="rounded-full p-1 text-[#faf3e6]/70 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <img
              src={posterModal.url}
              alt={posterModal.title}
              className="mt-3 max-h-[64vh] w-auto rounded-2xl border border-[#e2b055]/35 shadow-2xl"
            />

            <p className="mt-2.5 text-center text-xs text-[#faf3e6]/75">
              手机/微信内可直接<strong>长按上方图片保存</strong>发朋友圈或群聊
            </p>

            <a
              href={posterModal.url}
              download={posterModal.filename}
              className="wax-btn mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
            >
              <Download className="h-4 w-4" />
              <span>下载高清海报图片</span>
            </a>
          </div>
        </div>
      )}

      {/* MODAL 5: Owner Theme Switcher */}
      {themeDrawerOpen && data.isOwner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setThemeDrawerOpen(false)}
        >
          <div
            className="glass-panel w-full max-w-lg rounded-3xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#f7d683]">切换树 / 壁炉主题皮肤</h3>
              <button
                type="button"
                onClick={() => setThemeDrawerOpen(false)}
                className="rounded-full p-1 text-[#faf3e6]/70 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {Object.values(THEMES).map((t) => {
                const active = data.tree.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void handleThemeSwitch(t.id)}
                    className={`overflow-hidden rounded-2xl border text-left transition ${
                      active ? 'border-[#f7d683] ring-2 ring-[#f7d683]/45' : 'border-white/15 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={t.image} alt={t.name} className="aspect-[3/4] w-full object-cover" />
                    <div className="flex items-center justify-between bg-[#0b1b15] p-2">
                      <span className="text-[11px] font-bold text-[#faf3e6]">{t.name}</span>
                      {active && <Check className="h-3.5 w-3.5 text-[#f7d683]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
