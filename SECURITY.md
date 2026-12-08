# Política de Segurança

**Versão:** 2.0
**Última atualização:** 2026-12-08
**Responsável:** Zubiaks

---

## Versões suportadas

Apenas a versão mais recente recebe correções de segurança.

| Versão | Suportada |
|---|---|
| `0.5.x` (atual) | ✅ |
| anteriores | ❌ |

---

## Como reportar uma vulnerabilidade

**Não abras uma issue pública.** Issues públicas sobre vulnerabilidades exploráveis são visíveis a todos os utilizadores até serem corrigidas.

**Canal preferido:** email para **[endereço de segurança a definir]**
*(esta linha é substituída quando o canal for decidido — ver `CHECKLIST-DE-LANCAMENTO.md` §20)*

**Enquanto `PM` não existir** (v0.5.0 não tem contas), este é o único canal.
A partir de v0.6.0, mensagem privada para Zubiaks será também aceite.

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

| Etapa | Prazo |
|---|---|
| Confirmação de receção | 7 dias |
| Avaliação inicial (confirmada / não aplicável / a investigar) | 14 dias |
| Correção ou mitigação | 30 dias (pode ser mais em casos complexos, com aviso) |
| Divulgação pública coordenada | 90 dias após confirmação, ou antes se a correção for publicada antes |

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
- **Headers em falta** — CSP, `X-Content-Type-Options`, `Referrer-Policy`

### Não coberto

- Ataques de força bruta a contas — não há autenticação ainda
- Vulnerabilidades em serviços externos (Google, Vercel, etc.) — reportar diretamente
- DoS/DDoS — responsabilidade do alojamento
- Engenharia social — não é uma vulnerabilidade técnica
- Bugs de UI sem impacto de segurança — abrir issue normal

---

## O que **não** fazer

- Não testar em produção (`camada-zero.vercel.app` ou domínio final)
- Não aceder a dados de outros utilizadores
- Não fazer engenharia social contra a equipa
- Não publicar detalhes antes do prazo de divulgação coordenada
- Não explorar a vulnerabilidade para além do mínimo necessário para a confirmar

**Safe harbor:** investigadores que sigam estas regras **não serão alvo de ação legal** nem de restrições de conta por parte do Camada Zero. Esta proteção aplica-se exclusivamente ao projeto Camada Zero, não a serviços externos.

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

**Email de segurança:** *[a definir antes do lançamento público]*

Enquanto o email não estiver definido, usa o canal geral do projeto.
**Nunca** envies segredos em texto simples.

---

## Ver também

- [`POLITICA-DE-PRIVACIDADE.md`](./legal/POLITICA-DE-PRIVACIDADE.md) — tratamento de dados pessoais
- [`CHECKLIST-DE-LANCAMENTO.md`](./planeamento/CHECKLIST-DE-LANCAMENTO.md) §10 — segurança técnica antes do lançamento
- [`ROADMAP.md`](./ROADMAP.md) — quando as funcionalidades que afetam segurança entram

**Fim do documento.**