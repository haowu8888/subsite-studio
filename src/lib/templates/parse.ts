import { THEME_PALETTES } from "./palettes";
import { TEMPLATE_LIST } from "./template-list";
import type {
  FeatureItem,
  NavLinkItem,
  SiteContentConfig,
  TemplateMeta,
  ThemeConfig,
} from "./types";

/**
 * 校验并清洗页面跳转链接，拒绝 javascript: / data: / vbscript: 等危险协议，
 * 仅允许锚点 #...、站内相对路径 /...、http(s)://、mailto:、tel:。
 */
export function safeHref(
  raw: string | undefined | null,
  fallback = "#contact"
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  if (trimmed.startsWith("#")) return trimmed;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (
        parsed.protocol === "https:" ||
        parsed.protocol === "http:" ||
        parsed.protocol === "mailto:" ||
        parsed.protocol === "tel:"
      ) {
        return trimmed;
      }
    } catch {
      return fallback;
    }
  }
  return fallback;
}

/** 校验外链图片 URL，仅允许 http(s):// */
export function safeImageUrl(raw: string | undefined | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return "";
  if (!/^https?:\/\//i.test(trimmed)) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
  } catch {
    return "";
  }
  return "";
}

export function getTemplateMeta(key: string): TemplateMeta {
  return TEMPLATE_LIST.find((t) => t.key === key) || TEMPLATE_LIST[0];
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

function sanitizeNavLinks(raw: unknown, fallback: NavLinkItem[]): NavLinkItem[] {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      label: typeof item.label === "string" ? item.label : "",
      href: safeHref(typeof item.href === "string" ? item.href : "", "#features"),
    }));
}

function sanitizeItems(raw: unknown, fallback: FeatureItem[]): FeatureItem[] {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      icon: typeof item.icon === "string" ? item.icon : "✨",
      title: typeof item.title === "string" ? item.title : "",
      description: typeof item.description === "string" ? item.description : "",
      tag: typeof item.tag === "string" ? item.tag : undefined,
      link:
        typeof item.link === "string" && item.link.trim()
          ? safeHref(item.link, "#contact")
          : undefined,
      price: typeof item.price === "string" ? item.price : undefined,
      imageUrl:
        typeof item.imageUrl === "string" ? safeImageUrl(item.imageUrl) : undefined,
      category: typeof item.category === "string" ? item.category : undefined,
      featured: typeof item.featured === "boolean" ? item.featured : undefined,
    }));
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
      avatarImageUrl:
        typeof parsed.avatarImageUrl === "string"
          ? safeImageUrl(parsed.avatarImageUrl)
          : fallback.avatarImageUrl,
      heroImageUrl:
        typeof parsed.heroImageUrl === "string"
          ? safeImageUrl(parsed.heroImageUrl)
          : fallback.heroImageUrl,
      eventDate:
        typeof parsed.eventDate === "string"
          ? parsed.eventDate
          : fallback.eventDate,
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
      primaryCtaUrl: safeHref(
        typeof parsed.primaryCtaUrl === "string"
          ? parsed.primaryCtaUrl
          : fallback.primaryCtaUrl,
        "#contact"
      ),
      secondaryCtaText:
        typeof parsed.secondaryCtaText === "string"
          ? parsed.secondaryCtaText
          : fallback.secondaryCtaText,
      secondaryCtaUrl: safeHref(
        typeof parsed.secondaryCtaUrl === "string"
          ? parsed.secondaryCtaUrl
          : fallback.secondaryCtaUrl,
        "#features"
      ),
      sectionTitle:
        typeof parsed.sectionTitle === "string"
          ? parsed.sectionTitle
          : fallback.sectionTitle,
      sectionSubtitle:
        typeof parsed.sectionSubtitle === "string"
          ? parsed.sectionSubtitle
          : fallback.sectionSubtitle,
      navLinks: sanitizeNavLinks(parsed.navLinks, fallback.navLinks),
      items: sanitizeItems(parsed.items, fallback.items),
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
