import { guardedPostJson } from "./guarded-fetch";
import {
  getTemplateMeta,
  PaletteKey,
  SiteContentConfig,
  TemplateKey,
  THEME_PALETTES,
  ThemeConfig,
} from "./templates";

export function maskApiKey(key: string): string {
  if (!key) return "";
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 5)}••••••••${key.slice(-4)}`;
}

export interface AiGenerateInput {
  prompt: string;
  siteName?: string;
  outputMode: "TEMPLATE" | "CUSTOM_HTML";
  apiKey: string;
  baseUrl: string;
  model: string;
  /** 用户自己填的接口地址需要禁止连到内网；平台默认模型由管理员配置，不限制 */
  blockPrivate: boolean;
}

export interface AiGenerateResult {
  mode: "TEMPLATE" | "CUSTOM_HTML";
  modelUsed: string;
  name: string;
  description: string;
  favicon: string;
  templateKey: TemplateKey;
  themeConfig: ThemeConfig;
  contentConfig?: SiteContentConfig;
  customHtml?: string;
}

function stripReasoningTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = stripReasoningTags(raw)
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("大模型未返回有效的 JSON 数据结构，请重试或更换模型");
  }

  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

function extractHtmlDocument(raw: string): string {
  let cleaned = stripReasoningTags(raw)
    .replace(/^```html\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const docStart = cleaned.search(/<!DOCTYPE\s+html|<html/i);
  if (docStart > 0) {
    cleaned = cleaned.slice(docStart);
  }
  const docEnd = cleaned.toLowerCase().lastIndexOf("</html>");
  if (docEnd !== -1) {
    cleaned = cleaned.slice(0, docEnd + 7);
  }
  return cleaned;
}

export async function generateSiteByAi(
  input: AiGenerateInput
): Promise<AiGenerateResult> {
  const apiKey = input.apiKey.trim();
  const baseUrl = input.baseUrl.trim().replace(/\/+$/, "");
  const model = input.model.trim();

  if (!apiKey || !baseUrl || !model) {
    throw new Error("AI 模型配置不完整，请先前往「AI 模型设置」填写 API Key、Base URL 与模型名称");
  }

  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  if (input.outputMode === "CUSTOM_HTML") {
    const systemPrompt = `你是一位世界级前端工程师与品牌视觉设计师。请根据用户的需求，编写一份完整、现代、高颜值、可直接独立运行的单文件响应式 HTML5 网页（中文）。
严格要求：
1. 只输出纯 HTML 源码（以 <!DOCTYPE html> 开头，以 </html> 结尾），严禁输出任何解释说明文字或 Markdown 代码块反引号。
2. 所有 CSS 写在 <style> 标签内，交互逻辑写在 <script> 标签内，零外部破损图片依赖（使用精美的渐变色块、SVG 矢量图形或 Emoji 图标）。
3. 必须包含完整的导航栏、极具视觉冲击力的首屏 Hero、至少 3-4 个核心内容模块（特性/产品/价格/案例/FAQ 等）、互动表单或预约弹窗、以及精致页脚，完美适配手机与桌面端。
4. 页面运行在无同源权限的沙盒 iframe 中，不能请求任何接口。联系 / 预约表单必须写成 <form data-subsite-lead>，包含 name="name"（称呼）、name="contact"（联系方式）、name="message"（留言，可选）三个字段和一个 type="submit" 按钮，不要为它写 submit 事件处理——平台会自动接管提交并把留言送进站长后台，成功或失败的提示也会自动显示在表单内。
${input.siteName ? `5. 网站品牌名称请使用：「${input.siteName}」。` : ""}`;

    const resp = await guardedPostJson(endpoint, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      timeoutMs: 60000,
      blockPrivate: input.blockPrivate,
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: input.prompt },
        ],
      }),
    });

    const rawBody = resp.text;
    if (!resp.ok) {
      let msg = rawBody.slice(0, 200);
      try {
        const errJson = JSON.parse(rawBody);
        msg = errJson.error?.message || errJson.message || msg;
      } catch {}
      throw new Error(`大模型接口调用失败 (HTTP ${resp.status})：${msg}`);
    }

    const data = JSON.parse(rawBody);
    const contentText: string = data.choices?.[0]?.message?.content || "";
    const html = extractHtmlDocument(contentText);

    if (!html || (!html.includes("<html") && !html.includes("<!DOCTYPE"))) {
      throw new Error("大模型返回的内容不是有效的 HTML 网页代码，请重试");
    }

    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const inferredName =
      input.siteName?.trim() ||
      (titleMatch ? titleMatch[1].split(/[—|-]/)[0].trim() : "AI 创意子站");

    return {
      mode: "CUSTOM_HTML",
      modelUsed: model,
      name: inferredName,
      description: input.prompt.slice(0, 100),
      favicon: "✨",
      templateKey: "saas-landing",
      themeConfig: {
        palette: "indigo",
        darkMode: false,
        roundedStyle: "rounded",
        showPoweredBy: true,
        enableLeadForm: true,
      },
      customHtml: html,
    };
  }

  // TEMPLATE 结构化生成模式
  const systemPrompt = `你是一位资深数字品牌建站总监。请根据用户的需求，生成完整的结构化网站 JSON 配置。
严格要求：只输出合法的 JSON 对象本身，不要输出任何额外解释或 Markdown 包裹。

JSON 结构定义：
{
  "name": "网站品牌名称（简短有力）",
  "description": "一句话 SEO 简介（80字内）",
  "favicon": "最契合行业的单个 Emoji 图标",
  "templateKey": "从 saas-landing | creator-bio | portfolio-showcase | digital-store 中四选一（软件/企业选 saas-landing；个人名片/博主选 creator-bio；设计/摄影/工作室案例选 portfolio-showcase；咖啡/门店/课程/商品带价格选 digital-store）",
  "themeConfig": {
    "palette": "从 indigo | ocean | emerald | sunset | midnight | rose 中六选一",
    "darkMode": false,
    "roundedStyle": "从 sharp | rounded | pill 中三选一",
    "showPoweredBy": true,
    "enableLeadForm": true
  },
  "contentConfig": {
    "announcement": "顶部横幅公告文案",
    "badgeText": "首屏上方小徽章文字",
    "avatarText": "品牌首字或Emoji",
    "heroTitle": "首屏主标题（有感染力）",
    "heroSubtitle": "首屏副标题详细描述（40-90字）",
    "primaryCtaText": "主按钮文字（如 立即预约 / 免费试用）",
    "primaryCtaUrl": "#contact",
    "secondaryCtaText": "次按钮文字（如 查看详情）",
    "secondaryCtaUrl": "#features",
    "sectionTitle": "核心卡片区主标题",
    "sectionSubtitle": "核心卡片区副标题",
    "navLinks": [
      {"label": "核心亮点", "href": "#features"},
      {"label": "口碑问答", "href": "#highlights"},
      {"label": "立即联系", "href": "#contact"}
    ],
    "items": [
      {"icon": "单个Emoji", "title": "卡片标题", "description": "详细文案描述", "tag": "角标文字", "price": "如果是商品/套餐可填如 ¥128，否则留空字符串"}
    ],
    "stats": [
      {"value": "99%", "label": "指标名称"}
    ],
    "highlights": [
      {"title": "客户评价或常见问题标题", "content": "详细回答或评价内容", "author": "评价人身份或栏目标签"}
    ],
    "contactEmail": "联系邮箱",
    "contactWechat": "客服微信号",
    "contactLocation": "门店地址或服务范围",
    "footerText": "© 2026 品牌版权所有"
  }
}
请确保 items 至少生成 4 项、stats 至少 3 项、highlights 至少 2 项，所有文案地道专业、紧扣用户需求。`;

  const resp = await guardedPostJson(endpoint, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    timeoutMs: 60000,
    blockPrivate: input.blockPrivate,
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `${
            input.siteName ? `指定站点名称：${input.siteName}\n` : ""
          }建站需求描述：${input.prompt}`,
        },
      ],
    }),
  });

  const rawBody = resp.text;
  if (!resp.ok) {
    let msg = rawBody.slice(0, 200);
    try {
      const errJson = JSON.parse(rawBody);
      msg = errJson.error?.message || errJson.message || msg;
    } catch {}
    throw new Error(`大模型接口调用失败 (HTTP ${resp.status})：${msg}`);
  }

  const data = JSON.parse(rawBody);
  const contentText: string = data.choices?.[0]?.message?.content || "";
  const parsed = extractJsonObject(contentText);

  const validTemplates: TemplateKey[] = [
    "saas-landing",
    "creator-bio",
    "portfolio-showcase",
    "digital-store",
  ];
  const tplKey: TemplateKey = validTemplates.includes(
    parsed.templateKey as TemplateKey
  )
    ? (parsed.templateKey as TemplateKey)
    : "saas-landing";

  const meta = getTemplateMeta(tplKey);
  const rawTheme = (parsed.themeConfig || {}) as Record<string, unknown>;
  const rawContent = (parsed.contentConfig || {}) as Record<string, unknown>;

  const palette: PaletteKey =
    typeof rawTheme.palette === "string" && rawTheme.palette in THEME_PALETTES
      ? (rawTheme.palette as PaletteKey)
      : meta.defaultTheme.palette;

  const themeConfig: ThemeConfig = {
    palette,
    darkMode:
      typeof rawTheme.darkMode === "boolean"
        ? rawTheme.darkMode
        : meta.defaultTheme.darkMode,
    roundedStyle:
      rawTheme.roundedStyle === "sharp" ||
      rawTheme.roundedStyle === "rounded" ||
      rawTheme.roundedStyle === "pill"
        ? rawTheme.roundedStyle
        : meta.defaultTheme.roundedStyle,
    showPoweredBy: true,
    enableLeadForm: true,
  };

  const contentConfig: SiteContentConfig = {
    ...structuredClone(meta.defaultContent),
    ...(rawContent as Partial<SiteContentConfig>),
    navLinks: Array.isArray(rawContent.navLinks)
      ? (rawContent.navLinks as SiteContentConfig["navLinks"])
      : meta.defaultContent.navLinks,
    items:
      Array.isArray(rawContent.items) && rawContent.items.length > 0
        ? (rawContent.items as SiteContentConfig["items"])
        : meta.defaultContent.items,
    stats:
      Array.isArray(rawContent.stats) && rawContent.stats.length > 0
        ? (rawContent.stats as SiteContentConfig["stats"])
        : meta.defaultContent.stats,
    highlights:
      Array.isArray(rawContent.highlights) && rawContent.highlights.length > 0
        ? (rawContent.highlights as SiteContentConfig["highlights"])
        : meta.defaultContent.highlights,
  };

  return {
    mode: "TEMPLATE",
    modelUsed: model,
    name:
      input.siteName?.trim() ||
      (typeof parsed.name === "string" && parsed.name.trim()) ||
      "AI 新站点",
    description:
      (typeof parsed.description === "string" && parsed.description.trim()) ||
      contentConfig.heroSubtitle.slice(0, 100),
    favicon:
      (typeof parsed.favicon === "string" && parsed.favicon.trim().slice(0, 4)) ||
      meta.defaultIcon,
    templateKey: tplKey,
    themeConfig,
    contentConfig,
  };
}
