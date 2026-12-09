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
de `server-only` em `tests/stubs/server-only.ts`, mapeado no `vitest.config.ts`.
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

## Como se adiciona um ADR

1. Numera a seguir ao último.
2. Escreve **decisão**, **porquê**, **o que se aceita perder**, **como se
   reverte**.
3. Se substitui um anterior, marca-o `substituída por ADR-NNN` em vez de o
   apagar.
