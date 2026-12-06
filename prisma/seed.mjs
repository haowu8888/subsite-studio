import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  const demoUser = await prisma.user.upsert({
    where: { email: "demo@subsite.studio" },
    // 演示账号只能是普通用户，避免公开的演示密码拿到管理员权限
    update: { role: "USER" },
    create: {
      name: "官方创作者演示",
      email: "demo@subsite.studio",
      passwordHash: hashPassword("demo123456"),
      role: "USER",
    },
  });

  const demoSites = [
    {
      slug: "nanfeng",
      name: "南风咖啡烘焙室",
      description:
        "坚持小批次新鲜寻豆与手工慢烘，提供当季精品手冲豆选购与周末线下感官杯测体验预约。",
      favicon: "☕",
      mode: "TEMPLATE",
      templateKey: "digital-store",
      views: 328,
      themeConfig: JSON.stringify({
        palette: "sunset",
        darkMode: false,
        roundedStyle: "rounded",
        showPoweredBy: true,
        enableLeadForm: true,
      }),
      contentConfig: JSON.stringify({
        announcement:
          "☕ 本周新豆：埃塞俄比亚罕贝拉花魁 8.0 新鲜出炉，满 128 元顺丰包邮",
        badgeText: "手冲精品咖啡 · 社区烘焙工坊",
        heroTitle: "南风咖啡烘焙室 Nanfeng Roastery",
        heroSubtitle:
          "坚持小批次新鲜寻豆与手工慢烘，把产区风味原原本本带到你的日常书桌前。支持线上选购挂耳礼盒与周末杯测预约。",
        primaryCtaText: "选购当季豆单",
        primaryCtaUrl: "#features",
        secondaryCtaText: "预约周末品鉴会",
        secondaryCtaUrl: "#contact",
        sectionTitle: "主理人当季精选豆单",
        sectionSubtitle: "下单后 24 小时内新鲜烘焙发货，支持免费代磨粉",
        navLinks: [
          { label: "当季豆单", href: "#features" },
          { label: "冲煮建议", href: "#highlights" },
          { label: "预约预订", href: "#contact" },
        ],
        items: [
          {
            icon: "🍑",
            title: "花魁 8.0 · 罕贝拉日晒精品豆 (200g)",
            description:
              "浓郁水蜜桃、百香果与草莓果酱香气，酸甜明亮饱满，手冲与冷萃皆宜。",
            tag: "店长力荐",
            price: "¥68",
            link: "#contact",
          },
          {
            icon: "🍫",
            title: "暖冬拼配 · 意式浓缩口粮豆 (500g)",
            description:
              "黑巧、烤榛果与太妃糖尾韵，油脂丰厚醇滑，加奶秒变丝滑拿铁。",
            tag: "月销冠军",
            price: "¥89",
            link: "#contact",
          },
          {
            icon: "🎁",
            title: "环球庄园挂耳咖啡礼盒 (12片装)",
            description: "一次尝遍 6 大洲际产区风味，独立充氮保鲜随身便携。",
            tag: "伴手好礼",
            price: "¥76",
            link: "#contact",
          },
          {
            icon: "🎓",
            title: "周六下午 · 手冲入门与杯测体验课",
            description: "90 分钟小班主理人亲授，含 4 款精品豆冲煮实操与随堂挂耳包。",
            tag: "限 6 人/场",
            price: "¥158/位",
            link: "#contact",
          },
        ],
        stats: [
          { value: "24h 内", label: "新鲜烘焙直发" },
          { value: "85+ 分", label: "SCA 精品级生豆" },
          { value: "4.9 ★", label: "真实老客复购" },
        ],
        highlights: [
          {
            title: "黄金手冲参数建议",
            content:
              "推荐粉水比 1:15，水温 92°C，中细研磨（细砂糖粗细），三段式注水总时长约 2 分 10 秒。",
            author: "主理人贴士",
          },
          {
            title: "企业茶歇定制与商业拼配供应",
            content:
              "为独立书店、创意工作室及精品酒店提供定制挂耳礼盒与稳定意式豆供应。",
            author: "商务合作",
          },
        ],
        contactEmail: "roast@nanfeng.coffee",
        contactWechat: "Nanfeng_Coffee",
        contactLocation: "广州市越秀区东山口庙前西街 28 号",
        footerText: "© 2026 南风咖啡烘焙室 · 愿每一杯好咖啡治愈你的日常",
      }),
    },
    {
      slug: "muyan",
      name: "苏牧言 Muyan · 个人名片",
      description:
        "独立产品设计师与全栈创作者数字花园，聚合设计专栏、开源 UI 组件与顾问咨询预约。",
      favicon: "✨",
      mode: "TEMPLATE",
      templateKey: "creator-bio",
      views: 512,
      themeConfig: JSON.stringify({
        palette: "midnight",
        darkMode: true,
        roundedStyle: "pill",
        showPoweredBy: true,
        enableLeadForm: true,
      }),
      contentConfig: JSON.stringify({
        announcement: "👋 目前开放下月独立产品设计与 MVP 咨询档期",
        badgeText: "独立创作者 · AI 原生体验设计师",
        avatarText: "苏",
        heroTitle: "苏牧言 Muyan Su",
        heroSubtitle:
          "专注于 AI 原生产品交互、独立开发与数字游民创作分享。在这里找到我的全部代表作、周刊专栏与合作入口。",
        primaryCtaText: "预约商务合作",
        primaryCtaUrl: "#contact",
        secondaryCtaText: "查看精选链接",
        secondaryCtaUrl: "#features",
        sectionTitle: "精选频道与作品传送门",
        sectionSubtitle: "点击下方卡片直达对应平台",
        navLinks: [],
        items: [
          {
            icon: "📕",
            title: "《独立产品设计实战手册》专栏",
            description: "已连载 48 篇深度实战文章，超 5,200 位产品人与独立开发者订阅。",
            tag: "热门专栏",
            link: "#contact",
          },
          {
            icon: "🎨",
            title: "开源极简响应式 Figma UI 组件库",
            description: "200+ 高完成度现代卡片与表单组件，完全免费回馈社区。",
            tag: "开源免费",
            link: "#contact",
          },
          {
            icon: "🎙️",
            title: "双周播客《创造者客厅》",
            description: "对话全球超级个体与小而美团队主理人，记录真实增长故事。",
            tag: "小宇宙播客",
            link: "#contact",
          },
        ],
        stats: [
          { value: "85K+", label: "全网关注者" },
          { value: "36+", label: "已上线作品" },
          { value: "5.2K", label: "付费读者" },
        ],
        highlights: [
          {
            title: "置顶动态 · 新工具上线",
            content:
              "刚刚发布了一款帮创作者自动整理网页碎片灵感的浏览器插件，欢迎留言索取内测兑换码！",
            author: "本周更新",
          },
        ],
        contactEmail: "muyan@creator.studio",
        contactWechat: "Muyan_Design",
        contactLocation: "杭州 / 远程办公",
        footerText: "保持好奇，持续创造 · Made with ❤️",
      }),
    },
    {
      slug: "flowpilot",
      name: "FlowPilot 云端智能协作台",
      description:
        "面向敏捷团队的 AI 项目协同与自动化工作流平台，让需求梳理、排期与复盘提速 3.5 倍。",
      favicon: "🚀",
      mode: "TEMPLATE",
      templateKey: "saas-landing",
      views: 419,
      themeConfig: JSON.stringify({
        palette: "indigo",
        darkMode: false,
        roundedStyle: "rounded",
        showPoweredBy: true,
        enableLeadForm: true,
      }),
      contentConfig: JSON.stringify({
        announcement: "🎉 FlowPilot 2.0 正式发布 —— 注册即享 30 天团队专业版全功能体验",
        badgeText: "AI-NATIVE WORKFLOW ENGINE",
        heroTitle: "让团队项目推进与自动化协作快如闪电",
        heroSubtitle:
          "告别碎片化表格与冗长会议，将目标拆解、进度预警与周报汇总融为一体，专为 5-200 人高成长团队打造。",
        primaryCtaText: "申请免费团队演示",
        primaryCtaUrl: "#contact",
        secondaryCtaText: "查看四大引擎",
        secondaryCtaUrl: "#features",
        sectionTitle: "为什么上千支敏捷研发与运营团队选择 FlowPilot",
        sectionSubtitle: "每一个细节都为了减少沟通内耗而生",
        navLinks: [
          { label: "产品能力", href: "#features" },
          { label: "客户评价", href: "#highlights" },
          { label: "预约演示", href: "#contact" },
        ],
        items: [
          {
            icon: "⚡",
            title: "毫秒级多视图实时协同",
            description: "看板、甘特图、文档与日历一键无缝切换，全员状态实时同步。",
            tag: "实时引擎",
          },
          {
            icon: "🤖",
            title: "AI 风险预警与周报自动提炼",
            description: "智能识别延期瓶颈并自动汇总每位成员的阶段成果。",
            tag: "AI 副驾驶",
          },
          {
            icon: "🔌",
            title: "开箱连接 30+ 研发与办公工具",
            description: "原生打通 GitHub、飞书、企业微信与 Webhook 自动化触发器。",
            tag: "开放生态",
          },
          {
            icon: "🛡️",
            title: "细粒度角色权限与私有部署",
            description: "支持字段级访问控制与金融级加密备份，满足合规审计要求。",
            tag: "企业安全",
          },
        ],
        stats: [
          { value: "99.99%", label: "云端可用性 SLA" },
          { value: "12,000+", label: "活跃团队信赖" },
          { value: "3.5x", label: "交付效率提升" },
          { value: "15 分钟", label: "零门槛迁移上手" },
        ],
        highlights: [
          {
            title: "“接入两周后，我们的跨部门周会时间直接缩短了一半。”",
            content:
              "过去产品和研发总在对齐排期上反复拉扯，现在打开 FlowPilot 就能一眼看清关键路径。",
            author: "周景行 · 极光智造研发VP",
          },
          {
            title: "支持按需定制与旧数据平滑导入吗？",
            content:
              "支持一键从 Notion、飞书多维表格、Jira 及 Excel 导入历史项目数据，专属客户成功经理全程协助。",
            author: "常见问答",
          },
        ],
        contactEmail: "team@flowpilot.io",
        contactWechat: "FlowPilot_VIP",
        contactLocation: "上海市徐汇区模速空间创新中心",
        footerText: "© 2026 FlowPilot Inc. · 让创造力自由流动",
      }),
    },
    {
      slug: "nebula",
      name: "NEBULA OS 概念发布会",
      description:
        "使用自定义 HTML + CSS 光效与实时 JS 倒计时构建的科幻暗黑硬件系统发布预热站。",
      favicon: "🌌",
      mode: "CUSTOM_HTML",
      templateKey: "saas-landing",
      views: 276,
      themeConfig: JSON.stringify({
        palette: "indigo",
        darkMode: true,
        roundedStyle: "rounded",
        showPoweredBy: true,
        enableLeadForm: false,
      }),
      contentConfig: "{}",
      customHtml: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NEBULA OS — 空间计算新纪元</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      background: radial-gradient(circle at 20% 20%, #312e81 0%, #09090b 55%, #020617 100%);
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      max-width: 720px;
      width: 100%;
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(99, 102, 241, 0.35);
      border-radius: 28px;
      padding: 48px 36px;
      text-align: center;
      backdrop-filter: blur(20px);
      box-shadow: 0 25px 80px -20px rgba(79, 70, 229, 0.5);
    }
    .badge {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 13px;
      letter-spacing: 0.08em;
      background: rgba(99, 102, 241, 0.2);
      border: 1px solid rgba(129, 140, 248, 0.4);
      color: #a5b4fc;
      margin-bottom: 20px;
    }
    h1 {
      font-size: clamp(32px, 5vw, 52px);
      line-height: 1.15;
      background: linear-gradient(135deg, #ffffff 0%, #a5b4fc 50%, #38bdf8 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 16px;
    }
    p.desc {
      color: #94a3b8;
      font-size: 17px;
      line-height: 1.7;
      max-width: 540px;
      margin: 0 auto 32px;
    }
    .timer {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 36px;
    }
    .time-box {
      background: rgba(30, 41, 59, 0.7);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 16px;
      padding: 18px 10px;
    }
    .time-val { font-size: 30px; font-weight: 700; color: #38bdf8; }
    .time-lbl { font-size: 12px; color: #64748b; margin-top: 4px; }
    .form { display: flex; gap: 10px; max-width: 460px; margin: 0 auto; }
    input {
      flex: 1; padding: 14px 18px; border-radius: 12px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(2, 6, 23, 0.6); color: #fff; font-size: 15px; outline: none;
    }
    button {
      padding: 14px 24px; border-radius: 12px; border: none;
      background: linear-gradient(135deg, #6366f1, #0ea5e9);
      color: white; font-weight: 600; cursor: pointer;
    }
    #tip { margin-top: 16px; font-size: 14px; color: #34d399; min-height: 20px; }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">🌌 CUSTOM HTML SANDBOX DEMO</span>
    <h1>NEBULA OS 全球线上发布会</h1>
    <p class="desc">完全由自定义 HTML/CSS/JS 构建并托管在灵站工坊子域名上的独立预热站点，输入邮箱即可解锁先行内测席位。</p>
    <div class="timer">
      <div class="time-box"><div class="time-val" id="d">05</div><div class="time-lbl">天</div></div>
      <div class="time-box"><div class="time-val" id="h">18</div><div class="time-lbl">小时</div></div>
      <div class="time-box"><div class="time-val" id="m">42</div><div class="time-lbl">分钟</div></div>
      <div class="time-box"><div class="time-val" id="s">19</div><div class="time-lbl">秒</div></div>
    </div>
    <form class="form" data-subsite-lead="#tip">
      <input type="hidden" name="name" value="发布会预约" />
      <input type="hidden" name="message" value="预约 NEBULA OS 发布会席位" />
      <input name="contact" type="email" required placeholder="输入邮箱地址..." />
      <button type="submit">锁定席位</button>
    </form>
    <div id="tip"></div>
  </main>
  <script>
    const target = Date.now() + 5 * 86400 * 1000 + 18 * 3600 * 1000;
    setInterval(() => {
      const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
      document.getElementById('d').textContent = String(Math.floor(diff / 86400)).padStart(2, '0');
      document.getElementById('h').textContent = String(Math.floor((diff % 86400) / 3600)).padStart(2, '0');
      document.getElementById('m').textContent = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      document.getElementById('s').textContent = String(diff % 60).padStart(2, '0');
    }, 1000);
  </script>
</body>
</html>`,
    },
  ];

  for (const item of demoSites) {
    const created = await prisma.site.upsert({
      where: { slug: item.slug },
      update: {},
      create: {
        ...item,
        customHtml: item.customHtml || "",
        published: true,
        showInExplore: true,
        ownerId: demoUser.id,
      },
    });

    if (item.slug === "nanfeng") {
      const count = await prisma.siteLead.count({
        where: { siteId: created.id },
      });
      if (count === 0) {
        await prisma.siteLead.create({
          data: {
            siteId: created.id,
            visitorName: "陈小姐",
            visitorContact: "微信: chen_coffee_lover",
            message: "你好！想预约本周六下午 2 点的手冲入门杯测体验课（2位），请问还有名额吗？",
          },
        });
      }
    }
  }

  console.log("✅ Seed completed: demo@subsite.studio + 4 showcase sub-sites ready!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
