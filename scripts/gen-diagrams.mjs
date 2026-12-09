#!/usr/bin/env node
// Gera os diagramas SVG de content/ para public/assets/.
// Uso: node scripts/gen-diagrams.mjs
// Cada diagrama é declarativo: a legenda fica em Markdown e o desenho aqui.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const ROOT = process.cwd();
const OUT = join(ROOT, "public", "assets");

const W = 1200;
const BG = "#0b1828";
const SURFACE = "#12253c";
const BORDER = "#1e3a5f";
const CYAN = "#38d6ff";
const TEXT = "#e6f1ff";
const MUTED = "#93a7bd";
const FONT = "'Segoe UI', system-ui, -apple-system, sans-serif";

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function frame(height, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-label="${esc(title)}">
  <rect width="${W}" height="${height}" fill="${BG}"/>
  <text x="60" y="72" font-family="${FONT}" font-size="34" font-weight="600" fill="${TEXT}">${esc(title)}</text>
${body}
</svg>
`;
}

function box(x, y, w, h, label, sub) {
  const lines = String(label).split("\n");
  const startY = y + h / 2 - ((lines.length - 1) * 24) / 2 + 7 - (sub ? 10 : 0);
  const text = lines
    .map(
      (l, i) =>
        `<text x="${x + w / 2}" y="${startY + i * 24}" font-family="${FONT}" font-size="20" font-weight="600" fill="${TEXT}" text-anchor="middle">${esc(l)}</text>`,
    )
    .join("\n  ");
  const subText = sub
    ? `\n  <text x="${x + w / 2}" y="${y + h / 2 + 26}" font-family="${FONT}" font-size="15" fill="${MUTED}" text-anchor="middle">${esc(sub)}</text>`
    : "";
  return `  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${SURFACE}" stroke="${BORDER}" stroke-width="2"/>
  ${text}${subText}`;
}

function arrow(x1, y1, x2, y2, label) {
  const mid = label
    ? `\n  <text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 10}" font-family="${FONT}" font-size="15" fill="${MUTED}" text-anchor="middle">${esc(label)}</text>`
    : "";
  return `  <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${CYAN}" stroke-width="2.5" marker-end="url(#a)"/>${mid}`;
}

const DEFS = `  <defs>
    <marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${CYAN}"/>
    </marker>
  </defs>`;

const diagrams = {};

// --- Git: working tree → staging → histórico ------------------------------
{
  const y = 170;
  const body = [
    DEFS,
    box(60, y, 300, 120, "Working tree", "ficheiros que editas"),
    box(450, y, 300, 120, "Staging area", ".git/index"),
    box(840, y, 300, 120, "Histórico", "commits"),
    arrow(360, y + 60, 440, y + 60, "git add"),
    arrow(750, y + 60, 830, y + 60, "git commit"),
    box(450, y + 190, 300, 90, "git diff", "working tree → staging"),
    box(840, y + 190, 300, 90, "git diff --staged", "staging → histórico"),
    arrow(600, y + 190, 600, y + 125),
    arrow(840, y + 235, 760, y + 235),
    `<text x="60" y="${y + 250}" font-family="${FONT}" font-size="17" fill="${MUTED}">Um commit grava a staging area — não a working tree.</text>`,
  ].join("\n");
  diagrams["wiki/git/fluxo-git.svg"] = frame(
    520,
    "Fluxo de um commit no Git",
    body,
  );
}

// --- Git: merge ------------------------------------------------------------
{
  const body = [
    DEFS,
    box(80, 150, 220, 90, "A"),
    box(380, 150, 220, 90, "B"),
    box(680, 150, 220, 90, "C", "feat"),
    box(380, 330, 220, 90, "D"),
    box(680, 330, 220, 90, "E"),
    box(960, 330, 190, 90, "F", "merge"),
    arrow(300, 195, 375, 195),
    arrow(600, 195, 675, 195),
    arrow(300, 375, 375, 375),
    arrow(600, 375, 675, 375),
    arrow(900, 375, 975, 375),
    `<path d="M 790 245 C 900 300, 960 300, 1010 328" fill="none" stroke="${CYAN}" stroke-width="2.5" marker-end="url(#a)"/>`,
    `<path d="M 490 245 C 700 300, 850 300, 1015 332" fill="none" stroke="${CYAN}" stroke-width="2.5" marker-end="url(#a)"/>`,
    `<text x="700" y="318" font-family="${FONT}" font-size="15" fill="${MUTED}">integra</text>`,
    `<text x="80" y="300" font-family="${FONT}" font-size="17" fill="${MUTED}">main</text>`,
    `<text x="680" y="120" font-family="${FONT}" font-size="17" fill="${MUTED}">feat</text>`,
    `<text x="80" y="470" font-family="${FONT}" font-size="17" fill="${MUTED}">F tem dois pais: a linha da main e a da branch.</text>`,
  ].join("\n");
  diagrams["wiki/git/merge-commit.svg"] = frame(
    520,
    "Merge: um commit com dois pais",
    body,
  );
}

// --- DNS: resolução -------------------------------------------------------
{
  const body = [
    DEFS,
    box(60, 160, 260, 100, "Cliente", "navegador"),
    box(420, 160, 300, 100, "Resolvedor recursivo", "router / ISP"),
    box(830, 160, 310, 100, "Servidor raiz .", "indica TLD"),
    box(830, 300, 310, 100, "Servidor TLD .com", "indica autoritativo"),
    box(830, 440, 310, 100, "Autoritativo", "devolve registo A"),
    arrow(320, 200, 415, 200, "1"),
    arrow(725, 200, 825, 200, "2"),
    arrow(985, 265, 985, 295, "3"),
    arrow(985, 405, 985, 435, "4"),
    box(420, 440, 300, 100, "Cache + TTL", "guarda respostas"),
    arrow(725, 490, 825, 490),
    `<text x="60" y="380" font-family="${FONT}" font-size="17" fill="${MUTED}">O cliente só fala com o resolvedor.</text>`,
    `<text x="60" y="410" font-family="${FONT}" font-size="17" fill="${MUTED}">A resposta volta com um TTL: é a validade da cache.</text>`,
  ].join("\n");
  diagrams["wiki/redes/dns-resolucao.svg"] = frame(
    600,
    "Resolução de um nome DNS",
    body,
  );
}

// --- DHCP: DORA -----------------------------------------------------------
{
  const body = [
    DEFS,
    box(80, 150, 260, 90, "Cliente", "sem IP"),
    box(860, 150, 260, 90, "Servidor DHCP"),
    arrow(345, 180, 855, 180, "1. Discover (broadcast)"),
    arrow(855, 230, 345, 230, "2. Offer"),
    arrow(345, 290, 855, 290, "3. Request (broadcast)"),
    arrow(855, 340, 345, 340, "4. Acknowledge + TTL"),
    box(380, 400, 440, 110, "Concessão", "IP, máscara, gateway, DNS, duração"),
    arrow(990, 400, 825, 405),
    `<text x="80" y="560" font-family="${FONT}" font-size="17" fill="${MUTED}">Sem resposta: o cliente fica com um endereço 169.254.x.x (APIPA).</text>`,
  ].join("\n");
  diagrams["wiki/redes/dhcp-dora.svg"] = frame(620, "Processo DORA", body);
}

// --- Redes: sub-redes /24 em /26 -----------------------------------------
{
  const labels = [
    [".0 – .63", "/26 rede 1"],
    [".64 – .127", "/26 rede 2"],
    [".128 – .191", "/26 rede 3"],
    [".192 – .255", "/26 rede 4"],
  ];
  const body = [
    DEFS,
    `<text x="60" y="150" font-family="${FONT}" font-size="20" fill="${MUTED}">192.168.10.0/24 dividido em quatro /26 (62 hosts úteis cada)</text>`,
    ...labels.map(([a, b], i) => box(40 + i * 285, 190, 265, 120, b, a)),
    ...labels.map((_, i) =>
      i === 0
        ? ""
        : `  <line x1="${40 + i * 285 - 10}" y1="175" x2="${40 + i * 285 - 10}" y2="340" stroke="${BORDER}" stroke-width="2" stroke-dasharray="6 6"/>`,
    ),
    `<text x="60" y="390" font-family="${FONT}" font-size="17" fill="${MUTED}">Salto de 64 endereços: cada sub-rede reserva o primeiro (rede) e o último (broadcast).</text>`,
    `<text x="60" y="420" font-family="${FONT}" font-size="17" fill="${MUTED}">O broadcast da rede 1 (.63) é um endereço normal na rede 2.</text>`,
  ].join("\n");
  diagrams["wiki/redes/sub-redes-26.svg"] = frame(480, "Sub-redes /26", body);
}

// --- Linux: permissões ----------------------------------------------------
{
  const body = [
    DEFS,
    `<text x="60" y="160" font-family="Consolas, monospace" font-size="26" fill="${TEXT}">-rwxr-x---  1 ana  devs  214  8 dez 10:00  ola.sh</text>`,
    box(60, 200, 200, 90, "tipo", "- ficheiro / d pasta"),
    box(280, 200, 260, 90, "dono (u)", "rwx = 7"),
    box(560, 200, 260, 90, "grupo (g)", "r-x = 5"),
    box(840, 200, 260, 90, "outros (o)", "--- = 0"),
    `<text x="60" y="360" font-family="${FONT}" font-size="20" fill="${TEXT}">Modo 750</text>`,
    `<text x="60" y="395" font-family="${FONT}" font-size="17" fill="${MUTED}">Num diretório, x significa "atravessar": sem x não se entra, mesmo com r.</text>`,
    `<text x="60" y="425" font-family="${FONT}" font-size="17" fill="${MUTED}">777 dá escrita a qualquer conta — não é uma solução, é um sintoma.</text>`,
  ].join("\n");
  diagrams["wiki/linux/permissoes-octal.svg"] = frame(
    480,
    "Ler permissões de ls -l",
    body,
  );
}

// --- Hardware: gargalo ----------------------------------------------------
{
  const body = [
    DEFS,
    box(60, 160, 240, 100, "CPU", "executa"),
    box(340, 160, 240, 100, "RAM", "em uso"),
    box(620, 160, 240, 100, "SSD", "guarda"),
    box(900, 160, 240, 100, "Rede", "comunica"),
    arrow(300, 210, 335, 210),
    arrow(580, 210, 615, 210),
    arrow(860, 210, 895, 210),
    box(
      60,
      320,
      1080,
      90,
      "O sistema é tão rápido como o elo mais lento",
      "gargalo: disco a 100 %, RAM a 100 %, CPU num só núcleo, GPU",
    ),
    `<text x="60" y="480" font-family="${FONT}" font-size="17" fill="${MUTED}">Mede antes de comprar: espaço livre, RAM em uso, temperaturas, saúde do disco.</text>`,
  ].join("\n");
  diagrams["wiki/hardware/gargalo.svg"] = frame(
    540,
    "Onde está o gargalo",
    body,
  );
}

// --- Laboratórios: antes e depois do merge -------------------------------
{
  const body = [
    DEFS,
    box(60, 140, 480, 140, "git status", "nada por registar"),
    box(660, 140, 480, 140, "git log --graph", "dois ramos a convergir"),
    arrow(540, 210, 655, 210),
    `<text x="60" y="330" font-family="${FONT}" font-size="17" fill="${MUTED}">Antes do merge: confirma o estado e o nome da branch que recebe.</text>`,
    `<text x="60" y="360" font-family="${FONT}" font-size="17" fill="${MUTED}">Depois: o histórico mostra a integração.</text>`,
    `<text x="60" y="390" font-family="${FONT}" font-size="17" fill="${MUTED}">A branch pode então ser eliminada com git branch -d.</text>`,
  ].join("\n");
  diagrams["laboratorios/git/estado-antes-depois.svg"] = frame(
    440,
    "Verificar antes e depois de integrar",
    body,
  );
}

for (const [rel, svg] of Object.entries(diagrams)) {
  const target = join(OUT, rel);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, svg, "utf8");
  console.log("gerado", rel);
}
console.log(`\n${Object.keys(diagrams).length} diagramas em public/assets/`);
