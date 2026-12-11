# Boas Práticas do Projeto

**Versão:** 2.1
**Última atualização:** 2026-12-11
**Responsável:** Zubiaks

> **Âmbito:** princípios de projeto (arquitetura, conteúdo, legal, privacidade,
> acessibilidade, dados). Para regras de código (commits, testes, cabeçalhos,
> segredos), ver [`BOAS-PRATICAS-DE-CODIGO.md`](./BOAS-PRATICAS-DE-CODIGO.md).

---

## 1. Ficheiros e módulos

- **Um ficheiro = um propósito.** Nome descritivo. Se precisas de "e" para
  descrever, divide.
- **Componentes pequenos e compostos.** Heurística: se renderiza mais de
  2 secções visuais distintas **ou** recebe mais de 6 props, considera dividir.
- **Sem código morto.** Componentes sem uso após uma versão completa → remover.
  A v0.17.0 aplicou esta regra a `Badge`, `Card`, `SectionHeader` e `StatCard`.
- **Nada de ficheiros vazios.** Um ficheiro de 0 bytes referenciado noutro
  sítio é pior que um apagado: o link funciona e a página fica vazia.
  Apagar o ficheiro e as referências na mesma alteração.
- **Tipos derivados de dados** (`typeof`, `z.infer`, etc.) em vez de reescritos
  à mão quando possível.

## 2. Conteúdo e versionamento

- **Documentos oficiais** (em `docs/`) têm cabeçalho com versão, data, responsável.
- **Versão do projeto:** `package.json` é a fonte única. `ESTADO-ATUAL.md`
  **referencia**, não duplica. `scripts/check-docs.mjs` falha se detetar
  número fixo.
- **Notas de release:** vivem em `CHANGELOG.md`. `docs/atualizacoes/<versao>.md`
  só é obrigatório quando a versão muda o **contrato público** (rotas removidas
  ou renomeadas, frontmatter alterado, URLs reestruturados, migração de BD
  obrigatória). Ver [`DECISOES-TECNICAS.md`](./DECISOES-TECNICAS.md) §7.
- **CHANGELOG.md** lista alterações relevantes por versão.

## 3. Legal e privacidade

- **Fonte única:** cada documento legal vive em `docs/legal/*.md`. A rota
  `app/<nome>/page.tsx` importa esse Markdown — não duplica o texto em JSX.
  Se ambos passarem a existir, o Markdown é a fonte; o JSX só renderiza.
- **Nenhum controlo de acesso baseado em CSS.** Elementos escondidos
  (`display: none`, `hidden`, `aria-hidden`) **não autenticam**. Regra:
  se um recurso não pode ser visto sem permissão, a rota verifica a permissão
  no servidor antes de renderizar.
- **Dados pessoais:** mínimo necessário. Analytics só após consentimento
  (ver `docs/tecnico/ANALYTICS-SETUP.md`).

## 4. Funcionalidades incompletas

**Regra:** uma rota pública incompleta é **identificada como tal** — não finge
estar operacional.

**Permitido:**

- **Placeholder explícito:** rota existe, mostra `EmptyState` ("em preparação"),
  `robots: { index: false }`. Exemplo: `/projetos`.
- **Código completo, zero conteúdo:** rota existe, código funcional, estado
  vazio quando não há dados. Exemplo: `/laboratorios` até o primeiro lab
  ser publicado.

**Proibido:**

- Rota que renderiza conteúdo fictício como se fosse real.
- Botões que não fazem nada.
- Métricas inventadas.

Diferença: **placeholder informa**, **simulação engana**.

## 5. Acessibilidade

Cada PR que toca UI responde a:

- [ ] **Navegável por teclado** (Tab, Shift+Tab, Enter, Esc). Nenhum controlo
      inacessível.
- [ ] **Foco visível** em todos os elementos interativos (`:focus-visible`,
      não apenas `:hover`).
- [ ] **`prefers-reduced-motion`** respeitado (transições reduzidas, sem parallax).
- [ ] **Zoom 200%** sem scroll horizontal inacessível.
- [ ] **Telemóvel** testado em viewport ≤ 375px.
- [ ] **Leitor de ecrã:** landmarks corretos (`<nav>`, `<main>`,
      `<section aria-labelledby>`), `alt` em imagens, `<h1>`–`<h3>` sem saltos.
- [ ] **Contraste:** texto ≥ 4.5:1, texto grande ≥ 3:1 (WCAG 2.2 AA).
- [ ] **Nada depende só de cor** (links com sublinhado, não apenas cor).

Ferramentas de apoio (não substituem teste manual):

- Lighthouse Accessibility (≥ 95)
- axe DevTools (zero violações "serious" ou "critical")
- `@axe-core/react` em desenvolvimento — a integrar

## 6. Dados de teste

- **Nunca commitar** `.env` real, chaves API, tokens. `.env.example` só com
  placeholders.
- **Dados fictícios** (`Lorem ipsum`, `test@example.com`) marcados no nome do
  ficheiro ou frontmatter (`draft: true`).
- **Nunca usar dados reais** de utilizadores em desenvolvimento sem anonimização.

## 7. Compatibilidade e deprecação

- Mudanças incompatíveis (rotas removidas, frontmatter alterado, URLs
  reestruturados) → nova versão **minor** + nota em `atualizacoes/` +
  migração documentada.
- Deprecação de decisões técnicas: ver
  [`BOAS-PRATICAS-DE-CODIGO.md`](./BOAS-PRATICAS-DE-CODIGO.md) §10.

---

**Fim do documento.**
