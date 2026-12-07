import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { listUsersForAdmin } from "@/lib/admin-users";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const users = await listUsersForAdmin();
  return NextResponse.json({ users });
}
