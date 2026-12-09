import sharp from "sharp";
import pngToIco from "png-to-ico";
import { readFileSync, writeFileSync } from "node:fs";

const jobs = [
  // OG image
  {
    src: "public/og/camada-zero.svg",
    dest: "public/og/camada-zero.png",
    width: 1200,
    height: 630,
  },
  // Icons PWA + Apple
  {
    src: "public/apple-touch-icon.svg",
    dest: "public/apple-touch-icon.png",
    width: 180,
    height: 180,
  },
  {
    src: "public/apple-touch-icon.svg",
    dest: "public/icon-192.png",
    width: 192,
    height: 192,
  },
  {
    src: "public/apple-touch-icon.svg",
    dest: "public/icon-512.png",
    width: 512,
    height: 512,
  },
];

let ok = 0;
for (const { src, dest, width, height } of jobs) {
  try {
    await sharp(readFileSync(src), { density: 300 })
      .resize(width, height, { fit: "cover" })
      .png({ compressionLevel: 9 })
      .toFile(dest);
    console.log(`✓ ${dest} (${width}×${height})`);
    ok++;
  } catch (err) {
    console.error(`✗ ${dest}: ${err.message}`);
  }
}

// Favicon ICO multi-size (16, 32, 48) — fonte: apple-touch-icon.svg
const faviconSizes = [16, 32, 48];
const faviconPngs = await Promise.all(
  faviconSizes.map((size) =>
    sharp(readFileSync("public/apple-touch-icon.svg"), { density: 300 })
      .resize(size, size, { fit: "cover" })
      .png()
      .toBuffer(),
  ),
);
const ico = await pngToIco(faviconPngs);
writeFileSync("public/favicon.ico", ico);
console.log(`✓ public/favicon.ico (${faviconSizes.join("/")} multi-size)`);
ok++;

console.log(`\n${ok} ficheiro(s) gerado(s).`);
