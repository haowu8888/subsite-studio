"use client";

import { useEffect, useState } from "react";
import { Code2, History, LayoutTemplate, Loader2, RotateCcw, X } from "lucide-react";
import { getTemplateMeta } from "@/lib/templates";
import type { SiteContentConfig, SiteMode, TemplateKey, ThemeConfig } from "@/lib/templates";
import type { NotifyFn } from "./types";

interface RevisionSummary {
  id: string;
  label: string;
  name: string;
  favicon: string;
  mode: string;
  templateKey: string;
  createdAt: string;
}

export interface RestoredSitePayload {
  name: string;
  description: string;
  favicon: string;
  mode: SiteMode;
  templateKey: TemplateKey;
  themeConfig: ThemeConfig;
  contentConfig: SiteContentConfig;
  customHtml: string;
}

interface RevisionsDialogProps {
  open: boolean;
  onClose: () => void;
  siteId: string;
  onRestored: (site: RestoredSitePayload) => void;
  notify: NotifyFn;
}

export function RevisionsDialog({
  open,
  onClose,
  siteId,
  onRestored,
  notify,
}: RevisionsDialogProps) {
  const [revisions, setRevisions] = useState<RevisionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch(`/api/sites/${siteId}/revisions`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => setRevisions(data.revisions || []))
      .catch(() => notify("err", "获取历史版本失败"))
      .finally(() => setLoading(false));
  }, [open, siteId, notify]);

  async function handleRestore(rev: RevisionSummary) {
    if (
      !window.confirm(
        `确定回滚到「${rev.label}」（${new Date(rev.createdAt).toLocaleString(
          "zh-CN"
        )}）吗？系统会先自动备份当前状态。`
      )
    ) {
      return;
    }
    setRestoringId(rev.id);
    try {
      const res = await fetch(
        `/api/sites/${siteId}/revisions/${rev.id}/restore`,
        { method: "POST" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.site) {
        notify("err", data.error || "回滚失败");
        return;
      }
      onRestored(data.site);
      notify("ok", "已成功恢复到选定历史版本！");
      onClose();
    } catch {
      notify("err", "网络异常，回滚失败");
    } finally {
      setRestoringId("");
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full max-h-[80vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">历史版本与回滚</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-2.5">
          <p className="text-xs text-slate-500 mb-3">
            每次保存站点内容变更时，系统会自动留存最近 15 份快照。回滚前也会先备份当前版本，可放心操作。
          </p>

          {loading ? (
            <div className="py-12 flex justify-center text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : revisions.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
              暂无历史快照。修改内容并点击「保存」后会自动生成版本记录。
            </div>
          ) : (
            revisions.map((rev) => {
              const tpl = getTemplateMeta(rev.templateKey);
              const busy = restoringId === rev.id;
              return (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-2xl border border-slate-200/90 hover:border-indigo-200 bg-slate-50/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{rev.favicon || "🚀"}</span>
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {rev.name}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                        {rev.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 mt-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        {rev.mode === "CUSTOM_HTML" ? (
                          <>
                            <Code2 className="w-3 h-3 text-violet-500" />
                            <span>HTML 源码</span>
                          </>
                        ) : (
                          <>
                            <LayoutTemplate className="w-3 h-3 text-indigo-500" />
                            <span>{tpl.name}</span>
                          </>
                        )}
                      </span>
                      <span>·</span>
                      <span>
                        {new Date(rev.createdAt).toLocaleString("zh-CN")}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(restoringId)}
                    onClick={() => handleRestore(rev)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:text-indigo-600 text-xs font-semibold text-slate-700 shrink-0 transition disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5" />
                    )}
                    <span>恢复</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
