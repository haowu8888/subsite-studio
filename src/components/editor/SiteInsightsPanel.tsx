"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCheck,
  Compass,
  Download,
  Loader2,
  MousePointerClick,
  Trash2,
} from "lucide-react";

export interface LeadEntry {
  id: string;
  visitorName: string;
  visitorContact: string;
  message: string;
  read: boolean;
  createdAt: string;
}

interface DayStat {
  day: string;
  views: number;
  leads: number;
}

interface ReferrerStat {
  source: string;
  views: number;
}

interface ClickStat {
  label: string;
  url: string;
  clicks: number;
}

interface SiteInsightsPanelProps {
  siteId: string;
  leads: LeadEntry[];
  setLeads: React.Dispatch<React.SetStateAction<LeadEntry[]>>;
  notify: (type: "ok" | "err", text: string) => void;
}

/** 近 30 天访问柱状图：单一系列，悬停显示当天浏览与留言 */
function ViewsChart({ days }: { days: DayStat[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.views));
  const width = 300;
  const height = 96;
  const slot = width / days.length;
  const barW = Math.max(2, slot - 2);
  const active = hover !== null ? days[hover] : null;

  return (
    <div className="relative">
      <div className="flex items-baseline justify-between text-[11px] text-slate-500 mb-1">
        <span>每日浏览（近 30 天）</span>
        <span>峰值 {max}</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height + 1}`}
        className="w-full h-24 block"
        role="img"
        aria-label="近 30 天每日浏览量柱状图"
        onMouseLeave={() => setHover(null)}
      >
        <line x1="0" y1={height + 0.5} x2={width} y2={height + 0.5} stroke="#e2e8f0" />
        {days.map((d, i) => {
          const h = d.views ? Math.max(3, (d.views / max) * (height - 4)) : 0;
          const x = i * slot + 1;
          const r = Math.min(4, barW / 2, h);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)}>
              <rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${height} V${height - h + r} Q${x},${height - h} ${x + r},${height - h} H${x + barW - r} Q${x + barW},${height - h} ${x + barW},${height - h + r} V${height} Z`}
                  fill={hover === i ? "#4338ca" : "#6366f1"}
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono">
        <span>{days[0]?.day.slice(5)}</span>
        <span>{days[Math.floor(days.length / 2)]?.day.slice(5)}</span>
        <span>今天</span>
      </div>
      {active && hover !== null && (
        <div
          className="absolute top-5 pointer-events-none px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] shadow-lg whitespace-nowrap"
          style={{
            left: `${((hover + 0.5) / days.length) * 100}%`,
            transform: `translateX(${hover > days.length / 2 ? "-100%" : "0"})`,
          }}
        >
          <div className="font-semibold">{active.day}</div>
          <div className="text-slate-300">
            浏览 {active.views} · 留言 {active.leads}
          </div>
        </div>
      )}
    </div>
  );
}

export function SiteInsightsPanel({
  siteId,
  leads,
  setLeads,
  notify,
}: SiteInsightsPanelProps) {
  const [stats, setStats] = useState<{
    totalViews: number;
    days: DayStat[];
    referrers?: ReferrerStat[];
    topClicks?: ClickStat[];
  } | null>(null);
  const [statsError, setStatsError] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  useEffect(() => {
    fetch(`/api/sites/${siteId}/stats`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setStats)
      .catch(() => setStatsError(true));
  }, [siteId]);

  const unread = leads.filter((l) => !l.read).length;
  const views30 = stats?.days.reduce((s, d) => s + d.views, 0) ?? 0;
  const leads30 = stats?.days.reduce((s, d) => s + d.leads, 0) ?? 0;
  const today = stats?.days[stats.days.length - 1];
  const referrers = stats?.referrers ?? [];
  const topClicks = stats?.topClicks ?? [];
  const maxRef = Math.max(1, ...referrers.map((r) => r.views));

  async function setRead(leadId: string, read: boolean) {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, read } : l)));
    const res = await fetch(`/api/sites/${siteId}/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ read }),
    });
    if (!res.ok) {
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, read: !read } : l)));
      notify("err", "操作失败，请重试");
    }
  }

  async function markAllRead() {
    const res = await fetch(`/api/sites/${siteId}/leads/read-all`, { method: "POST" });
    if (res.ok) {
      setLeads((prev) => prev.map((l) => ({ ...l, read: true })));
      notify("ok", "已全部标为已读");
    } else {
      notify("err", "操作失败，请重试");
    }
  }

  async function deleteLead(leadId: string) {
    if (!window.confirm("确定删除这条留言吗？删除后无法恢复。")) return;
    const res = await fetch(`/api/sites/${siteId}/leads/${leadId}`, { method: "DELETE" });
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      notify("ok", "已删除该条访客留言");
    } else {
      notify("err", "删除失败，请重试");
    }
  }

  function copy(lead: LeadEntry) {
    navigator.clipboard?.writeText(lead.visitorContact);
    setCopiedId(lead.id);
    setTimeout(() => setCopiedId(""), 2000);
  }

  const tiles: [string, React.ReactNode][] = [
    ["今日浏览", today?.views ?? "–"],
    ["近 30 天浏览", stats ? views30 : "–"],
    ["近 30 天留言", stats ? leads30 : "–"],
    ["累计浏览", stats?.totalViews ?? "–"],
  ];

  return (
    <div className="space-y-5">
      {/* 访问数据 */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">访问数据</h3>
        <div className="grid grid-cols-2 gap-2">
          {tiles.map(([label, value]) => (
            <div key={label} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[11px] text-slate-500">{label}</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">{value}</div>
            </div>
          ))}
        </div>
        <div className="p-3 rounded-xl border border-slate-200/80">
          {stats ? (
            <ViewsChart days={stats.days} />
          ) : statsError ? (
            <p className="text-xs text-slate-400 py-6 text-center">统计数据加载失败</p>
          ) : (
            <div className="flex items-center justify-center py-8 text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
          )}
        </div>

        {/* 访客来源 TOP 排行 */}
        {referrers.length > 0 && (
          <div className="p-3.5 rounded-xl border border-slate-200/80 space-y-2">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-indigo-600" />
              <span>近 30 天访客来源 TOP</span>
            </div>
            <div className="space-y-1.5">
              {referrers.map((ref) => (
                <div key={ref.source} className="space-y-0.5 text-[11px]">
                  <div className="flex justify-between text-slate-600">
                    <span className="truncate font-medium">{ref.source}</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {ref.views}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{
                        width: `${Math.max(8, Math.round((ref.views / maxRef) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 热门链接点击排行 */}
        {topClicks.length > 0 && (
          <div className="p-3.5 rounded-xl border border-slate-200/80 space-y-2">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <MousePointerClick className="w-3.5 h-3.5 text-emerald-600" />
              <span>热门按钮 / 外链点击</span>
            </div>
            <div className="divide-y divide-slate-100">
              {topClicks.map((c, idx) => (
                <div
                  key={`${c.label}-${idx}`}
                  className="py-1.5 flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-700 truncate">
                      {c.label}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      {c.url}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-mono font-semibold shrink-0 tabular-nums">
                    {c.clicks} 次
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate-400">
          同一访客 30 分钟内重复打开只计一次，站主本人和爬虫的访问不计入。
        </p>
      </div>

      {/* 留言收件箱 */}
      <div className="space-y-3 pt-4 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            访客留言 ({leads.length})
            {unread > 0 && (
              <span className="ml-2 text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600">
                {unread} 条未读
              </span>
            )}
          </h3>
          <div className="flex items-center gap-1.5">
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 font-medium"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                全部已读
              </button>
            )}
            {leads.length > 0 && (
              <a
                href={`/api/sites/${siteId}/leads/export`}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                导出 CSV
              </a>
            )}
          </div>
        </div>

        {leads.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
            暂无访客留言。把你的子网站链接发给别人，访客在页面表单提交后会立即出现在这里！
          </div>
        ) : (
          leads.map((lead) => (
            <div
              key={lead.id}
              className={`p-4 rounded-2xl border space-y-1.5 ${
                lead.read
                  ? "bg-slate-50 border-slate-200/80"
                  : "bg-white border-indigo-200 shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900 flex items-center gap-1.5 min-w-0">
                  {!lead.read && (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" aria-label="未读" />
                  )}
                  <span className="truncate">{lead.visitorName}</span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-slate-400">
                    {new Date(lead.createdAt).toLocaleString("zh-CN")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRead(lead.id, !lead.read)}
                    className="text-[11px] text-slate-500 hover:text-indigo-600"
                  >
                    {lead.read ? "标为未读" : "标为已读"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLead(lead.id)}
                    title="删除该条留言"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-indigo-600 min-w-0">
                <span className="truncate">联系方式：{lead.visitorContact}</span>
                <button
                  type="button"
                  onClick={() => copy(lead)}
                  className="text-[11px] px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-sans shrink-0"
                >
                  {copiedId === lead.id ? "已复制" : "复制"}
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed pt-1 whitespace-pre-wrap break-words">
                {lead.message}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
