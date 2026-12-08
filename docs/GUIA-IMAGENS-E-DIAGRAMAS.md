# Guia de Gestão de Imagens e Diagramas — Camada Zero

**Versão:** 2.0
**Responsável:** Zubiaks
**Última atualização:** 2026-12-09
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
8. **`width` e `height` obrigatórios** em cada referência — evita _Cumulative Layout Shift_ (CLS).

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

## 3. Diagramas gerados por script

Os diagramas técnicos não são desenhados à mão: são gerados a partir de
`scripts/gen-diagrams.mjs`, que escreve o `.svg` e o `.png` correspondente em
`public/assets/`.

```bash
node scripts/gen-diagrams.mjs
```

Vantagens: os diagramas ficam na paleta do site, são reproduzíveis e corrigem-se
com um `git diff` em vez de uma nova exportação.

| Diagrama                               | Onde é usado                     |
| -------------------------------------- | -------------------------------- |
| `wiki/git/fluxo-git`                   | Introdução ao Git, Conflitos Git |
| `wiki/git/merge-commit`                | Git Merge, Branches Git          |
| `wiki/redes/dns-resolucao`             | DNS explicado                    |
| `wiki/redes/dhcp-dora`                 | DHCP                             |
| `wiki/redes/sub-redes-26`              | Sub-redes IPv4                   |
| `wiki/linux/permissoes-octal`          | Permissões Linux                 |
| `wiki/hardware/gargalo`                | Como funciona um computador      |
| `laboratorios/git/estado-antes-depois` | Laboratório Git 003              |

Regras para novos diagramas:

1. Escrever o diagrama em `scripts/gen-diagrams.mjs` (funções `box`, `arrow`,
   `frame`) e não num editor gráfico;
2. Manter o texto do diagrama em pt-PT e a paleta em `BG`, `SURFACE`, `CYAN`;
3. Correr o script e verificar o `.png` antes de o referenciar;
4. A legenda do Markdown descreve o diagrama em português, não o repete.
