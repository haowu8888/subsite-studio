import Link from "next/link";
import { Layers } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200/90 bg-white py-8 px-4 sm:px-6 text-xs sm:text-sm text-slate-500">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <strong className="text-slate-800">灵站工坊 SubSite Studio</strong>
            <span className="hidden sm:inline"> — 多租户动态子网站生成与托管平台</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
          <Link href="/templates" className="hover:text-indigo-600 transition">
            模板方案库
          </Link>
          <Link href="/explore" className="hover:text-indigo-600 transition">
            站点广场
          </Link>
          <Link href="/dashboard" className="hover:text-indigo-600 transition">
            创作者控制台
          </Link>
          <Link href="/login" className="hover:text-indigo-600 transition">
            登录 / 注册
          </Link>
        </div>
      </div>
    </footer>
  );
}
