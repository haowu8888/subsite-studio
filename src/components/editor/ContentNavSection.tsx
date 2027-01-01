"use client";

import type { SiteContentConfig } from "@/lib/templates";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { SetContentFn } from "./types";

interface ContentNavSectionProps {
  content: SiteContentConfig;
  setContent: SetContentFn;
}

// 顶部导航链接编辑
export function ContentNavSection({
  content,
  setContent,
}: ContentNavSectionProps) {
  function moveNav(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= content.navLinks.length) return;
    const next = [...content.navLinks];
    [next[index], next[target]] = [next[target], next[index]];
    setContent({ ...content, navLinks: next });
  }

  return (
    <div className="space-y-3 pt-4 border-t border-slate-100">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          顶部导航栏 ({content.navLinks.length})
        </h3>
        <button
          type="button"
          onClick={() =>
            setContent({
              ...content,
              navLinks: [
                ...content.navLinks,
                { label: "新导航项", href: "#features" },
              ],
            })
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <Plus className="w-3.5 h-3.5" /> 添加导航
        </button>
      </div>

      {content.navLinks.length === 0 ? (
        <p className="text-[11px] text-slate-400">
          当前未配置导航菜单，点击右上角可添加锚点（如 #features）或外链。
        </p>
      ) : (
        <div className="space-y-2">
          {content.navLinks.map((nav, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="text"
                value={nav.label}
                onChange={(e) => {
                  const next = [...content.navLinks];
                  next[idx] = { ...nav, label: e.target.value };
                  setContent({ ...content, navLinks: next });
                }}
                placeholder="导航名称"
                className="w-28 sm:w-32 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
              />
              <input
                type="text"
                value={nav.href}
                onChange={(e) => {
                  const next = [...content.navLinks];
                  next[idx] = { ...nav, href: e.target.value };
                  setContent({ ...content, navLinks: next });
                }}
                placeholder="#features 或 https://..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveNav(idx, -1)}
                title="上移"
                className="p-1 text-slate-400 hover:text-indigo-600 disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === content.navLinks.length - 1}
                onClick={() => moveNav(idx, 1)}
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
                    navLinks: content.navLinks.filter((_, i) => i !== idx),
                  })
                }
                title="删除"
                className="p-1 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
