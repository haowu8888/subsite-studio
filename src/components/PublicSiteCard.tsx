import { getSiteUrls } from "@/lib/domain";
import { getTemplateMeta, parseThemeConfig, THEME_PALETTES } from "@/lib/templates";
import { Code2, Eye, Globe2, Link2, Users } from "lucide-react";

export interface PublicSiteCardData {
  id: string;
  slug: string;
  name: string;
  description: string;
  favicon: string;
  mode: string;
  templateKey: string;
  themeConfig: string;
  views: number;
  owner: { name: string };
}

export function PublicSiteCard({
  site,
  currentHost,
  showSubdomain = true,
}: {
  site: PublicSiteCardData;
  currentHost: string;
  showSubdomain?: boolean;
}) {
  const urls = getSiteUrls(site.slug, currentHost);
  const tpl = getTemplateMeta(site.templateKey);
  const theme = parseThemeConfig(site.themeConfig, site.templateKey);
  const palette = THEME_PALETTES[theme.palette] || THEME_PALETTES.indigo;
  const isCustomHtml = site.mode === "CUSTOM_HTML";

  return (
    <div className="group bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-indigo-200/80 transition-all duration-200 flex flex-col justify-between">
      {/* 顶部主题色条 */}
      <div
        className={`h-1.5 w-full bg-gradient-to-r ${
          isCustomHtml
            ? "from-violet-500 via-fuchsia-500 to-indigo-500"
            : `${palette.gradientFrom} ${palette.gradientTo}`
        }`}
      />

      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm border ${
                isCustomHtml
                  ? "bg-violet-50 border-violet-100"
                  : `${palette.accentSoftBg} ${palette.accentBorder}`
              }`}
            >
              {site.favicon || "🚀"}
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              {isCustomHtml ? (
                <span className="inline-flex items-center gap-1 text-violet-600">
                  <Code2 className="w-3 h-3" /> 自定义 HTML
                </span>
              ) : (
                tpl.name
              )}
            </span>
          </div>

          <h3 className="font-bold text-lg text-slate-900 group-hover:text-indigo-700 transition-colors truncate">
            {site.name}
          </h3>
          {showSubdomain && (
            <div className="text-xs font-mono text-indigo-600/90 mt-0.5 truncate">
              {urls.subdomainDisplay}
            </div>
          )}
          <p className="text-xs text-slate-500 mt-2 line-clamp-2 min-h-[32px] leading-relaxed">
            {site.description || `${site.name} 专属动态子站点`}
          </p>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{site.owner.name}</span>
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye className="w-3.5 h-3.5" /> {site.views.toLocaleString()} PV
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2">
          <a
            href={urls.subdomainUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold truncate transition"
          >
            <Globe2 className="w-3.5 h-3.5 shrink-0" />
            <span>子域名访问</span>
          </a>
          <a
            href={urls.subpathUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold truncate transition"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>子路径访问</span>
          </a>
        </div>
      </div>
    </div>
  );
}
