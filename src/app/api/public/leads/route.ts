import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const siteId = String(body.siteId || "").trim();
    const visitorName = String(body.visitorName || "").trim().slice(0, 60);
    const visitorContact = String(body.visitorContact || "").trim().slice(0, 100);
    const message = String(body.message || "").trim().slice(0, 1000);

    if (!siteId || !visitorName || !visitorContact) {
      return NextResponse.json(
        { error: "请填写您的称呼和联系方式" },
        { status: 400 }
      );
    }

    const site = await prisma.site.findUnique({
      where: { id: siteId },
      select: { id: true, published: true },
    });

    if (!site || !site.published) {
      return NextResponse.json(
        { error: "当前站点暂不可接收留言" },
        { status: 404 }
      );
    }

    const lead = await prisma.siteLead.create({
      data: {
        siteId,
        visitorName,
        visitorContact,
        message: message || "（访客未填写附加备注）",
      },
    });

    return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
  } catch (err) {
    console.error("Create lead error:", err);
    return NextResponse.json(
      { error: "提交失败，请稍后重试" },
      { status: 500 }
    );
  }
}
