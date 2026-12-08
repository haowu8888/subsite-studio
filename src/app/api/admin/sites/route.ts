import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { listSitesForAdmin } from "@/lib/admin-sites";

export async function GET(req: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const params = req.nextUrl.searchParams;
  return NextResponse.json(
    await listSitesForAdmin({
      q: params.get("q") || "",
      suspendedOnly: params.get("status") === "suspended",
      page: Number(params.get("page")) || 1,
    })
  );
}
