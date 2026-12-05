# Guia de Gestão de Imagens e Diagramas — Camada Zero

**Versão:** 1.0
**Responsável:** Zubiaks
**Última atualização:** 2026-12-05

---

## 1. Princípios

1. **Nunca** colocar imagens diretamente em `content/`.
2. Cada imagem pertence a **um domínio** (`wiki`, `recursos`, `laboratorios`, `projetos`).
3. O nome do ficheiro descreve o **conteúdo**.
4. Formatos: **`.png`, `.webp`, `.svg`, `.jpg`**.
5. Peso ≤ **500 KB**.
6. Largura mínima: **1200 px** (diagramas).
7. Toda a imagem tem **alt text**.

---

## 2. Estrutura de Pastas

```text
public/
├── wiki/
│   ├── linux/  redes/  git/  hardware/  seguranca/  virtualizacao/  programacao/
├── recursos/
│   ├── desenvolvimento/  linux/  redes/  sistemas-operativos/  seguranca/  utilitarios/  virtualizacao/
├── laboratorios/
│   ├── linux/  redes/  git/  hardware/  seguranca/  virtualizacao/
└── projetos/
    ├── pessoais/  comunitarios/  demonstracao/
```

---

## 3. Convenção de Nomes

```text
<assunto>-<detalhe>[-<variante>].<ext>          (minúsculas, hífenes)

✅ dns-resolucao.png
✅ ipv4-mascara-sub-rede.svg
✅ ubuntu-vs-fedora-comparacao.svg
```

---

## 4. Diagramas — Secção Obrigatória

```markdown
## Diagrama sugerido

**Imagem:** `Fluxo DNS`
**Ficheiro:** `/wiki/redes/dns-resolucao.png`
**Descrição:** Percurso de uma consulta DNS.
**Elementos:** Cliente → Resolver → Root → TLD → Autoritativo
```

---

## 5. Referência em Markdown

```markdown
![Fluxo de resolução DNS](/wiki/redes/dns-resolucao.png)
```

- Caminho **absoluto**.
- Sempre com **alt text**.
- ❌ Nunca caminhos relativos.

---

## 6. Renderização

As imagens são renderizadas por `components/wiki/MarkdownContent.tsx`, que usa
`<img>` nativo com `loading="lazy"` e `decoding="async"`.
A decisão está registada em `docs/DECISOES-TECNICAS.md`.

---

## 7. Checklist por Imagem

- [ ] Em `public/<domínio>/<categoria>/`
- [ ] Nome em minúsculas com hífenes
- [ ] Formato permitido
- [ ] Peso ≤ 500 KB
- [ ] Largura ≥ 1200 px (diagramas)
- [ ] Referenciada com `/caminho/absoluto`
- [ ] Alt text descritivo
- [ ] Documentada em *Diagrama sugerido*

---

**Fim do documento.**