import { Layers, Loader2 } from "lucide-react";

interface PageLoadingSkeletonProps {
  title?: string;
  cards?: number;
}

/**
 * 路由切换时的即时骨架屏，保留顶部导航栏视觉占位，避免点击菜单后页面白屏或卡死感。
 */
export function PageLoadingSkeleton({
  title = "正在加载页面...",
  cards = 6,
}: PageLoadingSkeletonProps) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 lg:gap-8">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
                <Layers className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                灵站工坊
              </span>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="h-7 w-24 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-7 w-24 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-7 w-24 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            <span>{title}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-8 w-56 rounded-xl bg-slate-200/70 animate-pulse mb-3" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-slate-200/60 animate-pulse mb-8" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: cards }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 animate-pulse" />
                <div className="h-6 w-20 rounded-full bg-slate-100 animate-pulse" />
              </div>
              <div className="h-5 w-2/3 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-3.5 w-1/2 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-10 w-full rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
