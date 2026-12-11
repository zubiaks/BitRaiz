# Base de dados — o que existe, onde e porquê

**Estado:** implementada · 2026-12-11 · versão 0.17.0
**Decisão:** [ADR-014](DECISOES-ARQUITETURA.md) · plano completo em
[VISAO-COMUNIDADE.md](VISAO-COMUNIDADE.md)

---

## 1. O que está feito e o que não está

| Peça                                            | Estado | Onde                                                                 |
| ----------------------------------------------- | :----: | -------------------------------------------------------------------- |
| Camada SQL (`Dialect`)                          |   ✅   | `lib/db/dialect.ts`                                                  |
| Migrações versionadas                           |   ✅   | `lib/db/migrations.ts`                                               |
| Corredor de migrações                           |   ✅   | `lib/db/migrate.ts`, `npm run db:migrate`                            |
| Motor em memória para testes                    |   ✅   | `lib/db/memory.ts`                                                   |
| Implementação Postgres                          |   ✅   | `lib/db/postgres.ts`                                                 |
| Contribuições em Postgres                       |   ✅   | `lib/community/stores/postgres-store.ts`                             |
| Esquema de contas, sessões, favoritos, projetos |   ✅   | migração `0001`                                                      |
| **Contas a funcionar** (`/entrar`)              |   ✅   | `lib/auth/`, `app/api/auth/*`, `app/entrar/`, `app/perfil/` (0.11.0) |
| **Favoritos na conta** (`/api/favoritos`)       |   ✅   | `lib/personal/favourites-api.ts`, `app/api/favoritos/route.ts`       |
| **Espaços fechados** (Anel 3)                   |   ✅   | `lib/spaces/`, `app/api/espacos/*`, `app/espacos/` (0.15.0)          |
| **Projetos de utilizador**                      |   ❌   | tabela criada, sem interface                                         |

O esquema de contas existe para que a próxima peça não volte a mexer nas
migrações. As tabelas vazias não custam nada e evitam um segundo `alter table`
no dia em que o OAuth entrar.

---

## 2. Sem base de dados, nada disto é preciso

Esta é a propriedade que interessa manter: **a plataforma continua a funcionar
por inteiro sem `COMMUNITY_DATABASE_URL`.**

- As contribuições ficam em `content/contribuicoes.json` (desenvolvimento) e,
  em produção sem base de dados, a rota responde `persisted: false` e pede
  para enviar também por e-mail.
- O espaço pessoal vive no browser do leitor, como sempre viveu.
  As páginas de conteúdo continuam estáticas.

Com `COMMUNITY_DATABASE_URL` definida, a fábrica
(`lib/community/index.ts`) devolve a implementação Postgres e as contribuições
passam a ser guardadas de verdade, em qualquer ambiente. Nenhuma página muda.

---

## 3. Como ligar

1. Criar um projeto em [Neon](https://neon.tech) ou
   [Supabase](https://supabase.com) e copiar a ligação Postgres.
2. `COMMUNITY_DATABASE_URL=postgres://…` no `.env.local` (local) e nas
   variáveis de ambiente da Vercel (produção).
3. `npm run db:migrate` — aplica o esquema. Seguro de repetir: a segunda vez
   não faz nada.
4. `npm run db:status` — diz o que está aplicado e o que falta.

O script nunca adivinha a base de dados: sem `COMMUNITY_DATABASE_URL` (ou
`DATABASE_URL`) pára e diz porquê. Um script de migração que escolhe sozinho o
destino é um script que um dia migra o destino errado.

---

## 4. As regras que o esquema segue

**Uma migração publicada nunca é editada.** Corrigir uma migração que já correu
deixa duas bases de dados diferentes com o mesmo número, e ninguém sabe qual é
qual. O caminho é uma migração nova.

**Não há `down`.** Reverter esquema em produção perde dados; a decisão de
perder dados não é de um script.

**Cada migração numa transação própria.** Se a terceira falhar, as duas
primeiras ficam aplicadas e a terceira não deixa nada a meio.

**`contributions.id` é `text`, não `uuid`.** Os ids que existem no ficheiro são
do tipo `lq3k9-4f2a1`. Mudá-los partia qualquer link para o mural.

**Datas são `date`, não `timestamptz`.** A interface devolve `YYYY-MM-DD` e a
página formata-a. Guardar hora para depois a deitar fora é uma conversão a
mais para errar.

**O e-mail nunca sai da base de dados numa consulta pública.**
`listAccepted` projeta colunas explícitas em vez de `select *`: um `*` a mais é
como um e-mail acaba publicado.

---

## 5. Porque há um motor SQL em memória

`lib/db/memory.ts` entende o subconjunto de SQL que o projeto usa — `create
table`, `create index`, `insert`, `select` com `where`/`order by`/`count`,
`update`, `delete`. Não é um Postgres de brinquedo, é um **recusador**: o que
não entende, falha com `UnsupportedSqlError` em vez de devolver linhas a mais.

O que isto compra:

- as migrações correm na CI, como tudo o resto — sem servidor, sem segredos;
- os testes de contrato correm contra **as duas** implementações, e é assim que
  se sabe que trocar de armazenamento não muda o comportamento;
- o dia em que o SQL real correr pela primeira vez, já correu mil vezes.

O que isto não substitui: um teste contra um Postgres verdadeiro antes de pôr
em produção. O motor em memória não tem tipos, nem `not null`, nem chaves
estrangeiras a sério.

---

## 6. O que falta

- **Um teste contra Postgres real.** Um serviço no CI (`services: postgres`) a
  correr `npm run db:migrate` e a bateria de contrato. Custa minutos de CI e
  apanha tudo o que o motor em memória não vê.
- **Contas** — `/entrar` com OAuth GitHub (ADR-012).
- **Migração dos dados do ficheiro para a base de dados**, no dia em que houver
  contribuições reais a preservar. Hoje o ficheiro está vazio: não há nada a
  migrar, e por isso não há script de migração de dados.
