import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      return sourceFiles(fullPath);
    }

    return /\.(ts|tsx)$/.test(entry) ? [fullPath] : [];
  });
}

describe("shared API boundary", () => {
  it("keeps raw fetch calls inside shared/api/client.ts", () => {
    const srcRoot = join(process.cwd(), "src");
    const rawFetchToken = "fetch" + "(";
    const offenders = sourceFiles(srcRoot)
      .filter((file) => readFileSync(file, "utf8").includes(rawFetchToken))
      .map((file) => relative(srcRoot, file))
      .filter((file) => file !== "shared/api/client.ts");

    expect(offenders).toEqual([]);
  });
});
