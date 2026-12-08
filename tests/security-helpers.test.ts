import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { decryptSecret, encryptSecret } from "@/lib/secret-box";
import { isSiteUnlocked, siteAccessToken } from "@/lib/site-access";
import { checkCustomHtml, parseConfigField } from "@/lib/site-input";
import { checkPublicHttpUrl, isPrivateIp } from "@/lib/url-guard";

describe("密码哈希", () => {
  it("正确密码通过，错误密码不通过", () => {
    const hash = hashPassword("secret-123");
    expect(verifyPassword("secret-123", hash)).toBe(true);
    expect(verifyPassword("secret-124", hash)).toBe(false);
    expect(verifyPassword("x", "broken")).toBe(false);
  });
});

describe("secret-box", () => {
  it("加密后能解回原文，密文每次不同", () => {
    const a = encryptSecret("sk-abc");
    expect(a).toMatch(/^enc:v1:/);
    expect(a).not.toBe(encryptSecret("sk-abc"));
    expect(decryptSecret(a)).toBe("sk-abc");
  });
  it("篡改过的密文返回空串，历史明文原样返回", () => {
    const a = encryptSecret("sk-abc");
    expect(decryptSecret(a.slice(0, -2) + "AA")).toBe("");
    expect(decryptSecret("plain-key")).toBe("plain-key");
  });
});

describe("站点访问密码 Cookie", () => {
  it("改密码后旧 Cookie 失效", () => {
    const token = siteAccessToken("site1", "hash-a");
    expect(isSiteUnlocked("site1", "hash-a", token)).toBe(true);
    expect(isSiteUnlocked("site1", "hash-b", token)).toBe(false);
    expect(isSiteUnlocked("site2", "hash-a", token)).toBe(false);
    expect(isSiteUnlocked("site1", "", undefined)).toBe(true);
  });
});

describe("子站字段校验", () => {
  it("配置必须是 JSON 对象", () => {
    expect(parseConfigField('{"a":1}', "主题")).toEqual({ value: '{"a":1}' });
    expect(parseConfigField("[1]", "主题")).toHaveProperty("error");
    expect(parseConfigField("{bad", "主题")).toHaveProperty("error");
  });
  it("HTML 超过 512KB 报错", () => {
    expect(checkCustomHtml("<html></html>")).toBeNull();
    expect(checkCustomHtml("x".repeat(512 * 1024 + 1))).not.toBeNull();
  });
});

describe("内网地址判断", () => {
  it.each([
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.209", "169.254.169.254",
    "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1",
  ])("%s 是内网", (ip) => {
    expect(isPrivateIp(ip)).toBe(true);
  });
  it.each(["8.8.8.8", "1.1.1.1", "198.18.0.1", "2606:4700::1111"])("%s 是公网", (ip) => {
    expect(isPrivateIp(ip)).toBe(false);
  });
  it("接口地址校验", async () => {
    expect(await checkPublicHttpUrl("ftp://example.com")).not.toBeNull();
    expect(await checkPublicHttpUrl("http://user:pw@8.8.8.8/v1")).not.toBeNull();
    expect(await checkPublicHttpUrl("http://127.0.0.1:11434/v1")).not.toBeNull();
    expect(await checkPublicHttpUrl("https://8.8.8.8/v1")).toBeNull();
  });
});
