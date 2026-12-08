import { describe, expect, it } from "vitest";
import { extractSubdomain, normalizeSlug, validateSlug } from "@/lib/domain";

describe("normalizeSlug", () => {
  it("转小写并把非法字符替换成连字符", () => {
    expect(normalizeSlug("  My Shop_2026! ")).toBe("my-shop-2026");
    expect(normalizeSlug("--a---b--")).toBe("a-b");
  });
});

describe("validateSlug", () => {
  it("接受合法标识", () => {
    expect(validateSlug("nanfeng").valid).toBe(true);
    expect(validateSlug("a1-b2").valid).toBe(true);
  });
  it("拒绝过短、过长、保留词和首尾连字符", () => {
    expect(validateSlug("a").valid).toBe(false);
    expect(validateSlug("a".repeat(37)).valid).toBe(false);
    expect(validateSlug("admin").valid).toBe(false);
    expect(validateSlug("-abc").valid).toBe(false);
  });
});

describe("extractSubdomain", () => {
  it("解析本地 *.localhost", () => {
    expect(extractSubdomain("nanfeng.localhost:3000")).toBe("nanfeng");
  });
  it("主域名、IP 和 www 不算子站", () => {
    expect(extractSubdomain("localhost:3000")).toBeNull();
    expect(extractSubdomain("127.0.0.1:3000")).toBeNull();
    expect(extractSubdomain("www.localhost")).toBeNull();
  });
  it("按配置的根域名解析线上子域名", () => {
    expect(extractSubdomain("shop.example.com", "example.com")).toBe("shop");
    expect(extractSubdomain("example.com", "example.com")).toBeNull();
  });
});
