# 技术细节文档

> 用途：记录对接时需要的技术内容（如后端返回规则、数据库表结构、编解码协议等）。每次开发后须同步更新。

---

## v1.15 - 雪景球物理声效修复与移动端全站响应式适配

- **雪景球交互音效重构（`public/audio/` + `src/lib/audioEngine.ts` + `src/components/SnowGlobeCanvas.tsx`）**：
  - 移除前序 `0.8s` 慢起音且拖拽时多路叠音的 `sfx-chime.mp3`（2.22s 上行金属风铃扫弦），替换为经母带裁剪与瞬态对齐的 `sfx-jingle.mp3`（`11 KB`，`0.88s` 轻脆雪球铃音，Reitanna CC0 1.0）与 `sfx-unwrap.mp3`（`18 KB`，`1.45s` 解锁亮音，Mixkit）。
  - `src/lib/audioEngine.ts` 接入参考 `StarKnightt/nyc-snow-globe` 设计的实时 Web Audio 物理声场引擎：
    - `playGlassGrab()`：按下球体或点击“猛晃起雪”时触发 1180/2740/4410 Hz 三谐波玻璃轻叩声；
    - `updateGlobeSwirl(shakeSpeed, swirlEnergy)`：持续驱动带通滤波液流漩涡与气泡脉冲，静止时增益归零；
    - `playBaseSettle()`：松手落桌瞬间发出低频胡桃木底座沉降声；
    - `playShakeChime()`：单声部复用 + `550ms` 节流防叠音，拖拽速度阈值 `speed > 38` 且最小间隔 `650ms` 触发；
    - `playUnwrapChime()`：触发 `sfx-unwrap.mp3` 清亮解锁音。
- **移动端响应式布局（`< 768px` / `375×812` / 微信与 iOS Safari 视口）**：
  - `index.html` 与 `src/App.tsx`：添加 `viewport-fit=cover` 并在根容器增加 `pb-16 md:pb-0` 为底部固定导航预留安全边距。
  - `src/components/TopNav.tsx`：移动端顶栏精简为品牌标识与三枚音频开关，新增 `md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 pb-[env(safe-area-inset-bottom)]` 四栏毛玻璃底部标签栏。
  - `src/components/SnowGlobeCanvas.tsx` 与 `src/pages/SnowGlobePage.tsx`：竖屏动态计算相机景深（`aspect < 0.92 ? 8.75 / Math.max(0.76, aspect) : 8.75`）、移动端舞台高度 `h-[345px] sm:h-[510px]`、底部两行三列操作栅格，以及收紧 `veilOpen` 揭示弹窗内边距适配窄屏。
  - `src/pages/HomePage.tsx`、`TreeLandingPage.tsx`、`TreeRoomPage.tsx`、`RisoStudioPage.tsx`：统一表单输入 `text-base` 抑制 iOS 自动放大；收紧移动端挂件尺寸与发件人胶囊宽度；Riso 工作台在 `375px` 屏幕下按 `h-[280px] w-[198px]` 与展开 `scale-[0.65]` 居中完整呈现对折展开卡。

---

## v1.12 - 真实实录音频系统（壁炉/轻音乐/不间断八音盒）与 CI 工作流

- **音频资产（`public/audio/`，均经 `ffmpeg` 响度均衡与无缝交叉淡变母带处理）**：
  - `fireplace.mp3`（CC0 1.0，融合 `silencyo` 与 `NoOneIsReal` 真实木柴壁炉噼啪声，42s 首尾交叉淡变无缝循环）
  - `bgm-piano.mp3`（CC BY 4.0，Kevin MacLeod《Silent Night》暖冬独奏钢琴背景轻音乐）
  - `musicbox-antique.mp3`（CC0 1.0，`thulitt` 古董手摇金属八音盒实录，裁除首尾静音无缝循环）
  - `musicbox-waltz.mp3`（CC BY 4.0，Kevin MacLeod 八音盒 × 大提琴圣诞圆舞曲）
  - `musicbox-jingle.mp3`（CC BY 4.0，Kevin MacLeod 欢快圣诞经典）
  - `musicbox-jazzy.mp3`（CC BY 4.0，Kevin MacLeod《Nouvelle Noël》爵士圣诞铃音）
  - `sfx-chime.mp3`（CC BY 4.0，`pjcohen` 真实清脆金属风铃扫弦音效）
- **音频引擎重构（`src/lib/audioEngine.ts`）**：
  - 放弃合成器单调脉冲与易被浏览器节流的 `setTimeout` 音序器，改为三路独立真实音频轨（`轻音乐 BGM` / `八音盒` / `真实壁炉`）：
    - `轻音乐` 与 `八音盒` 互斥防串音，`真实壁炉` 可与任意音乐叠加；
    - 全轨启用 `audio.loop = true` + `ended` 兜底重播 + `visibilitychange` 切回前台恢复守护，修复八音盒播放片刻自停问题；点击挂件信纸或切换曲目均持续无缝循环，直至用户主动关闭。
- **自动化工作流**：新增 `.github/workflows/deploy.yml`（推送 `main` 分支自动执行构建与条件化 Cloudflare Pages 部署）。

---

## v1.11 - 3D 电子雪景球电影级写实渲染升级

- **新增模块**：
  - `src/lib/globeTextures.ts`：纯内存 Canvas 程序化 PBR 纹理引擎（`PMREMGenerator` 室内暖光环境反射贴图、胡桃木纹理与凹凸贴图、原木壁板/石砖烟囱/雪晶微闪/橘猫虎斑/毛线针织纹理、暖光光晕精灵、桌面接触软阴影与焦散贴图、拉丝做旧黄铜铆钉铭牌）。
  - `src/lib/globeDioramas.ts`：有机起伏雪地地形高度函数 `getSnowTerrainY(x, z)` 及 5 套高细节写实微缩场景（A 字坡屋顶原木雪屋+冰凌+花环木门+动态袅袅炊烟、60+ 错落雪枝层叠圣诞冷杉+呼吸彩灯、虎斑绒毛圣诞橘猫+呼吸动效、绿罩银行家台灯书房桌+热气可可、提灯红围巾雪人）与维多利亚复古暖光路灯/礼盒/热可可配饰。
- **渲染管线升级（`src/components/SnowGlobeCanvas.tsx`）**：
  - 玻璃球：移除旧几何高光贴片，改用 `MeshPhysicalMaterial` 环境反射层 + 自定义 GLSL Schlick 菲涅尔光学边缘、柔和弧形窗光高光与底部玻璃液面焦散光带。
  - 雪花物理：自定义 GLSL `ShaderMaterial` 驱动 2,200 颗多粒径柔焦星闪雪花，依据 `getSnowTerrainY` 自然落雪并柔化融入雪面，彻底消除底座边缘白色圈环伪影。
  - 底座与光影：采用 `LatheGeometry` 车床曲面胡桃木底座 + 双道抛光黄铜环，启用 `PCFSoftShadowMap` 软阴影与默认正面 ±12° 柔和轻摇视角（支持 360° 自由拖拽）。

---

## v1.9 - Cloudflare Pages + D1 生产部署与域名配置

- **Cloudflare 账号**：`898249759@qq.com`（Account ID：`df18fdb9a0cdb35d06f35a6492ec9149`）
- **Cloudflare D1 数据库**：
  - 数据库名：`christmas-atelier-db`（APAC 区域）
  - Database UUID：`eb5e1ec8-b7e7-4d80-a5eb-5150cc2a8543`
  - 绑定变量名：`DB`（已配置在 `wrangler.toml` 及 Cloudflare Pages 项目 `production` 与 `preview` 环境中，已执行 `migrations/0001_init.sql` 建表 `trees` 与 `ornaments`）
- **Cloudflare Pages 项目**：
  - 项目名：`christmas-atelier`（`compatibility_date = 2026-12-12`）
  - 默认公网地址：`https://christmas-atelier.pages.dev`
  - 自定义域名：`xmas.vocabfan.online`（已在 Cloudflare Pages 绑定，待阿里云云解析添加 `CNAME xmas -> christmas-atelier.pages.dev` 后自动签发 SSL 生效）
- **GitHub 仓库**：`https://github.com/yangfanwudi/christmas-atelier`（默认分支 `main`；`.gitignore` 已屏蔽个人笔记 `我的想法.txt` 与 `我自己的各个网站的部署.txt`、`.local-data/`、`dist/` 等）
- **日常快速更新上线命令**：
  - 构建：`npm run build`
  - 部署：`npx wrangler pages deploy dist --project-name=christmas-atelier --branch=main`（在真实路径 `D:\Projects\AI研究\圣诞节快乐计划` 下执行，若遇系统 `%TEMP%` 锁文件可临时指定 `TEMP=node_modules\.tmp`）

---

## v1.7 - 冬日圣诞工坊（Christmas Atelier 2026）全栈技术细节

### 1. 项目栈与构建机制
- **前端**：React 19 + TypeScript 5.7 + Vite 6 + Tailwind CSS v4 + React Router v7 + Three.js + `jspdf` + `qrcode` + `lz-string` + `canvas-confetti` + `lucide-react`。
- **生产部署架构**：Cloudflare Pages + Cloudflare Pages Functions（`/functions/api/**`）+ Cloudflare D1（边缘 SQLite），推荐自定义域名 `xmas.vocabfan.online`（阿里云云解析 CNAME）。
- **Windows 目录联接（Junction）与 `%TEMP%` 兼容**：因本地工作区通过 `C:\Users\...\Desktop\AI研究` 联接至 `D:\Projects\AI研究`，统一通过 `scripts/run-vite.mjs` 在启动前执行 `fs.realpathSync` 切换至真实根目录并将 `TEMP`/`TMP` 重定向至 `node_modules/.tmp`，规避 Vite/esbuild 跨盘符路径报错与系统临时目录锁文件报错。
- **本地开发双引擎**：`server/localApiPlugin.ts` 挂载于 Vite 开发服务器，将 `/api/trees/**` 持久化至 `.local-data/store.json`，与线上 Cloudflare Pages Functions + D1 保持完全一致的接口协议。

### 2. 匿名圣诞树 / 袜子墙数据表与 API 规范（Cloudflare D1）
- **迁移脚本**：`migrations/0001_init.sql`
  - `trees(id, owner_name, title, theme, unlock_at, owner_token_hash, created_at)`
  - `ornaments(id, tree_id, ornament_type, sender_name, is_anonymous, hint, message, melody, reply_tree_id, is_public_after_unlock, slot_index, peeked_at, ip_hash, created_at)`
- **核心端点与安全规则**：
  - `POST /api/trees`：创建树/袜子墙，返回 `{ id, ownerName, title, theme, unlockAt, ownerToken, sharePath }`；数据库仅存 `ownerToken` 的 SHA-256 哈希。`unlockMode` 支持 `eve24`（`2026-12-25T00:00:00+08:00`）、`eve20`（`2026-12-24T20:00:00+08:00`）、`now`。
  - `GET /api/trees/:id`：可选请求头 `X-Owner-Token` 校验树主身份；内建示范树 `demo2026`。**服务端硬时间锁规则**：仅当 `(isOwner && (isUnlocked || isPeeked))` 或 `(!isOwner && isUnlocked && isPublicAfterUnlock)` 时才返回 `message` 与 `replyTreeId`，否则严格返回 `message: null`。同时返回 `peekThreshold=3`、`peekCreditsTotal`、`peekCreditsUsed`、`peekCreditsRemaining`。
  - `PATCH /api/trees/:id`（需 `X-Owner-Token`）：切换主题皮肤（`pine` | `frost` | `fireplace`）或修改标题。
  - `POST /api/trees/:id/ornaments`：免登录挂件，校验 18 种合法 `ornamentType`、4 种 `melody`、基础敏感词过滤、单树上限 120 枚、同 IP 哈希 10 分钟限流 12 次。返回 `{ id, ornamentType, slotIndex, totalOrnaments, unlockedNewPeekTicket }`。
  - `POST /api/trees/:id/ornaments/:ornamentId/peek`（需 `X-Owner-Token`）：消耗 1 张提前剧透券（`Math.floor(total / 3) - used > 0`），写入 `peeked_at` 并即时返回解锁后的 `message`。
  - `DELETE /api/trees/:id/ornaments/:ornamentId`（需 `X-Owner-Token`）：树主删除恶意/垃圾挂件。
- **树主跨设备钥匙恢复**：支持访问 `/tree/:id?claim=<ownerToken>` 自动写入 `localStorage` 并立即从地址栏清除 `claim` 参数防分享泄露。

### 3. 3D 电子雪景球 URL 零后端编解码协议（`/globe`）
- 编码位置：`src/lib/globeCodec.ts`（`lz-string` `compressToEncodedURIComponent`），挂载于 URL Hash `/globe#g=<encoded>`。
- 字段简写映射：`c`（主摆件 `cabin|tree|cat|desk|snowman`）、`a`（最多 2 个配饰 `gift|lantern|cocoa`）、`m`（氛围灯 `midnight|hearth|aurora`）、`s`（雪花样式 `classic|golddust|blizzard`）、`e`（底座黄铜牌刻字 ≤28 字）、`f`（送礼人署名 ≤16 字）、`k`（默认八音盒曲目）。

### 4. 双色 Riso & 1-bit A4 明信片规格（`/riso`）
- 引擎位置：`src/lib/risoEngine.ts`，100% 浏览器本地 Canvas 渲染，不上传图片。
- **Riso 双色半调**：支持 5 套专色油墨；Plate A（暖色版）旋转 `15°` + 可调套印错位 `misregister`，Plate B（深色版）旋转 `75°` 防摩尔纹，以 `multiply` 正片叠底合成并叠加纸纤维颗粒。
- **1-bit 抖动**：支持 Atkinson（6/8 误差扩散，适合合照人像与 2 毛黑白激光打印）、Floyd-Steinberg 与 4×4 Bayer。
- **A4 打印导出**：`quarter-fold`（单面 A4 四折，上半区自动 180° 倒置作为内页手写区，右下封面、左下封底支持附印圣诞树二维码）与 `dual-a6`（一页双卡），以 300 DPI（`2480×3508 px`）渲染并通过 `jsPDF` 输出精确 `210×297 mm` PDF。

### 5. 美术资产与声景
- 美术资产位于 `public/assets/`：`hero-atelier.jpg`、`tree-pine.jpg`、`tree-frost.jpg`、`wall-fireplace.jpg` 及 `public/assets/ornaments/*.png`（18 枚 256×256 透明贴纸挂件）。
- 声景引擎位于 `src/lib/audioEngine.ts`：零外部音频文件，纯 Web Audio API 实时合成壁炉布朗噪声+噼啪声、4 首八音盒曲目与摇晃/拆封音效。

---

## v1.6 - 文档规范要点

- **文件路径**：Technology.md、error.md、log.md、Develop.md 统一位于 Development 目录（大小写统一为 Development）。"Iog.md"为 log.md 笔误。
- **版本号规则**：常规修改按 v1.x 递增（如 v1.6）；对最高指令的授权修订加后缀（如 v1.6-spec）。
- **冲突裁决**：多条要求冲突时，一律以"先询问、后执行"为准，不得自行取舍。
- **落盘确认**：文档/代码修改在落盘前需经用户确认。
- **错误记录**：error.md 每条错误需编号（E-YYYYMMDD-序号），并与 log.md 版本号关联；每次改代码前必读 error.md。
- **开发日志**：每次写/改代码后须在 log.md 记录版本号、修改文件、每个文件的修改原因。
- **前置步骤**：开发前先读 Technology.md；不存在则先新建并写入已知技术细节。
