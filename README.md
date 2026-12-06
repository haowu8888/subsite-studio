# 灵站工坊 (SubSite Studio) — 动态子网站生成与多租户托管平台

基于 **Next.js 15 + TypeScript + Tailwind CSS + Prisma + SQLite** 构建的全栈多租户建站系统。你可以自己批量创建子网站发给客户使用，也可以开放给他人自助注册账号、创建并管理专属子站。

## ✨ 核心特性

1. **三种混合建站引擎（可自由切换与组合）**
   - **精选行业模板配置**：内置 SaaS 落地页、个人名片 (Link-in-Bio)、创意工作室画廊、微商城/门店菜单 4 套响应式骨架与 6 大主题配色。
   - **AI 一键智能生成**：输入一句话需求即可生成结构化可编辑模板站或独立单页 HTML 站。每个用户可在「AI 模型设置」里配置自己的 OpenAI / DeepSeek / 通义千问等兼容接口（API Key 加密存储）；也可以在 `.env` 配置平台默认模型，供没配置的用户使用（每人每天 10 次）。
   - **自定义 HTML 代码托管**：支持直接粘贴或上传 `.html` 源码，采用无同源权限沙盒 (`<iframe sandbox="allow-scripts allow-forms allow-popups">`) 隔离运行，保障主站多租户安全。
2. **二级子域名 + 子路径双路由兼容**
   - 二级子域名访问：`http://{slug}.localhost:3000`（线上对应 `https://{slug}.你的域名.com`）
   - 子路径免配置访问：`http://localhost:3000/s/{slug}`（线上对应 `https://你的域名.com/s/{slug}`）
   - 访问未注册后缀时返回 404 并展示“免费认领该子站”引导页。
3. **开放用户体系与独立后台**
   - 支持用户注册、登录、站点上下线草稿切换、一键克隆站点。
   - **访问数据**：按天统计浏览量（同一访客 30 分钟内只计一次，排除站主本人和爬虫），编辑器「数据与留言」里看近 30 天趋势。
   - **留言收件箱**：未读/已读标记、一键全部已读、导出 CSV（Excel 直接打开）。
   - **访问密码**：单个子站可设密码，访客输入后才能查看，适合给客户看初稿；加密站点不会被搜索引擎收录。
   - **自定义 HTML 收留言**：给表单加 `data-subsite-lead` 属性（字段 `name` / `contact` / `message`），提交内容自动进入后台收件箱；页面脚本里也可调用 `window.SubSite.submitLead({...})`。AI 生成的 HTML 站默认按此方式写表单。

---

## 🚀 快速启动

```bash
# 1. 安装依赖（已完成）
pnpm install

# 2. 初始化数据库与演示站点（已完成）
pnpm run db:push
pnpm run db:seed

# 3. 启动开发服务器
pnpm dev
```

启动后打开浏览器访问：
- **平台主站首页**：`http://localhost:3000`
- **内置演示账号**：`demo@subsite.studio` / 密码：`demo123456`（`.env` 设置 `NEXT_PUBLIC_DEMO_LOGIN="true"` 时登录页显示一键填入；演示账号是普通用户，不是管理员）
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
   NEXT_PUBLIC_DEMO_LOGIN="false"
   ```
   生成随机密钥：`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`。
   `NEXT_PUBLIC_*` 变量在构建时写入前端，修改后需要重新 `pnpm build`。
3. 构建并启动生产服务：
   ```bash
   pnpm build
   pnpm start
   ```
4. 上线前务必修改或删除演示账号（公开的演示密码谁都能登录）。
5. 建议放在 Nginx / OpenResty 等反向代理后面，并让代理传 `X-Real-IP` / `X-Forwarded-Proto`：限流按客户端 IP 统计，Cookie 在 HTTPS 下自动加 `Secure`，配置了根域名时登录状态会共享到所有二级子域名（站主在子域名上也能预览草稿）。

## 🛡️ 安全与限流

- 登录：同一 IP 15 分钟 30 次；同一账号密码错 8 次锁 15 分钟。注册：同一 IP 每小时 5 次。
- 访客留言：同一 IP 对同一站点 10 分钟 5 次、每小时共 20 次，单站每天 200 条；表单带蜜罐字段过滤机器人。
- AI：用户自己的模型每小时 30 次，平台默认模型每人每天 10 次；模型接口地址禁止指向内网 / 本机（自建 Ollama 等可设 `AI_ALLOW_PRIVATE_BASE_URL="true"`）。
- 限流计数在进程内存里，重启清零；多实例部署需要换成 Redis。
- 子站字段限制：自定义 HTML 512KB，主题 / 内容配置各 200KB。
