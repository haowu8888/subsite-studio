export type SiteMode = "TEMPLATE" | "CUSTOM_HTML";

export type TemplateKey =
  | "saas-landing"
  | "creator-bio"
  | "portfolio-showcase"
  | "digital-store";

export type PaletteKey =
  | "indigo"
  | "ocean"
  | "emerald"
  | "sunset"
  | "midnight"
  | "rose";

export interface ThemeConfig {
  palette: PaletteKey;
  darkMode: boolean;
  roundedStyle: "sharp" | "rounded" | "pill";
  showPoweredBy: boolean;
  enableLeadForm: boolean;
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface FeatureItem {
  icon: string;
  title: string;
  description: string;
  tag?: string;
  link?: string;
  price?: string;
}

export interface StatItem {
  value: string;
  label: string;
}

export interface FaqOrQuoteItem {
  title: string;
  content: string;
  author?: string;
}

export interface SiteContentConfig {
  announcement?: string;
  badgeText: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCtaText: string;
  primaryCtaUrl: string;
  secondaryCtaText: string;
  secondaryCtaUrl: string;
  avatarText?: string;
  sectionTitle: string;
  sectionSubtitle: string;
  navLinks: NavLinkItem[];
  items: FeatureItem[];
  stats: StatItem[];
  highlights: FaqOrQuoteItem[];
  contactEmail?: string;
  contactWechat?: string;
  contactLocation?: string;
  footerText: string;
}

export interface PaletteTokens {
  name: string;
  accentBg: string;
  accentHoverBg: string;
  accentText: string;
  accentSoftBg: string;
  accentBorder: string;
  gradientFrom: string;
  gradientTo: string;
  previewHex: string;
}

export const THEME_PALETTES: Record<PaletteKey, PaletteTokens> = {
  indigo: {
    name: "极光紫蓝",
    accentBg: "bg-indigo-600",
    accentHoverBg: "hover:bg-indigo-700",
    accentText: "text-indigo-600",
    accentSoftBg: "bg-indigo-50",
    accentBorder: "border-indigo-200",
    gradientFrom: "from-indigo-600",
    gradientTo: "to-violet-600",
    previewHex: "#4f46e5",
  },
  ocean: {
    name: "深海青蓝",
    accentBg: "bg-sky-600",
    accentHoverBg: "hover:bg-sky-700",
    accentText: "text-sky-600",
    accentSoftBg: "bg-sky-50",
    accentBorder: "border-sky-200",
    gradientFrom: "from-sky-500",
    gradientTo: "to-cyan-600",
    previewHex: "#0284c7",
  },
  emerald: {
    name: "森系翡翠",
    accentBg: "bg-emerald-600",
    accentHoverBg: "hover:bg-emerald-700",
    accentText: "text-emerald-600",
    accentSoftBg: "bg-emerald-50",
    accentBorder: "border-emerald-200",
    gradientFrom: "from-emerald-500",
    gradientTo: "to-teal-600",
    previewHex: "#059669",
  },
  sunset: {
    name: "暖阳琥珀",
    accentBg: "bg-amber-600",
    accentHoverBg: "hover:bg-amber-700",
    accentText: "text-amber-600",
    accentSoftBg: "bg-amber-50",
    accentBorder: "border-amber-200",
    gradientFrom: "from-orange-500",
    gradientTo: "to-amber-500",
    previewHex: "#d97706",
  },
  rose: {
    name: "绯红珊瑚",
    accentBg: "bg-rose-600",
    accentHoverBg: "hover:bg-rose-700",
    accentText: "text-rose-600",
    accentSoftBg: "bg-rose-50",
    accentBorder: "border-rose-200",
    gradientFrom: "from-rose-500",
    gradientTo: "to-pink-600",
    previewHex: "#e11d48",
  },
  midnight: {
    name: "曜石极简",
    accentBg: "bg-slate-900",
    accentHoverBg: "hover:bg-slate-800",
    accentText: "text-slate-900",
    accentSoftBg: "bg-slate-100",
    accentBorder: "border-slate-300",
    gradientFrom: "from-slate-800",
    gradientTo: "to-zinc-900",
    previewHex: "#0f172a",
  },
};

export interface TemplateMeta {
  key: TemplateKey;
  name: string;
  badge: string;
  summary: string;
  defaultIcon: string;
  defaultTheme: ThemeConfig;
  defaultContent: SiteContentConfig;
}

export const TEMPLATE_LIST: TemplateMeta[] = [
  {
    key: "saas-landing",
    name: "产品 / SaaS 官网落地页",
    badge: "高转化推荐",
    summary: "适合软件产品、创业项目、工具介绍与品牌官网，内置卖点矩阵、数据指标、客户口碑与留资表单。",
    defaultIcon: "🚀",
    defaultTheme: {
      palette: "indigo",
      darkMode: false,
      roundedStyle: "rounded",
      showPoweredBy: true,
      enableLeadForm: true,
    },
    defaultContent: {
      announcement: "🎉 全新 2.0 版本正式上线 —— 限时开放免费体验名额",
      badgeText: "新一代智能效率工具",
      heroTitle: "让团队协作与工作流自动化快如闪电",
      heroSubtitle:
        "告别繁琐重复的手工整理，用一套轻量现代的云端工作台连接创意、任务与客户反馈，5 分钟即可部署上线。",
      primaryCtaText: "立即免费试用",
      primaryCtaUrl: "#contact",
      secondaryCtaText: "浏览核心特性",
      secondaryCtaUrl: "#features",
      sectionTitle: "为什么上千支敏捷团队选择我们",
      sectionSubtitle: "从灵感到交付，每一个关键环节都为你精心打磨。",
      navLinks: [
        { label: "产品特性", href: "#features" },
        { label: "客户评价", href: "#highlights" },
        { label: "联系咨询", href: "#contact" },
      ],
      items: [
        {
          icon: "⚡",
          title: "毫秒级实时同步",
          description: "多端文档、看板与状态实时协同更新，跨地域团队也能保持同频节奏。",
          tag: "核心引擎",
        },
        {
          icon: "🤖",
          title: "AI 智能总结与润色",
          description: "自动提炼会议纪要、生成项目周报与待办事项，每天节省 2 小时机械劳动。",
          tag: "AI 驱动",
        },
        {
          icon: "🔒",
          title: "企业级权限与安全隔离",
          description: "支持细粒度成员角色、访问审计与加密备份，保障核心业务资产无忧。",
          tag: "安全合规",
        },
        {
          icon: "📊",
          title: "全景数据洞察面板",
          description: "一键生成多维业务增长图表与转化漏斗，让每一次决策都有据可依。",
          tag: "数据分析",
        },
      ],
      stats: [
        { value: "99.99%", label: "服务可用性 SLA" },
        { value: "12,000+", label: "活跃团队信赖" },
        { value: "3.5x", label: "平均交付提速" },
        { value: "24/7", label: "专属技术响应" },
      ],
      highlights: [
        {
          title: "“接入只花了半天，整个产品团队的周转效率肉眼可见地翻倍了。”",
          content: "以前我们在五个工具之间来回切换，现在所有需求追踪与客户反馈都沉淀在一个清晰的主页里。",
          author: "林知夏 · 星云科技产品总监",
        },
        {
          title: "支持私有化定制与 API 对接吗？",
          content: "完全支持！我们提供标准 Webhook 与 REST API，可与飞书、企微、钉钉及内部系统无缝打通。",
          author: "常见问题解答",
        },
      ],
      contactEmail: "hello@example.com",
      contactWechat: "TechStudio_Official",
      contactLocation: "上海市徐汇区模速创新空间",
      footerText: "© 2026 版权所有 · 用科技点亮创造力",
    },
  },
  {
    key: "creator-bio",
    name: "个人主页 / Link-in-Bio 名片",
    badge: "自媒体必备",
    summary: "适合博主、独立开发者、设计师与自由职业者，聚合社交主页、代表作品、精选外链与商务合作入口。",
    defaultIcon: "✨",
    defaultTheme: {
      palette: "midnight",
      darkMode: true,
      roundedStyle: "pill",
      showPoweredBy: true,
      enableLeadForm: true,
    },
    defaultContent: {
      announcement: "👋 目前开放 Q3/Q4 独立设计与顾问咨询档期",
      badgeText: "独立创作者 · 全栈设计师",
      avatarText: "苏",
      heroTitle: "苏牧言 Muyan Su",
      heroSubtitle:
        "专注于 AI 原生产品体验设计、独立开发与数字游民生活方式分享。在这里找到我的全部作品、专栏与合作通道。",
      primaryCtaText: "预约商务合作",
      primaryCtaUrl: "#contact",
      secondaryCtaText: "查看精选链接",
      secondaryCtaUrl: "#features",
      sectionTitle: "精选频道与作品传送门",
      sectionSubtitle: "点击下方卡片直达对应平台或项目主页",
      navLinks: [
        { label: "我的链接", href: "#features" },
        { label: "近期动态", href: "#highlights" },
        { label: "私信联系", href: "#contact" },
      ],
      items: [
        {
          icon: "📕",
          title: "《独立产品设计实战手册》专栏",
          description: "已更新 48 篇深度长文，超 5,000 位产品人与设计师订阅共读。",
          tag: "热门订阅",
          link: "https://example.com/newsletter",
        },
        {
          icon: "🎨",
          title: "开源 UI 组件与灵感库 Figma Kit",
          description: "200+ 现代极简响应式组件模板，免费回馈社区。",
          tag: "开源免费",
          link: "https://example.com/figma",
        },
        {
          icon: "🎙️",
          title: "播客节目《创造者客厅》",
          description: "每双周对话一位独立开发者与超级个体，在小宇宙/Apple Podcasts 收听。",
          tag: "音频播客",
          link: "https://example.com/podcast",
        },
        {
          icon: "💼",
          title: "1v1 产品诊断与视觉升级咨询",
          description: "针对早期创业团队提供 MVP 原型梳理与品牌落地页重塑服务。",
          tag: "可预约",
          link: "#contact",
        },
      ],
      stats: [
        { value: "85K+", label: "全网关注者" },
        { value: "36+", label: "已交付作品" },
        { value: "5,200+", label: "专栏读者" },
      ],
      highlights: [
        {
          title: "置顶动态 · 本月新玩具发布",
          content: "刚刚上线了一款帮创作者自动整理灵感卡片的浏览器插件，欢迎免费体验并给我提建议！",
          author: "更新于本周",
        },
      ],
      contactEmail: "muyan@creator.studio",
      contactWechat: "Muyan_Design",
      contactLocation: "杭州 / 远程办公",
      footerText: "保持好奇，持续创造 · Made with ❤️",
    },
  },
  {
    key: "portfolio-showcase",
    name: "创意工作室 / 作品集画廊",
    badge: "视觉展示",
    summary: "适合摄影工作室、设计机构、建筑空间、技术外包团队展示代表案例、服务流程与品牌调性。",
    defaultIcon: "🎨",
    defaultTheme: {
      palette: "emerald",
      darkMode: false,
      roundedStyle: "sharp",
      showPoweredBy: true,
      enableLeadForm: true,
    },
    defaultContent: {
      announcement: "",
      badgeText: "BRAND & DIGITAL ATELIER",
      heroTitle: "用克制而有力的视觉语言，重塑品牌数字体验",
      heroSubtitle:
        "山屿创意工作室（Shanyu Studio）致力于为新消费品牌与前沿科技企业打造兼具商业美感与互动质感的数字官网与品牌识别系统。",
      primaryCtaText: "获取项目报价",
      primaryCtaUrl: "#contact",
      secondaryCtaText: "浏览代表案例",
      secondaryCtaUrl: "#features",
      sectionTitle: "年度精选代表案例",
      sectionSubtitle: "每一个项目都是一次商业洞察与美学表达的深度共创",
      navLinks: [
        { label: "精选案例", href: "#features" },
        { label: "服务标准", href: "#highlights" },
        { label: "发起合作", href: "#contact" },
      ],
      items: [
        {
          icon: "🍵",
          title: "雾山春茶 · 新东方茶饮全案视觉",
          description: "从包装器型、门店空间导视到线上会员小程序商城的全链路品牌升级，首月线上复购率提升 62%。",
          tag: "品牌全案 · 2026",
        },
        {
          icon: "🎧",
          title: "SONIC WAVE 声学旗舰产品发布站",
          description: "结合流畅微交互与沉浸式声学参数可视化，助力海外众筹突破 120 万美金。",
          tag: "交互官网 · 2026",
        },
        {
          icon: "🏛️",
          title: "北岸当代艺术馆数字导览系统",
          description: "极简无障碍排版结合多语种语音讲解，服务每年超 40 万线下观展人群。",
          tag: "数字体验 · 2025",
        },
        {
          icon: "🌿",
          title: "植研社可持续护肤品牌独立站",
          description: "打造纯净自然视觉体系与成分百科交互体验，入选年度最佳独立站设计大赏。",
          tag: "独立站设计 · 2025",
        },
      ],
      stats: [
        { value: "8 年", label: "行业深耕经验" },
        { value: "140+", label: "品牌成功交付" },
        { value: "12 项", label: "国际设计大奖" },
        { value: "96%", label: "老客户转介绍率" },
      ],
      highlights: [
        {
          title: "01 / 深度策略调研与定位",
          content: "在动笔设计前，我们先理解你的目标受众、差异化卖点与核心转化路径。",
          author: "第 1 周",
        },
        {
          title: "02 / 视觉概念提案与高保真交互",
          content: "输出多套风格探索方向与可交互在线原型，所见即所得。",
          author: "第 2-3 周",
        },
        {
          title: "03 / 响应式开发部署与长效支持",
          content: "极速上线适配手机与桌面的高性能站点，并提供全周期运维指导。",
          author: "第 4 周",
        },
      ],
      contactEmail: "partner@shanyu.design",
      contactWechat: "Shanyu_Atelier",
      contactLocation: "成都市高新区天府软件园 / 上海市静安区",
      footerText: "© 2026 山屿创意工作室 Shanyu Studio · 保留所有权利",
    },
  },
  {
    key: "digital-store",
    name: "精选橱窗 / 服务与课程小店",
    badge: "变现利器",
    summary: "适合线下门店菜单、独立咖啡馆、课程培训、咨询服务包、数字资料与周边好物展示及下单导流。",
    defaultIcon: "🛍️",
    defaultTheme: {
      palette: "sunset",
      darkMode: false,
      roundedStyle: "rounded",
      showPoweredBy: true,
      enableLeadForm: true,
    },
    defaultContent: {
      announcement: "☕ 本周限定：埃塞俄比亚日晒瑰夏手冲豆新鲜出炉，满 128 元顺丰包邮",
      badgeText: "手冲精品咖啡 · 社区烘焙工坊",
      heroTitle: "南风咖啡烘焙室 Nanfeng Roastery",
      heroSubtitle:
        "坚持小批次新鲜寻豆与手工慢烘，把产区风味原原本本带到你的日常书桌前。支持线上选购挂耳包与周末线下杯测预约。",
      primaryCtaText: "立即选购风味豆单",
      primaryCtaUrl: "#features",
      secondaryCtaText: "预约周末品鉴会",
      secondaryCtaUrl: "#contact",
      sectionTitle: "当季热销豆单与主理人精选",
      sectionSubtitle: "下单后 24 小时内新鲜烘焙发货，可备注免费代磨粉度",
      navLinks: [
        { label: "当季豆单", href: "#features" },
        { label: "冲煮指南", href: "#highlights" },
        { label: "门店与预订", href: "#contact" },
      ],
      items: [
        {
          icon: "🍑",
          title: "花魁 8.0 · 罕贝拉日晒精品豆 (200g)",
          description: "浓郁水蜜桃、百香果与草莓果酱香气，酸甜明亮饱满，手冲与冷萃皆宜。",
          tag: "店长力荐",
          price: "¥68",
          link: "#contact",
        },
        {
          icon: "🍫",
          title: "暖冬拼配 · 意式浓缩口粮豆 (500g)",
          description: "黑巧、烤榛果与焦糖尾韵，油脂丰厚醇滑，加奶秒变丝滑生牛乳拿铁。",
          tag: "月销冠军",
          price: "¥89",
          link: "#contact",
        },
        {
          icon: "🎁",
          title: "环球寻味挂耳咖啡礼盒 (12片装)",
          description: "一次尝遍 6 大洲际庄园风味，随身办公室独立氮气保鲜包装。",
          tag: "送礼佳品",
          price: "¥76",
          link: "#contact",
        },
        {
          icon: "🎓",
          title: "周六下午 · 手冲入门与感官杯测体验课",
          description: "90 分钟小班主理人亲授，含 4 款竞标级精品豆品鉴与伴手礼一份。",
          tag: "限 6 人/场",
          price: "¥158/位",
          link: "#contact",
        },
      ],
      stats: [
        { value: "48h 内", label: "新鲜烘焙直发" },
        { value: "85+ 分", label: "SCA 精品级生豆" },
        { value: "4.9 ★", label: "老客真实好评" },
      ],
      highlights: [
        {
          title: "黄金手冲参数建议",
          content: "推荐粉水比 1:15，水温 91°C-93°C，中细研磨（白砂糖粗细），三段式注水总时长约 2 分 10 秒。",
          author: "主理人冲煮贴士",
        },
        {
          title: "企业茶歇定制与咖啡豆批发",
          content: "为精品酒店、创意办公室及独立买手店提供定制挂耳伴手礼与稳定商用意式豆供应，欢迎留言垂询。",
          author: "商务合作",
        },
      ],
      contactEmail: "roast@nanfeng.coffee",
      contactWechat: "Nanfeng_Coffee",
      contactLocation: "广州市越秀区东山口庙前西街 28 号（每日 09:30 - 20:00）",
      footerText: "© 2026 南风咖啡烘焙室 · 愿每一杯好咖啡治愈你的日常",
    },
  },
];

export interface CustomHtmlStarter {
  key: string;
  name: string;
  description: string;
  html: string;
}

export const CUSTOM_HTML_STARTERS: CustomHtmlStarter[] = [
  {
    key: "cyber-launch",
    name: "霓虹科技新品倒计时页",
    description: "带动态渐变光效、实时倒计时脚本与邮件订阅交互的暗黑科幻落地页。",
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NEBULA OS — 即将降临</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
      background: radial-gradient(circle at 20% 20%, #312e81 0%, #09090b 55%, #020617 100%);
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      overflow-x: hidden;
    }
    .card {
      max-width: 720px;
      width: 100%;
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid rgba(99, 102, 241, 0.35);
      border-radius: 28px;
      padding: 48px 36px;
      text-align: center;
      backdrop-filter: blur(20px);
      box-shadow: 0 25px 80px -20px rgba(79, 70, 229, 0.45);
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
    .form {
      display: flex;
      gap: 10px;
      max-width: 460px;
      margin: 0 auto;
    }
    input {
      flex: 1;
      padding: 14px 18px;
      border-radius: 12px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(2, 6, 23, 0.6);
      color: #fff;
      font-size: 15px;
      outline: none;
    }
    button {
      padding: 14px 24px;
      border-radius: 12px;
      border: none;
      background: linear-gradient(135deg, #6366f1, #0ea5e9);
      color: white;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s ease, opacity 0.15s ease;
    }
    button:hover { transform: translateY(-1px); opacity: 0.95; }
    #tip { margin-top: 16px; font-size: 14px; color: #34d399; min-height: 20px; }
    @media (max-width: 520px) {
      .form { flex-direction: column; }
      .card { padding: 32px 20px; }
    }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">✨ NEXT-GEN WORKSPACE 2026</span>
    <h1>全新空间操作系统即将揭晓</h1>
    <p class="desc">突破屏幕边界的灵感画布与实时 AI 副驾驶。首批内测席位限量发放中，输入邮箱锁定优先邀请码。</p>
    <div class="timer">
      <div class="time-box"><div class="time-val" id="d">07</div><div class="time-lbl">天</div></div>
      <div class="time-box"><div class="time-val" id="h">14</div><div class="time-lbl">小时</div></div>
      <div class="time-box"><div class="time-val" id="m">38</div><div class="time-lbl">分钟</div></div>
      <div class="time-box"><div class="time-val" id="s">59</div><div class="time-lbl">秒</div></div>
    </div>
    <!-- data-subsite-lead：提交内容会自动进入站点后台的「留言」收件箱 -->
    <form class="form" data-subsite-lead="#tip">
      <input type="hidden" name="name" value="预约访客" />
      <input type="hidden" name="message" value="预约内测邀请码" />
      <input name="contact" type="email" required placeholder="输入你的常用邮箱..." />
      <button type="submit">抢先预约</button>
    </form>
    <div id="tip"></div>
  </main>
  <script>
    const target = Date.now() + 7 * 86400 * 1000 + 14 * 3600 * 1000;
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
  {
    key: "glass-card",
    name: "极光毛玻璃互动名片",
    description: "轻盈通透的毛玻璃个人社交卡片，内置一键复制微信号与状态切换。",
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>个人数字名片</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      background: linear-gradient(135deg, #fdf2f8 0%, #eef2ff 50%, #ecfeff 100%);
      color: #0f172a;
    }
    .box {
      width: 100%;
      max-width: 440px;
      background: rgba(255, 255, 255, 0.78);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.9);
      border-radius: 28px;
      padding: 36px 28px;
      box-shadow: 0 20px 60px -15px rgba(15, 23, 42, 0.08);
      text-align: center;
    }
    .avatar {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      margin: 0 auto 16px;
      background: linear-gradient(135deg, #6366f1, #ec4899);
      color: #fff;
      font-size: 34px;
      display: grid;
      place-items: center;
      box-shadow: 0 10px 25px -5px rgba(99, 102, 241, 0.45);
    }
    h1 { font-size: 24px; margin-bottom: 6px; }
    .role { font-size: 14px; color: #6366f1; font-weight: 600; margin-bottom: 14px; }
    .bio { font-size: 14px; color: #475569; line-height: 1.65; margin-bottom: 24px; }
    .links { display: flex; flex-direction: column; gap: 12px; }
    .btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      border-radius: 16px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      color: #1e293b;
      text-decoration: none;
      font-weight: 500;
      font-size: 15px;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .btn:hover { border-color: #6366f1; transform: translateY(-2px); box-shadow: 0 8px 20px -8px rgba(99,102,241,0.25); }
    .toast { margin-top: 16px; font-size: 13px; color: #059669; min-height: 18px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="avatar">🌟</div>
    <h1>陈星河 Xinghe</h1>
    <div class="role">AI 产品经理 · 独立创作者</div>
    <p class="bio">热爱把复杂的技术变成人人可用的温暖小工具。欢迎交流产品增长、独立变现与效率工作流。</p>
    <div class="links">
      <a class="btn" href="https://github.com" target="_blank" rel="noreferrer"><span>💻 GitHub 开源主页</span><span>→</span></a>
      <a class="btn" href="https://juejin.cn" target="_blank" rel="noreferrer"><span>✍️ 技术专栏与随笔</span><span>→</span></a>
      <button class="btn" onclick="navigator.clipboard?.writeText('Xinghe_AI'); document.getElementById('msg').textContent='✅ 已复制微信号：Xinghe_AI';">
        <span>💬 点击复制微信联系</span><span>复制</span>
      </button>
    </div>
    <div class="toast" id="msg"></div>
  </div>
</body>
</html>`,
  },
];

export function getTemplateMeta(key: string): TemplateMeta {
  return (
    TEMPLATE_LIST.find((t) => t.key === key) || TEMPLATE_LIST[0]
  );
}

export function parseThemeConfig(
  raw: string | null | undefined,
  templateKey: string = "saas-landing"
): ThemeConfig {
  const fallback = getTemplateMeta(templateKey).defaultTheme;
  if (!raw) return { ...fallback };
  try {
    const parsed = JSON.parse(raw);
    return {
      palette:
        parsed.palette && parsed.palette in THEME_PALETTES
          ? parsed.palette
          : fallback.palette,
      darkMode:
        typeof parsed.darkMode === "boolean"
          ? parsed.darkMode
          : fallback.darkMode,
      roundedStyle:
        parsed.roundedStyle === "sharp" ||
        parsed.roundedStyle === "rounded" ||
        parsed.roundedStyle === "pill"
          ? parsed.roundedStyle
          : fallback.roundedStyle,
      showPoweredBy:
        typeof parsed.showPoweredBy === "boolean"
          ? parsed.showPoweredBy
          : fallback.showPoweredBy,
      enableLeadForm:
        typeof parsed.enableLeadForm === "boolean"
          ? parsed.enableLeadForm
          : fallback.enableLeadForm,
    };
  } catch {
    return { ...fallback };
  }
}

export function parseContentConfig(
  raw: string | null | undefined,
  templateKey: string = "saas-landing"
): SiteContentConfig {
  const fallback = getTemplateMeta(templateKey).defaultContent;
  if (!raw) return structuredClone(fallback);
  try {
    const parsed = JSON.parse(raw);
    return {
      announcement:
        typeof parsed.announcement === "string"
          ? parsed.announcement
          : fallback.announcement,
      badgeText:
        typeof parsed.badgeText === "string"
          ? parsed.badgeText
          : fallback.badgeText,
      avatarText:
        typeof parsed.avatarText === "string"
          ? parsed.avatarText
          : fallback.avatarText,
      heroTitle:
        typeof parsed.heroTitle === "string"
          ? parsed.heroTitle
          : fallback.heroTitle,
      heroSubtitle:
        typeof parsed.heroSubtitle === "string"
          ? parsed.heroSubtitle
          : fallback.heroSubtitle,
      primaryCtaText:
        typeof parsed.primaryCtaText === "string"
          ? parsed.primaryCtaText
          : fallback.primaryCtaText,
      primaryCtaUrl:
        typeof parsed.primaryCtaUrl === "string"
          ? parsed.primaryCtaUrl
          : fallback.primaryCtaUrl,
      secondaryCtaText:
        typeof parsed.secondaryCtaText === "string"
          ? parsed.secondaryCtaText
          : fallback.secondaryCtaText,
      secondaryCtaUrl:
        typeof parsed.secondaryCtaUrl === "string"
          ? parsed.secondaryCtaUrl
          : fallback.secondaryCtaUrl,
      sectionTitle:
        typeof parsed.sectionTitle === "string"
          ? parsed.sectionTitle
          : fallback.sectionTitle,
      sectionSubtitle:
        typeof parsed.sectionSubtitle === "string"
          ? parsed.sectionSubtitle
          : fallback.sectionSubtitle,
      navLinks: Array.isArray(parsed.navLinks)
        ? parsed.navLinks
        : fallback.navLinks,
      items: Array.isArray(parsed.items) ? parsed.items : fallback.items,
      stats: Array.isArray(parsed.stats) ? parsed.stats : fallback.stats,
      highlights: Array.isArray(parsed.highlights)
        ? parsed.highlights
        : fallback.highlights,
      contactEmail:
        typeof parsed.contactEmail === "string"
          ? parsed.contactEmail
          : fallback.contactEmail,
      contactWechat:
        typeof parsed.contactWechat === "string"
          ? parsed.contactWechat
          : fallback.contactWechat,
      contactLocation:
        typeof parsed.contactLocation === "string"
          ? parsed.contactLocation
          : fallback.contactLocation,
      footerText:
        typeof parsed.footerText === "string"
          ? parsed.footerText
          : fallback.footerText,
    };
  } catch {
    return structuredClone(fallback);
  }
}
