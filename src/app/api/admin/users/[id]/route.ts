import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser, USER_STATUS } from "@/lib/auth";
import { ADMIN_USER_SELECT, serializeAdminUser } from "@/lib/admin-users";
import { badJson, readJson } from "@/lib/http";
import { isPassEnabled } from "@/lib/pass";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  if (isPassEnabled()) {
    return NextResponse.json(
      { error: "已接入 Haowu 通行证，不再需要本地账号审批", code: "PASS_ENABLED" },
      { status: 410 }
    );
  }
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await readJson(req);
  if (!body) return badJson();

  const action = String(body.action || "");
  if (action !== "approve" && action !== "reject") {
    return NextResponse.json(
      { error: "不支持的操作类型" },
      { status: 400 }
    );
  }

  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "不能修改当前管理员自己的审批状态" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });

  if (!target) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  if (target.role === "ADMIN" && action === "reject") {
    return NextResponse.json(
      { error: "不能拒绝其他管理员账号" },
      { status: 400 }
    );
  }

  const nextStatus =
    action === "approve" ? USER_STATUS.APPROVED : USER_STATUS.REJECTED;

  const updated = await prisma.user.update({
    where: { id },
    data: {
      status: nextStatus,
      reviewedAt: new Date(),
    },
    select: ADMIN_USER_SELECT,
  });

  return NextResponse.json({
    user: serializeAdminUser(updated),
  });
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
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

  const { id } = await context.params;
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "不能删除当前登录的管理员账号" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });

  if (!target) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  if (target.role === "ADMIN") {
    return NextResponse.json(
      { error: "不能删除管理员账号" },
      { status: 400 }
    );
  }

  await prisma.user.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
