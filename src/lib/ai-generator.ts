import { guardedPostJson, guardedPostOpenAiStream } from "./guarded-fetch";
import {
  getTemplateMeta,
  PaletteKey,
  parseContentConfig,
  SiteContentConfig,
  TEMPLATE_LIST,
  TemplateKey,
  THEME_PALETTES,
  ThemeConfig,
} from "./templates";

export function maskApiKey(key: string): string {
  if (!key) return "";
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 5)}••••••••${key.slice(-4)}`;
}

export interface CurrentSiteContext {
  mode: "TEMPLATE" | "CUSTOM_HTML";
  templateKey?: TemplateKey;
  themeConfig?: ThemeConfig;
  contentConfig?: SiteContentConfig;
  customHtml?: string;
}

export interface AiGenerateInput {
  prompt: string;
  siteName?: string;
  outputMode: "TEMPLATE" | "CUSTOM_HTML";
  editMode?: "CREATE" | "REFINE";
  currentSite?: CurrentSiteContext;
  apiKey: string;
  baseUrl: string;
  model: string;
  /** 用户自己填的接口地址需要禁止连到内网；平台默认模型由管理员配置，不限制 */
  blockPrivate: boolean;
  /** 若提供，则以 SSE 流式接收模型输出并回调进度 */
  onProgress?: (chars: number, preview: string) => void;
  abortSignal?: AbortSignal;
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

function parseApiError(status: number, rawBody: string): string {
  let msg = rawBody.slice(0, 200);
  try {
    const errJson = JSON.parse(rawBody);
    msg = errJson.error?.message || errJson.message || msg;
  } catch {}
  return `大模型接口调用失败 (HTTP ${status})：${msg}`;
}

async function callModelText(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  messages: Array<{ role: "system" | "user"; content: string }>;
  blockPrivate: boolean;
  onProgress?: (chars: number, preview: string) => void;
  abortSignal?: AbortSignal;
}): Promise<string> {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${params.apiKey}`,
  };

  if (params.onProgress) {
    let lastEmit = 0;
    const res = await guardedPostOpenAiStream(params.endpoint, {
      headers,
      timeoutMs: 120_000,
      blockPrivate: params.blockPrivate,
      abortSignal: params.abortSignal,
      body: JSON.stringify({
        model: params.model,
        temperature: 0.7,
        stream: true,
        messages: params.messages,
      }),
      onChunk: (_delta, acc) => {
        const now = Date.now();
        if (now - lastEmit >= 120) {
          lastEmit = now;
          const tail = acc.slice(-180).replace(/\s+/g, " ").trim();
          params.onProgress?.(acc.length, tail);
        }
      },
    });
    if (!res.ok) {
      throw new Error(parseApiError(res.status, res.rawError));
    }
    params.onProgress(
      res.content.length,
      res.content.slice(-180).replace(/\s+/g, " ").trim()
    );
    return res.content;
  }

  const resp = await guardedPostJson(params.endpoint, {
    headers,
    timeoutMs: 60_000,
    blockPrivate: params.blockPrivate,
    body: JSON.stringify({
      model: params.model,
      temperature: 0.7,
      messages: params.messages,
    }),
  });
  if (!resp.ok) {
    throw new Error(parseApiError(resp.status, resp.text));
  }
  const data = JSON.parse(resp.text);
  return data.choices?.[0]?.message?.content || "";
}

export async function generateSiteByAi(
  input: AiGenerateInput
): Promise<AiGenerateResult> {
  const apiKey = input.apiKey.trim();
  const baseUrl = input.baseUrl.trim().replace(/\/+$/, "");
  const model = input.model.trim();

  if (!apiKey || !baseUrl || !model) {
    throw new Error(
      "AI 模型配置不完整，请先前往「AI 模型设置」填写 API Key、Base URL 与模型名称"
    );
  }

  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const isRefine = input.editMode === "REFINE" && Boolean(input.currentSite);

  if (input.outputMode === "CUSTOM_HTML") {
    const existingHtml =
      isRefine && input.currentSite?.customHtml
        ? input.currentSite.customHtml.slice(0, 32_000)
        : "";

    const systemPrompt = `你是一位世界级前端工程师与品牌视觉设计师。请根据用户的需求，${
      existingHtml
        ? "在保留现有网页主体结构与品牌内容的基础上，精准按用户要求修改并输出完整的更新后 HTML5 源码"
        : "编写一份完整、现代、高颜值、可直接独立运行的单文件响应式 HTML5 网页（中文）"
    }。
严格要求：
1. 只输出纯 HTML 源码（以 <!DOCTYPE html> 开头，以 </html> 结尾），严禁输出任何解释说明文字或 Markdown 代码块反引号。
2. 所有 CSS 写在 <style> 标签内，交互逻辑写在 <script> 标签内，零外部破损图片依赖（使用精美的渐变色块、SVG 矢量图形或 Emoji 图标）。
3. 必须包含完整的导航栏、极具视觉冲击力的首屏 Hero、至少 3-4 个核心内容模块（特性/产品/价格/案例/FAQ 等）、互动表单或预约弹窗、以及精致页脚，完美适配手机与桌面端。
4. 页面运行在无同源权限的沙盒 iframe 中，不能请求任何接口。联系 / 预约表单必须写成 <form data-subsite-lead>，包含 name="name"（称呼）、name="contact"（联系方式）、name="message"（留言，可选）三个字段和一个 type="submit" 按钮，不要为它写 submit 事件处理——平台会自动接管提交并把留言送进站长后台，成功或失败的提示也会自动显示在表单内。
${input.siteName ? `5. 网站品牌名称请使用：「${input.siteName}」。` : ""}`;

    const userContent = existingHtml
      ? `以下是当前网页的现有 HTML 代码：\n\`\`\`html\n${existingHtml}\n\`\`\`\n\n请按以下修改要求进行精准优化并输出完整的新 HTML：\n${input.prompt}`
      : input.prompt;

    const contentText = await callModelText({
      endpoint,
      apiKey,
      model,
      blockPrivate: input.blockPrivate,
      onProgress: input.onProgress,
      abortSignal: input.abortSignal,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
    });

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
      templateKey: input.currentSite?.templateKey || "saas-landing",
      themeConfig: input.currentSite?.themeConfig || {
        palette: "indigo",
        darkMode: false,
        roundedStyle: "rounded",
        showPoweredBy: true,
        enableLeadForm: true,
      },
      customHtml: html,
    };
  }

  // TEMPLATE 结构化生成 / 增量微调模式
  const templateChoices = TEMPLATE_LIST.map((t) => `${t.key}（${t.name}）`).join(" | ");
  const existingJson =
    isRefine && input.currentSite?.contentConfig
      ? JSON.stringify(
          {
            templateKey: input.currentSite.templateKey,
            themeConfig: input.currentSite.themeConfig,
            contentConfig: input.currentSite.contentConfig,
          },
          null,
          2
        ).slice(0, 16_000)
      : "";

  const systemPrompt = `你是一位资深数字品牌建站总监。请根据用户的需求，${
    existingJson
      ? "在现有站点 JSON 配置基础上进行精准增量修改（保留用户未要求改动的内容与联系方式，只优化用户指定的部分），输出完整的更新后 JSON 配置"
      : "生成完整的结构化网站 JSON 配置"
  }。
严格要求：只输出合法的 JSON 对象本身，不要输出任何额外解释或 Markdown 包裹。

JSON 结构定义：
{
  "name": "网站品牌名称（简短有力）",
  "description": "一句话 SEO 简介（80字内）",
  "favicon": "最契合行业的单个 Emoji 图标",
  "templateKey": "从以下模板中选一个：${templateChoices}",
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
    "eventDate": "仅 event-launch 活动模板可填 ISO 时间如 2027-06-20T14:00:00+08:00，否则留空字符串",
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
      {"icon": "单个Emoji", "title": "卡片标题", "description": "详细文案描述", "tag": "角标文字", "price": "价格如 ¥128（可选）", "category": "分类名（如工具导航/议程适用，可选）", "featured": false}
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
    "footerText": "© 2027 品牌版权所有"
  }
}
请确保 items 至少生成 3-4 项、stats 至少 3 项、highlights 至少 2 项，所有文案地道专业、紧扣用户需求。`;

  const userMessage = existingJson
    ? `当前站点现有配置：\n${existingJson}\n\n${
        input.siteName ? `站点名称：${input.siteName}\n` : ""
      }请根据以下要求修改并输出完整的更新后 JSON：\n${input.prompt}`
    : `${
        input.siteName ? `指定站点名称：${input.siteName}\n` : ""
      }建站需求描述：${input.prompt}`;

  const contentText = await callModelText({
    endpoint,
    apiKey,
    model,
    blockPrivate: input.blockPrivate,
    onProgress: input.onProgress,
    abortSignal: input.abortSignal,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  });

  const parsed = extractJsonObject(contentText);

  const validTemplates = new Set<TemplateKey>(TEMPLATE_LIST.map((t) => t.key));
  const tplKey: TemplateKey = validTemplates.has(parsed.templateKey as TemplateKey)
    ? (parsed.templateKey as TemplateKey)
    : input.currentSite?.templateKey || "saas-landing";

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
    showPoweredBy:
      typeof rawTheme.showPoweredBy === "boolean"
        ? rawTheme.showPoweredBy
        : input.currentSite?.themeConfig?.showPoweredBy ?? true,
    enableLeadForm:
      typeof rawTheme.enableLeadForm === "boolean"
        ? rawTheme.enableLeadForm
        : input.currentSite?.themeConfig?.enableLeadForm ?? true,
  };

  // 通过 parseContentConfig 统一做链接与字段清洗
  const sanitized = parseContentConfig(JSON.stringify(rawContent), tplKey);
  const contentConfig: SiteContentConfig = {
    ...sanitized,
    items:
      Array.isArray(rawContent.items) && rawContent.items.length > 0
        ? sanitized.items
        : meta.defaultContent.items,
    stats:
      Array.isArray(rawContent.stats) && rawContent.stats.length > 0
        ? sanitized.stats
        : meta.defaultContent.stats,
    highlights:
      Array.isArray(rawContent.highlights) && rawContent.highlights.length > 0
        ? sanitized.highlights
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
