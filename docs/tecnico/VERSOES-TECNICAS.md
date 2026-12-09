# Versões Técnicas

**Versão do doc:** 2.0
**Última atualização:** 2026-12-08
**Responsável:** Zubiaks

> **Fonte de verdade:**
>
> - Runtime deps: `package.json` → `dependencies`
> - Dev deps: `package.json` → `devDependencies`
> - Node/npm: `.nvmrc` (fixado) e `package.json` → `engines` (range)
>
> Este documento **explica o porquê** de cada versão. Não fixa nada —
> fixar é responsabilidade do `package.json` e do `.nvmrc`.

---

## Runtime

| Tecnologia  |     Versão | Motivo                                                         |
| ----------- | ---------: | -------------------------------------------------------------- |
| Next.js     |     16.4.6 | Versão estável atual                                           |
| React       |     19.3.1 | Versão estável atual, compatível com Next.js                   |
| React DOM   |     19.3.1 | Deve coincidir com React                                       |
| **js-yaml** | **^4.1.0** | Parsing de frontmatter YAML em `lib/*.ts`. **Ver nota abaixo** |

**Nota sobre `js-yaml`:** o `package.json` declara `^5.5.0`, que **não existe
no registry público**. A linha 4.x é a atual. Corrigir antes do próximo
`npm install` limpo. As `@types/js-yaml` em `devDependencies` são 4.x — outra
indicação de que a runtime deve ser 4.x.

**Nota sobre `react-markdown`:** não está em `dependencies`. `MarkdownContent`
precisa de uma biblioteca de renderização — `react-markdown` + `remark-gfm` é
a opção recomendada (ver `DECISOES-TECNICAS.md` §1.3). A adicionar.

## Ferramentas de desenvolvimento

| Tecnologia           |                    Versão | Motivo                                                              |
| -------------------- | ------------------------: | ------------------------------------------------------------------- |
| TypeScript           |                     5.9.2 | Última linha estável suportada pelo `typescript-eslint` incluído    |
| ESLint               |                    9.39.4 | Evita avisos de peer deps dos plugins; mantém suporte atual         |
| `eslint-config-next` |                    16.4.6 | Acompanha o Next.js                                                 |
| `@types/*`           | (compatíveis com runtime) | `@types/react`, `@types/react-dom`, `@types/node`, `@types/js-yaml` |

## Runtime de execução (`.nvmrc` + `engines`)

| Tecnologia | Fixado (`.nvmrc`) | Range (`engines`) |
| ---------- | ----------------: | ----------------- |
| Node.js    |           24.14.0 | `>=24.14.0 <27`   |
| npm        |            10.9.4 | `>=10.9.4 <12`    |

Node 24 está em **Maintenance LTS** desde outubro de 2026. Para contribuidores
que ainda não têm Node 24, o range permite instalar sem erro — mas a CI deve
usar `.nvmrc`.

## Planeadas (não presentes ainda)

A adicionar em 0.5.2, ver `ROADMAP.md` → "Próximo":

- `react-markdown`, `remark-gfm` — renderização de conteúdo (ver §1.3)
- `vitest`, `@vitest/coverage-v8` — testes
- `prettier` — formatação
- `husky`, `lint-staged` — git hooks

## Regra de compatibilidade

A versão numericamente mais recente **não** é usada se ainda não for suportada
pelo conjunto de ferramentas.

**Histórico:**

- TypeScript 7.0 foi considerado e rejeitado — o `typescript-eslint` incluído
  no `eslint-config-next` ainda não o suporta. Mantido em 5.9.2.
- Node 25+ rejeitado — `engines` limita a `<27`, mas CI deve fixar via `.nvmrc`.

## Atualizações futuras

1. Criar `chore/atualizar-dependencias`.
2. Atualizar **um grupo de cada vez** (runtime / dev / tooling).
3. Rever `package-lock.json`.
4. `npm run check` antes de integrar.
5. Se a atualização for minor ou major, atualizar esta tabela e adicionar
   entrada em `docs/atualizacoes/` (ver `BOAS-PRATICAS-DE-CODIGO.md` §9).

---

**Fim do documento.**
