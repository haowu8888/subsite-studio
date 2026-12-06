"use client";

import React, { useState } from "react";
import { normalizeSlug } from "@/lib/domain";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";

export function QuickClaimBar({ baseDomain }: { baseDomain: string }) {
  const [slugInput, setSlugInput] = useState("");
  const [jumping, setJumping] = useState(false);

  function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setJumping(true);
    const clean = normalizeSlug(slugInput) || "my-studio";
    window.location.href = `/dashboard/new?slug=${encodeURIComponent(clean)}`;
  }

  return (
    <div className="max-w-2xl mx-auto mt-9">
      <form
        onSubmit={handleClaim}
        className="p-2 rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-indigo-500/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
      >
        <div className="flex-1 flex items-center px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/70 font-mono text-sm">
          <span className="text-slate-400 select-none">http://</span>
          <input
            type="text"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value.toLowerCase())}
            placeholder="your-brand"
            className="w-full min-w-[90px] bg-transparent px-1 font-bold text-indigo-600 outline-none placeholder:text-indigo-300"
          />
          <span className="text-slate-500 select-none truncate">
            .{baseDomain}
          </span>
        </div>

        <button
          type="submit"
          disabled={jumping}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition shrink-0 disabled:opacity-60"
        >
          {jumping ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>免费认领并建站</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
        <span>
          ✨ 同时自动开通{" "}
          <code className="font-mono text-slate-700">{baseDomain}/s/后缀</code>{" "}
          访问
        </span>
        <span className="hidden sm:inline">·</span>
        <a
          href="/dashboard/new?mode=ai"
          className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>试试用 AI 一句话生成子网站 →</span>
        </a>
      </div>
    </div>
  );
}
