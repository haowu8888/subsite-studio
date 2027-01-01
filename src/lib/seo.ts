import { getPlatformOrigin, getRootHostname } from "@/lib/domain";
import { TEMPLATE_LIST, type TemplateKey, type TemplateMeta } from "@/lib/templates";

export interface TemplateSeoDetail {
  headline: string;
  targetAudience: string[];
  highlights: string[];
  faqs: Array<{ q: string; a: string }>;
  keywords: string[];
}

export const TEMPLATE_SEO_DETAILS: Record<TemplateKey, TemplateSeoDetail> = {
  "saas-landing": {
    headline: "SaaS 与效率工具产品官网模板 — 5 分钟上线高转化落地页",
    targetAudience: ["独立开发者与 AI 工具作者", "初创软件团队", "需要快速发布 MVP 官网的产品经理"],
    highlights: [
      "首屏核心卖点 + 双 CTA 按钮，直连咨询留资表单",
      "数据指标栏与客户评价模块，快速建立陌生访客信任感",
      "支持二级子域名与子路径访问，并自动生成搜索引擎摘要",
    ],
    faqs: [
      {
        q: "适合哪些软件或互联网产品？",
        a: "适合 AI 应用、效率工具、浏览器插件、B2B SaaS、API 服务和开源项目官网。",
      },
      {
        q: "访客提交咨询后在哪里查看？",
        a: "所有通过页面表单提交的线索都会实时进入你的站点后台「数据与留言」收件箱，并支持一键导出 CSV。",
      },
    ],
    keywords: ["SaaS 官网模板", "产品落地页生成", "AI 一键建站", "灵站工坊"],
  },
  "creator-bio": {
    headline: "个人主页 / Link-in-Bio 创作者名片模板 — 聚合全网作品与合作入口",
    targetAudience: ["小红书/抖音/B站创作者", "自由职业者与独立顾问", "设计师与全栈工程师"],
    highlights: [
      "移动端优先的竖向卡片流布局，从社交平台简介跳转打开极快",
      "集中展示专栏、代表作品、开源仓库与商务合作预约入口",
      "支持一键切换暗黑极简或亮色名片风格",
    ],
    faqs: [
      {
        q: "能放到小红书、即刻、GitHub 或微信公众号主页吗？",
        a: "可以，每个名片站都自动拥有独立短链接与二级子域名，适合作为全平台统一个人名片入口。",
      },
      {
        q: "可以不写代码修改链接和头像吗？",
        a: "全部内容都可以在可视化编辑器中实时修改，右侧分屏即时预览。",
      },
    ],
    keywords: ["Link in Bio 模板", "个人主页生成", "创作者名片", "独立开发者主页"],
  },
  "portfolio-showcase": {
    headline: "设计工作室与品牌作品集官网模板 — 质感排版展示案例与服务流程",
    targetAudience: ["设计工作室与摄影机构", "建筑/空间/品牌顾问", "独立接单画师与视频团队"],
    highlights: [
      "支持服务流程分步展示与代表案例标签化陈列",
      "内置微信/邮箱/地址信息卡与在线需求征集表单",
      "天然适配手机与桌面端浏览，方便直接发给甲方看方案",
    ],
    faqs: [
      {
        q: "可以给不同客户快速制作演示样例吗？",
        a: "支持一键克隆站点与站点访问密码保护，先发给客户看初稿，确认后再公开上线。",
      },
      {
        q: "后续想换成自定义 HTML 代码可以吗？",
        a: "支持在可视化模板与自定义 HTML 沙盒模式间自由切换。",
      },
    ],
    keywords: ["工作室官网模板", "作品集网站生成", "品牌展示页", "单页建站"],
  },
  "digital-store": {
    headline: "小店橱窗 / 课程服务展示页模板 — 价格卡片与预约留资一体化",
    targetAudience: ["精品咖啡馆与线下体验店", "知识付费专栏与训练营主理人", "本地生活服务与咨询工作室"],
    highlights: [
      "商品/服务卡片支持标注价格、标签与直达预约锚点",
      "顶部公告栏适合发布本周限定、开业优惠或活动名额",
      "自动统计每日浏览趋势并收集访客预订留言",
    ],
    faqs: [
      {
        q: "没有技术背景也能维护菜单和价格吗？",
        a: "在后台列表里像填表格一样增删商品与修改价格即可，几秒钟生效。",
      },
      {
        q: "如何让附近客户和搜索用户找到我的小店？",
        a: "公开站点会自动进入网站地图并生成结构化页面摘要，方便搜索引擎与微信分享预览。",
      },
    ],
    keywords: ["小店展示页模板", "门店菜单网页", "课程服务落地页", "微官网生成"],
  },
  "event-launch": {
    headline: "活动报名与发布会倒计时页模板 — 议程展示、倒计时与报名收集一体化",
    targetAudience: ["线下沙龙与技术大会主办方", "产品发布会与新品预热团队", "训练营与工作坊组织者"],
    highlights: [
      "内置实时活动倒计时模块，营造发布会与报名紧迫感",
      "清晰展示议程时间线、交通指引与参会须知",
      "内置在线报名表单，访客信息实时沉淀并支持一键导出名单",
    ],
    faqs: [
      {
        q: "可以自定义活动开始时间并自动倒计时吗？",
        a: "可以，在编辑器首屏设置中填写活动时间即可自动渲染实时倒计时，活动开始后自动切换提示。",
      },
      {
        q: "如何快速统计和导出报名人员名单？",
        a: "所有报名记录都会实时进入后台收件箱，支持标记已读、新报名实时提醒及一键导出 Excel CSV。",
      },
    ],
    keywords: ["活动报名页模板", "发布会倒计时网页", "沙龙招募落地页", "线上报名页"],
  },
  "resume-cv": {
    headline: "在线个人简历与求职作品主页模板 — 让 HR 一眼看到你的专业履历",
    targetAudience: ["前后端与全栈工程师", "产品经理与 UI/UX 设计师", "应届毕业生与自由职业顾问"],
    highlights: [
      "时间线式工作履历与代表项目卡片，亮点数据直观量化",
      "集中展示核心技术栈、教育背景与 GitHub / 作品外链",
      "支持开启访问密码保护，只发给意向公司和猎头查看",
    ],
    faqs: [
      {
        q: "可以把在线简历链接放进 PDF 简历里吗？",
        a: "非常适合，每个简历站都拥有独立的二级域名和短路径，扫码或点击即可在手机端优雅阅读。",
      },
      {
        q: "担心简历被搜索引擎收录怎么办？",
        a: "关闭「展示在站点广场」或开启「访问密码保护」，系统会自动禁止搜索引擎索引。",
      },
    ],
    keywords: ["在线简历模板", "个人求职主页", "程序员简历网页", "作品集简历"],
  },
  "pricing-plans": {
    headline: "产品定价与服务套餐对比页模板 — 清晰三档对比提升咨询转化",
    targetAudience: ["SaaS 与会员订阅制产品", "设计与开发外包工作室", "代运营、顾问与培训机构"],
    highlights: [
      "三档套餐卡片并排对比，支持高亮推荐方案与价格角标",
      "点击任意方案自动带入底部咨询表单，减少沟通成本",
      "配套透明 FAQ 问答区，提前打消客户付款与发票疑虑",
    ],
    faqs: [
      {
        q: "可以自由增减套餐档位或修改价格单位吗？",
        a: "全部套餐名称、价格、推荐高亮与说明文字都可在可视化编辑器中随时增删修改。",
      },
      {
        q: "适合用来给不同客户做专属报价单吗？",
        a: "支持一键克隆站点并设置访问密码，快速为不同甲方生成专属报价页。",
      },
    ],
    keywords: ["产品定价页模板", "服务报价网页", "SaaS 套餐对比页", "报价单生成"],
  },
  "resource-hub": {
    headline: "工具导航与精选资源合集页模板 — 支持分类筛选与实时搜索",
    targetAudience: ["AI 工具与效率导航站长", "行业资料与学习书签整理者", "社群知识库与团队常用入口"],
    highlights: [
      "访客端原生支持按分类胶囊一键过滤与关键词实时搜索",
      "支持统计每张资源卡片的点击热度，洞察最受欢迎的推荐内容",
      "自带底部投稿表单，轻松收集社区读者的工具自荐与反馈",
    ],
    faqs: [
      {
        q: "如何给工具和资源添加不同的分类标签？",
        a: "在编辑器中为每张卡片填写「分类」字段，页面会自动聚合并生成顶部分类筛选栏。",
      },
      {
        q: "能看到访客最常点击哪些外链吗？",
        a: "可以，后台「数据与留言」会自动统计访客来源与热门链接点击次数。",
      },
    ],
    keywords: ["工具导航页模板", "网址导航生成", "AI 资源合集页", "书签导航站"],
  },
};

export function getPlatformBaseUrl(hostHeader?: string | null): string {
  const configuredSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (configuredSiteUrl) {
    try {
      return new URL(configuredSiteUrl).origin;
    } catch {
      // ignore invalid URL and fall back
    }
  }
  const root = getRootHostname();
  if (root) {
    return `https://${root}`;
  }
  if (hostHeader) {
    return getPlatformOrigin(hostHeader);
  }
  return "http://localhost:3000";
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildWebsiteJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "灵站工坊 SubSite Studio",
    url: origin,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    description:
      "支持精选行业模板配置、AI 一键建站与自定义 HTML 托管的多租户子网站生成平台，同时兼容二级子域名与子路径访问。",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CNY",
    },
  };
}

export function buildTemplateJsonLd(origin: string, tpl: TemplateMeta) {
  const detail = TEMPLATE_SEO_DETAILS[tpl.key];
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: detail.headline,
      description: tpl.summary,
      url: `${origin}/templates/${tpl.key}`,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: detail.faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
  ];
}

export function buildSubsiteJsonLd(
  origin: string,
  site: { name: string; description: string; slug: string }
) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: site.name,
    description: site.description || `${site.name} 官方网站`,
    url: `${origin}/s/${site.slug}`,
    isPartOf: {
      "@type": "WebSite",
      name: "灵站工坊 SubSite Studio",
      url: origin,
    },
  };
}

export function appendReferralParams(baseUrl: string, slug?: string): string {
  if (!slug) return baseUrl;
  const sep = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${sep}utm_source=subsite&utm_medium=powered_by&utm_campaign=${encodeURIComponent(slug)}`;
}

export function isValidTemplateKey(value: string | undefined): value is TemplateKey {
  return Boolean(value && TEMPLATE_LIST.some((t) => t.key === value));
}
