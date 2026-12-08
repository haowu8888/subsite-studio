"use client";

import type { SiteContentConfig } from "@/lib/templates";
import type { SetContentFn } from "./types";

interface ContentContactSectionProps {
  content: SiteContentConfig;
  setContent: SetContentFn;
}

// 联系方式与底部版权
export function ContentContactSection({
  content,
  setContent,
}: ContentContactSectionProps) {
  return (
    <div className="space-y-3 pt-4 border-t border-slate-100">
      <h3 className="text-sm font-bold text-slate-900">
        联系方式与页脚
      </h3>
      <div className="grid grid-cols-2 gap-2.5">
        <input
          type="text"
          value={content.contactEmail || ""}
          onChange={(e) =>
            setContent({ ...content, contactEmail: e.target.value })
          }
          placeholder="联系邮箱"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <input
          type="text"
          value={content.contactWechat || ""}
          onChange={(e) =>
            setContent({
              ...content,
              contactWechat: e.target.value,
            })
          }
          placeholder="客服微信号"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
      </div>
      <input
        type="text"
        value={content.contactLocation || ""}
        onChange={(e) =>
          setContent({
            ...content,
            contactLocation: e.target.value,
          })
        }
        placeholder="门店地址或服务城市"
        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
      />
      <input
        type="text"
        value={content.footerText}
        onChange={(e) =>
          setContent({ ...content, footerText: e.target.value })
        }
        placeholder="页脚版权文字"
        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
      />
    </div>
  );
}
