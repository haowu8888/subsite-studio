# 灵站工坊 (SubSite Studio) — 动态子网站生成与多租户托管平台

基于 **Next.js 15 + TypeScript + Tailwind CSS + Prisma + SQLite** 构建的全栈多租户建站系统。你可以自己批量创建子网站发给客户使用，也可以开放给他人自助注册账号、创建并管理专属子站。

## ✨ 核心特性

1. **三种混合建站引擎（可自由切换与组合）**
   - **精选行业模板配置**：内置 SaaS 落地页、个人名片 (Link-in-Bio)、创意工作室画廊、微商城/门店菜单 4 套响应式骨架与 6 大主题配色。
   - **AI 一键智能生成**：输入一句话需求即可生成结构化可编辑模板站或独立单页 HTML 站。内置免 Key 语义生成引擎，同时支持在 `.env` 或页面内配置 OpenAI / DeepSeek / 通义千问等兼容接口。
   - **自定义 HTML 代码托管**：支持直接粘贴或上传 `.html` 源码，采用无同源权限沙盒 (`<iframe sandbox="allow-scripts allow-forms allow-popups">`) 隔离运行，保障主站多租户安全。
2. **二级子域名 + 子路径双路由兼容**
   - 二级子域名访问：`http://{slug}.localhost:3000`（线上对应 `https://{slug}.你的域名.com`）
   - 子路径免配置访问：`http://localhost:3000/s/{slug}`（线上对应 `https://你的域名.com/s/{slug}`）
   - 访问未注册后缀时自动展示“免费认领该子站”引导页。
3. **开放用户体系与独立后台**
   - 支持用户注册、登录、站点上下线草稿切换、一键克隆站点、PV 浏览统计与子站访客表单留资收件箱。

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
- **内置演示账号**：`demo@subsite.studio` / 密码：`demo123456`（登录页支持一键填入）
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
2. 修改项目 `.env` 中的根域名配置：
   ```env
   NEXT_PUBLIC_ROOT_DOMAIN="你的域名.com"
   JWT_SECRET="替换为你自己的随机强密钥"
   ```
3. 构建并启动生产服务：
   ```bash
   pnpm build
   pnpm start
   ```
