# Contas — como funcionam e o que tens de fazer

**Estado:** código pronto · 2026-12-09 · versão 0.11.0
**Decisões:** [ADR-012](DECISOES-ARQUITETURA.md) (OAuth, nunca passwords) e
[ADR-015](DECISOES-ARQUITETURA.md) (sessões em tabela, PKCE)

---

## 1. O que precisas de fazer (uma vez, ~10 minutos)

### 1.1 Criar a OAuth App no GitHub

GitHub → **Settings** → **Developer settings** → **OAuth Apps** → **New OAuth
App**.

| Campo                      | Valor                                                         |
| -------------------------- | ------------------------------------------------------------- |
| Application name           | `BitRaiz`                                                     |
| Homepage URL               | `https://camada-zero-one.vercel.app`                          |
| Authorization callback URL | `https://camada-zero-one.vercel.app/api/auth/callback/github` |

Guarda o **Client ID** e gera um **Client Secret**. O secret só aparece uma
vez — se o perderes, geras outro.

> O callback tem de ser **exatamente** o endereço de produção. Um `http` em vez
> de `https`, ou uma barra a mais, e o GitHub recusa com `redirect_uri_mismatch`.

### 1.2 Definir as variáveis

No `.env.local` (local) e na **Vercel** → Settings → Environment Variables:

```
COMMUNITY_DATABASE_URL=postgres://…
GITHUB_CLIENT_ID=Iv1.abc123…
GITHUB_CLIENT_SECRET=ghs_…
```

O `COMMUNITY_DATABASE_URL` é obrigatório: uma conta sem sítio onde viver não é
uma conta. Sem ele, `/entrar` explica que o início de sessão não está
disponível e o resto da plataforma continua a funcionar.

### 1.3 Aplicar o esquema

```bash
npm run db:migrate
```

Corre a migração `0002_contas`, que acrescenta `provider` e `provider_id` a
`users` e passa o e-mail a opcional. Seguro de repetir.

### 1.4 Verificar

Abre `/entrar`, entra com o GitHub, e confirma que `/perfil` mostra o teu nome.
`npm run db:status` diz o que está aplicado.

---

## 2. O que o código faz

```
/entrar                    página de entrada (com os erros em português)
  ↓  clicar
/api/auth/github           gera state + PKCE, põe o rascunho numa cookie
  ↓  redirect
github.com/login/oauth     o utilizador autoriza
  ↓  redirect
/api/auth/callback/github  verifica state, troca o código, lê o perfil,
                           cria ou atualiza a conta, abre a sessão
  ↓  redirect
/perfil                    (ou o `voltar` que o utilizador pediu)
```

| Ficheiro                            | O que faz                                         |
| ----------------------------------- | ------------------------------------------------- |
| `lib/auth/types.ts`                 | `AuthUser`, `StoredUser`, `Session`               |
| `lib/auth/tokens.ts`                | tokens, PKCE, `state`, cookies, `returnTo`        |
| `lib/auth/store.ts`                 | contrato do armazenamento de contas               |
| `lib/auth/stores/postgres-store.ts` | implementação sobre `users` e `sessions`          |
| `lib/auth/github.ts`                | dois pedidos ao GitHub, nada mais                 |
| `lib/auth/index.ts`                 | `currentUser()`, `startSession()`, `endSession()` |
| `app/api/auth/*`                    | as três rotas                                     |
| `app/entrar/`, `app/perfil/`        | as duas páginas                                   |

---

## 3. As decisões de segurança, e porquê

**PKCE, mesmo com `client_secret`.** Um código de autorização interceptado
(logs, referrer, histórico do browser) serviria para entrar. Com PKCE, o código
só troca por sessão se quem o troca tiver o `verifier` que originou o pedido — e
esse nunca sai do servidor.

**`state` **e** cookie de rascunho.** O `state` sozinho não liga o callback ao
browser que o pediu. O rascunho vai numa cookie `httpOnly`; o callback só aceita
se os dois coincidirem. Comparação em tempo constante — `===` numa string de
segredo é um oráculo.

**Sessão em tabela, não JWT.** Um JWT não se revoga. Com sessões em tabela,
"terminar sessão em todo o lado" é um `delete`, e um token roubado morre quando
o dono o apaga.

**O token só existe em dois sítios:** na cookie `httpOnly` e na base de dados.
Nunca em `localStorage`, nunca em HTML, nunca num log.

**`returnTo` só aceita caminhos internos.** Um `returnTo` com `//` no início é
outro domínio — é assim que um open redirect começa. O saneamento acontece ao
**descodificar**, não ao usar: quem lê não tem de se lembrar.

**O e-mail tem de ser verificado.** O GitHub devolve e-mails não verificados. Usar
um deles é enviar correio para o endereço de outra pessoa.

**O erro do GitHub nunca chega ao utilizador.** Pode conter o segredo. A rota
traduz cada falha num código curto (`troca`, `perfil`, `guardar`) e a página
traduz esse código numa frase.

**`POST` para sair, não `GET`.** Um link que termina sessão pode ser disparado
por uma imagem numa página qualquer. Pela mesma razão, apagar a conta é um
`POST` com o handle escrito à mão: um `GET` seria apagável por um `<img>`.

**Apagar a conta não apaga contribuições.** São conteúdo editorial revisto e
publicado; apagá-las deixaria buracos. O que se faz é tirar o autor — nome
«Membro eliminado», e-mail a `null`. É o que a Política de Privacidade §16.5
descreve, e é o que `eraseAccount` faz numa instrução só, contada.

---

## 4. O que ainda não está feito

- **O histórico e o progresso dos laboratórios na conta.** Os favoritos já
  viajam; o histórico e os passos marcados continuam só no browser.
- **Um teste contra Postgres real no CI.** O motor em memória não tem tipos nem
  chaves estrangeiras a sério; um serviço `postgres` no CI fecha essa lacuna.
- **Segunda via de entrada** (link mágico por e-mail) para quem não tem GitHub.
  A `PROPOSTA-CET` pergunta isto; a resposta ainda não está dada.
