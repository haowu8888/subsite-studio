"use client";

import type { SiteContentConfig } from "@/lib/templates";
import { Trash2 } from "lucide-react";
import type { SetContentFn } from "./types";

interface ContentStatsSectionProps {
  content: SiteContentConfig;
  setContent: SetContentFn;
}

// 数据指标条
export function ContentStatsSection({
  content,
  setContent,
}: ContentStatsSectionProps) {
  return (
    <div className="space-y-2.5 pt-4 border-t border-slate-100">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          数据亮点指标 ({content.stats.length})
        </h3>
        <button
          type="button"
          onClick={() =>
            setContent({
              ...content,
              stats: [
                ...content.stats,
                { value: "100%", label: "客户好评" },
              ],
            })
          }
          className="text-xs font-semibold text-indigo-600"
        >
          + 新增指标
        </button>
      </div>

      {content.stats.map((st, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <input
            type="text"
            value={st.value}
            onChange={(e) => {
              const next = [...content.stats];
              next[idx] = { ...st, value: e.target.value };
              setContent({ ...content, stats: next });
            }}
            placeholder="数值 (如 99%)"
            className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
          />
          <input
            type="text"
            value={st.label}
            onChange={(e) => {
              const next = [...content.stats];
              next[idx] = { ...st, label: e.target.value };
              setContent({ ...content, stats: next });
            }}
            placeholder="指标名称"
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
          />
          <button
            type="button"
            onClick={() =>
              setContent({
                ...content,
                stats: content.stats.filter((_, i) => i !== idx),
              })
            }
            className="p-1 text-slate-400 hover:text-rose-600"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
