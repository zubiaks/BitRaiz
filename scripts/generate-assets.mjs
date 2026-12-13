import sharp from "sharp";
import pngToIco from "png-to-ico";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ────────────────────────────────────────────────────────────────────
// 1. Imagens fixas: OG, ícones PWA, favicon.
//
// Estas são geradas a partir de SVGs de origem (`public/og/bitraiz.svg` e
// `public/apple-touch-icon.svg`) e têm dimensões fixas — por isso usam
// `resize` + `density: 300` (que amplia o SVG antes de reduzir, para não
// ficar desfocado).
// ────────────────────────────────────────────────────────────────────

const jobs = [
  // OG image
  {
    src: "public/og/bitraiz.svg",
    dest: "public/og/bitraiz.png",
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

// ────────────────────────────────────────────────────────────────────
// 2. Diagramas técnicos: cada `public/assets/**/*.svg` gera um `.png` ao
//    lado, com as dimensões que o SVG declara no `viewBox` + `width` +
//    `height`.
//
//    Porque existe: o `gen-diagrams.mjs` só escreve SVG. Até esta versão,
//    os PNGs que o Markdown referenciava eram convertidos à mão — o que
//    significava que `npm run diagrams` deixava os PNGs velhos, e o site
//    servia imagens diferentes das que estavam em `content/`.
//
//    Sem `resize` nem `density`: o `sharp` respeita o `width`/`height` do
//    SVG (1200×520, 1200×600, etc.) e produz um PNG exactamente com essas
//    dimensões — que é o que o `content/` já referencia.
// ────────────────────────────────────────────────────────────────────

function findSvgs(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...findSvgs(full));
    } else if (entry.name.endsWith(".svg")) {
      files.push(full);
    }
  }
  return files;
}

const diagramSvgs = findSvgs("public/assets");
for (const svgPath of diagramSvgs) {
  const pngPath = svgPath.replace(/\.svg$/, ".png");
  try {
    const png = await sharp(readFileSync(svgPath))
      .png({ compressionLevel: 9 })
      .toBuffer();
    writeFileSync(pngPath, png);
    console.log(`✓ ${pngPath}`);
    ok++;
  } catch (err) {
    console.error(`✗ ${pngPath}: ${err.message}`);
  }
}

console.log(`\n${ok} ficheiro(s) gerado(s).`);