import { THEME_PALETTES } from "./palettes";
import { TEMPLATE_LIST } from "./template-list";
import type { SiteContentConfig, TemplateMeta, ThemeConfig } from "./types";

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
