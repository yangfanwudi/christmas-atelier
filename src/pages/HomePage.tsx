import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gift, Printer, Snowflake, Sparkles, TreePine, Clock } from 'lucide-react';
import { ORNAMENTS } from '../lib/ornaments';

const CHRISTMAS_EVE_TARGET = Date.parse('2026-12-25T00:00:00+08:00');

function getCountdown() {
  const diff = Math.max(0, CHRISTMAS_EVE_TARGET - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { diff, days, hours, minutes, seconds };
}

export function HomePage() {
  const [countdown, setCountdown] = useState(getCountdown);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const featuredOrnaments = ORNAMENTS.slice(0, 9);

  return (
    <main className="relative z-20 mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      {/* Hero Atelier Showcase */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#e2b055]/30 bg-[#0b1c16] shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
        <div className="relative grid items-center gap-6 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="relative z-10 p-5 sm:p-10 lg:col-span-6">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#e2b055]/35 bg-[#e2b055]/10 px-3 py-1 text-[11px] text-[#f7d683] sm:gap-2 sm:px-3.5 sm:text-xs">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {countdown.diff > 0 ? (
                <span className="font-mono-retro truncate">
                  距 12/24 24:00 拆封还剩 {countdown.days}天 {String(countdown.hours).padStart(2, '0')}:
                  {String(countdown.minutes).padStart(2, '0')}:{String(countdown.seconds).padStart(2, '0')}
                </span>
              ) : (
                <span>圣诞节快乐！所有平安夜秘密信已开放拆封 ✨</span>
              )}
            </div>

            <h1 className="mt-4 text-[26px] font-bold leading-[1.26] tracking-tight text-[#faf3e6] sm:mt-5 sm:text-5xl">
              把今年没说出口的温柔，
              <span className="block bg-gradient-to-r from-[#f7d683] via-[#f2c46d] to-[#e8823a] bg-clip-text text-transparent">
                挂上树、装进雪球、印成纸
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#faf3e6]/80 sm:mt-4 sm:text-base">
              告别广告满天飞的老网页。领一棵专属圣诞树或壁炉袜子墙发给朋友，用烤红薯、冰美式、防脱发御守和摸鱼鱼装满整个十二月——所有悄悄话锁定到平安夜零点一起拆封！
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                to="/tree"
                className="wax-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold sm:w-auto sm:text-base"
              >
                <TreePine className="h-4 w-4" />
                <span>5 秒领一棵我的圣诞树</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/tree/demo2026"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#e2b055]/45 bg-[#e2b055]/10 px-5 py-3 text-sm font-medium text-[#f7d683] transition hover:bg-[#e2b055]/20 sm:w-auto sm:py-3.5"
              >
                <Gift className="h-4 w-4" />
                <span>先逛逛示范树</span>
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#faf3e6]/65">
              <span>✦ 朋友免注册 20 秒挂件</span>
              <span>✦ 服务端硬时间锁防剧透</span>
              <span>✦ 集满 3 个获提前剧透券</span>
              <span>✦ 一键生成微信二维码海报</span>
            </div>
          </div>

          {/* Right Storybook Illustration */}
          <div className="relative lg:col-span-6">
            <div className="relative mx-4 mb-5 overflow-hidden rounded-2xl border border-[#e2b055]/30 shadow-2xl lg:m-5">
              <img
                src="/assets/hero-atelier.jpg"
                alt="冬日圣诞工坊：阁楼雪夜木窗、微缩圣诞树、玻璃雪景球、Riso 蜡封明信片与打盹橘猫"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1c16]/70 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0b1c16]/75 px-3 py-2 backdrop-blur-md sm:px-3.5">
                <span className="truncate text-xs text-[#f7d683]">✦ 复古绘本暖光手作工坊</span>
                <span className="font-mono-retro hidden shrink-0 text-[11px] text-[#faf3e6]/75 sm:inline">NO ADS · PURE HOLIDAY</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quirky Ornaments Teaser Ribbon */}
      <section className="mt-10 rounded-3xl border border-[#e2b055]/20 bg-[#122a21]/70 px-5 py-6 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-[#e2b055]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>18 枚手绘贴纸挂件已就位</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-[#faf3e6] sm:text-xl">
              猜猜朋友会在你的树上挂「烤红薯」还是「防脱发御守」？
            </h2>
          </div>
          <Link
            to="/tree"
            className="text-xs font-medium text-[#f7d683] underline decoration-[#e2b055]/50 underline-offset-4 hover:text-white sm:text-sm"
          >
            立即去领树收集挂件 →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3 lg:grid-cols-9">
          {featuredOrnaments.map((orn, idx) => (
            <Link
              key={orn.id}
              to="/tree"
              className="group flex flex-col items-center rounded-2xl border border-white/10 bg-[#0d211a]/80 p-2 text-center transition-all hover:-translate-y-1 hover:border-[#e2b055]/50 hover:bg-[#17362b] sm:p-2.5"
            >
              <img
                src={orn.image}
                alt={orn.name}
                className="h-14 w-14 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-110 sm:h-16 sm:w-16"
                style={{ animationDelay: `${idx * 0.25}s` }}
              />
              <span className="mt-1 text-[11px] font-semibold text-[#faf3e6] sm:mt-1.5 sm:text-xs">{orn.name}</span>
              <span className="text-[10px] text-[#e2b055]/85">{orn.tag}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Three Atelier Wings */}
      <section className="mt-12">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <div className="font-mono-retro text-xs tracking-[0.2em] text-[#e2b055]">
              ATELIER COLLECTION · 01 / 02 / 03
            </div>
            <h2 className="mt-1 text-2xl font-bold text-[#faf3e6] sm:text-3xl">
              工坊三件套 · 承包你的整个圣诞仪式感
            </h2>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {/* Card 1: Viral Flagship */}
          <Link
            to="/tree"
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#c63b32]/50 bg-gradient-to-b from-[#1a3a2d] to-[#0f231c] p-6 shadow-xl transition-all hover:-translate-y-1 hover:border-[#e2b055]/70"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#c63b32] px-3 py-1 text-xs font-semibold text-[#faf3e6]">
                  🔥 主打社交裂变
                </span>
                <TreePine className="h-5 w-5 text-[#f7d683]" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-[#faf3e6]">
                匿名圣诞树 / 壁炉袜子墙
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#faf3e6]/78">
                三套绘本主题（冷杉树 / 霜雪白松 / 砖红壁炉）任选，18 款怪奇贴纸挂件，留神秘线索 + 八音盒点歌。集满 3 个挂件得提前剧透券，一键生成朋友圈二维码海报！
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm font-semibold text-[#f7d683]">
              <span>去领我的圣诞树</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          {/* Card 2: 3D Snow Globe */}
          <Link
            to="/globe"
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#e2b055]/25 bg-gradient-to-b from-[#142a3a] to-[#0d1c29] p-6 shadow-xl transition-all hover:-translate-y-1 hover:border-[#e2b055]/65"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-[#e2b055]/40 bg-[#e2b055]/15 px-3 py-1 text-xs font-semibold text-[#f7d683]">
                  ✨ 零后端 3D 送礼
                </span>
                <Snowflake className="h-5 w-5 text-[#9bd3ff]" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-[#faf3e6]">
                装进链接送人的 3D 雪景球
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#faf3e6]/78">
                鼠标猛晃或手机摇一摇，两千颗雪花随物理惯性翻涌沉降。自选树/橘猫/亮灯书桌/小木屋摆件、在胡桃木底座黄铜牌刻一句话，一键生成专属礼物链接发给 TA！
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm font-semibold text-[#9bd3ff]">
              <span>亲手装一颗雪景球</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          {/* Card 3: Riso Postcard */}
          <Link
            to="/riso"
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#e2b055]/25 bg-gradient-to-b from-[#2b1f1b] to-[#1a1210] p-6 shadow-xl transition-all hover:-translate-y-1 hover:border-[#e2b055]/65"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-[#e8823a]/40 bg-[#e8823a]/15 px-3 py-1 text-xs font-semibold text-[#ffb980]">
                  🖨️ 1 元线下实体贺卡
                </span>
                <Printer className="h-5 w-5 text-[#ffb980]" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-[#faf3e6]">
                双色孔版 Riso 圣诞明信片
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#faf3e6]/78">
                合照纯本地处理成正宗红绿 Riso 网点套印或 1-bit 杂志抖动风，自动拼出「A4 单面四折立体贺卡」300 DPI PDF——打印店 1 块钱打出来一折就能亲手递出去！
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm font-semibold text-[#ffb980]">
              <span>制作我的实体贺卡</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </section>

      <footer className="mt-16 border-t border-[#e2b055]/15 pt-8 text-center text-xs text-[#faf3e6]/50">
        <p className="font-mono-retro tracking-wider">
          CHRISTMAS ATELIER 2026 · XMAS.VOCABFAN.ONLINE
        </p>
        <p className="mt-1.5">
          冬日手作，纯净无广告 · 愿你在这个十二月收获满树热腾腾的悄悄话 🎄
        </p>
        <p className="mt-2 text-[10px] text-[#faf3e6]/35">
          Audio Credits: Fireplace, Antique Music Box &amp; Tiny Bells (CC0: silencyo, NoOneIsReal, thulitt, Reitanna; Mixkit) · Holiday Piano &amp; Carols (CC BY 4.0: Kevin MacLeod)
        </p>
      </footer>
    </main>
  );
}
