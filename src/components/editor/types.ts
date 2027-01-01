import type {
  SiteContentConfig,
  SiteMode,
  TemplateKey,
  ThemeConfig,
} from "@/lib/templates";
import type { getSiteUrls } from "@/lib/domain";
import type { LeadEntry } from "./SiteInsightsPanel";

export interface InitialSiteData {
  id: string;
  name: string;
  slug: string;
  description: string;
  favicon: string;
  mode: SiteMode;
  templateKey: TemplateKey;
  themeConfig: ThemeConfig;
  contentConfig: SiteContentConfig;
  customHtml: string;
  aiPrompt: string;
  published: boolean;
  showInExplore: boolean;
  customDomain: string;
  notifyEmail: boolean;
  notifyWebhookUrl: string;
  views: number;
  hasPassword: boolean;
  leads: LeadEntry[];
}

export interface AiSummary {
  providerName: string;
  model: string;
  source: "user" | "platform";
}

// 工作台左侧面板 Tab 与预览尺寸
export type EditorTab = "CONTENT" | "AI" | "THEME" | "LEADS";
export type PreviewViewport = "DESKTOP" | "MOBILE";
export type MobilePane = "EDIT" | "PREVIEW";

export type NotifyFn = (type: "ok" | "err", text: string) => void;

export type SetContentFn = (next: SiteContentConfig) => void;

export type SiteUrls = ReturnType<typeof getSiteUrls>;
