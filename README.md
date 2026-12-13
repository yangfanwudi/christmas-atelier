# 🎄 冬日圣诞工坊 · Christmas Atelier 2026

> 复古绘本 × 暖光手作圣诞三合一网页工坊（推荐域名：`xmas.vocabfan.online`）

## 核心模块

1. **限时解锁「匿名圣诞树 / 暖炉壁炉袜子墙」（`/tree` · 主打社交裂变）**
   - 三套定制绘本主题：**冬夜冷杉圣诞树 / 霜雪星夜白松树 / 暖炉壁炉袜子墙**
   - **18 枚手绘透明贴纸挂件**：烤红薯、冰美式、防脱发御守、围巾摸鱼鱼、圣诞锦鲤、回血热奶茶、暴富元宝、早睡晚安符、猫爪暖手宝 + 9 款经典圣诞挂件
   - **真正的服务端时间锁**（默认锁定至北京时间 `2026-12-25 00:00:00`，未解锁前 API 绝不下发留言正文）
   - **集满 3 个挂件解锁 1 张「提前剧透券」**，配合「神秘线索」、八音盒点歌、回信互挂与视觉养成成长（`Lv.1 → Lv.4`）
   - **一键生成 9:16 微信/朋友圈二维码邀请海报**（实时渲染用户树上的真实挂件）与 **2026 圣诞成分战报卡**
2. **装进链接送人的「3D 电子雪景球」（`/globe` · 零后端）**
   - Three.js 吹制玻璃球 + 1,600 颗物理惯性雪花（鼠标猛甩 / 手机摇一摇 + 按钮兜底）
   - 5 款轻量化手作微缩摆件（小木屋 / 暖灯冷杉 / 打盹圣诞橘 / 亮灯书桌 / 红围巾雪人）+ 3 款小配饰 + 3 种光影氛围
   - 胡桃木底座**黄铜铭牌实时刻字** + 纯 Web Audio API 程序化壁炉噼啪声 & 八音盒旋律
   - 全部配置压缩编码至 URL Hash（`#g=...`），零后端永久分享，收礼人自带拆礼仪式卡片
3. **一块钱能印出来的「双色孔版 Riso 圣诞明信片」工坊（`/riso` · 纯本地隐私处理）**
   - 双色 Riso 错角网点分色（15°/75° 防摩尔纹 + 套印微错位 + Multiply 叠印 + 纸纤维颗粒）
   - 1-bit **Atkinson / Floyd-Steinberg / Bayer** 杂志抖动（2 毛钱黑白激光打印直接出质感）
   - **A4 单面四折立体贺卡（Quarter-Fold）**（零双面打印对齐失误，自带 3D CSS 翻折预览与封底可选圣诞树二维码）+ A4 双拼 A6 明信片 + 300 DPI 标准 A4 PDF 导出

---

## 本地运行

```bash
npm install
npm run dev
```

打开 `http://localhost:5173/`：
- 开发态内置本地持久化 API 中间件（数据保存在 `.local-data/store.json`），无需先配置 Cloudflare D1 即可全功能体验领树、挂件、服务端时间锁、剧透券、海报、3D 雪景球与 Riso PDF。
- 可直接访问 `/tree/demo2026` 浏览内置示范圣诞树。

---

## Cloudflare Pages + D1 + 阿里云域名部署（推荐 `xmas.vocabfan.online`）

### 1. 创建 Cloudflare D1 数据库并执行建表迁移

```bash
npx wrangler d1 create christmas-atelier-db
```

将返回的 `database_id` 填入 `wrangler.toml` 的 `[[d1_databases]]` 配置项中，然后执行远端建表：

```bash
npm run cf:migrate:remote
```

### 2. 部署到 Cloudflare Pages

1. 将本仓库推送到 GitHub。
2. 在 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → 连接该 GitHub 仓库：
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. 进入该 Pages 项目的 **Settings → Bindings**，添加 **D1 database binding**：
   - **Variable name**: `DB`
   - **D1 database**: 选择 `christmas-atelier-db`
4. 保存并重新部署一次，`/api/trees/**` 边缘接口即自动生效。

### 3. 绑定阿里云自定义域名 `xmas.vocabfan.online`

1. 在 Cloudflare Pages 项目的 **Custom domains** 添加 `xmas.vocabfan.online`。
2. 在阿里云云解析 DNS 中为 `vocabfan.online` 添加一条 `CNAME` 记录：
   - 主机记录：`xmas`
   - 记录值：`<你的项目名>.pages.dev`
3. 等待 SSL 证书自动签发生效即可上线分享！

---

## 开源音频署名（Audio Credits）

本站所有音频均来源于公开合规的 CC0 / CC BY 4.0 开源实录资源（参考 `mayerwin/christmas-soundboard` 整理并经 `ffmpeg` 响度均衡与无缝循环剪辑）：

- **真实壁炉木柴声**：`silencyo`、`NoOneIsReal`（CC0 1.0 Public Domain）
- **古董手摇八音盒**：`thulitt`（CC0 1.0 Public Domain）
- **暖冬钢琴轻音乐与圣诞乐曲**（*Silent Night*, *Adeste Fideles Waltz*, *Jingle Bells*, *Nouvelle Noël*）：Kevin MacLeod (`incompetech.com`, CC BY 4.0)
- **雪景球轻脆铃音与解锁亮音**：`Reitanna`（CC0 1.0 Public Domain）、Mixkit Free Sound Effects，并叠加浏览器 Web Audio 实时玻璃轻叩与液体旋涡声场
