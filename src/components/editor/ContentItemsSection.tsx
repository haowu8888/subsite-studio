"use client";

import type { SiteContentConfig } from "@/lib/templates";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { SetContentFn } from "./types";

interface ContentItemsSectionProps {
  content: SiteContentConfig;
  setContent: SetContentFn;
}

// 核心内容卡片组（卖点 / 外链 / 案例 / 商品）
export function ContentItemsSection({
  content,
  setContent,
}: ContentItemsSectionProps) {
  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= content.items.length) return;
    const next = [...content.items];
    [next[index], next[target]] = [next[target], next[index]];
    setContent({ ...content, items: next });
  }

  return (
    <div className="space-y-3 pt-4 border-t border-slate-100">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          核心模块卡片 ({content.items.length})
        </h3>
        <button
          type="button"
          onClick={() =>
            setContent({
              ...content,
              items: [
                ...content.items,
                {
                  icon: "✨",
                  title: "新卡片标题",
                  description: "在这里填写详细介绍文案...",
                  tag: "推荐",
                },
              ],
            })
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <Plus className="w-3.5 h-3.5" /> 添加卡片
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          value={content.sectionTitle}
          onChange={(e) =>
            setContent({ ...content, sectionTitle: e.target.value })
          }
          placeholder="板块主标题"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <input
          type="text"
          value={content.sectionSubtitle}
          onChange={(e) =>
            setContent({
              ...content,
              sectionSubtitle: e.target.value,
            })
          }
          placeholder="板块副标题"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
      </div>

      <div className="space-y-3">
        {content.items.map((item, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={item.icon}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...item, icon: e.target.value };
                  setContent({ ...content, items: next });
                }}
                className="w-10 px-2 py-1.5 text-center rounded-lg border border-slate-200 bg-white text-sm"
              />
              <input
                type="text"
                value={item.title}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...item, title: e.target.value };
                  setContent({ ...content, items: next });
                }}
                placeholder="卡片标题"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveItem(idx, -1)}
                title="上移"
                className="p-1 text-slate-400 hover:text-indigo-600 disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === content.items.length - 1}
                onClick={() => moveItem(idx, 1)}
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
                    items: content.items.filter((_, i) => i !== idx),
                  })
                }
                title="删除"
                className="p-1.5 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <textarea
              rows={2}
              value={item.description}
              onChange={(e) => {
                const next = [...content.items];
                next[idx] = {
                  ...item,
                  description: e.target.value,
                };
                setContent({ ...content, items: next });
              }}
              placeholder="卡片详细说明"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
            />

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={item.tag || ""}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...item, tag: e.target.value };
                  setContent({ ...content, items: next });
                }}
                placeholder="角标(如:热门)"
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
              />
              <input
                type="text"
                value={item.price || ""}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...item, price: e.target.value };
                  setContent({ ...content, items: next });
                }}
                placeholder="价格(如:¥68)"
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
              />
              <input
                type="text"
                value={item.link || ""}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...item, link: e.target.value };
                  setContent({ ...content, items: next });
                }}
                placeholder="跳转URL"
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-mono"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 items-center">
              <input
                type="text"
                value={item.category || ""}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...item, category: e.target.value };
                  setContent({ ...content, items: next });
                }}
                placeholder="分类(导航/议程)"
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
              />
              <input
                type="url"
                value={item.imageUrl || ""}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...item, imageUrl: e.target.value };
                  setContent({ ...content, items: next });
                }}
                placeholder="配图 URL (可选)"
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-mono"
              />
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none justify-end">
                <input
                  type="checkbox"
                  checked={Boolean(item.featured)}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...item, featured: e.target.checked };
                    setContent({ ...content, items: next });
                  }}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>高亮推荐</span>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
