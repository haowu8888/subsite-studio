import Link from "next/link";
import { AlertCircle, ArrowRight, Layers, ShieldCheck } from "lucide-react";

interface PassLoginCardProps {
  error?: string;
  nextPath: string;
}

export function PassLoginCard({ error, nextPath }: PassLoginCardProps) {
  const authHref = `/auth/login${
    nextPath !== "/dashboard" ? `?next=${encodeURIComponent(nextPath)}` : ""
  }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow">
            <Layers className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-2xl text-slate-900">
            灵站工坊
          </span>
        </Link>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          使用 Haowu 通行证登录
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          已接入统一账号体系，登录或注册请前往 Haowu 通行证完成
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-3xl sm:px-10 space-y-5">
          {error ? (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600" />
              <span>
                一次登录即可在 Haowu 旗下各产品共用账号与点数余额。
              </span>
            </div>
          )}

          <a
            href={authHref}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition"
          >
            <span>前往 Haowu 通行证登录 / 注册</span>
            <ArrowRight className="w-4 h-4" />
          </a>

          <div className="text-center">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              返回首页
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
