import { prisma } from "./prisma";
import { USER_STATUS } from "./auth";

const STATUS_PRIORITY: Record<string, number> = {
  [USER_STATUS.PENDING]: 0,
  [USER_STATUS.REJECTED]: 1,
  [USER_STATUS.APPROVED]: 2,
};

export const ADMIN_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  reviewedAt: true,
  passUserId: true,
  createdAt: true,
  _count: {
    select: { sites: true },
  },
} as const;

export function serializeAdminUser(u: {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  reviewedAt: Date | null;
  passUserId: number | null;
  createdAt: Date;
  _count: { sites: number };
}) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    reviewedAt: u.reviewedAt ? u.reviewedAt.toISOString() : null,
    passUserId: u.passUserId,
    createdAt: u.createdAt.toISOString(),
    sitesCount: u._count.sites,
  };
}

export async function listUsersForAdmin() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: ADMIN_USER_SELECT,
  });

  users.sort((a, b) => {
    const pa = STATUS_PRIORITY[a.status] ?? 9;
    const pb = STATUS_PRIORITY[b.status] ?? 9;
    if (pa !== pb) return pa - pb;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return users.map(serializeAdminUser);
}
