import Link from "next/link";
import { headers } from "next/headers";
import { Sparkles, ArrowRight } from "lucide-react";
import { getPlatformOrigin, normalizeSlug } from "@/lib/domain";

// 访问未注册的子站点：返回 404，并引导一键认领
export default async function SubSiteNotFound() {
  const hdrs = await headers();
  const slug = normalizeSlug(hdrs.get("x-subsite-slug") || "");
  const platformHomeUrl = getPlatformOrigin(hdrs.get("host") || "localhost:3000");

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-10 text-center shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto mb-5">
          <Sparkles className="w-7 h-7" />
        </div>
        <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-3">
          🎉 黄金后缀尚未被占用
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          {slug ? `「${slug}」还没有主人` : "这个子网站还没有主人"}
        </h1>
        <p className="text-slate-400 text-sm sm:text-base mt-3 leading-relaxed">
          你可以立即在灵站工坊免费认领该专属地址，支持模板配置、AI 一键生成或自定义 HTML 建站。
        </p>
        <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={`${platformHomeUrl}/dashboard/new${
              slug ? `?slug=${encodeURIComponent(slug)}` : ""
            }`}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition"
          >
            <span>{slug ? `立即认领 ${slug}` : "立即免费建站"}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <Link
            href={platformHomeUrl}
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-sm font-medium transition"
          >
            返回平台首页
          </Link>
        </div>
      </div>
    </div>
  );
}
