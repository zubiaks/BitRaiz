# Boas Práticas de Código

**Versão:** 1.0
**Última atualização:** 2026-12-11
**Responsável:** Zubiaks

> **Âmbito:** regras de código (commits, testes, cabeçalhos, segredos, imports,
> CSS, atualizações, deprecação). Para princípios de projeto (arquitetura,
> conteúdo, legal, privacidade, acessibilidade, dados), ver
> [`PRINCIPIOS.md`](./PRINCIPIOS.md).

---

## 1. Cabeçalho de ficheiro

Todo o `.ts` e `.tsx` em `lib/`, `components/` e `app/` começa com:

```ts
/**
 * BitRaiz
 *
 * Responsabilidade:
 * Dependências:
 * Utilizado por:
 */

 Três linhas preenchidas, não o template vazio. Se «Utilizado por» for «ninguém
ainda», o ficheiro é código morto — ver PRINCIPIOS.md §1.

2. Nomes e estrutura
Ficheiros em kebab-case (loader-utils.ts, site-header.tsx).

Componentes em PascalCase (SiteHeader), no ficheiro que o exporta.

Funções em camelCase (getWikiArticle, normalise).

Tipos e interfaces em PascalCase, sem prefixo I (WikiArticle, não
IWikiArticle).

Booleanos com is/has/can (isPublished, hasSession, canManage).

Um ficheiro = um propósito. Se o nome precisa de "e" para o descrever,
divide (PRINCIPIOS.md §1).

3. Erros e falhas
Em lib/, erros de programação são throw new Error(...) com mensagem em
pt-PT.

Em rotas de API, erros previsíveis devolvem
NextResponse.json({ error }, { status }); erros inesperados deixam o
error.tsx apanhar.

app/error.tsx mostra o digest, não a stack. A página de erro não expõe
detalhes internos.

Nunca usar console.log em produção. console.error e console.warn só
quando o erro é visível no log da Vercel.

Promessas: await explícito, sem .then em série. try/catch só em
fronteiras (scripts/, app/api/, loaders).

4. server-only e a fronteira servidor/cliente
Tudo o que lê content/, process.env ou uma base de dados importa
server-only no topo. Se um componente cliente importar por acidente, o
build falha — é o que se quer.

Componentes de components/ que precisam de estado ou eventos marcam-se com
"use client" no topo. Componentes sem estado ficam servidor por omissão.

lib/ não importa de components/ nem de app/. É o sentido único de
dependência (GUIA-ESTRUTURA-DE-PASTAS.md §6).

5. Testes
O que testar:

lib/*.test.ts — lógica pura.

lib/**/*.test.ts — stores, contra o contrato (não contra a implementação).

tests/ — o que é transversal (frontmatter, links, conteúdo).

O que não testar: JSX renderizado. A acessibilidade é verificada por
check:a11y; o comportamento visual, por inspeção humana.

Cada teste tem um nome que descreve o comportamento, não a implementação:
"recusa contribuição com email inválido", não "testa normalise".

npm test corre vitest run. npm run check corre vitest run também. Os
dois têm de passar antes de git push.

6. CSS Modules
Um ficheiro .module.css por componente/página, ao lado do .tsx com o
mesmo nome base.

globals.css só para tokens (--color-*, --space-*), reset e utilitários
transversais. temas.css só para os blocos de tema (claro/escuro, contraste,
forced-colors).

Nomes de classes em camelCase (styles.sectionTitle), não kebab-case
nem BEM.

:global() só em globals.css e temas.css. Para estilizar Markdown
renderizado, o contentor .content em MarkdownContent.module.css é o
sítio.

7. Imports e ordem
Ordem fixa dentro de cada bloco de imports, separada por linha em branco:

node: builtins

Dependências externas (next, react, js-yaml)

Alias internos (@/lib/..., @/components/...)

Relativos (./foo)

Imports de tipos usam import type (import type { WikiArticle } from "@/lib/wiki").
Imports não usados são removidos antes de commitar — o ESLint apanha, mas o
hábito é remover antes de correr.

8. Commits e hooks
Conventional Commits: feat(scope):, fix(scope):, docs(scope):,
chore(scope):, style(scope):, test(scope):, refactor(scope):.

Mensagem em pt-PT, imperativa, ≤ 72 caracteres no assunto.

Um commit = um assunto. Se a descrição precisa de "e", é dois commits.

git --no-pager diff <ficheiro> antes de git add. Se vazio, não foi
editado — parar e editar.

npm run check:fast antes de commitar (corre no pre-commit via Husky +
lint-staged; se falhar, o commit não acontece).

npm run check antes de git push — o CI falha se não passar, e um CI
vermelho esconde o próximo problema.

Se o pre-commit falha: ler o erro. Se é do check:manifest, correr
npm run manifest e voltar a tentar. Nunca usar --no-verify.

git push (nunca em main).

9. Atualizações de versões e docs/atualizacoes/
Runtime e dev deps: ver VERSOES-TECNICAS.md §7.

Uma atualização minor ou major não obriga a nota em
docs/atualizacoes/ — só as que mudam o contrato público (rotas removidas ou
renomeadas, frontmatter alterado, URLs reestruturados, migração de BD). Ver
DECISOES-TECNICAS.md §7 e PRINCIPIOS.md §2.

package.json e package-lock.json são commitados juntos. Nunca commitar um
sem o outro.

Antes de integrar uma atualização de deps, correr npm install limpo numa
branch: o package-lock.json regenerado tem de ser o mesmo.

npm audit antes e depois. Vulnerabilidades em devDependencies não
bloqueiam o lançamento; em dependencies, bloqueiam.

10. Deprecação de decisões técnicas
Uma decisão técnica que muda não se reescreve — substitui-se com um ADR
novo em docs/tecnico/DECISOES-ARQUITETURA.md, que marca o anterior como
substituída por ADR-NNN.

Uma funcionalidade que sai não se apaga em silêncio — o CHANGELOG.md nota a
remoção, e o ROADMAP.md diz o que fica no lugar.

Um ficheiro vazio apaga-se, com as referências removidas na mesma alteração
(PRINCIPIOS.md §1).

Um tipo ou contrato que deixa de ser usado: apaga-se. Se um dia for preciso,
volta do Git — não se guarda "por precaução".

Documentos em docs/ não se apagam para "limpar" — ou se substituem por
um novo (ADR, revisão), ou se mantêm como histórico (docs/atualizacoes/).

```
