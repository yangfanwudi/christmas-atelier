import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Disc3,
  Flame,
  Gift,
  Music,
  Share2,
  Snowflake,
  Sparkles,
  Vibrate,
} from 'lucide-react';
import {
  DEFAULT_GLOBE_CONFIG,
  decodeGlobeConfig,
  encodeGlobeConfig,
  type GlobeAccessory,
  type GlobeCenterpiece,
  type GlobeMood,
  type GlobeSnowStyle,
  type SnowGlobeConfig,
} from '../lib/globeCodec';
import { MELODY_OPTIONS } from '../lib/ornaments';
import { SnowGlobeCanvas, type SnowGlobeHandle } from '../components/SnowGlobeCanvas';
import { audioEngine } from '../lib/audioEngine';

const CENTERPIECES: Array<{ id: GlobeCenterpiece; label: string; emoji: string }> = [
  { id: 'cabin', label: '冒烟小木屋', emoji: '🏠' },
  { id: 'tree', label: '暖灯冷杉树', emoji: '🎄' },
  { id: 'cat', label: '打盹圣诞橘', emoji: '🐱' },
  { id: 'desk', label: '亮灯深夜桌', emoji: '💡' },
  { id: 'snowman', label: '红围巾雪人', emoji: '⛄' },
];

const ACCESSORIES: Array<{ id: GlobeAccessory; label: string }> = [
  { id: 'gift', label: '丝带礼盒' },
  { id: 'lantern', label: '暖光路灯' },
  { id: 'cocoa', label: '热可可杯' },
];

const MOODS: Array<{ id: GlobeMood; label: string; bg: string }> = [
  { id: 'midnight', label: '平安夜深蓝', bg: 'from-[#0d1c2e] via-[#12263d] to-[#0a1421]' },
  { id: 'hearth', label: '暖炉琥珀橙', bg: 'from-[#261611] via-[#341d15] to-[#170e0b]' },
  { id: 'aurora', label: '冬夜极光紫', bg: 'from-[#10222b] via-[#1d1b38] to-[#0c1220]' },
];

const SNOW_STYLES: Array<{ id: GlobeSnowStyle; label: string }> = [
  { id: 'classic', label: '经典飘雪' },
  { id: 'golddust', label: '星尘金粉' },
  { id: 'blizzard', label: '鹅毛大雪' },
];

export function SnowGlobePage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const globeRef = useRef<SnowGlobeHandle | null>(null);

  const [initialReceived] = useState<SnowGlobeConfig | null>(() => {
    const hashMatch = location.hash.match(/g=([^&]+)/);
    const param = hashMatch?.[1] || searchParams.get('g');
    return param ? decodeGlobeConfig(param) : null;
  });

  const [config, setConfig] = useState<SnowGlobeConfig>(() => {
    if (initialReceived) return initialReceived;
    const recipient = searchParams.get('for');
    if (recipient) {
      return {
        ...DEFAULT_GLOBE_CONFIG,
        engraving: `送给 ${recipient.slice(0, 10)} · 圣诞快乐`,
      };
    }
    return DEFAULT_GLOBE_CONFIG;
  });

  // Gift unwrapping veil when opened via someone else's gift link
  const [veilOpen, setVeilOpen] = useState<boolean>(Boolean(initialReceived));
  const [isRecipientMode, setIsRecipientMode] = useState<boolean>(Boolean(initialReceived));
  const [copied, setCopied] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(false);
  const [audio, setAudio] = useState(() => audioEngine.getState());

  useEffect(() => audioEngine.subscribe(() => setAudio(audioEngine.getState())), []);

  // DeviceMotion shake detection
  useEffect(() => {
    if (!motionEnabled) return;
    let lastTrigger = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      const now = Date.now();
      if (mag > 19 && now - lastTrigger > 650) {
        lastTrigger = now;
        globeRef.current?.shake(1.3);
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [motionEnabled]);

  const enableShakeSensor = async () => {
    const DM = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof DM?.requestPermission === 'function') {
      try {
        const res = await DM.requestPermission();
        if (res === 'granted') setMotionEnabled(true);
      } catch {
        // user dismissed
      }
    } else {
      setMotionEnabled(true);
    }
  };

  const handleWakeGift = async () => {
    setVeilOpen(false);
    await enableShakeSensor();
    audioEngine.playUnwrapChime();
    audioEngine.setMusicBox(true, config.melody);
    globeRef.current?.shake(1.5, true);
  };

  const toggleAccessory = (acc: GlobeAccessory) => {
    setConfig((prev) => {
      const exists = prev.accessories.includes(acc);
      if (exists) {
        return { ...prev, accessories: prev.accessories.filter((a) => a !== acc) };
      }
      return { ...prev, accessories: [...prev.accessories.slice(-1), acc] };
    });
  };

  const shareUrl = `${window.location.origin}/globe#g=${encodeGlobeConfig(config)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      window.prompt('复制这条专属雪景球礼物链接发给朋友：', shareUrl);
    }
  };

  const moodMeta = MOODS.find((m) => m.id === config.mood) ?? MOODS[0];

  return (
    <div className={`relative z-20 min-h-[calc(100vh-56px)] bg-gradient-to-b ${moodMeta.bg} pb-20 transition-all duration-700`}>
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e2b055]/35 bg-black/25 px-3 py-1 text-xs text-[#f7d683]">
              <Snowflake className="h-3.5 w-3.5" />
              <span>零后端永久礼物链接 · 拖动猛晃 / 摇一摇起雪</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-[#faf3e6] sm:text-3xl">
              {isRecipientMode
                ? `${config.sender ? `来自 ${config.sender} 的` : '送给你的'} 3D 电子雪景球`
                : '装进链接送人的 3D 电子雪景球'}
            </h1>
          </div>

          {isRecipientMode && (
            <button
              type="button"
              onClick={() => setIsRecipientMode(false)}
              className="gold-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>我也亲手装一颗回送 TA</span>
            </button>
          )}
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          {/* Left: 3D Interactive Snow Globe Stage */}
          <div className={isRecipientMode ? 'lg:col-span-12' : 'lg:col-span-7'}>
            <div className="relative overflow-hidden rounded-[32px] border border-[#e2b055]/30 bg-black/25 shadow-[0_24px_70px_rgba(0,0,0,0.6)] backdrop-blur-sm">
              {/* Warm halo backdrop behind glass dome */}
              <div
                className="pointer-events-none absolute left-1/2 top-[42%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
                style={{
                  background:
                    config.mood === 'hearth'
                      ? 'radial-gradient(circle, #ff9947 0%, transparent 70%)'
                      : config.mood === 'aurora'
                        ? 'radial-gradient(circle, #79f2cc 0%, transparent 70%)'
                        : 'radial-gradient(circle, #f7d683 0%, transparent 70%)',
                }}
              />

              <SnowGlobeCanvas ref={globeRef} config={config} />

              {/* Bottom Tactile Control Pill Bar */}
              <div className="grid grid-cols-3 gap-2 border-t border-white/10 bg-black/35 px-3 py-3 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:px-4 sm:py-3.5">
                <button
                  type="button"
                  onClick={() => {
                    void enableShakeSensor();
                    globeRef.current?.shake(1.35);
                  }}
                  className="wax-btn col-span-3 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold sm:w-auto"
                >
                  <Vibrate className="h-4 w-4" />
                  <span>猛晃起雪</span>
                </button>

                <button
                  type="button"
                  onClick={() => audioEngine.toggleBgm()}
                  className={`inline-flex items-center justify-center gap-1 rounded-full border px-2 py-2 text-[11px] font-medium transition sm:gap-1.5 sm:px-3.5 sm:py-2.5 sm:text-xs ${
                    audio.bgmOn
                      ? 'border-[#7de2a7] bg-[#1e5c40]/45 text-[#aef5c9]'
                      : 'border-white/15 bg-white/5 text-[#faf3e6]/80 hover:text-white'
                  }`}
                >
                  <Disc3 className={`h-3.5 w-3.5 shrink-0 ${audio.bgmOn ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
                  <span className="truncate">{audio.bgmOn ? '轻音乐中' : '轻音乐'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => audioEngine.toggleMusicBox(config.melody)}
                  className={`inline-flex items-center justify-center gap-1 rounded-full border px-2 py-2 text-[11px] font-medium transition sm:gap-1.5 sm:px-3.5 sm:py-2.5 sm:text-xs ${
                    audio.musicOn
                      ? 'border-[#f7d683] bg-[#e2b055]/25 text-[#f7d683]'
                      : 'border-white/15 bg-white/5 text-[#faf3e6]/80 hover:text-white'
                  }`}
                >
                  <Music className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{audio.musicOn ? '八音盒中' : '八音盒'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => audioEngine.toggleFireplace()}
                  className={`inline-flex items-center justify-center gap-1 rounded-full border px-2 py-2 text-[11px] font-medium transition sm:gap-1.5 sm:px-3.5 sm:py-2.5 sm:text-xs ${
                    audio.fireplaceOn
                      ? 'border-[#e8823a] bg-[#e8823a]/25 text-[#ffb980]'
                      : 'border-white/15 bg-white/5 text-[#faf3e6]/80 hover:text-white'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{audio.fireplaceOn ? '壁炉燃烧' : '壁炉声'}</span>
                </button>
              </div>

              {/* Recipient Unwrap Veil */}
              {veilOpen && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-3 backdrop-blur-md sm:p-6">
                  <div className="paper-card w-full max-w-sm rounded-3xl p-5 text-center sm:p-7">
                    <Gift className="mx-auto h-9 w-9 text-[#c63b32] sm:h-11 sm:w-11" />
                    <p className="font-mono-retro mt-1.5 text-[10px] tracking-widest text-[#972620] sm:mt-2 sm:text-[11px]">
                      SNOW GLOBE GIFT · 2026
                    </p>
                    <h2 className="mt-1.5 text-lg font-bold text-[#2a1d17] sm:mt-2 sm:text-xl">
                      {config.sender ? `${config.sender} 送你一颗雪景球` : '收到一颗专属圣诞雪景球'}
                    </h2>
                    <p className="mt-1.5 text-xs text-[#5c4638] sm:mt-2">
                      底座上刻着：「{config.engraving}」
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleWakeGift()}
                      className="wax-btn mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold sm:mt-5 sm:py-3.5"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>轻摇拆封 · 唤醒漫天初雪</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-2.5 text-center text-xs text-[#faf3e6]/60">
              提示：按住玻璃球左右甩动，或在手机上点击「猛晃起雪」后直接摇晃手机 ❄️
            </p>
          </div>

          {/* Right: Customization & Gift Link Generator */}
          {!isRecipientMode && (
            <div className="glass-panel space-y-5 rounded-3xl p-5 lg:col-span-5">
              {/* 1. Centerpiece */}
              <div>
                <label className="text-xs font-semibold text-[#f7d683]">1. 挑选球内主微缩摆件</label>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-3">
                  {CENTERPIECES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, centerpiece: c.id }))}
                      className={`rounded-xl border px-2 py-2.5 text-center text-xs transition ${
                        config.centerpiece === c.id
                          ? 'border-[#f7d683] bg-[#e2b055]/20 font-bold text-[#faf3e6]'
                          : 'border-white/10 bg-black/25 text-[#faf3e6]/75 hover:border-white/30'
                      }`}
                    >
                      <div className="text-base">{c.emoji}</div>
                      <div className="mt-0.5 text-[11px]">{c.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Side Accessories */}
              <div>
                <label className="text-xs font-semibold text-[#f7d683]">
                  2. 搭配身边小配饰（最多 2 个）
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ACCESSORIES.map((a) => {
                    const active = config.accessories.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => toggleAccessory(a.id)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
                          active
                            ? 'border-[#f7d683] bg-[#e2b055]/25 font-semibold text-[#f7d683]'
                            : 'border-white/15 bg-black/25 text-[#faf3e6]/75'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Mood & Snow Style */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#f7d683]">3. 氛围光影</label>
                  <div className="mt-1.5 space-y-1.5">
                    {MOODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, mood: m.id }))}
                        className={`block w-full rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                          config.mood === m.id
                            ? 'border-[#f7d683] bg-[#e2b055]/20 text-[#faf3e6]'
                            : 'border-white/10 bg-black/25 text-[#faf3e6]/70'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#f7d683]">4. 雪花质感</label>
                  <div className="mt-1.5 space-y-1.5">
                    {SNOW_STYLES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setConfig((p) => ({ ...p, snowStyle: s.id }));
                          globeRef.current?.shake(0.9);
                        }}
                        className={`block w-full rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                          config.snowStyle === s.id
                            ? 'border-[#f7d683] bg-[#e2b055]/20 text-[#faf3e6]'
                            : 'border-white/10 bg-black/25 text-[#faf3e6]/70'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 4. Brass Plaque Engraving */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="globe-engrave" className="font-semibold text-[#f7d683]">
                    5. 胡桃木底座黄铜牌刻字（实时雕刻）
                  </label>
                  <span className="font-mono-retro text-[#faf3e6]/50">{config.engraving.length}/28</span>
                </div>
                <input
                  id="globe-engrave"
                  type="text"
                  maxLength={28}
                  value={config.engraving}
                  onChange={(e) => setConfig((p) => ({ ...p, engraving: e.target.value }))}
                  placeholder="刻一句想送给 TA 的短语…"
                  className="mt-1.5 w-full rounded-xl border border-[#e2b055]/30 bg-black/40 px-3.5 py-2.5 text-base text-[#faf3e6] focus:border-[#f7d683] focus:outline-none sm:text-sm"
                />
              </div>

              {/* 5. Sender & Melody */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="globe-sender" className="text-xs font-semibold text-[#f7d683]">
                    送礼人署名（选填）
                  </label>
                  <input
                    id="globe-sender"
                    type="text"
                    maxLength={16}
                    value={config.sender}
                    onChange={(e) => setConfig((p) => ({ ...p, sender: e.target.value }))}
                    placeholder="对方拆礼时显示"
                    className="mt-1.5 w-full rounded-xl border border-[#e2b055]/25 bg-black/40 px-3 py-2 text-base text-[#faf3e6] focus:border-[#f7d683] focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="globe-melody" className="text-xs font-semibold text-[#f7d683]">
                    默认八音盒曲目
                  </label>
                  <select
                    id="globe-melody"
                    value={config.melody}
                    onChange={(e) => {
                      const m = e.target.value as SnowGlobeConfig['melody'];
                      setConfig((p) => ({ ...p, melody: m }));
                      audioEngine.playSnippet(m);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#e2b055]/25 bg-[#0f1d28] px-3 py-2 text-base text-[#faf3e6] focus:border-[#f7d683] focus:outline-none sm:text-xs"
                  >
                    {MELODY_OPTIONS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Share Link Actions */}
              <div className="space-y-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="wax-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  <span>{copied ? '专属雪景球链接已复制！快发给 TA ✨' : '一键打包成礼物链接送给朋友'}</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecipientMode(true);
                      setVeilOpen(true);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-xs text-[#faf3e6]/80 hover:bg-white/10"
                  >
                    <Gift className="h-3.5 w-3.5 text-[#f7d683]" />
                    <span>预览对方拆礼效果</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-xs text-[#faf3e6]/80 hover:bg-white/10"
                  >
                    <Copy className="h-3.5 w-3.5 text-[#f7d683]" />
                    <span className="font-mono-retro">约 {shareUrl.length} 字符</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
