# public/

Assets servidos em `/`. Imagens em `public/assets/<domínio>/<categoria>/`.

**Regras:** nunca colocar dados privados. Imagens seguem o [`GUIA-IMAGENS-E-DIAGRAMAS.md`](../docs/GUIA-IMAGENS-E-DIAGRAMAS.md).

**Gerados por script** (`node scripts/generate-assets.mjs`), a partir dos `.svg`
de origem — não editar os PNG à mão:

| Ficheiro                         | Origem                 | Uso                       |
| -------------------------------- | ---------------------- | ------------------------- |
| `og/camada-zero.png` (1200×630)  | `og/camada-zero.svg`   | Open Graph e Twitter Card |
| `apple-touch-icon.png` (180×180) | `apple-touch-icon.svg` | Atalho iOS                |
| `icon-192.png`, `icon-512.png`   | `apple-touch-icon.svg` | `manifest.webmanifest`    |
| `favicon.ico` (16/32/48)         | `apple-touch-icon.svg` | Separador do navegador    |
