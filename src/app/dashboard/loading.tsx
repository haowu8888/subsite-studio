import { Loader2 } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500">
      <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
      <p className="text-sm font-medium">正在加载工作台...</p>
    </div>
  );
}
