# Comunidade — como contribuir e como a plataforma se molda

**Última revisão:** 2026-12-09 · versão 1.0

A BitRaiz começou por ser um sítio estático: sem base de dados, sem contas,
sem sessões. Isso continua a ser verdade para o **conteúdo editorial** — a
wiki, os recursos, os laboratórios e os projetos leem-se sem conta nenhuma.

A partir da v0.11.0 somou-se uma **camada opcional de contas**, e a partir
da v0.15.0 uma **camada de espaços fechados**. Ambas ficam desligadas se as
variáveis de ambiente correspondentes não estiverem definidas. Este documento
descreve as três camadas e o que cada uma permite.

---

## 1. As três camadas

```
┌──────────────────────────────────────────────────────────────┐
│  ANEL 1 · Público — sem conta                                │
│  Wiki · Recursos · Laboratórios · Projetos · Mural           │
│  Estático, em CDN. Nada muda em relação à v0.6.0.            │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│  ANEL 2 · Inscritos — conta OAuth GitHub (opcional)          │
│  Favoritos na conta · Perfil · Apagar conta                  │
│  Sem conta, tudo continua a funcionar no browser.            │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│  ANEL 3 · Turma — conta + convite (opcional)                 │
│  Espaços fechados: materiais e entregas                      │
│  Invisível fora do grupo. Nenhum resultado no Google.        │
└──────────────────────────────────────────────────────────────┘
```

A regra que protege tudo: **cada camada é opcional e desligável**. Sem
`COMMUNITY_DATABASE_URL` e sem chaves OAuth, a plataforma é o que era em
v0.6.0: contribuições sem conta, revisão humana, estado pessoal no browser.

### O que se ganha em cada camada

| Camada | O que acrescenta                                                 | O que exige                           |
| ------ | ---------------------------------------------------------------- | ------------------------------------- |
| 1      | Ler, pesquisar, guardar no browser, contribuir                   | Nada                                  |
| 2      | Favoritos sincronizados entre dispositivos, perfil, apagar conta | Conta OAuth GitHub + BD               |
| 3      | Materiais e entregas de um grupo fechado                         | Convite do responsável do espaço + BD |

### O que continua a não existir

**Mensagens privadas, fórum, níveis e recompensas.** Não têm data e não são
necessários para nada do que existe. A condição para abrir discussão
comunitária está na secção 6.

---

## 2. Anel 1 — contribuição sem conta

O canal original, e continua a ser o principal. A wiki corrige-se com
contribuições que passam por revisão humana; quem contribui não precisa de
conta nenhuma.

```
   Leitor                     Plataforma                  Mantenedor
     │                            │                          │
     │  /contribuir (form)        │                          │
     ├───────────────────────────>│  valida e responde       │
     │                            │                          │
     │  API /api/contribuicoes    │  → content/contribuicoes.json (dev)
     │                            │  → Postgres (se BD configurada)
     │                            │  → resposta persisted:false (sem BD)
     │                            │                          │
     │                            │  revisão manual <────────┤
     │                            │                          │
     │                            │  status: Aceite          │
     │  /contribuir/mural  <──────┤  entra no próximo build  │
     │                            │                          │
```

**O que o leitor ganha:** um canal direto, sem registo, sem password, sem
recolha de dados de navegação.

**O que o mantenedor ganha:** controlo total sobre o que é publicado. Nada
aparece no mural sem passar por `status: "Aceite"`.

**O que se perde:** publicação instantânea. Entre o envio e a publicação há
uma revisão humana. Para uma plataforma técnica, isso é uma vantagem.

### Como uma contribuição entra no site

Em desenvolvimento, a rota escreve em `content/contribuicoes.json`. Com
`COMMUNITY_DATABASE_URL` definida, escreve em Postgres — o comportamento é
o mesmo. Sem BD em produção, responde `persisted: false` e a mensagem diz ao
utilizador para enviar também por e-mail.

A forma do registo (ficheiro JSON):

```json
{
  "version": 1,
  "contributions": [
    {
      "id": "m5x2a1-9f3k2p",
      "type": "erro",
      "status": "Nova",
      "author": "Ana",
      "email": "ana@example.com",
      "target": "/wiki/linux/permissoes-linux",
      "title": "O comando chmod falha em WSL",
      "body": "Ao correr chmod 755 num ficheiro montado, o WSL devolve um erro.",
      "createdAt": "2026-12-09",
      "reviewedAt": ""
    }
  ]
}
```

### Revisão

Para aceitar uma contribuição, o mantenedor muda dois campos:

```diff
-  "status": "Nova",
+  "status": "Aceite",
-  "reviewedAt": ""
+  "reviewedAt": "2026-12-10"
```

Um `npm run check` e um `push` publicam-na no mural. Para contribuições em
Postgres, o `npm run revisao` continua a funcionar sobre a mesma camada de
dados.

### Estados

| Estado      | Aparece no mural | Significado                                            |
| ----------- | ---------------- | ------------------------------------------------------ |
| `Nova`      | Não              | Recebida, ainda não lida                               |
| `Aceite`    | Sim              | Revista e publicada                                    |
| `Arquivada` | Não              | Fora de âmbito, duplicada ou sem informação suficiente |

Não existe estado público de rejeição.

### Proteções

- **Rate limit:** 3 envios por minuto por IP, em memória do processo.
- **Honeypot:** um campo `website` escondido fora do ecrã. Se vier
  preenchido, a resposta é `200 ok` sem guardar nada.
- **Validação de tipos:** tudo o que entra é `unknown` até passar por
  `normalise()`.

---

## 3. Anel 2 — contas opcionais

A partir da v0.11.0. A entrada é por **OAuth GitHub** (PKCE S256, `state`
com cookie de rascunho), sem passwords. As sessões ficam numa tabela, não
num JWT — revogam-se.

A regra de ouro: **a conta é opcional**. Sem `COMMUNITY_DATABASE_URL` e sem
chaves OAuth no servidor, `/entrar` diz «não disponível» e todo o resto do
sítio funciona exatamente igual.

### O que a conta dá

| Funcionalidade  | Sem conta        | Com conta                           |
| --------------- | ---------------- | ----------------------------------- |
| Favoritos       | Browser          | Browser **e/ou** conta              |
| Histórico       | Browser          | Browser                             |
| Preferências    | Browser          | Browser                             |
| Apagar os dados | Botão no browser | Botão no browser **e** apagar conta |

**O que não muda:** o estado pessoal continua a viver **por omissão** no
browser. Quem entra pode copiar os favoritos para a conta com um botão em
`/meu-espaco` — a cópia é idempotente e nunca apaga nada do browser. É o
que faz sentido ver ao entrar noutro computador.

### Apagar a conta (v0.14.0)

`/api/auth/apagar` + `on delete cascade`. Sessões revogadas, favoritos da
conta apagados, contribuições aceites passam a `Membro eliminado` (a
política de privacidade §16 diz exatamente o que fica e o que sai).

---

## 4. Anel 3 — espaços fechados (v0.15.0)

A partir da v0.15.0. Grupos fechados por convite, para turmas e projetos
coletivos. Documentação técnica em
[`tecnico/ESPACOS.md`](./tecnico/ESPACOS.md); o Regulamento já os definia
desde a v1.0 (artigos 14 e 15).

A regra do Regulamento artigo 14.9: **os controlos de acesso aplicam-se no
servidor e na base de dados, não só na interface.**

### O que um espaço contém

- Materiais submetidos pelos membros (`/api/espacos/materiais`)
- Identidade do espaço e lista de membros visível **só** dentro
- Convites individuais, revogáveis, com validade

### O que um espaço **não** faz

- Não aparece em pesquisa pública, sitemap, feeds, perfis ou motores de
  busca (`noindex`, resposta genérica em 404)
- Não tem conversa/mensagens — materiais e entregas, não discussão
- Não gera XP nem distintivos que revelem o grupo

### Gestão local

`npm run espaco` (`scripts/espaco.mjs`) — criar espaço, convidar, listar
membros, sem interface web.

---

## 5. Privacidade — três camadas, três tratamentos

| Camada | Onde vive o dado                               | Quem o vê                      |
| ------ | ---------------------------------------------- | ------------------------------ |
| 1      | `content/contribuicoes.json` (dev) ou Postgres | Mantenedor                     |
| 2      | Postgres (`users`, `sessions`, `favourites`)   | O próprio + mantenedor         |
| 3      | Postgres (tabelas de espaços)                  | Membros do espaço + mantenedor |

**O estado pessoal no browser** (`bitraiz:personal:v1`, `bitraiz:theme`,
`bitraiz-cookie-consent-v1`) nunca sai do browser sem uma ação explícita de
«copiar para a conta» ou «exportar JSON». A plataforma não recebe nada
disso.

**O e-mail** é opcional na contribuição e nunca é publicado. Nas contas,
o e-mail vem do GitHub e não é público.

Isto está alinhado com a [Política de Privacidade](/politica-de-privacidade)
e com a [Política de Cookies](/politica-de-cookies) v1.3.

---

## 6. A condição para abrir fórum e PM

Continua a não haver data — há condições:

| Sinal                   | Limiar                                        | O que destrava            |
| ----------------------- | --------------------------------------------- | ------------------------- |
| Perguntas repetidas     | A mesma pergunta 3× sem artigo que a responda | Artigos novos (não fórum) |
| Contribuições recebidas | 10 num mês                                    | Perfis de contribuidor    |
| Tráfego orgânico        | 2 000 visitas/mês                             | Discussão comunitária     |
| Tempo de moderação      | Alguém disponível 2 h/semana                  | Fórum                     |

Nenhum destes sinais tem data. São condições, não um roadmap.

**Porque não agora:** um fórum exige moderação permanente, RGPD a sério e
alguém a ler todos os dias. Um fórum vazio é pior que nenhum — quem chega
não encontra resposta e não volta.

---

## 7. O que continua por fazer

- **Notificação ao contribuidor** — não há resposta automática a uma
  contribuição submetida.
- **Perfis públicos de contribuidor** — só fazem sentido com contribuições
  regulares.
- **Página de erro dedicada** — a contribuição do tipo «erro» ainda não
  identifica automaticamente a página de origem.
- **Fórum / PM** — pela condição da secção 6.

---

## 8. Ficheiros

```
content/contribuicoes.json                  Registo em desenvolvimento
lib/contributions.ts                        Tipos e validação
lib/community/store.ts                      Contrato ContributionStore
lib/community/stores/file-store.ts          Implementação de ficheiro
lib/community/stores/postgres-store.ts      Implementação Postgres
app/api/contribuicoes/route.ts              Recebe envios (POST)
app/contribuir/page.tsx                     Formulário e explicação
app/contribuir/mural/page.tsx               Contribuições aceites
components/community/ContributionForm.tsx   Formulário (client)

lib/auth/                                   OAuth GitHub, sessões
lib/auth/stores/postgres-account.ts         users + sessions
lib/auth/stores/postgres-favourites.ts      favorites (conta)
lib/personal/favourites-api.ts              Favoritos browser ↔ conta
app/api/auth/*                              Entrar, callback, sair, apagar
app/api/favoritos/route.ts                  GET/POST/DELETE
app/entrar/                                 Entrada
app/perfil/                                 Perfil

lib/spaces/                                 Contrato e implementação (Anel 3)
lib/spaces/stores/postgres-spaces.ts        Espaços, membros, materiais
app/api/espacos/entrar/route.ts             Entrar num espaço por convite
app/api/espacos/materiais/route.ts          Submeter material
app/espacos/                                Listagem + detalhe + materiais
scripts/espaco.mjs                          Gestão local (npm run espaco)
docs/tecnico/ESPACOS.md                     Documentação técnica do Anel 3
```
