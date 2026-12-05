import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "灵站工坊 SubSite Studio — 动态生成并分发你的专属子网站",
  description:
    "支持精选模板可视化配置、AI 一键建站与自定义 HTML 托管的多租户子网站生成平台，同时兼容二级子域名与子路径访问。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
