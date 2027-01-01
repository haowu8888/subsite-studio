"use client";

import type { SiteContentConfig, TemplateKey } from "@/lib/templates";
import type { SetContentFn } from "./types";

interface ContentHeroSectionProps {
  content: SiteContentConfig;
  setContent: SetContentFn;
  templateKey: TemplateKey;
}

// 首屏头图配置
export function ContentHeroSection({
  content,
  setContent,
  templateKey,
}: ContentHeroSectionProps) {
  const showAvatar = templateKey === "creator-bio" || templateKey === "resume-cv";

  return (
    <div className="space-y-3 pt-4 border-t border-slate-100">
      <h3 className="text-sm font-bold text-slate-900">
        首屏主视觉 (Hero)
      </h3>
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">
          顶部横幅公告（留空自动隐藏）
        </label>
        <input
          type="text"
          value={content.announcement || ""}
          onChange={(e) =>
            setContent({ ...content, announcement: e.target.value })
          }
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            上方引导标签徽章
          </label>
          <input
            type="text"
            value={content.badgeText}
            onChange={(e) =>
              setContent({ ...content, badgeText: e.target.value })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        {showAvatar && (
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              圆形头像文字/Emoji
            </label>
            <input
              type="text"
              value={content.avatarText || ""}
              onChange={(e) =>
                setContent({
                  ...content,
                  avatarText: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        )}
      </div>

      {showAvatar && (
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            头像图片链接（可选，支持 https:// 图片地址）
          </label>
          <input
            type="url"
            value={content.avatarImageUrl || ""}
            onChange={(e) =>
              setContent({ ...content, avatarImageUrl: e.target.value })
            }
            placeholder="https://example.com/avatar.jpg"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
      )}

      {templateKey === "event-launch" && (
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            活动倒计时目标时间（如 2027-06-20T14:00:00+08:00）
          </label>
          <input
            type="text"
            value={content.eventDate || ""}
            onChange={(e) =>
              setContent({ ...content, eventDate: e.target.value })
            }
            placeholder="2027-06-20T14:00:00+08:00"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">
          核心主标题
        </label>
        <input
          type="text"
          value={content.heroTitle}
          onChange={(e) =>
            setContent({ ...content, heroTitle: e.target.value })
          }
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">
          副标题详细描述
        </label>
        <textarea
          rows={3}
          value={content.heroSubtitle}
          onChange={(e) =>
            setContent({ ...content, heroSubtitle: e.target.value })
          }
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
      </div>

      {templateKey !== "creator-bio" && (
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            首屏展示配图 URL（可选，留空隐藏）
          </label>
          <input
            type="url"
            value={content.heroImageUrl || ""}
            onChange={(e) =>
              setContent({ ...content, heroImageUrl: e.target.value })
            }
            placeholder="https://example.com/banner.jpg"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            主按钮文字
          </label>
          <input
            type="text"
            value={content.primaryCtaText}
            onChange={(e) =>
              setContent({
                ...content,
                primaryCtaText: e.target.value,
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            主按钮跳转链接
          </label>
          <input
            type="text"
            value={content.primaryCtaUrl}
            onChange={(e) =>
              setContent({
                ...content,
                primaryCtaUrl: e.target.value,
              })
            }
            placeholder="#contact 或 https://..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            次按钮文字（留空隐藏）
          </label>
          <input
            type="text"
            value={content.secondaryCtaText}
            onChange={(e) =>
              setContent({
                ...content,
                secondaryCtaText: e.target.value,
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            次按钮跳转链接
          </label>
          <input
            type="text"
            value={content.secondaryCtaUrl}
            onChange={(e) =>
              setContent({
                ...content,
                secondaryCtaUrl: e.target.value,
              })
            }
            placeholder="#features"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
      </div>
    </div>
  );
}
