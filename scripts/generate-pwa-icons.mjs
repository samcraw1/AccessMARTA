// Renders PWA icons from an inline SVG "A" logo mark that matches the
// gradient badge used in the header.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1c78c9"/>
      <stop offset="55%" stop-color="#2fa663"/>
      <stop offset="100%" stop-color="#c9a748"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="96" fill="#0f172a"/>
  <circle cx="256" cy="256" r="180" fill="url(#g)"/>
  <text x="256" y="298" font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="200" text-anchor="middle" fill="#0f172a">A</text>
</svg>`;

const OUT = path.resolve("public");
fs.mkdirSync(OUT, { recursive: true });

async function main() {
  const svgBuf = Buffer.from(SVG);
  const sizes = [
    { name: "pwa-192.png", size: 192 },
    { name: "pwa-512.png", size: 512 },
    { name: "apple-touch-icon.png", size: 180 },
  ];
  for (const { name, size } of sizes) {
    const out = path.join(OUT, name);
    await sharp(svgBuf).resize(size, size).png().toFile(out);
    console.log("wrote", out);
  }
  // Also a maskable version (padded content, safe zone ~80% of canvas).
  const maskable = `<?xml version="1.0" encoding="UTF-8"?>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1c78c9"/>
          <stop offset="55%" stop-color="#2fa663"/>
          <stop offset="100%" stop-color="#c9a748"/>
        </linearGradient>
      </defs>
      <rect width="512" height="512" fill="#0f172a"/>
      <circle cx="256" cy="256" r="140" fill="url(#g)"/>
      <text x="256" y="290" font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="160" text-anchor="middle" fill="#0f172a">A</text>
    </svg>`;
  await sharp(Buffer.from(maskable))
    .resize(512, 512)
    .png()
    .toFile(path.join(OUT, "pwa-maskable-512.png"));
  console.log("wrote pwa-maskable-512.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
