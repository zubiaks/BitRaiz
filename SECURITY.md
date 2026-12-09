# Política de Segurança

**Versão:** 3.0
**Última atualização:** 2026-12-09
**Responsável:** Zubiaks

---

## Versões suportadas

Apenas a versão mais recente recebe correções de segurança.

| Versão           | Suportada |
| ---------------- | --------- |
| `0.17.x` (atual) | ✅        |
| anteriores       | ❌        |

---

## Como reportar uma vulnerabilidade

**Não abras uma issue pública.** Issues públicas sobre vulnerabilidades exploráveis são visíveis a todos os utilizadores até serem corrigidas.

**Canal preferido:** email para **[zubiaks@outlook.pt](mailto:zubiaks@outlook.pt)** com o assunto **SEGURANÇA — [descrição curta]**.

Não existem mensagens privadas na plataforma. O email é o único canal.

**O que incluir no relatório:**

- Descrição da vulnerabilidade (o que é, onde está, como é explorada)
- Passos para reproduzir
- Impacto estimado (dados afetados, utilizadores afetados, sistemas afetados)
- Versão do projeto afetada (`package.json` → `version`)
- Sugestão de correção, se a tiveres
- Se quiseres crédito público, nome ou pseudónimo a usar

**Nunca envies:** palavras-passe, tokens, chaves privadas, dados de utilizadores reais.

---

## O que esperar

| Etapa                                                       | Prazo                                                                   |
| ----------------------------------------------------------- | ----------------------------------------------------------------------- |
| Confirmação de receção                                      | 7 dias                                                                  |
| Avaliação inicial (confirmada / não aplicável / a investigar) | 14 dias                                                                 |
| Correção ou mitigação                                       | 30 dias (pode ser mais em casos complexos, com aviso)                   |
| Divulgação pública coordenada                               | 90 dias após confirmação, ou antes se a correção for publicada antes    |

Se não receberes resposta em 14 dias, envia seguimento — pode ter ido para spam.

---

## Âmbito

### Coberto

- **XSS em conteúdo Markdown** — injeção via `content/**/*.md` ou via frontmatter
- **Links externos maliciosos** — `javascript:` URIs ou `data:` URIs em `href`
- **Dependências vulneráveis** — `npm audit` com CVE conhecida
- **Configuração de cookies** — bypass de consentimento, cookies definidos antes do consentimento
- **Analytics** — envio de dados pessoais para GA4 sem consentimento
- **Vazamento de variáveis** — exposição de `NEXT_PUBLIC_*` que não deviam ser públicas
- **SEO envenenamento** — canonical, sitemap, robots manipuláveis
- **Headers em falta** — CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`

### Coberto (camada de contas, quando ativa)

- **OAuth GitHub** — PKCE S256, `state` com cookie de rascunho, callback aceite só no browser que iniciou o fluxo
- **Open redirect** — `returnTo` saneado ao descodificar
- **Sessões** — tokens em tabela, revogáveis; fixação de sessão; sessão após apagar conta
- **Favoritos ligados à conta** (`/api/favoritos`) — acesso a favoritos de outra conta (IDOR), validação de `kind`/`slug`
- **Apagar conta** (`/api/auth/apagar`) — dados residuais, `on delete cascade`, sessões revogadas

### Coberto (espaços fechados, quando ativos)

- **Autorização server-side** — Regulamento artigo 14.9: os controlos de acesso aplicam-se no servidor e na base de dados, não só na interface
- **Enumeração de espaços** — resposta genérica sem confirmar existência
- **Convites** — validade, revogação, reutilização
- **Materiais submetidos** (`/api/espacos/materiais`) — validação de tipos, autorização por pertença
- **`noindex` e robots** — espaços fechados nunca indexados nem listados em sitemap

### Coberto (camada de dados)

- **Injeção SQL** — adaptadores Postgres (`lib/db/postgres.ts`, `lib/spaces/stores/postgres-spaces.ts`, `lib/auth/stores/postgres-account.ts`) usam parâmetros, nunca interpolação
- **Migrações** — `0001_esquema_inicial` e `0002_contas`; aplicação idempotente, uma transação por migração

### Coberto (contribuições)

- **`/api/contribuicoes`** — honeypot, rate limit em memória, validação dupla (interface e servidor)
- **Exposição de e-mail** — o e-mail nunca sai de `lib/contributions.ts`

### Não coberto

- **Ataques de força bruta** — o fluxo de autenticação é delegado no GitHub; tentativas contra a implementação própria (PKCE, `state`, callback) **são** cobertas se exploráveis
- **Vulnerabilidades em serviços externos** (Google, Vercel, GitHub) — reportar diretamente ao fornecedor
- **DoS/DDoS** — responsabilidade do alojamento
- **Engenharia social** — não é uma vulnerabilidade técnica
- **Bugs de UI sem impacto de segurança** — abrir issue normal

---

## O que **não** fazer

- Não testar em produção (`bitraiz-one.vercel.app` ou domínio final)
- Não aceder a dados de outros utilizadores
- Não fazer engenharia social contra a equipa
- Não publicar detalhes antes do prazo de divulgação coordenada
- Não explorar a vulnerabilidade para além do mínimo necessário para a confirmar

**Safe harbor:** investigadores que sigam estas regras **não serão alvo de ação legal** nem de restrições de conta por parte do BitRaiz. Esta proteção aplica-se exclusivamente ao projeto BitRaiz, não a serviços externos.

---

## Crédito

Com a permissão do investigador, o nome (ou pseudónimo) será mencionado em:

- `CHANGELOG.md` na secção da versão que corrige o problema
- `docs/atualizacoes/<versao>.md` na secção de segurança

Anonimato é respeitado quando solicitado. Não há compensação monetária.

---

## Divulgação coordenada

1. Recebemos o relatório (confidencial).
2. Confirmamos e investigamos.
3. Corrigimos.
4. Publicamos a correção.
5. Divulgamos o problema em `CHANGELOG.md` **após** a correção estar publicada.

Se o problema for explorado ativamente **antes** da correção, podemos divulgar mais cedo para proteger utilizadores.

---

## Contacto

**Email de segurança:** [zubiaks@outlook.pt](mailto:zubiaks@outlook.pt)

**Nunca** envies segredos em texto simples.

---

## Ver também

- [`legal/POLITICA-DE-PRIVACIDADE.md`](./legal/POLITICA-DE-PRIVACIDADE.md) — tratamento de dados pessoais
- [`tecnico/CONTAS.md`](./tecnico/CONTAS.md) — OAuth GitHub, sessões e o que configurar
- [`tecnico/ESPACOS.md`](./tecnico/ESPACOS.md) — autorização server-side em espaços fechados
- [`tecnico/BASE-DE-DADOS.md`](./tecnico/BASE-DE-DADOS.md) — esquema, migrações, adaptadores
- [`planeamento/CHECKLIST-DE-LANCAMENTO.md`](./planeamento/CHECKLIST-DE-LANCAMENTO.md) §10 — segurança técnica antes do lançamento
- [`ROADMAP.md`](./ROADMAP.md) — quando as funcionalidades que afetam segurança entram

**Fim do documento.**
