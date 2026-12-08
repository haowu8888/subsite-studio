import { prisma } from "./prisma";

export const REPORT_STATUS = {
  OPEN: "OPEN",
  RESOLVED: "RESOLVED",
  DISMISSED: "DISMISSED",
} as const;

const REPORT_SELECT = {
  id: true,
  reason: true,
  detail: true,
  contact: true,
  status: true,
  createdAt: true,
  site: {
    select: {
      id: true,
      slug: true,
      name: true,
      favicon: true,
      suspended: true,
      suspendReason: true,
      owner: { select: { name: true, email: true } },
    },
  },
} as const;

type ReportRow = {
  id: string;
  reason: string;
  detail: string;
  contact: string;
  status: string;
  createdAt: Date;
  site: {
    id: string;
    slug: string;
    name: string;
    favicon: string;
    suspended: boolean;
    suspendReason: string;
    owner: { name: string; email: string };
  };
};

export function serializeReport(r: ReportRow) {
  return {
    id: r.id,
    reason: r.reason,
    detail: r.detail,
    contact: r.contact,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    site: {
      id: r.site.id,
      slug: r.site.slug,
      name: r.site.name,
      favicon: r.site.favicon,
      suspended: r.site.suspended,
      suspendReason: r.site.suspendReason,
      ownerName: r.site.owner.name,
      ownerEmail: r.site.owner.email,
    },
  };
}

export type AdminReportItem = ReturnType<typeof serializeReport>;

/** 待处理的排在前面，其余按时间倒序，最多 300 条 */
export async function listReportsForAdmin() {
  const rows = await prisma.siteReport.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    select: REPORT_SELECT,
  });
  rows.sort((a, b) => {
    const pa = a.status === REPORT_STATUS.OPEN ? 0 : 1;
    const pb = b.status === REPORT_STATUS.OPEN ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
  return rows.map(serializeReport);
}

export async function getReportForAdmin(id: string) {
  const row = await prisma.siteReport.findUnique({ where: { id }, select: REPORT_SELECT });
  return row ? serializeReport(row) : null;
}
