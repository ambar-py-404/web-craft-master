import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname } from "node:path";

const WIDTHS = [640, 1024, 1600, 2400];
const argv = process.argv.slice(2);
const force = argv.includes("--force");
const [source, outDir = "public/img", ...extra] = argv.filter((arg) => arg !== "--force");
if (!source || extra.length || source.startsWith("--") || outDir.startsWith("--")) {
  console.error("ERROR: Usage: node scripts/images.mjs <source> [outDir] [--force]");
  process.exit(2);
}

let sharp;
try {
  ({ default: sharp } = await import("sharp"));
} catch (error) {
  console.error("ERROR: Cannot load sharp. Install it in the project (npm install -D sharp or pnpm add -D sharp) with native optional dependencies enabled.");
  console.error(error.message.split("\n")[0]);
  process.exit(2);
}
try {
  await access(source);
} catch (error) {
  const reason = error.code === "ENOENT" ? "Image not found" : "Cannot access image";
  console.error("ERROR: " + reason + ": " + source);
  process.exit(1);
}

try {
  const name = basename(source, extname(source));
  const meta = await sharp(source).metadata();
  const rawWidth = meta.width ?? 0;
  const rawHeight = meta.height ?? 0;
  if (!rawWidth || !rawHeight) {
    throw new Error(`Could not read image dimensions for "${source}".`);
  }

  // Account for EXIF orientations 5–8 (90° / 270° rotations) after .rotate() normalizes pixels.
  const swapped = typeof meta.orientation === "number" && meta.orientation >= 5 && meta.orientation <= 8;
  const displayWidth = swapped ? rawHeight : rawWidth;
  const displayHeight = swapped ? rawWidth : rawHeight;

  await mkdir(outDir, { recursive: true });

  const targetWidths = WIDTHS.filter((w) => w <= displayWidth);
  // Add the oriented original only when it is more than 10% above the largest standard width.
  const largest = targetWidths.at(-1);
  if (largest === undefined || displayWidth > largest * 1.1) targetWidths.push(displayWidth);

  for (const width of targetWidths) {
    for (const format of ["avif", "webp"]) {
      const dest = `${outDir}/${name}-${width}.${format}`;
      const pipeline = sharp(source).rotate().resize(width);
      const bytes = await pipeline[format]({ quality: format === "avif" ? 55 : 72 }).toBuffer();
      try {
        await writeFile(dest, bytes, { flag: force ? "w" : "wx" });
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
        if (!(await readFile(dest)).equals(bytes)) {
          throw new Error("Output already exists with different pixels or encoding: " + dest + ". Choose a distinct output directory or pass --force to replace it.");
        }
      }
    }
  }

  console.log(`${name}: generated [${targetWidths.join(", ")}]px | use width="${displayWidth}" height="${displayHeight}" on <img>`);
} catch (error) {
  console.error("ERROR: Cannot process " + source + ": " + error.message.split("\n")[0]);
  process.exitCode = 1;
}
