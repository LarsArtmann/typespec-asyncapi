import { readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const PUBLIC = "public";
const SOCIAL_IMAGE = join(PUBLIC, "og.png");

const before = (await stat(SOCIAL_IMAGE)).size;
const optimized = await sharp(SOCIAL_IMAGE)
  .png({ palette: true, colors: 256, quality: 90, dither: 1 })
  .toBuffer();
if (optimized.byteLength < before) {
  await writeFile(SOCIAL_IMAGE, optimized);
}
console.log(
  `og.png: ${before} -> ${Math.min(before, optimized.byteLength)} bytes`,
);

async function weights(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await weights(path)));
    } else {
      result.push([(await stat(path)).size, path]);
    }
  }
  return result;
}

for (const [bytes, path] of (await weights(PUBLIC)).sort(
  (a, b) => b[0] - a[0],
)) {
  console.log(`${String(bytes).padStart(7)} ${path}`);
}
