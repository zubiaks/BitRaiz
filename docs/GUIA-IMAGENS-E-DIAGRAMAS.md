# Guia de Gestão de Imagens e Diagramas — Camada Zero

**Versão:** 2.0
**Responsável:** Zubiaks
**Última atualização:** 2026-12-08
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
8. **`width` e `height` obrigatórios** em cada referência — evita *Cumulative Layout Shift* (CLS).

---

## 2. Estrutura de pastas

As imagens vivem em `public/assets/<domínio>/<categoria>/` — **não** em `public/<domínio>/`.
O prefixo `/assets/` evita colisão de *namespace* com as rotas `app/wiki/`, `app/recursos/`, etc.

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