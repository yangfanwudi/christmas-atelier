# 开发日志

> 使用规范：每次写代码/改代码后，记录本次修改的版本号、修改的文件、每个文件的修改原因，用于错误追查和追责。

---

## v1.15 - 修复摇动雪景球音效错误并完成全站移动端适配

### 修改的文件

- **public/audio/sfx-jingle.mp3**（新增）& **public/audio/sfx-unwrap.mp3**（新增）& **public/audio/sfx-chime.mp3**（删除）：替换原 `2.22s` 慢起音上行风铃扫弦为 `0.88s` 轻脆雪球晃动铃音与 `1.45s` 解锁亮音。
- **src/lib/audioEngine.ts**：新增 Web Audio 实时物理雪景球声效（玻璃轻叩 `playGlassGrab`、液体涡流 `updateGlobeSwirl`、木底座落桌 `playBaseSettle`）及 `550ms` 单声部节流晃铃/解锁音播放。
- **src/components/SnowGlobeCanvas.tsx**：接入拖拽/点击物理音效回调与 `650ms` 晃动铃音节流；补充竖屏宽容相机距离与 `345px` 移动端舞台高度。
- **index.html** & **src/App.tsx** & **src/components/TopNav.tsx**：新增 `viewport-fit=cover` 与移动端四栏固定底部导航，避免顶部导航窄屏拥挤。
- **src/pages/HomePage.tsx** & **README.md**：同步移动端首屏排版尺寸与新版开源音频署名。
- **src/pages/TreeLandingPage.tsx** & **src/pages/TreeRoomPage.tsx**：优化 3 列主题卡片、树上挂件/壁炉挂袜触控尺寸、底部弹窗安全高度与 `text-base` 输入防放大，修复手机端挂件重叠与表单裁切问题。
- **src/pages/SnowGlobePage.tsx** & **src/pages/RisoStudioPage.tsx**：重排移动端两行控制按钮、紧凑化揭示弹窗，并缩放 Riso 3D 折叠贺卡（含双页展开状态）确保 `375px` 宽屏无横向溢出。

---

## v1.14 - 小红书竖屏宣传视频制作与发布配套

### 修改的文件

- **.gitignore**：新增忽略 `exports/` 目录，避免将本地导出的高清 MP4 成片提交至 Git 仓库。

### 产出与验证要点

- 结合 GitHub 开源视频流水线思路（Remotion 风格帧步进 + Playwright/CDP 实机录屏 + FFmpeg 管道合成），产出 `1080×1920` 30fps 小红书竖屏宣传视频 `exports/yangfan-xmas-reel.mp4`（`18.0s`，H.264 + AAC 立体声，`6,671 KB`）。
- 成片完整嵌入用户海报《羊饭的圣诞秘密树》（首尾高清定格、二维码清晰可扫）、怪奇挂件上树演示、剧透券火漆拆封，以及实机录制的 3D 雪景球（刻字`羊饭 · 2026 圣诞快乐`）与 Riso 折叠贺卡，配乐采用工程内 CC BY 4.0 / CC0 实录八音盒圆舞曲与壁炉声。
- 已完成 7 帧分镜抽检与 `ffprobe` 校验，所有画面留白与文案无重叠。

---

## v1.13 - 修复 GitHub Actions 构建失败与跨盘联接锁文件问题

### 修改的文件

- **package-lock.json**：在真实物理路径 `D:\Projects\AI研究\圣诞节快乐计划` 下重新生成标准跨平台锁文件，彻底清除因跨盘 `--prefix` 写入的 `D:/Projects/...` 绝对路径键（解决错误 `E-20261213-02`）。
- **.github/workflows/deploy.yml**：修正步骤级 `secrets` 条件写法（通过 `env:` 间接判断，解决错误 `E-20261213-01`），并将安装命令改为 `npm install --no-audit --no-fund` 兼容 Linux runner 可选原生依赖。
- **Development/error.md**：按最高指令第 6 条完整记录错误 `E-20261213-01` 与 `E-20261213-02` 的现象、根因、解决方案与预防措施。

### 验证要点

- 核验新版 `package-lock.json` 中 `D:/Projects` 出现次数为 `0`，键名均为标准 `node_modules/...`。
- 推送至 GitHub `main` 分支后实测最新 GitHub Actions 工作流运行状态为 `completed / success`（全绿通过）。

---

## v1.12 - 真实壁炉与暖冬背景音乐升级、修复八音盒自停及 GitHub CI 部署工作流

### 修改的文件

- **public/audio/*.mp3**（新增 7 个经 `ffmpeg` 无缝循环与响度均衡处理的实录音频）：真实木柴噼啪壁炉（CC0）、暖冬钢琴背景轻音乐、古董手摇八音盒（CC0）、八音盒×大提琴圆舞曲、欢快铃儿响叮当、爵士圣诞铃音与真实金属风铃音效。
- **src/lib/audioEngine.ts**：全面重构为三路真实音频流引擎（`bgmOn` / `musicOn` / `fireplaceOn`），加入淡入淡出、`ended` 与 `visibilitychange` 双重永不停播守护，彻底解决旧版合成壁炉失真与八音盒播放几秒自停的问题。
- **src/lib/ornaments.ts / src/components/TopNav.tsx / src/pages/SnowGlobePage.tsx / src/pages/HomePage.tsx**：在导航栏与 3D 雪景球控制栏新增独立的「背景轻音乐」开关，更新曲目名称，并在页脚补充规范的 CC0 / CC BY 4.0 音频署名。
- **.github/workflows/deploy.yml**（新增）：配置 GitHub Actions `main` 分支自动构建与 Cloudflare Pages 部署工作流。
- **Development/Technology.md / README.md**：记录 v1.12 音频管线架构与开源音频署名清单。

### 验证要点

- 验证全部 7 路音频文件均可被 `ffmpeg` 正常母带生成且响应 HTTP 200，无 0 字节损坏文件。
- 验证构建通过、真实线上部署至 `https://xmas.vocabfan.online` 并推送至 GitHub `main` 分支。

---

## v1.11 - 3D 电子雪景球写实渲染与微缩场景全面重做

### 修改的文件

- **src/lib/globeTextures.ts**（新增）：实现程序化 PMREM 暖光工作室环境贴图、胡桃木/原木/石砖/雪晶微闪/虎斑毛/针织物 PBR 贴图、暖光光晕与拉丝铆钉黄铜铭牌纹理。
- **src/lib/globeDioramas.ts**（新增）：重写有机起伏雪地地形 `buildSnowTerrain` 与全部 5 套精细微缩摆件（原木坡顶雪屋+冰凌+花环门+动态烟雾、多层雪松+呼吸串灯、虎斑打盹橘猫+呼吸动效、绿罩台灯书桌+热气可可、提灯雪人）及维多利亚路灯等配饰。
- **src/components/SnowGlobeCanvas.tsx**：重写玻璃球为自定义 GLSL 光学菲涅尔着色器 + PMREM 物理反射双层结构（移除旧灰块高光）；改用 GLSL 柔焦星闪 2,200 粒子雪花系统并按地形高度自然落雪消隐（消除底部白环）；底座升级为 `LatheGeometry` 车床胡桃木曲线 + 双黄铜圈 + PCF 软阴影与正面轻摇构图。
- **Development/Technology.md**：补充 v1.11 3D 渲染管线与程序化纹理细节。

### 验证要点

- 本地浏览器 1280×800 逐一实测全部 5 套摆件与摇雪，零控制台/WebGL/GLSL 报错；实拍复验玻璃球顶部留白完整、正面原木雪屋与黄铜铭牌清晰醒目、雪花无底圈伪影。
- 完成生产构建、Cloudflare Pages 重部署（`https://xmas.vocabfan.online/globe`）及 GitHub `main` 分支推送。

---

## v1.10 - 清理旧副本并推送 GitHub 仓库与域名校验

### 修改的文件

- **.gitignore**：新增屏蔽本地个人文档（`我的想法.txt`、`我自己的各个网站的部署.txt`），防止将服务器部署清单等隐私笔记推送至公开 GitHub 仓库。
- **根目录旧副本清理**：删除已完整迁入 `Development/` 的 4 个根目录旧副本（`Develop.md`、`Technology.md`、`log.md`、`error.md`），仅保留 `Development/` 唯一真源。
- **Development/Technology.md**：补充 GitHub 仓库地址 `https://github.com/yangfanwudi/christmas-atelier`。

### 验证要点

- 确认 `git status` 不包含 `.local-data/`、`node_modules/`、`dist/` 及本地个人笔记。
- 成功推送至 GitHub 仓库 `yangfanwudi/christmas-atelier`（`main` 分支），并复查 `xmas.vocabfan.online` 自定义域名解析与 HTTPS 状态。

---

## v1.9 - Cloudflare Pages + D1 正式部署上线

### 修改的文件

- **wrangler.toml**：填入新建的 Cloudflare D1 数据库 `christmas-atelier-db` 正式 UUID（`eb5e1ec8-b7e7-4d80-a5eb-5150cc2a8543`），并将 `compatibility_date` 更新为 `2026-12-12`。
- **Development/Technology.md**：补充 v1.9 生产部署配置（D1 UUID、Pages 项目名、公网地址、`xmas.vocabfan.online` CNAME 映射及日常重部署命令）。

### 验证要点

- 云端 D1 数据库 `christmas-atelier-db`（APAC）建表成功，确认 `trees` 与 `ornaments` 表就绪。
- `wrangler pages deploy dist --project-name=christmas-atelier --branch=main` 成功编译 Functions 并上传全部 31 个静态资源至 `https://christmas-atelier.pages.dev`。
- 对生产地址 `https://christmas-atelier.pages.dev` 执行全链路真实 API 验收：`GET /`（200）、`GET /api/trees/demo2026`（7 枚挂件）、真实 D1 建树 → 挂满 3 枚挂件触发新剧透券 → 校验未解锁前服务端严格返回 `message: null` → 消耗剧透券实时拆封成功 → 测试脏数据已清空归零。
- 自定义域名 `xmas.vocabfan.online` 已在 Cloudflare Pages 绑定完毕，等待阿里云 DNS 添加 CNAME 记录生效。

---

## v1.8 - 全流程浏览器实测验收与 3 处视觉细节精修

### 修改的文件

- **src/lib/ornaments.ts**：优化 `TREE_SLOTS`（10 枚松树挂件纵横向间距）与 `FIREPLACE_SLOTS`（壁炉 5 枚铜钩高低错落排布），消除相邻挂件与角标重叠。
- **src/pages/TreeRoomPage.tsx**：精调树/壁炉挂件贴纸与发件人标签胶囊宽度，增强移动端与桌面端可读性。
- **src/pages/RisoStudioPage.tsx**：将 5 套 Riso 专色油墨色板调整为双列排布以完整显示中文名称；修正 3D 折叠贺卡翻开时的水平位移与缩放比例，使双页内页完整居中无裁切。

### 验证要点

- 端到端浏览器实测 5 大核心模块全部零报错通过：工坊首页、示范树 `/tree/demo2026`、壁炉袜子墙创建 + 挂满 3 枚挂件解锁剧透券 + 实时拆封 + 9:16 微信二维码海报导出、3D 雪景球 WebGL 摇雪与换摆件、Riso 双色半调与 1-bit Atkinson 3D 折卡/A4 拼版。
- 复验上述 3 处视觉精修均已完全解决重叠、截断与左缘裁切问题，最终 `npm run build` 与 `tsconfig.functions.json` 均 0 错误通过。

---

## v1.7 - 冬日圣诞工坊首版全功能落盘

### 修改的文件

- **Development/**（目录新建与文档迁入）：按用户指令新建 `Development/` 目录并完整迁入 `Develop.md`（原文未改）、`Technology.md`、`log.md`、`error.md`；更新 `Development/Technology.md` 记录 v1.7 技术细节。
- **package.json / tsconfig*.json / index.html / vite.config.ts / scripts/run-vite.mjs / wrangler.toml / .gitignore / README.md**：初始化 React 19 + Vite 6 + Tailwind v4 + TypeScript 工程与 Cloudflare Pages + D1 部署配置；新增 `scripts/run-vite.mjs` 解决 Windows 盘符联接（Junction）与系统 `%TEMP%` 权限冲突问题。
- **public/favicon.svg & public/assets/***：导入定制生成的复古绘本风主视觉插画、3 套圣诞树/壁炉主题背景及 18 枚连通域精准抠图的透明 PNG 圣诞挂件。
- **migrations/0001_init.sql & functions/api/***：实现 Cloudflare D1 数据表迁移脚本与边缘 Serverless API（建树、服务端硬时间锁读取、主题更新、免登录挂件与限流、集满 3 个提前剧透券拆封、树主删除挂件及 `demo2026` 示范树）。
- **server/localApiPlugin.ts**：实现与 Cloudflare Pages Functions 同协议的 Vite 本地开发持久化 API 中间件（`.local-data/store.json`），支持免配云端本地完整体验。
- **src/index.css / src/App.tsx / src/main.tsx / src/components/TopNav.tsx / src/components/SnowfallOverlay.tsx / src/pages/HomePage.tsx**：搭建复古绘本暖光圣诞视觉设计系统、全局 Canvas 飘雪层、顶部导航与音景开关、工坊主橱窗首页。
- **src/lib/ornaments.ts / src/lib/audioEngine.ts / src/lib/treeApi.ts / src/lib/posterGenerator.ts / src/pages/TreeLandingPage.tsx / src/pages/TreeRoomPage.tsx**：完成主打社交裂变的「匿名圣诞树 / 暖炉壁炉袜子墙」全链路（三皮肤、18 款怪奇+经典挂件、Lv.1-Lv.4 视觉养成、神秘线索、八音盒点歌、剧透券、回信互挂、9:16 微信二维码邀请海报与圣诞成分战报卡）。
- **src/lib/globeCodec.ts / src/components/SnowGlobeCanvas.tsx / src/pages/SnowGlobePage.tsx**：完成零后端 URL 传礼的 3D 电子雪景球（Three.js 折射玻璃、1600 粒子物理惯性甩雪、手机摇一摇、5 款手作微缩摆件、黄铜铭牌实时刻字、壁炉/八音盒声景与拆礼遮罩）。
- **src/lib/risoEngine.ts / src/pages/RisoStudioPage.tsx**：完成纯本地「双色孔版 Riso & 1-bit 圣诞明信片工坊」（5 套专色油墨、15°/75° 错角网点与套印错位、Atkinson/Floyd/Bayer 抖动、3D 实体折卡交互预览、A4 单面四折/双拼 300 DPI PDF 导出及封底圣诞树二维码引流）。

### 验证要点

- `tsc -b`、`tsc -p tsconfig.functions.json` 与 `npm run build` 均 0 错误通过（构建耗时 4.33s）。
- 本地 Vite 开发服务器（`npm run dev`）启动与热加载已验证正常；完整浏览器 UI 交互验收因用户临时外出已暂停，待用户回到电脑后继续。

---

## v1.6 - 文档模板完善

### 修改的文件

- **Develop.md**：修正笔误（Iog.md→log.md、Development 大小写统一）；补充版本号规则、Technology.md 缺失处理、冲突裁决、落盘确认、错误编号等附则；第 1 条保留原文并增加授权修订例外。

- **error.md**：完善错误记录模板结构（错误编号、现象、根因、解决方案、预防措施、关联日志字段），明确"改代码前必读"规范。

- **log.md**：完善开发日志模板结构，补充使用规范说明与字段定义。

### 验证要点

- 模板字段覆盖 Develop.md 要求（版本号/修改文件/修改原因/追查追责）。

- 与 Develop.md 中 error.md、log.md 的用途描述一致。

- 路径、版本号、文件名笔误已统一。

---

## v1.5 - 细微修改

### 修改的文件

（待补充）

### 验证要点

（待补充）
