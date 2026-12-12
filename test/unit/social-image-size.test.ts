import { readFileSync, statSync } from "node:fs";
import path from "node:path";

const repoRoot = path.join(import.meta.dirname, "..", "..");
const socialImage = path.join(repoRoot, "website", "public", "og.png");

describe("website social image", () => {
  it("is a 1200 by 630 PNG under 100 KB", () => {
    const bytes = readFileSync(socialImage);

    expect(bytes.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
    expect(statSync(socialImage).size).toBeLessThan(100_000);
  });
});
