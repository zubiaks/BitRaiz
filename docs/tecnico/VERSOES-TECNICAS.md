# Versões Técnicas

**Versão do doc:** 3.1
**Última atualização:** 2026-12-12
**Responsável:** Zubiaks

> **Fonte de verdade:**
>
> - Runtime deps: `package.json` → `dependencies`
> - Dev deps: `package.json` → `devDependencies`
> - Node/npm: `.nvmrc` (fixado) e `package.json` → `engines` (range)
>
> Este documento **explica o porquê** de cada versão. Não fixa nada —
> fixar é responsabilidade do `package.json` e do `.nvmrc`. Onde a versão
> exata não acrescenta contexto, diz-se «linha estável» e remete-se para o
> `package.json`.

---

## 1. Runtime

| Tecnologia                 | Versão (ver `package.json`) | Motivo                                                               |
| -------------------------- | --------------------------- | -------------------------------------------------------------------- |
| Next.js                    | 16.5.1                      | Versão estável atual. App Router + Turbopack.                        |
| React                      | 19.3.1                      | Versão estável atual, compatível com Next.js.                        |
| React DOM                  | 19.3.1                      | Deve coincidir com React.                                            |
| `react-markdown`           | linha estável               | Renderização de Markdown em React (não `dangerouslySetInnerHTML`).   |
| `remark-gfm`               | linha estável               | Tabelas, listas de tarefas, autolinks. Acompanha o `react-markdown`. |
| `rehype-slug`              | linha estável               | Gera `id` nos títulos — os links âncora dependem disto.              |
| `rehype-autolink-headings` | linha estável               | Liga os títulos a si próprios; navegação por âncora.                 |
| `js-yaml`                  | `^5.5.1`                    | Parsing de frontmatter YAML em `lib/*.ts`.                           |

## 2. Base de dados e autenticação (opcionais)

Estas dependências existem no `package.json` mas **só são usadas quando as
variáveis de ambiente correspondentes estão definidas**. Sem elas, a
plataforma opera no Anel 1 (ver `DECISOES-TECNICAS.md` §1.5 e §1.6).

| Tecnologia     | Versão (ver `package.json`) | Motivo                                                                                                     |
| -------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `pg`           | 8.23.1                      | Cliente PostgreSQL para contribuições, contas, favoritos e espaços. Só ativo com `COMMUNITY_DATABASE_URL`. |
| `@neon/config` | linha estável               | Configuração de infraestrutura como código (`neon.ts`) para branches Neon.                                 |
| `@neon/env`    | linha estável               | Leitura tipada de variáveis de ambiente declaradas em `neon.ts`.                                           |
| OAuth GitHub   | (sem dep — protocolo HTTP)  | PKCE S256 para entrar com GitHub. Só ativo com `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET`.                |

## 3. Ferramentas de desenvolvimento

| Tecnologia            | Versão (ver `package.json`) | Motivo                                                                       |
| --------------------- | --------------------------- | ---------------------------------------------------------------------------- |
| TypeScript            | 5.9.3                       | Última linha estável suportada pelo `typescript-eslint` incluído.            |
| ESLint                | 10.16.0                     | Linha estável atual.                                                         |
| `eslint-config-next`  | 16.5.1                      | Acompanha o Next.js.                                                         |
| `vitest`              | 5.1.2                       | Testes. Corre dentro de `npm run check`.                                     |
| `@vitest/coverage-v8` | 5.1.2                       | Relatório de cobertura.                                                      |
| `@playwright/test`    | 1.66.0                      | Testes de browser (E2E).                                                     |
| `husky`               | linha estável               | Hook de pré-commit: `check:fast` + `manifest`.                               |
| `lint-staged`         | linha estável               | Só valida os ficheiros em staging.                                           |
| `sharp`               | linha estável               | Conversão de ícones (OG, favicon) em `scripts/generate-assets.mjs`.          |
| `png-to-ico`          | linha estável               | Geração do `favicon.ico` multi-tamanho.                                      |
| `@types/*`            | compatíveis com runtime     | `@types/node` 26.6.11, `@types/react`, `@types/react-dom`, `@types/js-yaml`. |

**Nota sobre `npm audit`.** O `npm audit` está a 0 vulnerabilidades em
produção e em desenvolvimento (confirmado em 2026-12-12). A última
actualização que fechou as vulnerabilidades de desenvolvimento foi para
`vitest`/`@vitest/coverage-v8` 5.1.2. Não usar `npm audit fix --force` sem
rever o salto de versões e correr a suite completa.

## 4. Runtime de execução (`.nvmrc` + `engines`)

| Tecnologia | Fixado (`.nvmrc`) | Range (`engines`) |
| ---------- | ----------------: | ----------------- |
| Node.js    |           24.15.0 | `>=24.15.0 <27`   |
| npm        |            10.9.4 | `>=10.0.0 <12`    |

Node 24 está em **Maintenance LTS** desde outubro de 2026. O range permite
instalar sem erro a quem ainda não tem a versão fixada — mas a CI deve usar
`.nvmrc`.

**Nota sobre ambientes locais.** Um ambiente com Node 26.x e npm 11.x está
dentro do range (`<27` e `<12`) e não bloqueia. Mas o CI fixa 24.15.0 /
10.9.4, e um erro que só apareça numa das versões é um erro de divergência —
sinal de que o `.nvmrc` e o ambiente local devem ser alinhados.

## 5. Variáveis de ambiente

A presença destas variáveis é que decide que anéis da plataforma ficam
ativos. Nenhuma tem valor por omissão em produção — se faltar uma essencial,
o build falha em vez de adivinhar.

| Variável                        | Obrigatória? | O que ativa / impede                                                                          |
| ------------------------------- | :----------: | --------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          |  Sim (prod)  | Base para canónica, sitemap, OG. `lib/site-url.ts` lança erro de build se faltar em produção. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` |     Não      | ID GA4 (`G-…`). Sem ele, o código não carrega nada — estado seguro.                           |
| `COMMUNITY_DATABASE_URL`        |     Não      | Ativa Anel 2 e Anel 3. Sem ela, contribuições em ficheiro e sem contas.                       |
| `DATABASE_URL`                  |     Não      | URL direta (não pooler) do Neon, usada por algumas rotas internas.                            |
| `NEON_BRANCH`                   |     Não      | Nome da branch Neon ativa (ex: `production`).                                                 |
| `NEON_BRANCH_ID`                |     Não      | ID da branch Neon.                                                                            |
| `NEON_AUTH_BASE_URL`            |     Não      | URL base do Neon Auth (quando `auth: true` em `neon.ts`).                                     |
| `NEON_AUTH_JWKS_URL`            |     Não      | URL JWKS do Neon Auth (validação de tokens).                                                  |
| `NEON_DATA_API_URL`             |     Não      | URL da Data API do Neon (quando `dataApi: true` em `neon.ts`).                                |
| `GITHUB_CLIENT_ID`              |     Não      | Par de `COMMUNITY_DATABASE_URL`. Sem ele, `/entrar` diz «não disponível».                     |
| `GITHUB_CLIENT_SECRET`          |     Não      | Idem. Só existe no servidor.                                                                  |

O URL de produção atual é `https://camada-zero-one.vercel.app`. O domínio
`bitraiz.pt` está por registar — a migração será uma alteração de
`NEXT_PUBLIC_SITE_URL` e do callback OAuth, não de código.

## 6. Regra de compatibilidade

A versão numericamente mais recente **não** é usada se ainda não for suportada
pelo conjunto de ferramentas.

**Histórico:**

- TypeScript 7.0 foi considerado e rejeitado — o `typescript-eslint` incluído
  no `eslint-config-next` ainda não o suporta. Mantido em 5.9.3.
- Node 25+ rejeitado — `engines` limita a `<27`, mas CI deve fixar via `.nvmrc`.

## 7. Atualizações futuras

1. Criar `chore/atualizar-dependencias`.
2. Atualizar **um grupo de cada vez** (runtime / dev / tooling / opcionais).
3. Rever `package-lock.json`.
4. `npm run check` antes de integrar.
5. Se a atualização for **minor ou major**, atualizar esta tabela. **Não** é
   obrigatório criar `docs/atualizacoes/<versao>.md` — essa nota só existe
   para mudança de contrato público (ver `DECISOES-TECNICAS.md` §7 e
   `PRINCIPIOS.md` §2).
6. Actualizações de `vitest`/`vite`/`esbuild` são feitas em bloco, com
   `npm audit` antes e depois. Não intercalar com features.

---

**Fim do documento.**
