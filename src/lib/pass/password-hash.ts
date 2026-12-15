/**
 * 将本站原有 scrypt 哈希格式（`${saltHex}:${derivedHex}`，其中 scryptSync 以 saltHex 字符串的 UTF-8 字节作为盐）
 * 转换为 Haowu 通行证 `/api/apps/v1/users/import` 要求的 `scrypt$<saltBase64>$<keyBase64>` 格式。
 */
export function toPassScryptHash(storedHash: string | null | undefined): string | null {
  if (!storedHash) return null;
  const parts = storedHash.split(":");
  if (parts.length !== 2) return null;
  const [saltHex, derivedHex] = parts;
  if (!saltHex || !/^[0-9a-f]{128}$/i.test(derivedHex)) {
    return null;
  }
  const saltB64 = Buffer.from(saltHex, "utf8").toString("base64");
  const keyB64 = Buffer.from(derivedHex, "hex").toString("base64");
  return `scrypt$${saltB64}$${keyB64}`;
}
