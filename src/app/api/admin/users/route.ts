import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { listUsersForAdmin } from "@/lib/admin-users";
import { isPassEnabled } from "@/lib/pass";

export async function GET() {
  if (isPassEnabled()) {
    return NextResponse.json(
      { error: "已接入 Haowu 通行证，账号由通行证统一管理", code: "PASS_ENABLED" },
      { status: 410 }
    );
  }
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const users = await listUsersForAdmin();
  return NextResponse.json({ users });
}
