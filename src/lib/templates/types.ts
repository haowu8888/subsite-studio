export type SiteMode = "TEMPLATE" | "CUSTOM_HTML";

export type TemplateKey =
  | "saas-landing"
  | "creator-bio"
  | "portfolio-showcase"
  | "digital-store"
  | "event-launch"
  | "resume-cv"
  | "pricing-plans"
  | "resource-hub";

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
  imageUrl?: string;
  category?: string;
  featured?: boolean;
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
  avatarImageUrl?: string;
  heroImageUrl?: string;
  eventDate?: string;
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

export interface TemplateMeta {
  key: TemplateKey;
  name: string;
  badge: string;
  summary: string;
  defaultIcon: string;
  defaultTheme: ThemeConfig;
  defaultContent: SiteContentConfig;
}

export interface CustomHtmlStarter {
  key: string;
  name: string;
  description: string;
  html: string;
}
