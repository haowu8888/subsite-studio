# 灵站工坊 (SubSite Studio) — 动态子网站生成与多租户托管平台

基于 **Next.js 15 + TypeScript + Tailwind CSS + Prisma + SQLite** 构建的全栈多租户建站系统。你可以自己批量创建子网站发给客户使用，也可以开放给他人自助注册账号、创建并管理专属子站。

## ✨ 核心特性

1. **三种混合建站引擎（可自由切换与组合）**
   - **精选行业模板配置**：内置 SaaS 落地页、个人名片 (Link-in-Bio)、创意工作室画廊、微商城/门店菜单、活动报名倒计时、在线简历、套餐定价对比、工具资源导航 8 套响应式骨架与 6 大主题配色，支持导航栏/配图编辑及一键导出单文件 HTML。
   - **AI 一键智能生成与增量微调**：支持 SSE 流式实时输出、基于当前站点局部微调与生成前一键撤回。每个用户可在「AI 模型配置」（`/dashboard/settings`）里配置自己的 OpenAI / DeepSeek / 通义千问等兼容接口（API Key 加密存储），并在「点数账单」（`?tab=ledger`）查看扣点与退回明细；管理员可在同一页面的左侧分栏配置「平台模型」（`?tab=platform`）与「每次消耗点数」（`?tab=billing`）。
   - **自定义 HTML 代码托管**：支持行号、查找替换、全屏编辑、防抖预览及上传/导出 `.html` 源码，采用无同源权限沙盒 (`<iframe sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" allow="clipboard-write">`) 隔离运行，保障主站多租户安全。
2. **二级子域名 + 子路径 + 自定义独立域名兼容**
   - 二级子域名访问：`http://{slug}.localhost:3000`（线上对应 `https://{slug}.你的域名.com`）
   - 子路径免配置访问：`http://localhost:3000/s/{slug}`（线上对应 `https://你的域名.com/s/{slug}`）
   - 自定义独立域名：支持在站点设置中绑定 CNAME 独立域名并检测 DNS 解析，自动为公开子站生成动态 OG 社交分享图与下载二维码。
   - 访问未注册后缀时返回 404 并展示“免费认领该子站”引导页。
3. **开放用户体系与独立后台**
   - 支持用户注册、登录、站点上下线草稿切换、一键克隆站点、**历史版本快照与一键回滚**（保留最近 15 份快照）。
   - **访问与转化数据**：按天统计浏览量（同一访客 30 分钟内只计一次，排除站主本人和爬虫），编辑器「数据与留言」里看近 30 天趋势、**访客来源 TOP 排行**与**热门按钮/外链点击统计**。
   - **留言收件箱与实时提醒**：支持跨站点统一「全部留言收件箱」（`/dashboard/leads`）、未读/已读标记、导出 CSV，并支持开启 **SMTP 邮件提醒**与 **飞书/企微/钉钉/通用 Webhook 实时推送**。
   - **平台运营大盘**：管理员可在 `/dashboard/admin/overview` 查看全站用户、子站流量趋势、AI 点数消耗与管理员操作审计日志。
   - **访问密码**：单个子站可设密码，访客输入后才能查看，适合给客户看初稿；加密站点不会被搜索引擎收录。
   - **自定义 HTML 收留言**：给表单加 `data-subsite-lead` 属性（字段 `name` / `contact` / `message`），提交内容自动进入后台收件箱；页面脚本里也可调用 `window.SubSite.submitLead({...})`。AI 生成的 HTML 站默认按此方式写表单。

---

## 🚀 快速启动

```bash
# 1. 安装依赖（已完成）
pnpm install

# 2. 初始化数据库与演示站点（已完成）
pnpm run db:migrate
pnpm run db:seed
# 以前用 db push 建的老库先标记基线再迁移（只需一次）：
#   pnpm exec prisma migrate resolve --applied 0_init && pnpm run db:migrate

# 3. 启动开发服务器
pnpm dev
```

启动后打开浏览器访问：
- **平台主站首页**：`http://localhost:3000`
- **预置子网站体验**：
  - 南风咖啡馆（小店橱窗模板）：`http://nanfeng.localhost:3000` 或 `http://localhost:3000/s/nanfeng`
  - 苏牧言名片（Link-in-Bio 模板）：`http://muyan.localhost:3000` 或 `http://localhost:3000/s/muyan`
  - FlowPilot（SaaS 落地页模板）：`http://flowpilot.localhost:3000` 或 `http://localhost:3000/s/flowpilot`
  - NEBULA OS（自定义 HTML 沙盒站）：`http://nebula.localhost:3000` 或 `http://localhost:3000/s/nebula`

---

## 🌍 正式上线泛域名配置说明

1. 在域名 DNS 服务商处添加两条解析记录指向你的服务器：
   - 主域名 `A` 记录：`@` -> 服务器 IP
   - 泛二级域名 `A` 记录：`*` -> 服务器 IP
2. 参照 `.env.example` 修改项目 `.env`：
   ```env
   NEXT_PUBLIC_ROOT_DOMAIN="你的域名.com"
   JWT_SECRET="随机强密钥"            # 生产环境未设置或仍为默认值时拒绝登录
   DATA_ENCRYPTION_KEY="另一个随机密钥" # 加密用户 API Key，设置后不要再改
   ```
   生成随机密钥：`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`。
   `NEXT_PUBLIC_*` 变量在构建时写入前端，修改后需要重新 `pnpm build`。
3. 构建并启动生产服务：
   ```bash
   pnpm build
   pnpm start
   ```
4. 放在 Nginx / OpenResty 等反向代理后面，并让代理**覆盖写入** `X-Real-IP`（`proxy_set_header X-Real-IP $remote_addr;`）和 `X-Forwarded-Proto`。限流按客户端 IP 统计，只认 `CLIENT_IP_HEADER` 指定的头（默认 `x-real-ip`）；应用端口只对代理开放（如 Docker `-p 127.0.0.1:3000:3000`），否则客户端可以直连并伪造这个头。Cookie 在 HTTPS 下自动加 `Secure`，配置了根域名时登录状态会共享到所有二级子域名（站主在子域名上也能预览草稿）。

## 🛡️ 安全与限流

- 登录：同一 IP 15 分钟 30 次；同一 IP 对同一账号密码错 8 次，只锁这个 IP 15 分钟（别人输错不会把账号主人锁在外面）；同一账号 1 小时内各 IP 合计错 100 次才整体锁定。注册：同一 IP 每小时 5 次。
- 被拒绝的账号重新申请注册时必须用原密码，防止别人用同一邮箱覆盖账号。
- 邮箱验证（配置了 `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` 才开启，见 `.env.example`）：注册要填邮箱验证码，登录页有「忘记密码」。验证码 6 位、10 分钟有效、最多试 5 次，只存哈希；同一邮箱 60 秒 1 封、每小时 5 封，同一 IP 每小时 10 封。找回密码对未注册邮箱也返回成功（不发信），重置后该账号之前的登录会话全部失效、登录锁定解除。
- 子站访问密码 6–64 位；同一 IP 对同一站点 10 分钟 10 次尝试，单站每小时最多 200 次失败。
- 访客留言：同一 IP 对同一站点 10 分钟 5 次、每小时共 20 次，单站每天 200 条；表单带蜜罐字段过滤机器人。
- AI：用户自己的模型每小时 30 次，平台默认模型每人每天 10 次；接入 Haowu 通行证后，用户自有模型仍免费，平台默认模型按通行证点数计费（默认每次 1 点，失败自动退回）。模型接口地址禁止指向内网 / 本机（自建 Ollama 等可设 `AI_ALLOW_PRIVATE_BASE_URL="true"`）。连接时校验实际解析到的 IP，防 DNS 重绑定。注意：`198.18.0.0/15`（Clash 等代理的 fake-ip 网段）是放行的，服务器若用 fake-ip DNS，这层校验看不到真实 IP。
- 限流计数存在数据库（`RateLimitHit` 表），重启不清零；一天前的记录自动清理。
- 举报：每个子站左下角有「举报」入口，管理员在「举报处理」里下线 / 恢复站点，也可以在「站点管理」（`/dashboard/admin/sites`，可按站名 / 子域名 / 站主搜索）直接下线任意站点；下线后访客、留言、统计都停用，站主不能自行恢复，也不能复制该站。
- 子站字段限制：自定义 HTML 512KB，主题 / 内容配置各 200KB。

## 🔑 接入 Haowu 通行证（可选）

在 `.env` 中同时配置 `PASS_URL`、`PASS_CLIENT_ID`、`PASS_CLIENT_SECRET` 后即可切换为 Haowu 通行证单点登录与点数体系（三个全部留空则保持本站独立账号模式；只填一部分会报错）：

- 通行证后台「应用」里新建网站应用，登录回调地址填写 `<主站地址>/auth/callback`（例如 `https://site.haowu.fun/auth/callback` 或本地 `http://localhost:3001/auth/callback`）。
- 启用后：`/login`、`/register` 自动跳转通行证单点登录，新用户在通行证完成验证后直接开通可用，不再需要本地「账号审批」；本地账号登录、注册、找回密码及审批 API 返回 `410`；服务启动时自动把已审批的本地老账号（含原 scrypt 密码哈希）幂等迁移到通行证。
- 计费规则：用户配置自己的 AI 模型不消耗通行证点数；未配置自有模型而调用平台默认模型时，每次扣除管理员在后台「模型与计费 → 每次消耗点数」（`/dashboard/settings?tab=billing`）中设置的点数（默认 `1`，设为 `0` 表示免费），生成失败自动按 `idemKey` 原数退回；顶部导航与控制台实时展示余额并支持跳转通行证充值 / 兑换码。

## 🧪 开发

```bash
pnpm lint          # ESLint（next/core-web-vitals + next/typescript）
pnpm typecheck     # tsc --noEmit
pnpm test          # Vitest，自动建临时 SQLite 库并跑迁移
pnpm run db:migrate:dev --name xxx   # 改了 schema.prisma 后生成新迁移
```

数据库结构变更走 `prisma/migrations`，容器启动时执行 `migrate deploy`；老库（db push 建的、没有迁移记录）会自动先把 `0_init` 标记为已执行。
