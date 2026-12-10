import type { Metadata } from "next";
import { AnalyticsScript } from "@/components/AnalyticsScript";
import { getPlatformBaseUrl } from "@/lib/seo";
import "./globals.css";

const siteBaseUrl = getPlatformBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteBaseUrl),
  title: {
    default: "灵站工坊 SubSite Studio — 动态生成并分发你的专属子网站",
    template: "%s | 灵站工坊 SubSite Studio",
  },
  description:
    "支持精选模板可视化配置、AI 一键建站与自定义 HTML 托管的多租户子网站生成平台，同时兼容二级子域名与子路径访问。",
  keywords: [
    "AI 建站",
    "子网站生成",
    "Link in Bio",
    "SaaS 落地页模板",
    "个人主页生成",
    "灵站工坊",
  ],
  openGraph: {
    title: "灵站工坊 SubSite Studio — 30 秒生成你的专属子网站",
    description:
      "模板可视化配置、AI 一键生成与自定义 HTML 托管，免费拥有独立二级域名主页与访客留资后台。",
    type: "website",
    locale: "zh_CN",
  },
  twitter: {
    card: "summary_large_image",
    title: "灵站工坊 SubSite Studio — 30 秒生成你的专属子网站",
    description:
      "模板可视化配置、AI 一键生成与自定义 HTML 托管，免费拥有独立二级域名主页。",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <AnalyticsScript />
      </body>
    </html>
  );
}
