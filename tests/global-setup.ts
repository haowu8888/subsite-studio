import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

export default function setup() {
  const url = process.env.DATABASE_URL || "";
  const prismaCli = path.resolve("node_modules/prisma/build/index.js");
  execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "ignore",
  });
  return () => {
    const file = url.replace(/^file:/, "");
    for (const suffix of ["", "-journal"]) rmSync(file + suffix, { force: true });
  };
}
