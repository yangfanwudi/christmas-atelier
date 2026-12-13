import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Download,
  FileText,
  Image as ImageIcon,
  Layers,
  Printer,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_RISO_SETTINGS,
  RISO_PALETTES,
  exportRisoA4Pdf,
  processArtworkCanvas,
  renderPrintSheet,
  type PrintLayout,
  type RisoMode,
  type RisoSettings,
} from '../lib/risoEngine';
import { getOwnedTrees } from '../lib/treeApi';

const MODE_OPTIONS: Array<{ id: RisoMode; name: string; hint: string }> = [
  { id: 'riso-halftone', name: '双色 Riso 网点', hint: '红绿错角套印 + 叠印微错位' },
  { id: 'atkinson-1bit', name: '1-bit Atkinson', hint: '人像高光通透 · 黑白打印封神' },
  { id: 'floyd-1bit', name: '1-bit Floyd', hint: '复古报纸细密颗粒' },
  { id: 'bayer-1bit', name: 'Bayer 像素抖动', hint: '怀旧麦金塔像素网纹' },
];

const LAYOUT_OPTIONS: Array<{ id: PrintLayout; name: string; badge: string }> = [
  { id: 'quarter-fold', name: 'A4 单面四折立体贺卡', badge: '强烈推荐 · 0 对齐失误' },
  { id: 'dual-a6', name: 'A4 双拼两张明信片', badge: '5 毛钱一张' },
  { id: 'digital-card', name: '高清电子纪念卡', badge: '直接发朋友圈' },
];

export function RisoStudioPage() {
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const myTreeId = useMemo(() => {
    const q = searchParams.get('tree');
    if (q) return q;
    const owned = getOwnedTrees()[0];
    return owned ? owned.id : '';
  }, [searchParams]);

  const [settings, setSettings] = useState<RisoSettings>(() => ({
    ...DEFAULT_RISO_SETTINGS,
    treeQrUrl: myTreeId ? `${window.location.origin}/tree/${myTreeId}` : '',
  }));

  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [photoLabel, setPhotoLabel] = useState('默认样图：冬日圣诞工坊（可上传你的合照）');
  const [previewTab, setPreviewTab] = useState<'sheet' | 'fold3d'>('fold3d');
  const [cardOpened, setCardOpened] = useState(false);

  const [sheetPreviewUrl, setSheetPreviewUrl] = useState('');
  const [coverPreviewUrl, setCoverPreviewUrl] = useState('');
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [attachTreeQr, setAttachTreeQr] = useState(Boolean(myTreeId));

  // Load default storybook sample image on mount so user immediately sees Riso live magic
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setSourceImg(img);
    img.src = '/assets/hero-atelier.jpg';
  }, []);

  // Re-render live preview cleanly on settings / photo changes (debounced 100ms)
  useEffect(() => {
    if (!sourceImg) return;
    let cancelled = false;
    setRendering(true);

    const timer = window.setTimeout(async () => {
      try {
        const effective: RisoSettings = {
          ...settings,
          treeQrUrl: attachTreeQr && myTreeId ? `${window.location.origin}/tree/${myTreeId}` : '',
        };
        const [sheetCanvas, coverArt] = await Promise.all([
          renderPrintSheet(sourceImg, effective, 0.34),
          Promise.resolve(processArtworkCanvas(sourceImg, 460, 520, effective)),
        ]);
        if (!cancelled) {
          setSheetPreviewUrl(sheetCanvas.toDataURL('image/png'));
          setCoverPreviewUrl(coverArt.toDataURL('image/png'));
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sourceImg, settings, attachTreeQr, myTreeId]);

  const handleFileChange = (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setSourceImg(img);
        setPhotoLabel(file.name);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const effectiveSettings: RisoSettings = {
    ...settings,
    treeQrUrl: attachTreeQr && myTreeId ? `${window.location.origin}/tree/${myTreeId}` : '',
  };

  const handleExportPdf = async () => {
    if (!sourceImg) return;
    setExporting(true);
    try {
      await exportRisoA4Pdf(sourceImg, effectiveSettings);
    } finally {
      setExporting(false);
    }
  };

  const handleExportPng = async () => {
    if (!sourceImg) return;
    setExporting(true);
    try {
      const hi = await renderPrintSheet(sourceImg, effectiveSettings, 0.85);
      const a = document.createElement('a');
      a.href = hi.toDataURL('image/png');
      a.download = `圣诞Riso明信片-${settings.layout}.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  const activePalette = RISO_PALETTES.find((p) => p.id === settings.paletteId) ?? RISO_PALETTES[0];

  return (
    <div className="relative z-20 min-h-[calc(100vh-56px)] bg-gradient-to-b from-[#1f1613] via-[#17110e] to-[#0f0c0a] pb-20">
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e8823a]/40 bg-[#e8823a]/10 px-3 py-1 text-xs text-[#ffb980]">
              <Printer className="h-3.5 w-3.5" />
              <span>线上转线下 · 打印店 1 块钱变身独立书店级实体贺卡</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-[#faf3e6] sm:text-3xl">
              双色孔版（Riso）圣诞明信片工坊
            </h1>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] text-[#faf3e6]/75">
            <ShieldCheck className="h-3.5 w-3.5 text-[#7de2a7]" />
            <span>照片 100% 本地浏览器渲染，绝不上传服务器</span>
          </div>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          {/* Left Preview Stage */}
          <div className="space-y-4 lg:col-span-7">
            {/* Preview Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="grid w-full grid-cols-2 rounded-full border border-white/15 bg-black/35 p-1 sm:inline-flex sm:w-auto">
                <button
                  type="button"
                  onClick={() => setPreviewTab('fold3d')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition sm:px-3.5 ${
                    previewTab === 'fold3d'
                      ? 'bg-[#e2b055] text-[#1f140c] font-bold'
                      : 'text-[#faf3e6]/75 hover:text-white'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">立体折卡</span>
                  <span className="hidden sm:inline">实体立体折卡预览</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('sheet')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition sm:px-3.5 ${
                    previewTab === 'sheet'
                      ? 'bg-[#e2b055] text-[#1f140c] font-bold'
                      : 'text-[#faf3e6]/75 hover:text-white'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">A4 打印稿</span>
                  <span className="hidden sm:inline">A4 打印原稿全览（含折痕）</span>
                </button>
              </div>

              {rendering && (
                <span className="font-mono-retro text-xs text-[#f7d683]">● 孔版制版中…</span>
              )}
            </div>

            {/* Canvas / Interactive 3D Folding Card Stage */}
            <div className="relative flex min-h-[380px] flex-col items-center justify-center overflow-hidden rounded-[28px] border border-[#e2b055]/25 bg-[radial-gradient(circle_at_center,#2d211b_0%,#15100d_80%)] p-4 shadow-2xl sm:min-h-[540px] sm:p-6">
              {previewTab === 'fold3d' ? (
                <div className="flex flex-col items-center">
                  {/* Interactive CSS 3D Foldable Greeting Card */}
                  <div
                    onClick={() => setCardOpened((v) => !v)}
                    className="group relative cursor-pointer select-none"
                    style={{ perspective: '1400px' }}
                    title="点击翻开 / 合上贺卡"
                  >
                    <div
                      className={`relative h-[280px] w-[198px] transition-transform duration-700 sm:h-[390px] sm:w-[272px] ${
                        cardOpened
                          ? 'translate-x-[36%] scale-[0.72] sm:translate-x-[43%] sm:scale-[0.86]'
                          : 'translate-x-0 scale-100'
                      }`}
                      style={{
                        transformStyle: 'preserve-3d',
                      }}
                    >
                      {/* Inside Right Page (Handwriting Stationery) */}
                      <div
                        className="absolute inset-0 flex flex-col justify-between rounded-r-xl border border-black/10 p-6 shadow-2xl"
                        style={{ backgroundColor: activePalette.paperHex, color: activePalette.inkBHex }}
                      >
                        <div className="text-xs font-semibold" style={{ color: activePalette.inkAHex }}>
                          Dear ___________________ ,
                        </div>
                        <div className="my-auto space-y-5 opacity-35">
                          {[0, 1, 2, 3, 4, 5].map((i) => (
                            <div
                              key={i}
                              className="border-b border-dashed"
                              style={{ borderColor: activePalette.inkBHex }}
                            />
                          ))}
                        </div>
                        <div className="text-right text-xs font-medium opacity-80">
                          {settings.signature || 'FROM A FRIEND'}
                        </div>
                      </div>

                      {/* Hinged Front Cover */}
                      <div
                        className="absolute inset-0 origin-left rounded-r-xl border border-black/15 shadow-[0_24px_50px_rgba(0,0,0,0.55)] transition-transform duration-700"
                        style={{
                          transformStyle: 'preserve-3d',
                          transform: cardOpened ? 'rotateY(-158deg)' : 'rotateY(-4deg)',
                        }}
                      >
                        {/* Outer Front Face */}
                        <div
                          className="absolute inset-0 flex flex-col justify-between rounded-r-xl p-4"
                          style={{
                            backgroundColor: activePalette.paperHex,
                            backfaceVisibility: 'hidden',
                          }}
                        >
                          <div
                            className="flex items-center justify-between border-b pb-1.5 text-[9px] font-semibold tracking-wider"
                            style={{
                              borderColor: `${activePalette.inkBHex}33`,
                              color: activePalette.inkBHex,
                            }}
                          >
                            <span className="font-mono-retro">NOEL EDITION</span>
                            <span className="font-mono-retro" style={{ color: activePalette.inkAHex }}>
                              {settings.yearTag}
                            </span>
                          </div>

                          <div className="my-2.5 flex-1 overflow-hidden border border-black/10">
                            {coverPreviewUrl && (
                              <img
                                src={coverPreviewUrl}
                                alt="Riso 封面预览"
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>

                          <div className="text-center">
                            <div
                              className="font-display text-lg font-bold leading-tight tracking-wide"
                              style={{ color: activePalette.inkAHex }}
                            >
                              {settings.headline}
                            </div>
                            <div
                              className="mt-1 truncate text-[10px]"
                              style={{ color: activePalette.inkBHex }}
                            >
                              {settings.caption}
                            </div>
                          </div>
                        </div>

                        {/* Inner Left Face (visible when opened!) */}
                        <div
                          className="absolute inset-0 flex flex-col items-center justify-center rounded-l-xl p-6 text-center"
                          style={{
                            backgroundColor: activePalette.paperHex,
                            backfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg)',
                          }}
                        >
                          <span className="text-2xl" style={{ color: activePalette.inkAHex }}>
                            ✦
                          </span>
                          <p className="mt-3 text-xs font-medium" style={{ color: activePalette.inkBHex }}>
                            一张能亲手递出去的实体圣诞卡
                          </p>
                          <p className="font-mono-retro mt-2 text-[9px] opacity-60" style={{ color: activePalette.inkBHex }}>
                            A4 单面四折 · 零对齐误差
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCardOpened((v) => !v)}
                    className="mt-5 rounded-full border border-[#e2b055]/45 bg-black/40 px-4 py-1.5 text-xs text-[#f7d683] transition hover:bg-black/60"
                  >
                    {cardOpened ? '点击合上贺卡封面' : '👆 点击贺卡翻开看看内页手写区'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  {sheetPreviewUrl && (
                    <img
                      src={sheetPreviewUrl}
                      alt="A4 打印拼版全览"
                      className="max-h-[490px] w-auto rounded-lg border border-white/15 shadow-2xl"
                    />
                  )}
                  <p className="mt-3 text-xs text-[#faf3e6]/70">
                    {settings.layout === 'quarter-fold'
                      ? '单面 A4 打印出来，沿中线横折一次 + 竖折一次，上半区倒置文字会自动转正成为内页！'
                      : settings.layout === 'dual-a6'
                        ? '一张 A4 出两张明信片，沿中间虚线一剪就是两份实体礼物！'
                        : '高清电子纪念卡，适合直接存图发朋友圈 / 小红书！'}
                  </p>
                </div>
              )}
            </div>

            {/* Print Shop 10-second Guide */}
            <div className="rounded-2xl border border-[#e2b055]/20 bg-[#1a1310]/80 p-4 text-xs text-[#faf3e6]/75">
              <div className="font-semibold text-[#f7d683]">🖨️ 去学校/街边打印店 10 秒出片指南：</div>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl bg-black/30 p-2.5">
                  <strong className="text-[#faf3e6]">1. 选纸张</strong>
                  <p className="mt-0.5 text-[11px]">让老板用 120g–180g 哑光铜版纸或米白道林纸（约 1–2 元）；黑白打印用 1-bit 模式仅需 2 毛！</p>
                </div>
                <div className="rounded-xl bg-black/30 p-2.5">
                  <strong className="text-[#faf3e6]">2. 选缩放</strong>
                  <p className="mt-0.5 text-[11px]">打印 PDF 时勾选「实际大小 / 100%」、单面打印，完全不用双面套印对齐！</p>
                </div>
                <div className="rounded-xl bg-black/30 p-2.5">
                  <strong className="text-[#faf3e6]">3. 两下折好</strong>
                  <p className="mt-0.5 text-[11px]">先沿水平虚线对折（画面朝外），再沿竖直虚线对折，内页提笔写上祝福即可送人！</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Controls Panel */}
          <div className="glass-panel space-y-5 rounded-3xl p-5 lg:col-span-5">
            {/* 1. Upload Photo */}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#e2b055]/55 bg-[#e2b055]/10 px-4 py-4 text-sm font-semibold text-[#f7d683] transition hover:bg-[#e2b055]/20"
              >
                <Upload className="h-4 w-4" />
                <span>上传一张合照或日常照片</span>
              </button>
              <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-[#faf3e6]/60">
                <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{photoLabel}</span>
              </p>
            </div>

            {/* 2. Algorithm Mode */}
            <div>
              <label className="text-xs font-semibold text-[#f7d683]">1. 印刷工艺与抖动算法</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MODE_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: m.id }))}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      settings.mode === m.id
                        ? 'border-[#f7d683] bg-[#e2b055]/20 text-[#faf3e6]'
                        : 'border-white/10 bg-black/25 text-[#faf3e6]/75'
                    }`}
                  >
                    <div className="text-xs font-bold">{m.name}</div>
                    <div className="mt-0.5 text-[10px] opacity-75">{m.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Riso Ink Swatches */}
            <div>
              <label className="text-xs font-semibold text-[#f7d683]">2. Riso 专色油墨组合</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {RISO_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, paletteId: p.id }))}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                      settings.paletteId === p.id
                        ? 'border-[#f7d683] bg-[#e2b055]/18 text-[#faf3e6]'
                        : 'border-white/10 bg-black/25 text-[#faf3e6]/75'
                    }`}
                  >
                    <span className="flex shrink-0 -space-x-1">
                      <span
                        className="h-4 w-4 rounded-full ring-1 ring-white/40"
                        style={{ backgroundColor: p.inkAHex }}
                      />
                      <span
                        className="h-4 w-4 rounded-full ring-1 ring-white/40"
                        style={{ backgroundColor: p.inkBHex }}
                      />
                    </span>
                    <span className="truncate text-[11px] font-medium">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Sliders */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-3.5 text-xs">
              <div>
                <div className="flex justify-between text-[#faf3e6]/80">
                  <span>网点 / 像素颗粒感</span>
                  <span className="font-mono-retro text-[#f7d683]">{settings.dotScale}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={0.5}
                  value={settings.dotScale}
                  onChange={(e) => setSettings((s) => ({ ...s, dotScale: Number(e.target.value) }))}
                  className="mt-1 w-full accent-[#e2b055]"
                />
              </div>

              {settings.mode === 'riso-halftone' && (
                <div>
                  <div className="flex justify-between text-[#faf3e6]/80">
                    <span>孔版套印微错位（灵魂细节）</span>
                    <span className="font-mono-retro text-[#f7d683]">{settings.misregister}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={0.5}
                    value={settings.misregister}
                    onChange={(e) => setSettings((s) => ({ ...s, misregister: Number(e.target.value) }))}
                    className="mt-1 w-full accent-[#c63b32]"
                  />
                </div>
              )}

              <div>
                <div className="flex justify-between text-[#faf3e6]/80">
                  <span>画面对比度</span>
                  <span className="font-mono-retro text-[#f7d683]">
                    {settings.contrast >= 0 ? `+${settings.contrast}` : settings.contrast}
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={45}
                  step={3}
                  value={settings.contrast}
                  onChange={(e) => setSettings((s) => ({ ...s, contrast: Number(e.target.value) }))}
                  className="mt-1 w-full accent-[#e2b055]"
                />
              </div>
            </div>

            {/* 5. Typography & Layout */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-[#f7d683]">3. 贺卡文字与打印拼版</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={settings.headline}
                  onChange={(e) => setSettings((s) => ({ ...s, headline: e.target.value }))}
                  placeholder="封面主标题"
                  className="rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-base text-[#faf3e6] focus:border-[#f7d683] focus:outline-none sm:text-xs"
                />
                <input
                  type="text"
                  maxLength={14}
                  value={settings.yearTag}
                  onChange={(e) => setSettings((s) => ({ ...s, yearTag: e.target.value }))}
                  placeholder="年份日期"
                  className="rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-base text-[#faf3e6] focus:border-[#f7d683] focus:outline-none sm:text-xs"
                />
              </div>
              <input
                type="text"
                maxLength={32}
                value={settings.caption}
                onChange={(e) => setSettings((s) => ({ ...s, caption: e.target.value }))}
                placeholder="封面底部的温暖短句"
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-base text-[#faf3e6] focus:border-[#f7d683] focus:outline-none sm:text-xs"
              />
              <input
                type="text"
                maxLength={24}
                value={settings.signature}
                onChange={(e) => setSettings((s) => ({ ...s, signature: e.target.value }))}
                placeholder="落款署名（印在内页与封底）"
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-base text-[#faf3e6] focus:border-[#f7d683] focus:outline-none sm:text-xs"
              />

              <div className="grid grid-cols-1 gap-1.5 pt-1">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSettings((s) => ({ ...s, layout: opt.id }));
                      if (opt.id !== 'quarter-fold') setPreviewTab('sheet');
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                      settings.layout === opt.id
                        ? 'border-[#f7d683] bg-[#e2b055]/18 font-semibold text-[#faf3e6]'
                        : 'border-white/10 bg-black/25 text-[#faf3e6]/75'
                    }`}
                  >
                    <span>{opt.name}</span>
                    <span className="text-[10px] text-[#f7d683]">{opt.badge}</span>
                  </button>
                ))}
              </div>

              {myTreeId && settings.layout === 'quarter-fold' && (
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#e2b055]/30 bg-[#e2b055]/10 px-3 py-2 text-xs text-[#f7d683]">
                  <input
                    type="checkbox"
                    checked={attachTreeQr}
                    onChange={(e) => setAttachTreeQr(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#c63b32]"
                  />
                  <span>封底印上我的圣诞树二维码（实体贺卡引流回线上看树 🎄）</span>
                </label>
              )}
            </div>

            {/* 6. Export Buttons */}
            <div className="space-y-2 border-t border-white/10 pt-4">
              {settings.layout !== 'digital-card' ? (
                <button
                  type="button"
                  disabled={exporting || !sourceImg}
                  onClick={() => void handleExportPdf()}
                  className="wax-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold disabled:opacity-50"
                >
                  <FileText className="h-4 w-4" />
                  <span>{exporting ? '正在生成 300 DPI 打印稿…' : '导出标准 A4 打印 PDF（300 DPI）'}</span>
                </button>
              ) : null}

              <button
                type="button"
                disabled={exporting || !sourceImg}
                onClick={() => void handleExportPng()}
                className={`${
                  settings.layout === 'digital-card'
                    ? 'wax-btn'
                    : 'border border-[#e2b055]/40 bg-[#e2b055]/15 text-[#f7d683] hover:bg-[#e2b055]/25'
                } flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-semibold disabled:opacity-50 sm:text-sm`}
              >
                <Download className="h-4 w-4" />
                <span>{exporting ? '导出中…' : '导出高清 PNG 图片'}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
