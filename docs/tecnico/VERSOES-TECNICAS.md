# Versões Técnicas

**Versão do doc:** 3.0
**Última atualização:** 2026-12-11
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
| `js-yaml`                  | `^4.1.0`                    | Parsing de frontmatter YAML em `lib/*.ts`.                           |

**Nota sobre `js-yaml`.** O `package.json` declarou em tempos `^5.5.0`, uma
versão que **nunca existiu no registry público**. Foi corrigido para `^4.1.0`
— a linha 4.x é a atual. As `@types/js-yaml` em `devDependencies` são 4.x,
coerentes com a runtime. Se voltar a aparecer `^5.5.0` no `package.json`, é
regressão: `npm install` falha.

## 2. Base de dados e autenticação (opcionais)

Estas dependências existem no `package.json` mas **só são usadas quando as
variáveis de ambiente correspondentes estão definidas**. Sem elas, a
plataforma opera no Anel 1 (ver `DECISOES-TECNICAS.md` §1.5 e §1.6).

| Tecnologia   | Versão (ver `package.json`) | Motivo                                                                                                     |
| ------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `pg`         | 8.23.1                      | Cliente PostgreSQL para contribuições, contas, favoritos e espaços. Só ativo com `COMMUNITY_DATABASE_URL`. |
| OAuth GitHub | (sem dep — protocolo HTTP)  | PKCE S256 para entrar com GitHub. Só ativo com `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET`.                |

## 3. Ferramentas de desenvolvimento

| Tecnologia           | Versão (ver `package.json`) | Motivo                                                               |
| -------------------- | --------------------------- | -------------------------------------------------------------------- |
| TypeScript           | 5.9.2                       | Última linha estável suportada pelo `typescript-eslint` incluído.    |
| ESLint               | 9.39.4                      | Evita avisos de peer deps dos plugins; mantém suporte atual.         |
| `eslint-config-next` | 16.5.1                      | Acompanha o Next.js.                                                 |
| `vitest`             | 4.1.12                      | Testes (556 testes, 24 ficheiros). Corre dentro de `npm run check`.  |
| `husky`              | linha estável               | Hook de pré-commit: `check:fast` + `manifest`.                       |
| `lint-staged`        | linha estável               | Só valida os ficheiros em staging.                                   |
| `sharp`              | linha estável               | Conversão de ícones (OG, favicon) em `scripts/generate-assets.mjs`.  |
| `png-to-ico`         | linha estável               | Geração do `favicon.ico` multi-tamanho.                              |
| `@types/*`           | compatíveis com runtime     | `@types/react`, `@types/react-dom`, `@types/node`, `@types/js-yaml`. |

**Nota sobre `vitest` e vulnerabilidades.** Em 2026-12-11, o projeto passou
para `vitest` e `@vitest/coverage-v8` 4.1.12. Esta atualização corrige as
vulnerabilidades de desenvolvimento encontradas nas cadeias `vite`,
`tinypool`, `esbuild` e `glob`. O estado atual deve ser confirmado com
`npm audit`; não deve ser usado `npm audit fix --force` sem rever o salto
de versões e executar a suite completa.

## 4. Runtime de execução (`.nvmrc` + `engines`)

| Tecnologia | Fixado (`.nvmrc`) | Range (`engines`) |
| ---------- | ----------------: | ----------------- |
| Node.js    |           24.14.0 | `>=24.14.0 <27`   |
| npm        |            10.9.4 | `>=10.9.4 <12`    |

Node 24 está em **Maintenance LTS** desde outubro de 2026. O range permite
instalar sem erro a quem ainda não tem a versão fixada — mas a CI deve usar
`.nvmrc`.

**Nota sobre ambientes locais.** Um ambiente com Node 26.x e npm 11.x está
dentro do range (`<27` e `<12`) e não bloqueia. Mas o CI fixa 24.14.0 /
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
  no `eslint-config-next` ainda não o suporta. Mantido em 5.9.2.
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
