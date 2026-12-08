import os from "node:os";
import path from "node:path";
import { defineConfig } from "vitest/config";

// 每次运行用一个临时 SQLite 库，global-setup 里跑 migrate deploy 建表
const testDb = path.join(os.tmpdir(), `subsite-test-${process.pid}.db`).replace(/\\/g, "/");
process.env.DATABASE_URL = `file:${testDb}`;

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    env: { DATABASE_URL: `file:${testDb}`, JWT_SECRET: "test-jwt-secret" },
  },
});
