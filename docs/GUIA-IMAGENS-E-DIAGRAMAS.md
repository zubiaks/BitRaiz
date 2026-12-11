# Guia de Gestão de Imagens e Diagramas — BitRaiz

**Versão:** 2.1
**Responsável:** Zubiaks
**Última atualização:** 2026-12-11
**Estado do módulo:** ver [`ESTADO-ATUAL.md`](./ESTADO-ATUAL.md) — não fixar aqui.

---

## 1. Princípios

1. **Nunca** colocar imagens diretamente em `content/`.
2. Cada imagem pertence a **um domínio** (`wiki`, `recursos`, `laboratorios`, `projetos`).
3. O nome do ficheiro descreve o **conteúdo** (minúsculas, hífenes).
4. **Resolução natural mínima:** 1200 px de largura na origem (para nitidez em ecrãs retina). A largura **apresentada** adapta-se ao contentor via `max-width: 100%` — não é a largura natural.
5. **Peso por ficheiro:** ≤ 500 KB.
6. **Orçamento por artigo:** ≤ 2 MB total de imagens (ideal: ≤ 1 MB).
7. **Toda a imagem tem `alt`** — descritivo (≤ 125 caracteres) ou vazio (`alt=""`) para imagens puramente decorativas.
8. **`width` e `height` recomendados** em cada referência — reduzem CLS no primeiro render. **Não são obrigatórios**: o CSS `aspect-ratio` mitiga o CLS quando faltam. Ver `DECISOES-TECNICAS.md` §6.

---

## 2. Estrutura de pastas

As imagens vivem em `public/assets/<domínio>/<categoria>/` — **não** em `public/<domínio>/`.
O prefixo `/assets/` evita colisão de _namespace_ com as rotas `app/wiki/`, `app/recursos/`, etc.

```text
public/
└── assets/
    ├── wiki/
    │   ├── git/  hardware/  linux/  redes/
    │   └── (preparadas: seguranca/  programacao/  virtualizacao/)
    ├── recursos/
    │   ├── desenvolvimento/  redes/  sistemas-operativos/  utilitarios/  virtualizacao/
    │   └── (preparadas: linux/  seguranca/)
    ├── laboratorios/
    │   ├── git/  linux/  redes/
    │   └── (preparadas: hardware/  seguranca/  virtualizacao/)
    └── projetos/
        └── (preparadas: pessoais/  comunitarios/  demonstracao/)
```

---

## 3. Três origens de imagem — não confundir

O projeto tem três pipelines distintos, cada um com a sua ferramenta. Não são intermutáveis.

| Origem                         | Ferramenta                                         | Output          | Onde vive               |
| ------------------------------ | -------------------------------------------------- | --------------- | ----------------------- |
| **Diagramas técnicos**         | `scripts/gen-diagrams.mjs`                         | **SVG** (único) | `public/assets/**`      |
| **Ícones, OG, favicon**        | `scripts/generate-assets.mjs` (sharp + png-to-ico) | PNG / ICO       | `public/og/`, `public/` |
| **Imagens de conteúdo legado** | (sem pipeline — commitadas)                        | PNG             | `public/assets/**`      |

**Consequência direta:** `npm run diagrams` regenera **só os SVG**. Os `.png` correspondentes **não** são regenerados por nenhum script do repositório — têm de ser convertidos e commitados manualmente. Esta é uma limitação conhecida. Ver §8.

---

## 4. Diagramas gerados (`gen-diagrams.mjs`)

Os diagramas técnicos não são desenhados à mão: são gerados a partir de
`scripts/gen-diagrams.mjs`, que escreve **apenas o `.svg`** em
`public/assets/`. O `.png` (que é o que o Markdown referencia) tem de ser
gerado à parte e commitado.

```bash
node scripts/gen-diagrams.mjs       # ou npm run diagrams
```

Vantagens: os diagramas ficam na paleta do site, são reproduzíveis e corrigem-se
com um `git diff` em vez de uma nova exportação.

| Diagrama (SVG)                         | Dimensões (W×H) | Onde é usado                     |
| -------------------------------------- | --------------- | -------------------------------- |
| `wiki/git/fluxo-git`                   | 1200×520        | Introdução ao Git, Conflitos Git |
| `wiki/git/merge-commit`                | 1200×520        | Git Merge, Branches Git          |
| `wiki/redes/dns-resolucao`             | 1200×600        | DNS explicado                    |
| `wiki/redes/dhcp-dora`                 | 1200×620        | DHCP                             |
| `wiki/redes/sub-redes-26`              | 1200×480        | Sub-redes IPv4                   |
| `wiki/linux/permissoes-octal`          | 1200×480        | Permissões Linux                 |
| `wiki/hardware/gargalo`                | 1200×540        | Como funciona um computador      |
| `laboratorios/git/estado-antes-depois` | 1200×440        | Laboratório Git 003              |

A fonte de verdade das dimensões é o `frame(height, …)` em `gen-diagrams.mjs`;
a coluna acima é o retrato à data desta versão.

Regras para novos diagramas:

1. Escrever o diagrama em `scripts/gen-diagrams.mjs` (funções `box`, `arrow`,
   `frame`) e não num editor gráfico;
2. Manter o texto do diagrama em pt-PT e a paleta em `BG`, `SURFACE`, `CYAN`;
3. Correr `npm run diagrams` e confirmar o SVG em `public/assets/**`;
4. Converter o SVG em PNG (ver §8) e commitar os dois;
5. A legenda do Markdown descreve o diagrama em português, não o repete.

---

## 5. Imagens de conteúdo não geradas

Há três imagens PNG em `public/assets/wiki/` que **não** vêm de
`gen-diagrams.mjs` nem de `generate-assets.mjs` — foram desenhadas/exportadas
à mão e commitadas.

| Ficheiro                           | Dimensões | Estado   | Referenciada por             |
| ---------------------------------- | --------- | -------- | ---------------------------- |
| `wiki/computador-componentes.png`  | 1200×800  | ativa    | `content/wiki/hardware/*.md` |
| `wiki/rede-pequeno-escritorio.png` | 1200×800  | ativa    | `content/wiki/redes/*.md`    |
| `wiki/dns-resolucao.png`           | 1200×800  | **órfã** | ninguém                      |

**A órfã (`wiki/dns-resolucao.png`)** colide em nome com a versão gerada em
`wiki/redes/dns-resolucao.png` (1200×600, essa é que é referenciada). Não é
usada por nenhum `.md`. Fica **deprecada** até v0.18.0; nessa versão é apagada,
porque:

- apagar agora pode quebrar cache de browsers ou links externos antigos que
  apontem para a URL antiga;
- a diferença de dimensões (800 vs 600) confirma que são imagens diferentes, não
  duplicados.

Quando a órfã for apagada, o `MANIFESTO-DE-FICHEIROS.txt` tem de ser regenerado
(`npm run manifest`) — a contagem de entradas muda.

---

## 6. `scripts/check-images.mjs` — o que valida (e o que não)

`npm run check:images` percorre todos os `.md` em `content/` e verifica que cada
referência `![](/assets/...)` resolve a um ficheiro real em `public/`.

**Valida:**

- existência do ficheiro referenciado.

**Não valida:**

- `width`/`height` (o script ignora o sufixo `{width="..." height="..."}` —
  o regex para antes de `)`, `\t` ou espaço);
- `alt` (verificado indirectamente por `check:a11y`, que corre sobre o HTML
  construído);
- dimensões da imagem vs. dimensões declaradas;
- formato (PNG, SVG, WebP — qualquer um serve).

---

## 7. Adicionar imagem a um artigo

1. Guardar o ficheiro em `public/assets/<domínio>/<categoria>/<nome>.png`
   (ou `.svg`, `.webp`). Nome em minúsculas, hífenes, descritivo.
2. Referenciar em `content/**/*.md`:
   ```markdown
   ![Descrição em pt-PT](/assets/<domínio>/<categoria>/<nome>.png){width="1200" height="520"}
   ```
   O `{width="..." height="..."}` é **recomendado**, não obrigatório.
3. Correr `npm run check:images` (valida existência) e, para peças que
   substituem diagramas, `npm run diagrams` (regenera os SVG).
4. Commitar o ficheiro + a referência Markdown + o `MANIFESTO-DE-FICHEIROS.txt`
   atualizado (`npm run manifest`).

---

## 8. Adicionar diagrama novo (com o passo do PNG manual)

O `gen-diagrams.mjs` só escreve SVG. O PNG que o Markdown referencia tem de ser
convertido à parte. Enquanto o pipeline não for estendido, o passo é manual.

1. Editar `scripts/gen-diagrams.mjs`: acrescentar entrada no objeto `diagrams`,
   com a chave `"<domínio>/<categoria>/<nome>.svg"` e o corpo desenhado com
   `box`, `arrow`, `frame`.
2. Correr `npm run diagrams` → fica o `.svg` em `public/assets/**`.
3. **Converter o SVG em PNG** (ainda não automatizado). Exemplo em PowerShell,
   para os 8 diagramas de uma vez:
   ```powershell
   Get-ChildItem -Recurse public/assets -Filter *.svg | ForEach-Object {
     $src = $_.FullName.Replace('\','/')
     $dst = $src -replace '\.svg$', '.png'
     node -e "require('sharp')('$src').png({compressionLevel:9}).toFile('$dst').then(()=>console.log('ok: $dst'))"
   }
   ```
   (ou usar Inkscape / `rsvg-convert` / editor gráfico, conforme o ambiente).
4. Confirmar que o `.png` está na paleta certa e legível a 1200 px.
5. Referenciar em `content/**/*.md` com o `.png` (não o `.svg` — é o que o
   Markdown suporta de forma uniforme com `react-markdown`).
6. `npm run manifest` para atualizar `MANIFESTO-DE-FICHEIROS.txt`.

**Dívida reconhecida:** os passos 2–3 deviam ser um só. O `generate-assets.mjs`
já usa `sharp` para o OG e os ícones; estendê-lo para converter
`public/assets/**/*.svg` → `.png` é trabalho de uma versão (não de um doc).
Ver `ROADMAP.md`.

---

## 9. `alt` — regras

- **Descritivo**, ≤ 125 caracteres.
- Descreve o **conteúdo**, não a imagem: "Diagrama do fluxo de um commit" e não
  "Imagem do diagrama".
- Não começar por "Imagem de…" ou "Figura de…".
- Decorativa → `alt=""` (raro neste projeto; os diagramas são conteúdo).
- Ver `docs/tecnico/ACESSIBILIDADE.md` para o contexto mais amplo.
