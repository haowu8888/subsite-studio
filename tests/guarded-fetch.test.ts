import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { guardedPostJson, PRIVATE_ADDRESS_ERROR } from "@/lib/guarded-fetch";

let server: http.Server;
let port = 0;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (req.url === "/slow") return; // 不响应，用来测超时
    if (req.url === "/redirect") {
      res.writeHead(302, { Location: "http://example.com/" }).end();
      return;
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => res.end(JSON.stringify({ echo: JSON.parse(body) })));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const post = (path: string, blockPrivate: boolean, timeoutMs = 2000) =>
  guardedPostJson(`http://localhost:${port}${path}`, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hi: 1 }),
    timeoutMs,
    blockPrivate,
  });

describe("guardedPostJson", () => {
  it("连接时解析到内网地址会被拦下", async () => {
    await expect(post("/", true)).rejects.toThrow(PRIVATE_ADDRESS_ERROR);
  });

  it("不拦内网时正常返回", async () => {
    const res = await post("/", false);
    expect(res.ok).toBe(true);
    expect(JSON.parse(res.text)).toEqual({ echo: { hi: 1 } });
  });

  it("不跟随重定向", async () => {
    const res = await post("/redirect", false);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(302);
  });

  it("超时以 TimeoutError 拒绝", async () => {
    await expect(post("/slow", false, 200)).rejects.toMatchObject({ name: "TimeoutError" });
  });
});
