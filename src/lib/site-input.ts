// 子网站创建 / 更新接口的字段校验
import { TEMPLATE_LIST } from "./templates";

export const SITE_LIMITS = {
  name: 60,
  description: 300,
  favicon: 8,
  aiPrompt: 2000,
  configBytes: 200 * 1024,
  customHtmlBytes: 512 * 1024,
};

const TEMPLATE_KEYS = new Set<string>(TEMPLATE_LIST.map((t) => t.key));

export function isValidTemplateKey(key: unknown): key is string {
  return typeof key === "string" && TEMPLATE_KEYS.has(key);
}

type FieldResult = { value: string } | { error: string };

/** 主题 / 内容配置：接受对象或 JSON 字符串，必须是 JSON 对象且不超过大小限制 */
export function parseConfigField(raw: unknown, label: string): FieldResult {
  let obj: unknown = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      return { error: `${label}不是有效的 JSON` };
    }
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return { error: `${label}格式不正确` };
  }
  const json = JSON.stringify(obj);
  if (Buffer.byteLength(json) > SITE_LIMITS.configBytes) {
    return { error: `${label}内容过大（上限 200KB）` };
  }
  return { value: json };
}

export function checkCustomHtml(html: string): string | null {
  if (Buffer.byteLength(html) > SITE_LIMITS.customHtmlBytes) {
    return "自定义 HTML 过大（上限 512KB），请压缩或精简后再保存";
  }
  return null;
}
