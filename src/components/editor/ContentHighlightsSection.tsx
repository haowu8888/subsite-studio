"use client";

import type { SiteContentConfig } from "@/lib/templates";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import type { SetContentFn } from "./types";

interface ContentHighlightsSectionProps {
  content: SiteContentConfig;
  setContent: SetContentFn;
}

// 口碑评价 / 服务流程 / 常见问答板块
export function ContentHighlightsSection({
  content,
  setContent,
}: ContentHighlightsSectionProps) {
  function moveHighlight(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= content.highlights.length) return;
    const next = [...content.highlights];
    [next[index], next[target]] = [next[target], next[index]];
    setContent({ ...content, highlights: next });
  }

  return (
    <div className="space-y-3 pt-4 border-t border-slate-100">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          口碑评价 / 常见问答 ({content.highlights.length})
        </h3>
        <button
          type="button"
          onClick={() =>
            setContent({
              ...content,
              highlights: [
                ...content.highlights,
                {
                  author: "常见问题",
                  title: "新的评价或问题标题",
                  content: "在这里输入详细说明文案...",
                },
              ],
            })
          }
          className="text-xs font-semibold text-indigo-600"
        >
          + 新增条目
        </button>
      </div>

      {content.highlights.map((hl, idx) => (
        <div
          key={idx}
          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={hl.author || ""}
              onChange={(e) => {
                const next = [...content.highlights];
                next[idx] = { ...hl, author: e.target.value };
                setContent({ ...content, highlights: next });
              }}
              placeholder="小标题/署名"
              className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
            />
            <input
              type="text"
              value={hl.title}
              onChange={(e) => {
                const next = [...content.highlights];
                next[idx] = { ...hl, title: e.target.value };
                setContent({ ...content, highlights: next });
              }}
              placeholder="标题内容"
              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
            />
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => moveHighlight(idx, -1)}
              title="上移"
              className="p-1 text-slate-400 hover:text-indigo-600 disabled:opacity-30"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === content.highlights.length - 1}
              onClick={() => moveHighlight(idx, 1)}
              title="下移"
              className="p-1 text-slate-400 hover:text-indigo-600 disabled:opacity-30"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setContent({
                  ...content,
                  highlights: content.highlights.filter(
                    (_, i) => i !== idx
                  ),
                })
              }
              title="删除"
              className="p-1 text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <textarea
            rows={2}
            value={hl.content}
            onChange={(e) => {
              const next = [...content.highlights];
              next[idx] = { ...hl, content: e.target.value };
              setContent({ ...content, highlights: next });
            }}
            placeholder="详细正文..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
          />
        </div>
      ))}
    </div>
  );
}
