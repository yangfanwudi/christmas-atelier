import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Disc3, Flame, Home, Music, Sparkles, TreePine, Printer, Snowflake } from 'lucide-react';
import { audioEngine } from '../lib/audioEngine';

export function TopNav() {
  const { pathname } = useLocation();
  const [audio, setAudio] = useState(() => audioEngine.getState());

  useEffect(() => audioEngine.subscribe(() => setAudio(audioEngine.getState())), []);

  const navItems = [
    { to: '/tree', label: '匿名圣诞树', mobileLabel: '圣诞树', icon: TreePine, hot: true },
    { to: '/globe', label: '3D雪景球', mobileLabel: '雪景球', icon: Snowflake, hot: false },
    { to: '/riso', label: 'Riso明信片', mobileLabel: '明信片', icon: Printer, hot: false },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#e2b055]/20 bg-[#0b1b15]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <Link
            to="/"
            className="group flex min-w-0 items-center gap-2 text-[#faf3e6] transition-opacity hover:opacity-95 sm:gap-2.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e2b055]/40 bg-gradient-to-br from-[#1f4e3c] to-[#0f261e] text-[#f7d683] shadow-inner">
              <Sparkles className="h-4 w-4 transition-transform duration-300 group-hover:rotate-12" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold tracking-wide text-[#faf3e6] sm:text-base">
                冬日圣诞工坊
              </div>
              <div className="font-mono-retro hidden text-[10px] tracking-[0.18em] text-[#e2b055]/80 sm:block">
                CHRISTMAS ATELIER · 2026
              </div>
            </div>
          </Link>

          {/* Desktop/Tablet Inline Nav */}
          <nav className="hidden items-center gap-1.5 md:flex">
            {navItems.map(({ to, label, icon: Icon, hot }) => {
              const active = pathname === to || pathname.startsWith(`${to}/`);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${
                    active
                      ? 'bg-[#e2b055]/20 text-[#f7d683] ring-1 ring-[#e2b055]/50'
                      : 'text-[#faf3e6]/78 hover:bg-white/5 hover:text-[#faf3e6]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                  {hot && !active && (
                    <span className="rounded-full bg-[#c63b32] px-1.5 py-0.5 text-[9px] font-semibold text-[#faf3e6]">
                      HOT
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Audio Controls (cleanly visible on both mobile & desktop) */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => audioEngine.toggleBgm()}
              title={audio.bgmOn ? '关闭暖冬钢琴背景音乐' : '开启暖冬钢琴背景轻音乐'}
              className={`flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] transition-all sm:px-2.5 sm:text-xs ${
                audio.bgmOn
                  ? 'border-[#7de2a7]/70 bg-[#1e5c40]/45 text-[#aef5c9]'
                  : 'border-white/15 bg-white/5 text-[#faf3e6]/75 hover:border-[#7de2a7]/45 hover:text-[#faf3e6]'
              }`}
            >
              <Disc3 className={`h-3.5 w-3.5 shrink-0 ${audio.bgmOn ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
              <span className="hidden sm:inline">轻音乐</span>
            </button>

            <button
              type="button"
              onClick={() => audioEngine.toggleMusicBox()}
              title={audio.musicOn ? '关闭古董八音盒（循环中）' : '开启古董八音盒（循环播放）'}
              className={`flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] transition-all sm:px-2.5 sm:text-xs ${
                audio.musicOn
                  ? 'border-[#e2b055]/75 bg-[#e2b055]/25 text-[#f7d683]'
                  : 'border-white/15 bg-white/5 text-[#faf3e6]/75 hover:border-[#e2b055]/45 hover:text-[#faf3e6]'
              }`}
            >
              <Music className={`h-3.5 w-3.5 shrink-0 ${audio.musicOn ? 'animate-pulse' : ''}`} />
              <span className="hidden sm:inline">八音盒</span>
            </button>

            <button
              type="button"
              onClick={() => audioEngine.toggleFireplace()}
              title={audio.fireplaceOn ? '关闭真实壁炉木柴声' : '开启真实壁炉木柴噼啪声'}
              className={`flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] transition-all sm:px-2.5 sm:text-xs ${
                audio.fireplaceOn
                  ? 'border-[#e8823a]/75 bg-[#e8823a]/25 text-[#ffb980]'
                  : 'border-white/15 bg-white/5 text-[#faf3e6]/75 hover:border-[#e8823a]/45 hover:text-[#faf3e6]'
              }`}
            >
              <Flame className={`h-3.5 w-3.5 shrink-0 ${audio.fireplaceOn ? 'animate-pulse' : ''}`} />
              <span className="hidden sm:inline">壁炉</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Sticky Bottom Tab Bar (thumb-friendly, zero top-bar squeeze) */}
      <nav
        aria-label="移动端主导航"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[#e2b055]/25 bg-[#091812]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition ${
            pathname === '/' ? 'text-[#f7d683]' : 'text-[#faf3e6]/70'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>工坊</span>
        </Link>
        {navItems.map(({ to, mobileLabel, icon: Icon, hot }) => {
          const active = pathname === to || pathname.startsWith(`${to}/`);
          return (
            <Link
              key={to}
              to={to}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition ${
                active ? 'text-[#f7d683]' : 'text-[#faf3e6]/70'
              }`}
            >
              <div className="relative">
                <Icon className="h-4 w-4" />
                {hot && !active && (
                  <span className="absolute -right-2 -top-1 h-2 w-2 rounded-full bg-[#c63b32]" />
                )}
              </div>
              <span className="whitespace-nowrap">{mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
