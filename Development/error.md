\# 错误记录



> 使用规范：每次修改代码前必须先阅读本文件，避免重复已记录的错误。

> 每条错误需完整解释，并关联 log.md 中对应版本号。



\## 错误模板（复制后填写）



\### 错误编号：E-YYYYMMDD-序号

\- \*\*发生版本\*\*：

\- \*\*错误现象\*\*（完整描述，含复现步骤/报错信息）：

\- \*\*根本原因分析\*\*：

\- \*\*解决方案\*\*（改动的文件与代码要点）：

\- \*\*预防措施\*\*（避免重复犯同样错误）：

\- \*\*关联日志\*\*（log.md 中对应版本）：



\---



\## 已记录错误

### 错误编号：E-20261213-01

- **发生版本**：v1.12
- **错误现象**：推送 `.github/workflows/deploy.yml` 后，GitHub Actions 运行 `49091149177` 在 0 秒直接失败（用户收到 QQ 邮箱 `Deploy to Cloudflare Pages: All jobs have failed` 通知）。
- **根本原因分析**：GitHub Actions 语法不允许在步骤级 `if:` 条件中直接引用 `${{ secrets.CLOUDFLARE_API_TOKEN != '' }}`，导致工作流 YAML 校验阶段直接失败。
- **解决方案**：在 `.github/workflows/deploy.yml` 的部署步骤中先通过 `env: CF_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}` 映射为环境变量，再使用 `if: env.CF_API_TOKEN != ''` 判断。
- **预防措施**：编写 GitHub Actions 工作流时，所有涉及 `secrets.*` 的条件判断一律先通过 `env:` 间接引用，推送后必用 `gh run list` / `gh run watch` 验证运行成功。
- **关联日志**：v1.13

### 错误编号：E-20261213-02

- **发生版本**：v1.12
- **错误现象**：修复工作流语法后，GitHub Actions 运行 `49092350173` 在 17 秒失败；`Install dependencies` 步骤执行 `npm ci` 报 `npm error code EUSAGE` 与大量 `Missing: ... from lock file`。
- **根本原因分析**：项目最初在 Windows 盘符联接目录（`C:\Users\Zhong Xin\Desktop\AI研究` 联接至 `D:\Projects\AI研究`）下通过 `npm --prefix "c:\..." install` 生成 `package-lock.json`，导致 npm 将所有依赖键写成了 Windows 绝对路径（如 `"D:/Projects/AI研究/圣诞节快乐计划/node_modules/..."`），在 GitHub Actions Linux（`ubuntu-latest`）环境下 `npm ci` 无法识别。
- **解决方案**：切换到真实路径 `D:\Projects\AI研究\圣诞节快乐计划` 删除旧锁文件并执行 `npm install --package-lock-only` 重新生成标准相对路径的 `package-lock.json`（核验含 `D:/Projects` 数量为 0）；同时在 `.github/workflows/deploy.yml` 中改用 `npm install --no-audit --no-fund` 以兼容跨操作系统可选原生二进制依赖（如 Linux 版 `@tailwindcss/oxide` / `esbuild`）。
- **预防措施**：后续任何 `npm install` 操作一律先 `cd` 到真实物理目录 `D:\Projects\AI研究\圣诞节快乐计划` 再执行，严禁通过跨盘符 `--prefix` 生成 `package-lock.json`；推送后必查 `package-lock.json` 不含盘符路径并确认 GitHub Actions 全绿通过。
- **关联日志**：v1.13

