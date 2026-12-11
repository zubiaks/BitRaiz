# Decisões de arquitetura (ADR)

Registo curto das decisões que condicionam o futuro. Cada uma diz **o que se
decidiu**, **porquê**, e **o que teria de mudar** para a reverter. Não é
documentação do código: é a memória do raciocínio.

Formato: `ADR-NNN · título · estado · data`.

Estados: `aceite`, `substituída por ADR-NNN`, `em avaliação`.

---

## ADR-001 · Estático sem base de dados

**Estado:** aceite · 2026-12-09 (consolidada em 0.6.0)

**Decisão.** Todo o conteúdo vive em Markdown com frontmatter e é compilado em
tempo de build. Não há contas, não há sessões, não há dados de utilizador
guardados.

**Porquê.** Um site que não corre código de utilizador não pode ser atacado por
ele. Não há RGPD a gerir, não há base de dados para manter, não há backups para
testar. Uma página estática em CDN é o que de mais barato e rápido existe.

**Consequência que se aceita.** A contribuição da comunidade não é instantânea:
passa por revisão humana.

**Como se reverte.** Não se reverte em bloco. Abre-se por partes, com ADRs
próprios: primeiro persistência (ADR-004), depois perfis, depois discussão.
Cada passo é independente e reversível.

---

## ADR-002 · O conteúdo é a fonte da verdade, o código é o leitor

**Estado:** aceite · 2026-12-09

**Decisão.** Nenhuma página tem conteúdo escrito no TSX. Tudo vem de
`content/` através de um loader em `lib/`, que valida o frontmatter e falha o
build se algo estiver errado.

**Porquê.** Mudar um artigo não deve obrigar a tocar em código. E um erro de
frontmatter deve quebrar o build, não produzir uma página meio renderizada.

**Para o futuro.** Quando houver contribuições diretas (PRs, CMS, API), o
formato não muda — muda apenas quem escreve o ficheiro. O loader é o contrato.

---

## ADR-003 · Os testes leem ficheiros, não importam loaders

**Estado:** aceite · 2026-12-09 · **revisão parcial em 0.6.0**

**Decisão.** Os testes de conteúdo leem os ficheiros diretamente
(`tests/content-fixtures.ts`) porque os loaders importam `server-only`, que não
existe fora do bundler do Next.

**Revisão 0.6.0.** Em vez de duplicar lógica nos testes, passou a haver um stub
de `server-only` em `tests/stubs/server-only.ts`, mapeado no `vitest.config.mts`.
Os testes de `lib/contributions.ts` importam o módulo real.

**Para o futuro.** O objetivo é acabar com a duplicação: cada loader deve ser
testável diretamente. O stub já resolve o obstáculo técnico; falta migrar os
testes de conteúdo existentes.

---

## ADR-004 · Persistência da comunidade (em avaliação)

**Estado:** em avaliação · 2026-12-09

**Problema.** Na Vercel o sistema de ficheiros é só de leitura. O formulário de
`/contribuir` valida e responde, mas o registo não persiste em produção.

**Restrição de desenho.** A escolha tem de servir o passo seguinte — contas e
discussão — sem obrigar a reescrever o formulário nem o mural.

**Opções, por ordem de reversibilidade:**

| Opção                                               | Reversível?                | Serve contas? | Custo                     |
| --------------------------------------------------- | -------------------------- | ------------- | ------------------------- |
| Serviço de formulários de terceiros                 | Sim, é só um endpoint      | Não           | Subprocessador no RGPD    |
| Vercel KV / Turso (SQLite gerido)                   | Sim, é uma camada de dados | **Sim**       | Primeira infra com estado |
| Manter só e-mail e retirar o formulário de produção | Sim                        | Não           | Nenhum                    |

**Critério de decisão.** Se a comunidade crescer, o destino é uma base de
dados. Um serviço de formulários resolve hoje e não serve amanhã — por isso só
faz sentido como ponte de semanas, não como solução.

**A decidir quando:** houver as primeiras contribuições reais em produção. Não
antes: sem utilizadores, a escolha é especulação.

---

## ADR-005 · Uma camada de dados, não uma base de dados espalhada

**Estado:** aceite como princípio · 2026-12-09

**Decisão.** Quando a persistência existir, toda a leitura e escrita passa por
`lib/`. Nenhum componente, página ou rota fala diretamente com o
armazenamento.

**Porquê.** É o que permite trocar o armazenamento (ficheiro → KV → Postgres)
sem tocar na interface. Hoje já é assim: `lib/contributions.ts` é a única porta
para `content/contribuicoes.json`, e `app/api/contribuicoes/route.ts` só chama
`normalise()`.

**Para o futuro.** A assinatura pública — `getContributions`,
`getAcceptedContributions`, `getContributionStats`, `normalise`, `toPublic` —
deve sobreviver à mudança de armazenamento. Se um dia precisar de mudar, é
sinal de que a abstração estava errada.

---

## ADR-006 · A revisão é humana, e é uma funcionalidade

**Estado:** aceite · 2026-12-09

**Decisão.** Nada entra no mural sem `status: "Aceite"` definido por uma
pessoa.

**Porquê.** Uma plataforma técnica com conteúdo errado perde a única coisa que
oferece: confiança. A moderação automática filtra spam; não distingue uma
explicação errada de uma certa.

**Para o futuro.** Quando o volume o justificar, o passo não é automatizar a
aceitação — é construir uma fila de revisão (ver ADR-007) que torne o trabalho
humano rápido. Automatizar a rejeição de spam é aceitável; automatizar a
aceitação nunca.

---

## ADR-007 · Ferramentas locais antes de infraestrutura

**Estado:** aceite como princípio · 2026-12-09

**Decisão.** Antes de adicionar um serviço, um painel ou um backend, esgotar o
que se faz com um script local e um ficheiro.

**Porquê.** Cada serviço novo é uma dependência que envelhece, uma conta para
manter e uma superfície para proteger. Um script de 80 linhas que corre no
computador do mantenedor resolve o mesmo problema durante meses.

**Aplicação imediata.** A revisão de contribuições deve começar por um
`npm run revisao` local (lista as `Nova`, aceita ou arquiva com um comando), não
por um painel web.

---

## ADR-008 · Acessibilidade e SEO são verificados, não prometidos

**Estado:** aceite · 2026-12-09

**Decisão.** `check:a11y` corre dentro de `npm run check` e falha o processo.
O sitemap é gerado a partir do conteúdo real.

**Porquê.** Regras escritas num documento degradam-se em silêncio. Regras que
quebram o build, não.

**Para o futuro.** Quando houver discussão comunitária, as mesmas regras
aplicam-se ao conteúdo gerado por utilizadores: se o formulário permitir
Markdown, tem de passar por uma allowlist.

---

## ADR-009 · Contrato de armazenamento antes da base de dados

**Estado:** aceite · 2026-12-09 · implementado em 0.7.0

**Decisão.** A comunidade fala com uma interface (`ContributionStore`), não
com um ficheiro nem com SQL. A fábrica em `lib/community/index.ts` escolhe a
implementação; hoje devolve sempre a de ficheiro.

**Porquê.** Escrever a base de dados primeiro obrigaria a reescrever as
páginas, a rota e o script de revisão no dia da migração. Com o contrato, a
migração é **um ficheiro novo e uma linha na fábrica**.

**O que se aceita perder.** Uma indireção: quem lê o código tem de saltar da
página para `lib/community/` para perceber onde os dados estão.

**Como se prova que está certo.** `lib/community/store.test.ts` corre contra a
fábrica, não contra a implementação. Quando entrar o Postgres, os mesmos testes
têm de passar sem alterações.

---

## ADR-010 · Validação separada do armazenamento

**Estado:** aceite · 2026-12-09 · implementado em 0.7.0

**Decisão.** `lib/contributions.ts` só tem tipos e validação. Não lê, não
escreve, não importa `server-only`. Ler e escrever é `lib/community/`.

**Porquê.** A validação é usada em três sítios — na API, no armazenamento e nos
testes — e duplicá-la seria a primeira coisa a divergir. E, sem `server-only`,
o módulo passa a ser testável diretamente.

**Para o futuro.** Se um dia houver validação partilhada com o browser (para
avisar antes de enviar), este ficheiro já pode ser importado dos dois lados.

---

## ADR-011 · Postgres para os dados da comunidade

**Estado:** aceite como destino · 2026-12-09 · detalhe em
[VISAO-COMUNIDADE.md](./VISAO-COMUNIDADE.md)

**Decisão.** Quando a persistência for real, é Postgres (Neon ou Supabase), não
KV nem ficheiro remoto.

**Porquê.** As relações são reais: utilizador → favoritos → recurso, utilizador
→ projetos. Um armazenamento de chave-valor obrigaria a manter índices à mão.
E de Postgres não se migra para trás — mas também não é preciso.

**O que se aceita perder.** Um serviço a manter, com backups e um subprocessador
novo no RGPD.

---

## ADR-012 · Identidade por OAuth, nunca passwords caseiras

**Estado:** aceite · 2026-12-09

**Decisão.** Contas entram por OAuth (GitHub primeiro). E-mail e password só se
houver uma razão forte, e nesse caso com uma biblioteca auditada.

**Porquê.** Guardar passwords exige hash correto, política de força, reset
seguro, verificação de e-mail e proteção contra enumeração. É onde os projetos
pequenos se afundam. Numa plataforma de informática, o GitHub é a identidade
natural de quem partilha projetos.

**O que se aceita perder.** Dependência de um terceiro no caminho de entrada, e
quem não tem GitHub fica de fora — até existir uma segunda via.

---

## ADR-013 · Favoritos privados por omissão

**Estado:** aceite · 2026-12-09

**Decisão.** Uma lista de favoritos não é pública a não ser que o utilizador a
torne pública.

**Porquê.** Uma lista pública de interesses é uma declaração que ninguém pediu
para fazer. O favorito serve para voltar a algo, não para exibir.

**Para o futuro.** O mesmo modelo (`favourites(user_id, kind, slug)`) serve
artigos, laboratórios, recursos e projetos. Coisas novas entram como um `kind`
novo, não como uma tabela nova.

---

## ADR-014 · Uma camada SQL própria, e um motor em memória para a testar

**Estado:** aceite · 2026-12-09

**Decisão.** Nenhum ficheiro do projeto importa `pg` a não ser
`lib/db/postgres.ts`. Tudo o resto fala com a interface `Dialect` — três
métodos: `query`, `transaction`, `close`. As migrações são código TypeScript
versionado, não ficheiros `.sql` lidos do disco. E existe uma segunda
implementação de `Dialect`, em memória, que os testes usam.

**Porquê.** Três problemas resolvidos de uma vez:

1. **Testar SQL sem servidor.** Sem isto, a primeira vez que o esquema corria
   seria em produção, e um erro de sintaxe aparecia no ar. Com o motor em
   memória, as migrações correm na CI como tudo o resto.
2. **Provar a troca de armazenamento.** Os testes de contrato das contribuições
   correm contra **as duas** implementações e exigem o mesmo comportamento. É
   isso que faz o Postgres entrar sem confiança cega.
3. **Não ficar preso ao Postgres.** Se um dia for preciso outro motor, é um
   ficheiro novo — não uma revisão de todos os adaptadores.

**O que se aceita perder.** O motor em memória entende um subconjunto de SQL:
`create table`, `create index`, `insert`, `select` com `where`/`order
by`/`count`, `update`, `delete`. Sem `join`, sem subconsultas, sem funções. O
que não entende **falha**, em vez de devolver linhas a mais — mas não substitui
um teste contra Postgres real, que ainda falta.

**Como se reverte.** Apagar `lib/db/memory.ts` e passar as migrações a ficheiros
`.sql` lidos do disco. As migrações em si não mudam.

---

## ADR-015 · Sessões em tabela, PKCE e `state` com cookie de rascunho

**Estado:** aceite · 2026-12-09

**Decisão.** A entrada faz-se por OAuth do GitHub com PKCE (S256) e um `state`
verificado contra uma cookie `httpOnly` que guarda também o `code_verifier`. A
sessão é um token opaco de 32 bytes em tabela (`sessions`), não um JWT.

**Porquê três coisas e não uma:**

1. **PKCE mesmo com `client_secret`.** Um código de autorização interceptado
   (logs, referrer, histórico) serviria para entrar. Com PKCE, o código só
   troca por sessão se quem o troca tiver o `verifier` que originou o pedido.
2. **`state` **e** cookie de rascunho.** O `state` sozinho não liga o callback
   ao browser que o pediu. O rascunho na cookie é o que liga — e o que permite
   guardar o `verifier` sem o pôr no URL.
3. **Sessão em tabela.** Um JWT não se revoga. Com `sessions`, "terminar sessão
   em todo o lado" é um `delete`, e um token roubado morre quando o dono o
   apaga.

**O que se aceita perder.** Cada pedido autenticado faz uma leitura à base de
dados. Num sítio deste tamanho é irrelevante; num sítio grande seria um cache a
acrescentar.

**Como se reverte.** Trocar `PostgresAuthStore` por outra implementação de
`AuthStore` (o contrato é de cinco métodos) e, se for essa a decisão, emitir um
JWT em `startSession`. As rotas e as páginas não mudam.

---

## ADR-016 — O manifesto de ficheiros verifica-se, não se confia

**Estado:** aceite · 2026-12-09

**Decisão.** `MANIFESTO-DE-FICHEIROS.txt` passa a ser verificado em
`check:fast` (`npm run check:manifest`). O gerador ganhou um modo `--check`
que não escreve: compara o manifesto com o filesystem e sai com 1 se
divergirem, dizendo o que falta e o que sobra. O hook de pré-commit continua a
regenerá-lo — o verificador não escreve nada.

**Porquê.** O manifesto estava desatualizado desde antes da 0.11.0: faltavam
as rotas de conta, de favoritos e de espaços, e ainda listava
`components/ui/`, apagado na 0.17.0. Um ficheiro que se diz «gerado» e que
ninguém verifica é um ficheiro que mente. O `precommit` regenerava-o, mas os
commits passam com `core.hooksPath=/dev/null` — e é assim que ele escapou.

**O que se aceita perder.** Um passo a mais em `check:fast`, que corre em
cada verificação e no CI. Se o manifesto divergir, o erro é do commit, não de
quem o lê: `npm run manifest` resolve.

**Como se reverte.** Tirar `&& npm run check:manifest` de `check:fast`. O
`--check` fica inofensivo.

---

## Como se adiciona um ADR

1. Numera a seguir ao último.
2. Escreve **decisão**, **porquê**, **o que se aceita perder**, **como se
   reverte**.
3. Se substitui um anterior, marca-o `substituída por ADR-NNN` em vez de o
   apagar.
