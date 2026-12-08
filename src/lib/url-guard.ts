// 服务端代用户请求外部接口前的地址校验，阻止访问内网 / 本机（SSRF）
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// 注意：不拦截 198.18.0.0/15 —— Clash 等代理的 fake-ip 模式会把所有域名解析到这个网段
function isPrivateIpv4(ip: string): boolean {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

export function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 4) return isPrivateIpv4(ip);
  const lower = ip.toLowerCase();
  const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIpv4(mapped[1]);
  return (
    lower === "::" ||
    lower === "::1" ||
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe80") ||
    lower.startsWith("ff")
  );
}

/**
 * 校验用户填写的模型接口地址。设置 AI_ALLOW_PRIVATE_BASE_URL=true 可放行内网地址（如自建 Ollama）。
 * 返回错误信息；地址可用时返回 null。
 */
export async function checkPublicHttpUrl(raw: string): Promise<string | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "接口地址格式不正确";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return "接口地址必须以 http:// 或 https:// 开头";
  }
  if (url.username || url.password) {
    return "接口地址中不能包含账号密码";
  }
  if (process.env.AI_ALLOW_PRIVATE_BASE_URL === "true") return null;

  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addresses: string[];
  try {
    addresses = isIP(host)
      ? [host]
      : (await lookup(host, { all: true })).map((r) => r.address);
  } catch {
    return `无法解析接口域名 ${host}`;
  }
  if (!addresses.length || addresses.some(isPrivateIp)) {
    return "出于安全原因，不允许使用内网或本机地址作为模型接口";
  }
  return null;
}
