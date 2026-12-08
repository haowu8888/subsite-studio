import { NextRequest } from "next/server";
import { afterEach, describe, expect, it } from "vitest";
import { getClientIp } from "@/lib/http";

function req(headers: Record<string, string>) {
  return new NextRequest("http://localhost/api/x", { headers });
}

describe("getClientIp", () => {
  afterEach(() => {
    delete process.env.CLIENT_IP_HEADER;
  });

  it("默认只认 X-Real-IP，忽略客户端自带的 X-Forwarded-For", () => {
    expect(getClientIp(req({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }))).toBe("1.2.3.4");
    expect(getClientIp(req({ "x-forwarded-for": "9.9.9.9" }))).toBe("unknown");
  });

  it("配置成 x-forwarded-for 时取最后一项", () => {
    process.env.CLIENT_IP_HEADER = "x-forwarded-for";
    expect(getClientIp(req({ "x-forwarded-for": "6.6.6.6, 5.6.7.8", "x-real-ip": "1.1.1.1" }))).toBe("5.6.7.8");
  });
});
