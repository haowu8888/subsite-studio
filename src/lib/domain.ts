export const RESERVED_SLUGS = new Set([
  "www",
  "api",
  "app",
  "admin",
  "dashboard",
  "login",
  "register",
  "forgot-password",
  "logout",
  "explore",
  "s",
  "site",
  "sites",
  "static",
  "assets",
  "public",
  "mail",
  "docs",
  "help",
  "support",
  "status",
  "settings",
  "auth",
  "_next",
  "favicon",
]);

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function validateSlug(slug: string): { valid: boolean; error?: string } {
  if (!slug || slug.length < 2) {
    return { valid: false, error: "子站点标识至少需要 2 个字符" };
  }
  if (slug.length > 36) {
    return { valid: false, error: "子站点标识最多不超过 36 个字符" };
  }
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug)) {
    return {
      valid: false,
      error: "仅支持小写字母、数字和连字符（-），且不能以连字符开头或结尾",
    };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { valid: false, error: `"${slug}" 为系统保留词，请换一个标识` };
  }
  return { valid: true };
}

/**
 * 从请求 Host 头中解析租户二级子域名。
 * 同时兼容本地开发 (*.localhost:3000, *.lvh.me:3000) 与线上泛域名 (*.yourdomain.com)。
 */
export function extractSubdomain(
  hostHeader: string | null | undefined,
  configuredRootDomain?: string
): string | null {
  if (!hostHeader) return null;

  // 去除端口号
  const hostname = hostHeader.split(":")[0].trim().toLowerCase();
  if (!hostname || hostname === "localhost" || hostname === "127.0.0.1") {
    return null;
  }
  // 排除纯 IPv4 / IPv6
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes("[")) {
    return null;
  }

  // 1. 本地 *.localhost 支持（主流浏览器原生解析到 127.0.0.1）
  if (hostname.endsWith(".localhost")) {
    const sub = hostname.slice(0, -".localhost".length);
    if (sub && !sub.includes(".") && sub !== "www") {
      return sub;
    }
    return null;
  }

  // 2. 本地 *.lvh.me 支持
  if (hostname.endsWith(".lvh.me")) {
    const sub = hostname.slice(0, -".lvh.me".length);
    if (sub && !sub.includes(".") && sub !== "www") {
      return sub;
    }
    return null;
  }

  // 3. 线上配置的根域名支持 (NEXT_PUBLIC_ROOT_DOMAIN)
  const rootRaw =
    configuredRootDomain || process.env.NEXT_PUBLIC_ROOT_DOMAIN || "";
  const rootHostname = rootRaw.split(":")[0].trim().toLowerCase();

  if (
    rootHostname &&
    rootHostname !== "localhost" &&
    hostname.endsWith(`.${rootHostname}`)
  ) {
    const sub = hostname.slice(0, -`.${rootHostname}`.length);
    if (sub && !sub.includes(".") && sub !== "www") {
      return sub;
    }
  }

  return null;
}

/** 配置的平台根域名（不含端口），本地 localhost 时返回空串 */
export function getRootHostname(): string {
  const root = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "")
    .split(":")[0]
    .trim()
    .toLowerCase();
  return root === "localhost" || root === "127.0.0.1" ? "" : root;
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "lvh.me" ||
    hostname === "host.docker.internal" ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)
  );
}

/**
 * 把当前 Host（可能是某个子站的二级域名）还原成平台主站的 host 信息。
 */
export function resolvePlatformHost(rawHost: string) {
  const [hostnameRaw, port] = rawHost.trim().toLowerCase().split(":");
  const hostname = hostnameRaw || "localhost";
  const root = getRootHostname();

  let baseHost = hostname;
  if (hostname.endsWith(".localhost")) {
    baseHost = "localhost";
  } else if (hostname.endsWith(".lvh.me")) {
    baseHost = "lvh.me";
  } else if (root && (hostname === root || hostname.endsWith(`.${root}`))) {
    baseHost = root;
  } else if (hostname.startsWith("www.")) {
    baseHost = hostname.slice(4);
  }

  const isLocal = isLocalHostname(baseHost);
  return {
    baseHost,
    port: port || "",
    isLocal,
    protocol: isLocal ? "http" : "https",
  };
}

/** 平台主站的完整 origin，例如 https://example.com 或 http://localhost:3000 */
export function getPlatformOrigin(rawHost: string): string {
  const { baseHost, port, protocol } = resolvePlatformHost(rawHost);
  return `${protocol}://${baseHost}${port ? `:${port}` : ""}`;
}

/**
 * 只允许站内相对路径作为跳转目标，防止 javascript: 与外站跳转。
 */
export function safeInternalPath(
  raw: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  // 拒绝换行、制表等控制字符
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  return value;
}

/**
 * 根据当前站点环境生成子网站的两种访问链接（二级子域名 URL + 子路径 URL）
 */
export function getSiteUrls(slug: string, currentHost?: string) {
  const rawHost =
    currentHost ||
    (typeof window !== "undefined" ? window.location.host : "") ||
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    "localhost:3000";

  const { baseHost, port, protocol } = resolvePlatformHost(rawHost);
  const portSuffix = port ? `:${port}` : "";

  // 用 IP 或容器主机名访问时无法使用子域名，展示为 {slug}.localhost:{port}
  const subdomainBase =
    /^\d{1,3}(\.\d{1,3}){3}$/.test(baseHost) || baseHost === "host.docker.internal"
      ? "localhost"
      : baseHost;

  return {
    subdomainUrl: `${protocol}://${slug}.${subdomainBase}${portSuffix}`,
    subpathUrl: `${protocol}://${baseHost}${portSuffix}/s/${slug}`,
    subdomainDisplay: `${slug}.${subdomainBase}${portSuffix}`,
    subpathDisplay: `${baseHost}${portSuffix}/s/${slug}`,
  };
}

/** 归一化自定义独立域名（去协议、路径、端口并转小写） */
export function normalizeCustomDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.+$/, "");
}

/** 校验自定义独立域名格式（禁止本机、IP 与平台自身域名） */
export function validateCustomDomain(domain: string): {
  valid: boolean;
  error?: string;
} {
  if (!domain) return { valid: true };
  if (domain.length > 120) {
    return { valid: false, error: "域名长度不能超过 120 个字符" };
  }
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(domain)) {
    return {
      valid: false,
      error: "请输入合法的独立域名，例如 www.mybrand.com 或 site.example.cn",
    };
  }
  if (
    domain === "localhost" ||
    domain.endsWith(".localhost") ||
    domain.endsWith(".lvh.me") ||
    domain.endsWith(".local") ||
    domain.endsWith(".internal")
  ) {
    return { valid: false, error: "不支持绑定本机或内网测试域名" };
  }
  const root = getRootHostname();
  if (root && (domain === root || domain.endsWith(`.${root}`))) {
    return {
      valid: false,
      error: `无需绑定平台自带域名（${root}），请直接修改子域名标识`,
    };
  }
  return { valid: true };
}

/** 判断请求 Host 是否是外部绑定的自定义独立域名 */
export function extractCustomDomain(
  hostHeader: string | null | undefined,
  configuredRootDomain?: string
): string | null {
  if (!hostHeader) return null;
  const hostname = hostHeader.split(":")[0].trim().toLowerCase();
  if (!hostname || isLocalHostname(hostname) || hostname.includes("[")) {
    return null;
  }
  if (hostname.endsWith(".localhost") || hostname.endsWith(".lvh.me")) {
    return null;
  }
  const rootRaw =
    configuredRootDomain || process.env.NEXT_PUBLIC_ROOT_DOMAIN || "";
  const root = rootRaw.split(":")[0].trim().toLowerCase();
  if (!root || root === "localhost" || root === "127.0.0.1") {
    return null;
  }
  if (
    hostname === root ||
    hostname === `www.${root}` ||
    hostname.endsWith(`.${root}`)
  ) {
    return null;
  }
  return hostname;
}
