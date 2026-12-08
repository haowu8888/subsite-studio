import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { listReportsForAdmin } from "@/lib/site-reports";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json({ reports: await listReportsForAdmin() });
}
