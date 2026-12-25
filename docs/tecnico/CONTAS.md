# Contas — como funcionam e o que tens de fazer

**Estado:** código pronto · 2026-12-25 · projeto 0.31.0
**Decisões:** [ADR-012](DECISOES-ARQUITETURA.md) (OAuth, nunca passwords) e
[ADR-015](DECISOES-ARQUITETURA.md) (sessões em tabela, PKCE). O login por
link, o login por código, a ligação explícita de contas e os passkeys/WebAuthn
são vias de autenticação, não passwords: os tokens são de uso único, guardados
só como hash e com expiração curta.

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

### 1.2 Criar a OAuth Client do Google

Google Cloud Console → **APIs e Serviços** → **Credenciais** → **Create
Credentials** → **OAuth 2.0 Client IDs**.

| Campo                         | Valor                                                         |
| ----------------------------- | ------------------------------------------------------------- |
| Application type              | **Web application**                                           |
| Authorized JavaScript origins | `https://camada-zero-one.vercel.app`                          |
| Authorized redirect URIs      | `https://camada-zero-one.vercel.app/api/auth/callback/google` |

Guarda o **Client ID** e o **Client Secret**. O Google exige `https` em
produção; `http` só faz sentido em localhost.

> O redirect URI tem de ser exatamente `{NEXT_PUBLIC_SITE_URL}/api/auth/callback/google`.
> Um domínio ou uma barra a mais faz o Google recusar com
> `redirect_uri_mismatch`. Se o site responder em outro domínio, registra esse
> domínio também (e usa-o em `GOOGLE_REDIRECT_URI`, se precisar).

### 1.3 Definir as variáveis

No `.env.local` (local) e na **Vercel** → Settings → Environment Variables
(Production, e Preview/Development se fores testar aí):

```
COMMUNITY_DATABASE_URL=postgres://…
GITHUB_CLIENT_ID=Iv1.abc123…
GITHUB_CLIENT_SECRET=ghs_…
GOOGLE_CLIENT_ID=…
GOOGLE_CLIENT_SECRET=…
RESEND_API_KEY=re_…
EMAIL_FROM=BitRaiz <no-reply@seudominio.pt>
```

- `COMMUNITY_DATABASE_URL` é obrigatório: uma conta sem sítio onde viver não é
  uma conta. Sem ele, `/entrar` explica que o início de sessão não está
  disponível e o resto da plataforma continua a funcionar.
- `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` são opcionais: sem eles, o botão
  "Entrar com o Google" fica escondido e o GitHub continua a funcionar.
- Para o login por e-mail, `RESEND_API_KEY` e `EMAIL_FROM` são também
  obrigatórios. Verifica o domínio em Resend → Domains antes de criar a API
  key; sem domínio verificado, o Resend recusa o envio. `EMAIL_FROM` tem de
  usar um endereço desse domínio. Se faltar qualquer uma destas três coisas,
  `/entrar` oferece GitHub (e Google, se configurado) e esconde o formulário
  por e-mail.
- Estes valores são segredos: não os comites nem os coloques neste chat. A
  Vercel guarda-os cifrados. Depois de os adicionar, promove/redeploy para que
  a aplicação os leia (variáveis novas só valem no próximo deploy).

### 1.3.1 Notas de configuração (evita falhas comuns)

- **Domínio nos callbacks:** usa sempre o domínio real do projeto
  (`https://camada-zero-one.vercel.app/...`), nunca o genérico `https://vercel.app`.
  O callback é `{NEXT_PUBLIC_SITE_URL}/api/auth/callback/{provider}`.
- **Google OAuth — publicação:** para testes internos com a turma, mantém o
  OAuth client em **Testing** e adiciona os e-mails dos utilizadores de teste
  (Google Cloud → OAuth consent screen → Test users). A publicação em
  **Production** só é necessária para lançamento público; os scopes pedidos
  (`openid email profile`) são básicos e não exigem verificação extra do Google.
- **Segredo de sessão:** este projeto usa sessões próprias em Postgres
  (`COMMUNITY_DATABASE_URL` + cookie `httpOnly`), não NextAuth/Auth.js, Clerk,
  Supabase Auth nem Better Auth. Por isso `AUTH_SECRET`/`NEXTAUTH_SECRET` e
  `NEXTAUTH_URL` **não são necessários**; basta `NEXT_PUBLIC_SITE_URL`.
- **Resend em produção:** não uses `onboarding@resend.dev` em produção — serve
  apenas para testes rápidos. Verifica o domínio no DNS (SPF, DKIM e DMARC) e
  põe `EMAIL_FROM` num endereço desse domínio.

### 1.4 Aplicar o esquema

```bash
npm run db:migrate
```

Corre as migrações `0002_contas`, `0010_email_challenges` e `0011_email_rate_limits`, que criam as identidades, os desafios por e-mail e
os contadores de limitação. Seguro de repetir.

### 1.5 Verificar

1. Faz redeploy na Vercel depois de adicionar/alterar variáveis.
2. Abre `/entrar`: deve ver GitHub, Google (se configurado) e o seletor
   "Por link"/"Por código" (se e-mail configurado).
3. Entra com o Google e confirma que `/perfil` mostra o nome/avatar. Se o
   e-mail já pertencer a outra conta, o app recusa em vez de fundir contas.
4. Pede um link por e-mail para um endereço que tu controles; abre o link e
   confirma a sessão em `/perfil`. Repete com "Por código" e introduz os 6
   dígitos.
5. Faz logout e confirma que a sessão termina. `npm run db:status` diz o que
   está aplicado.
6. Rodar `npm test`, `npm run typecheck` e `npm run lint` antes de abrir ao
   público.

Se alguma etapa falhar:

- `redirect_uri_mismatch` (Google) → o redirect URI do cliente não coincide
  exatamente com `{NEXT_PUBLIC_SITE_URL}/api/auth/callback/google`.
- Erro de domínio/`403` no Resend → o domínio de `EMAIL_FROM` não está
  verificado.
- `/entrar` sem Google/e-mail → variáveis em falta ou não promovidas ao
  environment certo (Production).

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

/entrar                    formulário de e-mail (quando disponível)
  ↓  POST
/api/auth/magic-link       cria o desafio, limita por IP/e-mail e envia o link
  ↓  e-mail
link único para /entrar?token=…
  ↓  clique + botão "Entrar"
/api/auth/magic-link/verify  consome o desafio, cria a sessão e devolve o redirect

/entrar                    formulário de e-mail (quando disponível)
  ↓  escolher "Por código" e POST
/api/auth/otp              cria o desafio OTP, limita e envia o código de 6 dígitos
  ↓  e-mail
código de 6 dígitos
  ↓  POST com o código
/api/auth/otp/verify       consome o desafio, cria a sessão e devolve o redirect

/definicoes                associar novo método (quando autenticado)
  ↓  escolher "Associar e-mail" + POST
/api/auth/link/challenge   step-up guard (< 15 min), cria desafio, envia OTP,
                           devolve challengeId + cookie httpOnly
  ↓  introduzir código de 6 dígitos + POST
/api/auth/link/complete    verifica OTP, cria identidade ligada, consome desafio
                           (409 se e-mail já pertence a outro utilizador)

/definicoes                associar passkey (quando autenticado)
  ↓  escolher "Associar passkey" + POST
/api/auth/passkeys/register/options  step-up guard, cria desafio WebAuthn,
                                      devolve opções + cookie httpOnly
  ↓  navigator.credentials.create() no browser
/api/auth/passkeys/register/verify   verifica desafio, origem, rpId, cria
                                      credencial + identidade canónica
/api/auth/passkeys/auth/options      desafio WebAuthn para login (público)
  ↓  navigator.credentials.get() no browser
/api/auth/passkeys/auth/verify       verifica assinatura, sign_count, cria
                                      sessão (authenticated_at = now())
/api/auth/passkeys/[id]              remove passkey do utilizador (step-up,
                                      guarda último método)
/api/auth/recovery-codes/regenerate  gera 10 códigos, invalida anteriores,
                                      devolve em claro uma única vez (step-up)
/api/auth/recovery-codes/consume     consome código atómicamente, cria sessão
```

| Ficheiro                               | O que faz                                         |
| -------------------------------------- | ------------------------------------------------- |
| `lib/auth/types.ts`                    | `AuthUser`, `StoredUser`, `Session`               |
| `lib/auth/tokens.ts`                   | tokens, PKCE, `state`, cookies, `returnTo`        |
| `lib/auth/store.ts`                    | contrato do armazenamento de contas               |
| `lib/auth/stores/postgres-store.ts`    | implementação sobre `users` e `sessions`          |
| `lib/auth/github.ts`                   | dois pedidos ao GitHub, nada mais                 |
| `lib/auth/index.ts`                    | `currentUser()`, `startSession()`, `endSession()` |
| `lib/auth/email-auth.ts`               | limites, desafios e login por link/código         |
| `lib/auth/email-store.ts`              | escolhe Postgres ou memória para desafios/limites |
| `lib/auth/stores/*-email-challenges`   | desafios por e-mail (Postgres ou memória)         |
| `lib/auth/stores/*-rate-limit`         | limites por IP/e-mail (Postgres ou memória)       |
| `lib/email.ts`                         | envio Resend e modelos do e-mail                  |
| `app/api/auth/magic-link/`             | pedido e verificação do link                      |
| `app/api/auth/otp/`                    | pedido e verificação do código OTP                |
| `app/api/auth/link/`                   | desafio e conclusão de ligação de contas          |
| `app/api/auth/passkeys/`               | registo, autenticação e remoção de credenciais    |
| `app/api/auth/recovery-codes/`         | geração e consumo de códigos de recuperação       |
| `lib/auth/webauthn.ts`                 | tipos, interface `WebauthnStore` e helpers        |
| `lib/auth/webauthn-store.ts`           | fábrica de `WebauthnStore` (Postgres ou memória)  |
| `lib/auth/stores/postgres-webauthn.ts` | implementação Postgres de WebAuthn                |
| `lib/auth/stores/memory-webauthn.ts`   | implementação em memória de WebAuthn (testes)     |
| `components/personal/AccountSecurity`  | UI de métodos, sessões, passkeys e recovery codes |
| `components/auth/EmailLoginMethods`    | seletor “Por link” / “Por código”                 |
| `components/auth/EmailLoginForm`       | formulário de link                                |
| `components/auth/OtpLoginForm`         | formulário OTP em dois passos                     |
| `components/auth/ConfirmMagicLink`     | confirma o link e navega para `returnTo`          |
| `components/personal/AccountSecurity`  | gestão de métodos e sessões em `/definicoes`      |
| `app/api/auth/*`                       | as rotas GitHub, sair, apagar e link              |
| `app/entrar/`, `app/perfil/`           | as duas páginas                                   |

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

**O link por e-mail e o código OTP são de uso único e o segredo só existe
como hash.** O link/código é enviado com um segredo aleatório; a base de dados
guarda apenas `SHA-256(segredo)`. A verificação consome o desafio antes de abrir
sessão, de modo que reenviar ou repetir a chamada falha. O link vale 15 minutos;
o código OTP vale 10 minutos e aceita 5 tentativas, depois consumido.

**A ligação explícita de contas exige autenticação recente.** O endpoint
`/api/auth/link/challenge` só aceita sessões autenticadas nos últimos 15
minutos (`authenticated_at`); caso contrário, devolve `403 reauth_required`.
Para provedores de e-mail, o desafio só se conclui com um código OTP de 6
dígitos verificado contra o endereço alvo, impedindo a ligação de um e-mail que
não pertence a quem está a ligar.

**Passkeys / WebAuthn exigem desafio de uso único e verificação de origem.**
Cada desafio WebAuthn é consumido após a verificação; o `origin` e o `rpId`
devem confiar com o site. O `sign_count` da credencial é guardado e verificado:
se o counter do autenticador regredir, a credencial é considerada clonada e a
autenticação é rejeitada. Passkeys só se associam a uma sessão autenticada —
nunca criam conta nova.

**Códigos de recuperação são de uso único.** Só o hash (`SHA-256`) é guardado;
o código em claro é devolvido apenas uma única vez, na resposta de geração. O
consumo é atómico (`used_at IS NULL`), e cada código consumido cria uma sessão
com `authenticated_at = now()`.

**Os pedidos são limitados por IP e por e-mail.** Até 5 pedidos por IP e 15
minutos, 3 por e-mail e 15 minutos, e 10 por e-mail por hora. Os limites são
contadores atómicos no Postgres (ou um store em memória nos testes) e devolvem
`429` com `Retry-After`.

**A resposta ao pedido é neutra.** Os endpoints `/api/auth/magic-link` e
`/api/auth/otp` devolvem `202` com a mesma mensagem para um e-mail conhecido e
para um desconhecido, para não revelar quem tem conta. Se o e-mail já pertence a
uma conta, o link/código é validado e a verificação devolve `409
email_em_uso`; não se faz fusão silenciosa nem se liga automaticamente a outra
identidade. A ligação explícita fica para a versão de ligação de contas.

**O token não fica a circular por referência.** `/entrar` é `no-store` e
`Referrer-Policy: no-referrer`; a verificação é `POST`, não `GET`, para que um
scanner de e-mail não consuma o link. O token continua na URL até o clique, como
qualquer link de magic login; por isso o link não deve ser partilhado e o
dispositivo perdido deve ser tratado como comprometido.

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
  Concluído na 0.21.0: `/api/auth/magic-link` e `/api/auth/magic-link/verify`,
  com limites, uso único e resposta neutra. O código OTP foi concluído na
  0.21.1: `/api/auth/otp` e `/api/auth/otp/verify`, com 10 minutos, 5 tentativas
  e o mesmo tratamento de e-mail já associado.
- **Ligação explícita de contas** entre GitHub e e-mail, com desafios e sem
  auto-margem: concluído na 0.21.2. Enquanto não existir, um e-mail já associado
  recebe `409 email_em_uso` e o utilizador usa o método atual.
