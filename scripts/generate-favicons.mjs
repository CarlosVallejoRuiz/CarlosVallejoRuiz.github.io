// Generates raster favicons from public/favicon.svg (the source of truth).
// Run: npm run generate-favicons
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';

const svg = readFileSync('./public/favicon.svg');

const render = (size) =>
  sharp(svg, { density: Math.max(72, Math.ceil((72 * size) / 32)) })
    .resize(size, size)
    .png()
    .toBuffer();

// ── PNG icons ─────────────────────────────────────────────────
const pngs = {
  'apple-touch-icon.png': 180,
  'icon-192.png': 192,
  'icon-512.png': 512,
};

for (const [file, size] of Object.entries(pngs)) {
  writeFileSync(`./public/${file}`, await render(size));
  console.log(`✓ public/${file} (${size}×${size})`);
}

// ── favicon.ico (16, 32, 48 — PNG-encoded entries) ────────────
const icoSizes = [16, 32, 48];
const images = await Promise.all(icoSizes.map(render));

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);                 // reserved
header.writeUInt16LE(1, 2);                 // type: icon
header.writeUInt16LE(images.length, 4);     // image count

let offset = 6 + 16 * images.length;
const entries = images.map((img, i) => {
  const e = Buffer.alloc(16);
  const s = icoSizes[i];
  e.writeUInt8(s >= 256 ? 0 : s, 0);        // width
  e.writeUInt8(s >= 256 ? 0 : s, 1);        // height
  e.writeUInt8(0, 2);                       // palette
  e.writeUInt8(0, 3);                       // reserved
  e.writeUInt16LE(1, 4);                    // color planes
  e.writeUInt16LE(32, 6);                   // bits per pixel
  e.writeUInt32LE(img.length, 8);           // data size
  e.writeUInt32LE(offset, 12);              // data offset
  offset += img.length;
  return e;
});

writeFileSync('./public/favicon.ico', Buffer.concat([header, ...entries, ...images]));
console.log(`✓ public/favicon.ico (${icoSizes.join(', ')})`);
