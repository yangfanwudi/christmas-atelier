import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Gift, Sparkles, TreePine } from 'lucide-react';
import { THEMES, type TreeTheme } from '../lib/ornaments';
import { createTree, getOwnedTrees } from '../lib/treeApi';
import { audioEngine } from '../lib/audioEngine';

export function TreeLandingPage() {
  const navigate = useNavigate();
  const ownedTrees = getOwnedTrees();

  const [theme, setTheme] = useState<TreeTheme>('pine');
  const [ownerName, setOwnerName] = useState('');
  const [title, setTitle] = useState('');
  const [unlockMode, setUnlockMode] = useState<'eve24' | 'eve20' | 'now'>('eve24');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim()) {
      setError('先写下你的昵称，朋友们点开链接才知道是谁的树哦 🎄');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const defaultTitle =
        theme === 'fireplace'
          ? `${ownerName.trim()}的暖炉袜子墙`
          : `${ownerName.trim()}的圣诞秘密树`;
      const created = await createTree({
        ownerName: ownerName.trim(),
        title: title.trim() || defaultTitle,
        theme,
        unlockMode,
      });
      audioEngine.playUnwrapChime();
      navigate(`/tree/${created.id}?justCreated=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const themeList = Object.values(THEMES);

  return (
    <main className="relative z-20 mx-auto max-w-4xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e2b055]/40 bg-[#e2b055]/10 px-3 py-1 text-[11px] font-medium text-[#f7d683] sm:px-3.5 sm:text-xs">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>免注册 5 秒开树 · 真时间锁 · 集满 3 个剧透</span>
        </div>
        <h1 className="mt-3.5 text-2xl font-bold text-[#faf3e6] sm:mt-4 sm:text-4xl">
          领一棵你的匿名圣诞树 / 袜子墙
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm text-[#faf3e6]/75">
          把链接或二维码海报丢进朋友圈和微信群，朋友们不用登录，选一枚烤红薯/冰美式/防脱发符写句悄悄话——锁定到平安夜一起拆封！
        </p>
      </div>

      {/* Existing owned trees quick entry */}
      {ownedTrees.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#e2b055]/30 bg-[#142d23]/80 p-4">
          <div className="flex items-center justify-between text-xs text-[#f7d683]">
            <span className="font-semibold">🔑 我在这台设备领过的圣诞树</span>
            <span className="text-[#faf3e6]/60">点击直接以树主身份进入</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {ownedTrees.map((t) => (
              <Link
                key={t.id}
                to={`/tree/${t.id}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#e2b055]/35 bg-[#0d211a] px-3.5 py-1.5 text-xs font-medium text-[#faf3e6] transition hover:border-[#f7d683] hover:text-[#f7d683]"
              >
                <TreePine className="h-3.5 w-3.5 text-[#e2b055]" />
                <span>{t.title}</span>
                <ArrowRight className="h-3 w-3 opacity-70" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Creation Studio Card */}
      <form onSubmit={handleSubmit} className="glass-panel mt-7 rounded-3xl p-5 sm:p-8">
        {/* Step 1: Pick Theme */}
        <div>
          <label className="block text-sm font-semibold text-[#f7d683]">
            1. 选一款你喜欢的圣诞载体皮肤（后续可随时切换）
          </label>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-4">
            {themeList.map((item) => {
              const selected = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                    selected
                      ? 'border-[#f7d683] ring-2 ring-[#f7d683]/45'
                      : 'border-white/15 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-black/30">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex-1 bg-[#0b1b15]/95 p-2 sm:p-3">
                    <div className="text-[11px] font-bold leading-snug text-[#faf3e6] sm:text-sm">{item.name}</div>
                    <div className="mt-0.5 hidden text-[11px] text-[#faf3e6]/60 sm:block">
                      {item.subtitle}
                    </div>
                  </div>
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-[#c63b32] px-1.5 py-0.5 text-[9px] font-bold text-[#faf3e6] shadow sm:right-2 sm:top-2 sm:px-2 sm:text-[10px]">
                      已选
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Nickname & Title */}
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ownerName" className="block text-sm font-semibold text-[#f7d683]">
              2. 你的昵称 <span className="text-[#c63b32]">*</span>
            </label>
            <input
              id="ownerName"
              type="text"
              maxLength={18}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="比如：阿星 / 小林 / 卷心菜"
              className="mt-2 w-full rounded-xl border border-[#e2b055]/30 bg-[#0b1b15]/90 px-4 py-3 text-base text-[#faf3e6] placeholder:text-[#faf3e6]/35 focus:border-[#f7d683] focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="treeTitle" className="block text-sm font-semibold text-[#f7d683]">
              树名 / 袜子墙标题 <span className="text-xs font-normal text-[#faf3e6]/55">(选填)</span>
            </label>
            <input
              id="treeTitle"
              type="text"
              maxLength={42}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                ownerName.trim()
                  ? theme === 'fireplace'
                    ? `${ownerName.trim()}的暖炉袜子墙`
                    : `${ownerName.trim()}的圣诞秘密树`
                  : '不填将自动生成专属标题'
              }
              className="mt-2 w-full rounded-xl border border-[#e2b055]/30 bg-[#0b1b15]/90 px-4 py-3 text-base text-[#faf3e6] placeholder:text-[#faf3e6]/35 focus:border-[#f7d683] focus:outline-none sm:text-sm"
            />
          </div>
        </div>

        {/* Step 3: Unlock Rule */}
        <div className="mt-6">
          <label className="flex items-center gap-1.5 text-sm font-semibold text-[#f7d683]">
            <Clock className="h-4 w-4" />
            <span>3. 悄悄话拆封时间</span>
          </label>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
            {[
              {
                id: 'eve24' as const,
                title: '12/24 24:00（推荐）',
                desc: '平安夜零点统一拆封，集满 3 个可提前剧透 1 条',
              },
              {
                id: 'eve20' as const,
                title: '12/24 20:00 平安夜',
                desc: '平安夜晚上八点提前拆封，陪你过平安夜',
              },
              {
                id: 'now' as const,
                title: '立即拆封（开放模式）',
                desc: '收到就能立刻看，适合聚会实时互动或马上体验',
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setUnlockMode(opt.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  unlockMode === opt.id
                    ? 'border-[#f7d683] bg-[#e2b055]/15 text-[#faf3e6]'
                    : 'border-white/15 bg-[#0b1b15]/60 text-[#faf3e6]/75 hover:border-white/30'
                }`}
              >
                <div className="text-xs font-bold">{opt.title}</div>
                <div className="mt-1 text-[11px] leading-snug opacity-75">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-[#c63b32]/60 bg-[#c63b32]/15 px-3.5 py-2.5 text-xs text-[#ffb4ae]">
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/tree/demo2026"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f7d683]/90 underline decoration-[#e2b055]/45 underline-offset-4 hover:text-white"
          >
            <Gift className="h-3.5 w-3.5" />
            <span>先逛逛已挂满怪奇挂件的示范树</span>
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="wax-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold disabled:opacity-60 sm:w-auto sm:text-base"
          >
            <TreePine className="h-4 w-4" />
            <span>{submitting ? '正在点亮你的圣诞树…' : '免费生成我的专属圣诞树'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </main>
  );
}
