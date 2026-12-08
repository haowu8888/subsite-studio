// 举报类型（前后端共用，不能引入服务端模块）
export const REPORT_REASONS = [
  { key: "phishing", label: "钓鱼 / 诈骗" },
  { key: "impersonation", label: "冒充他人或品牌" },
  { key: "illegal", label: "违法违规内容" },
  { key: "porn", label: "色情低俗" },
  { key: "spam", label: "垃圾广告" },
  { key: "other", label: "其他" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["key"];

export function reportReasonLabel(key: string): string {
  return REPORT_REASONS.find((r) => r.key === key)?.label ?? key;
}

export function isReportReason(key: unknown): key is ReportReason {
  return typeof key === "string" && REPORT_REASONS.some((r) => r.key === key);
}
