// Renders scripts/icon.svg to the PNG sizes the web app manifest and iOS need.
// Run after changing the SVG: npm run icons
import fs from "node:fs";
import sharp from "sharp";

const svg = fs.readFileSync("scripts/icon.svg");
const out = "public/icons";
fs.mkdirSync(out, { recursive: true });

const square = (size: number) => sharp(svg, { density: 300 }).resize(size, size);

// "any" icons get rounded corners; maskable/apple icons stay full-bleed because the OS masks them.
const rounded = async (size: number) => {
  const r = Math.round(size * 0.22);
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}"/></svg>`);
  return square(size).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
};

// Maskable: shrink the artwork into the central 80% safe zone on a full blue background.
const maskable = async (size: number) => {
  const inner = await square(Math.round(size * 0.8)).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: "#2563eb" } })
    .composite([{ input: inner, gravity: "center" }])
    .png()
    .toBuffer();
};

const files: [string, Promise<Buffer>][] = [
  ["icon-192.png", rounded(192)],
  ["icon-512.png", rounded(512)],
  ["icon-maskable-512.png", maskable(512)],
  ["apple-touch-icon.png", square(180).png().toBuffer()],
  ["favicon-32.png", rounded(32)],
];
void (async () => {
  for (const [name, data] of files) {
    fs.writeFileSync(`${out}/${name}`, await data);
    console.log(`${out}/${name}`);
  }
})();
