# Checklist de Lançamento do BitRaiz

**Versão do checklist:** 2.2
**Última atualização:** 2026-12-11
**Aplicável a:** v0.17.1 (plataforma com três anéis opcionais)
**Responsável:** Zubiaks

> Este documento cobre o lançamento da **plataforma completa** — wiki,
> recursos, laboratórios, projetos, fórum, autenticação, espaços privados,
> PM, recompensas.
>
> No estado atual (v0.17.1), a plataforma tem **três camadas opcionais**:
>
> - **Anel 1** — sempre ativo, sem conta: conteúdo, contribuições, o meu espaço, pesquisa.
> - **Anel 2** — opcional, com OAuth GitHub + base de dados: contas e favoritos na conta.
> - **Anel 3** — opcional, com OAuth GitHub + base de dados: espaços fechados.
>
> Sem `COMMUNITY_DATABASE_URL` e sem chaves OAuth, a plataforma opera como a v0.6.0 com UI atual — não finge funcionalidades. Secções 7 e 11 só se aplicam quando os Anéis 2 e 3 estão ligados.
>
> Um item só deve ser assinalado quando tiver sido **executado e verificado**.

---

## Como usar este checklist

Cada secção aplica-se num estado específico do projeto. Antes de percorrer
o documento, identifique o estado atual:

| Secção                       | Aplica-se em v0.17.1                             |
| ---------------------------- | ------------------------------------------------ |
| 1. Âmbito                    | Sim                                              |
| 2. Identidade e conteúdo     | Sim                                              |
| 3. Documentos públicos       | Sim                                              |
| 4. Privacidade e RGPD        | Parcial (sem BD configurada, não há dados reais) |
| 5. Cookies e GA4             | Sim                                              |
| 6. Acessibilidade            | Sim                                              |
| 7. Autenticação              | Anel 2 (só com OAuth GitHub + BD)                |
| 8. Espaços privados          | Anel 3 (só com OAuth GitHub + BD)                |
| 9. PM                        | Não implementado                                 |
| 10. Segurança técnica        | Sim                                              |
| 11. Base de dados            | Anel 2/3 (só com BD)                             |
| 12. Fórum e comunidade       | Não implementado (contribuições existem)         |
| 13. Recompensas              | Não implementado                                 |
| 14. Desempenho               | Sim                                              |
| 15. Testes                   | Sim                                              |
| 16. Infraestrutura           | Sim (depende de domínio)                         |
| 17. Git e documentação       | Sim                                              |
| 18. Preparação da comunidade | Parcial (contribuições)                          |
| 19. Ensaio                   | v1.0.0                                           |
| 20. Aprovação                | v1.0.0                                           |

---

## Aplicável hoje (v0.17.1)

Itens verificáveis **sem** dependências de módulos futuros. O que está marcado
foi executado e confirmado nesta versão; o que fica por marcar exige uma ação
que só tu podes fazer (conta, domínio) ou uma decisão de produto.

### Bloqueadores — antes de qualquer deploy público

- [x] `npm run build` passa sem erros
- [x] `npm run check` passa (lint + typecheck + check:docs + check:images + test + build)
- [x] Google Analytics 4 **não** carrega antes do consentimento — `GoogleAnalytics` devolve `null` sem `analytics: true` e apaga os cookies `_ga` quando o consentimento é retirado
- [x] Política de Privacidade publicada e correta (`/politica-de-privacidade`, fonte em `docs/legal/`)
- [x] Política de Cookies publicada e ligada ao banner (`/politica-de-cookies`)
- [x] `js-yaml` em `^4.1.0` (a `^5.5.0` não existe no registry)
- [x] Nenhum segredo no histórico Git — `git log -p --all` revisto: só documentação
      sobre não commitar segredos e o token público `google-site-verification`
      (que é, por desenho, público).
- [x] Nenhum link de partilha social quebrado: `og/bitraiz.png` (1200×630) existe e responde 200
- [ ] Acessibilidade: zero violações "serious" ou "critical" em axe DevTools — **teste manual**
- [x] Nenhuma página responde com erro 500 em navegação normal (todas as páginas SSG do build respondem 200)

### Recomendado — antes de promoção ativa

- [x] `app/not-found.tsx` — página 404 clara e útil
- [x] `app/error.tsx` — boundary de erro amigável (mostra `digest`, não a stack)
- [x] `app/sitemap.ts` — sitemap XML automático
- [x] `app/robots.ts` — robots.txt com regras corretas
- [x] `favicon.ico`, `apple-touch-icon.png`, `manifest.webmanifest` em `public/`
- [x] `og/bitraiz.png` (1200×630)
- [x] `react-markdown` + `remark-gfm` em `dependencies`
- [x] Tipografia: as fontes do sistema estão assumidas (`Inter`/`Space Grotesk` como
      primeira escolha da pilha, sem download).
- [x] `vitest` instalado, 556 testes em 24 ficheiros (`lib/`, `tests/`)
- [x] `.github/workflows/ci.yml` a correr `npm run check`
- [x] `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `README.md` atualizados
- [x] Handle `@camadazero` removido da metadata do X (a conta não existe)
- [x] `scripts/check-manifest.mjs --check` integrado em `check:fast` (regressão de manifesto apanhada no pre-commit, v0.17.1)
- [ ] Google Analytics 4 ativo — **falta criar a propriedade GA4** e definir
      `NEXT_PUBLIC_GA_MEASUREMENT_ID` na Vercel. Sem ID o código não carrega nada,
      que é o estado seguro; não há trabalho de código pendente. Passo a passo em
      [`docs/tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md`](../tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md).
- [ ] Verificação do Google Search Console — o código já está pronto: o token
      público está em `app/layout.tsx` (`verification.google`) e é emitido como
      `<meta name="google-site-verification">`. Falta **confirmar a propriedade
      em search.google.com/search-console** (exige a tua conta Google) e submeter
      `https://camada-zero-one.vercel.app/sitemap.xml`. Passo a passo em
      [`docs/tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md`](../tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md).

### Não aplicável ainda

Itens que ficam para quando o módulo correspondente existir. Manter no
documento como referência, mas **não tentar marcar agora**:

- Secção 9 (mensagens privadas), 12 (fórum), 13 (recompensas)
- Em §4: processo de direitos e conservação técnica (só relevante com BD configurada)
- Em §6: teste com NVDA/Edge (a fazer quando houver CI de acessibilidade)
- Em §16: monitorização, alertas, cópias de segurança (quando houver produção)
- Em §18: tudo (precisa de comunidade real)
- Em §19 e §20: ensaio completo e assinatura (v1.0.0)

---

> **Nota sobre `npm test`:** o script existe (`vitest run`) e corre dentro de
> `npm run check`. Ver `BOAS-PRATICAS-DE-CODIGO.md` §8.

---

## Estado geral

- [ ] **Nome da versão:** definido, por exemplo `0.17.1`.
- [ ] **Data prevista de lançamento:** definida.
- [ ] **Responsável pelo lançamento:** Zubiaks.
- [ ] **Ambiente de produção:** identificado (Vercel).
- [ ] **Domínio público:** definido e configurado (`bitraiz.pt` por registar; `camada-zero-one.vercel.app` ativo).
- [ ] **Plano de reversão:** preparado e testado.
- [ ] **Decisão final:** `APROVADO`, `ADIADO` ou `CANCELADO`.

---

## 1. Âmbito da primeira versão

- [ ] Funcionalidades incluídas na versão `v0.17.1` documentadas.
- [ ] Funcionalidades adiadas identificadas no roteiro.
- [ ] Não existem páginas ou botões que prometam funções indisponíveis.
- [ ] Conteúdo de demonstração removido ou claramente identificado.
- [ ] Pesquisa, navegação e páginas públicas funcionam sem conta.
- [ ] Área administrativa não está acessível a visitantes (não existe área administrativa — gestão via CLI `scripts/espaco.mjs` e `scripts/revisao.mjs`).
- [ ] Espaços privados permanecem invisíveis para utilizadores sem autorização.
- [ ] Mensagens de funcionalidades futuras são claras e não induzem em erro.
- [ ] Sem `COMMUNITY_DATABASE_URL` e sem chaves OAuth, a plataforma degrada para o Anel 1 sem erros.

### Critério de aprovação

A primeira versão tem um objetivo limitado, compreensível e executável. Nenhuma função crítica depende de trabalho ainda não concluído.

---

## 2. Identidade e conteúdo

- [ ] Nome **BitRaiz** aplicado de forma consistente.
- [ ] Nome do responsável apresentado como **Zubiaks**.
- [ ] Lema e descrição curta revistos.
- [ ] Logótipo temporário ou definitivo preparado em versões clara e escura.
- [ ] Favicon legível em `16 × 16`, `32 × 32` e `48 × 48` píxeis.
- [ ] Imagem de partilha social preparada, idealmente `1200 × 630` píxeis.
- [ ] Títulos, descrições e metadados das páginas revistos.
- [ ] Ortografia revista em português europeu.
- [ ] Linguagem temática acompanhada por designações claras.
- [ ] Imagens relevantes incluem texto alternativo.
- [ ] Imagens decorativas usam texto alternativo vazio.
- [ ] Conteúdos audiovisuais incluem legendas, transcrição ou resumo adequado.
- [ ] Autores, fontes e licenças estão identificados.
- [ ] Não existem materiais de cursos, colegas ou terceiros sem autorização.
- [ ] Ligações externas foram verificadas.
- [ ] Não existem credenciais, dados pessoais ou informações confidenciais no conteúdo.

---

## 3. Documentos públicos

- [x] `REGULAMENTO.md` publicado na versão `1.3` (fonte em `docs/legal/`).
- [ ] `REGULAMENTO-FORUM.md` preparado para tópico fixo e bloqueado (quando o fórum existir).
- [x] `CODIGO-DE-CONDUTA.md` publicado na versão `1.3`.
- [ ] `CODIGO-DE-CONDUTA-FORUM.md` preparado para tópico fixo e bloqueado (quando o fórum existir).
- [x] `POLITICA-DE-PRIVACIDADE.md` publicada e acessível antes do registo.
- [x] `POLITICA-DE-COOKIES.md` publicada e ligada ao banner.
- [ ] Campos `[A DEFINIR ANTES DO LANÇAMENTO]` resolvidos ou a funcionalidade correspondente desativada.
- [x] Datas, versões e nome do responsável são consistentes.
- [x] Índices e ligações internas funcionam no Git.
- [ ] Formatação foi verificada no fórum real (quando o fórum existir).
- [x] Alterações futuras têm um processo de versionamento definido.
- [x] Documentos podem ser consultados sem iniciar sessão.

### Bloqueio de lançamento

O lançamento público não deve avançar se a Política de Privacidade mantiver por preencher prestadores efetivamente usados, local de tratamento, canal alternativo às PM ou configuração de conservação do Google Analytics 4.

---

## 4. Privacidade e RGPD

- [x] Responsável pelo tratamento identificado como **Zubiaks**.
- [x] Canal alternativo definido para quem não consegue aceder à conta (`zubiaks@outlook.pt`, referido em `SECURITY.md`).
- [ ] Finalidades e fundamentos jurídicos correspondem ao funcionamento real (verificar quando a BD estiver configurada).
- [ ] Apenas são recolhidos dados necessários (verificar quando a BD estiver configurada).
- [ ] Campos facultativos ficam vazios ou privados por defeito.
- [ ] Email não é apresentado em perfis públicos.
- [ ] Preferências de acessibilidade permanecem privadas.
- [ ] Processo de acesso, retificação, eliminação, oposição e portabilidade testado.
- [ ] Pedidos de direitos ficam registados com data e estado.
- [ ] Resposta a pedidos prevista, em regra, no prazo de um mês.
- [ ] Processo de eliminação da conta testado de ponta a ponta (`/api/auth/apagar`, com `on delete cascade`).
- [ ] Conteúdo colaborativo é anonimizado quando aplicável.
- [ ] Prazos de conservação foram implementados tecnicamente (só com BD).
- [ ] Cópias de segurança respeitam a rotação definida (só com BD).
- [ ] Idade mínima de 16 anos é apresentada no registo.
- [ ] Não são criadas contas autónomas para menores de 16 anos.
- [ ] Prestadores e subcontratantes estão documentados (Vercel, GitHub, futuro domínio).
- [ ] Acordos de tratamento de dados foram verificados, quando aplicável.
- [ ] Transferências internacionais e mecanismos jurídicos foram registados.
- [ ] Procedimento de violação de dados pessoais está documentado (`SECURITY.md` v3.0).
- [x] Existe método para comunicar uma violação sem iniciar sessão (`SECURITY.md`).

---

## 5. Cookies e Google Analytics 4

- [x] Banner apresentado na primeira visita antes de qualquer análise opcional.
- [x] Botões **Aceitar opcionais**, **Recusar opcionais** e **Personalizar** funcionam.
- [x] Aceitar e recusar têm facilidade e destaque equivalentes.
- [x] Nenhuma caixa opcional está selecionada por defeito.
- [x] Fechar ou ignorar o banner não é interpretado como consentimento.
- [x] Escolha guardada em `bitraiz-cookie-consent-v1`.
- [x] Botão permanente **Definições de cookies** disponível após a escolha.
- [x] Retirada do consentimento é tão simples como a autorização.
- [x] Google Analytics 4 não carrega antes do consentimento.
- [ ] ID `NEXT_PUBLIC_GA_MEASUREMENT_ID` configurado apenas no ambiente adequado (pendente — criar propriedade GA4).
- [x] `analytics_storage` só é autorizado após consentimento.
- [x] `ad_storage`, `ad_user_data` e `ad_personalization` permanecem recusados.
- [x] Google Signals está desativado.
- [x] Google Ads, remarketing e publicidade personalizada estão desativados.
- [ ] Cookies `_ga` e `_ga_<ID>` foram confirmados numa auditoria real (pendente — sem ID GA4 não há cookies).
- [ ] Duração real dos cookies foi atualizada na Política de Cookies.
- [ ] Prazo de retenção da propriedade GA4 foi definido e registado.
- [ ] O DebugView do GA4 recebe eventos apenas após consentimento.
- [ ] A retirada do consentimento impede novos eventos.
- [ ] Espaços privados e áreas administrativas não enviam nomes, conteúdos ou identificadores sensíveis para análise.
- [ ] URLs e títulos de páginas privadas não são enviados para o GA4.
- [x] IP e outros dados não são usados para publicidade ou perfis comerciais.

### Teste mínimo no navegador

1. Abrir uma janela privada.
2. Confirmar que não existem pedidos a `googletagmanager.com` ou `google-analytics.com` antes do consentimento.
3. Recusar opcionais e confirmar que a análise continua bloqueada.
4. Limpar os dados do sítio e repetir o teste.
5. Aceitar análise e confirmar o carregamento de `gtag/js`.
6. Retirar o consentimento e confirmar que deixam de ser enviados novos eventos.

---

## 6. Acessibilidade

- [x] Objetivo de conformidade **WCAG 2.2, nível AA** registado (ver `docs/tecnico/ACESSIBILIDADE.md`).
- [ ] Navegação integral por teclado testada — **manual**
- [ ] Ordem de foco é lógica — **manual**
- [x] Foco é sempre visível — `:focus-visible` com anel de 2px em `app/globals.css`; o anel de rato é suprimido, o de teclado não.
- [x] Existe ligação **Saltar para o conteúdo principal** — verificada em todas as páginas por `npm run check:a11y`.
- [x] Estrutura de títulos não salta níveis sem motivo — idem.
- [x] Regiões `header`, `nav`, `main` e `footer` são usadas corretamente — `main` único, verificado por página.
- [x] Cada página apresenta um título principal claro — um `<h1>` por página, verificado.
- [x] Formulários possuem rótulos associados aos campos — verificado (o rótulo envolve o campo).
- [ ] Erros são explicados em texto e não apenas por cor — **manual** (hoje há formulário de contribuições, pesquisa e login OAuth)
- [ ] Contraste de texto e componentes foi medido — **manual**; requer `jsdom` para o axe medir
- [ ] Ampliação até 200% não perde conteúdo nem funcionalidade — **manual**
- [ ] Interface funciona a 320 píxeis de largura sem deslocamento horizontal indevido — **manual**
- [x] `prefers-reduced-motion` é respeitado — `app/globals.css`, `app/page.module.css` e `CookieConsentBanner.module.css`.
- [ ] Modo de alto contraste do sistema foi testado — **manual**
- [ ] Leitor de ecrã testado, por exemplo NVDA com Microsoft Edge ou Mozilla Firefox — **manual**
- [ ] Banner e painel de cookies funcionam por teclado e leitor de ecrã — **manual** (o código tem `role="dialog"`, `aria-modal` e fecha com `Esc`)
- [x] Janelas modais controlam o foco e fecham com `Esc` — `role="dialog"` com `aria-modal` verificado; o fecho com `Esc` está em `CookieConsentBanner.tsx`.
- [x] Mensagens dinâmicas relevantes usam regiões `aria-live` adequadas — `role="status"` com `aria-live="polite"` nas pesquisas e no banner.
- [x] Elementos temáticos não escondem a função real — sem `div` clicáveis; navegação por `a` e `button`.
- [x] Não existem limites de tempo injustificados — não há sessões com timeout curto.
- [ ] Processo para comunicar barreiras de acessibilidade está disponível — **falta criar uma página de contacto/`mailto:`**

### Ferramentas de verificação

- [x] Verificação estrutural automática — `npm run check:a11y` (corre dentro de
      `npm run check`), todas as páginas do build: `lang`, `main` único, `h1`, salto, níveis de
      título, `alt`, rótulos, `aria-modal`.
- [ ] axe-core (WCAG 2.2 A/AA) — o script já o suporta; falta instalar o
      `jsdom` (`npm i -D jsdom`) para o correr sobre o build.
- [ ] Lighthouse Accessibility executado.
- [ ] Accessibility Insights for Web executado.
- [ ] Teste manual por teclado concluído.
- [ ] Teste manual com leitor de ecrã concluído.

A aprovação automática não substitui os testes manuais. O que o script
consegue provar está marcado acima; o resto exige um browser.

---

## 7. Autenticação e contas — Anel 2 (opcional, com OAuth GitHub + BD)

**Aplica-se quando** `COMMUNITY_DATABASE_URL` e as chaves OAuth GitHub estão
definidas. Sem elas, `/entrar` responde "não disponível" e o resto da
plataforma não muda — Anel 2 inativo.

A autenticação atual é **OAuth GitHub com PKCE S256**. Não há password,
nem multifator, nem verificação de email — o GitHub faz essa parte. Os
itens abaixo refletem isso.

- [ ] Conta é criada apenas com os dados que o GitHub devolve (sem password local).
- [ ] Termos e políticas são ligados junto ao botão "Entrar com GitHub".
- [ ] Aceitação não usa caixas previamente selecionadas.
- [ ] `code_verifier` do PKCE nunca sai do servidor.
- [ ] `state` é validado a cada callback (proteção CSRF).
- [ ] `client_secret` só existe no servidor, nunca no cliente.
- [ ] Sessões são gravadas em tabela (`sessions`), não em JWT auto-contido.
- [ ] Sessões podem ser terminadas e revogadas (`/api/auth/sair`, `DELETE` na tabela).
- [ ] Alteração de email requer confirmação no GitHub (não há email local).
- [ ] Proteções contra tentativas repetidas no `/api/auth/callback/github` foram implementadas.
- [ ] Conta suspensa não consegue contornar restrições através de nova sessão.
- [ ] Processo de eliminação da conta é acessível (`/api/auth/apagar`) e confirmado.
- [ ] Eliminação faz `on delete cascade` (favoritos, sessões, membros de espaços, etc.).
- [ ] Estado de autenticação não é incluído em páginas armazenadas publicamente em cache.
- [ ] Sem BD/OAuth: `/entrar` diz "não disponível" e o resto da plataforma não muda.

---

## 8. Espaços privados — Anel 3 (opcional, com OAuth GitHub + BD)

**Aplica-se quando** o Anel 2 está ativo. Sem ele, `/espacos` responde
404 genérico (não revela a existência).

- [x] Espaços privados são invisíveis por defeito (`noindex` + 404 genérico).
- [x] Um visitante não consegue confirmar que um espaço existe.
- [x] A resposta sem autorização é genérica.
- [x] Nomes de espaços não surgem em pesquisa pública.
- [x] Espaços não surgem em perfis, feeds, recomendações ou mapas do site.
- [x] Páginas privadas incluem `noindex` e não são expostas por pré-visualizações.
- [x] Permissões são validadas no servidor e na base de dados (`lib/spaces/`, `lib/db/`).
- [x] Identificadores não permitem enumeração simples.
- [x] Ficheiros privados usam autorização e ligações temporárias quando necessário.
- [x] Convites são individuais, revogáveis e têm validade limitada (`scripts/espaco.mjs convidar`).
- [x] Remoção de membro revoga imediatamente sessões e acesso ao espaço.
- [x] Recompensas privadas não revelam a identidade do grupo (não há recompensas — §13).
- [x] Notificações não expõem conteúdo privado no assunto ou pré-visualização (não há notificações).
- [ ] Google Analytics 4 não recebe rotas, títulos ou eventos de espaços privados.
- [x] Acesso administrativo excecional é registado (via CLI).
- [x] Regras internas de cada espaço são visíveis apenas a pessoas autorizadas.

### Testes de autorização obrigatórios

- [ ] Visitante tenta abrir URL privada conhecida.
- [ ] Membro de um espaço tenta abrir outro espaço.
- [ ] Antigo membro tenta reutilizar uma ligação ou sessão.
- [ ] Convite expirado é rejeitado.
- [ ] Ficheiro privado não abre sem autorização.
- [ ] Pesquisa não devolve títulos ou excertos privados.

---

## 9. Mensagens privadas

**Não implementado em v0.17.1.** Manter como referência para versão futura.

- [ ] PM são visíveis apenas ao remetente e destinatário.
- [ ] Acesso administrativo exige motivo legítimo e fica registado.
- [ ] Bloqueio de utilizadores funciona.
- [ ] Denúncia de PM funciona.
- [ ] Limites contra spam estão ativos.
- [ ] Anexos são validados por tipo e tamanho.
- [ ] Anexos não são executados diretamente.
- [ ] Conteúdo malicioso é bloqueado ou isolado.
- [ ] Notificações não revelam conteúdo sensível.
- [ ] Palavras-passe e códigos não são solicitados pela equipa.
- [ ] Prazos de conservação correspondem à Política de Privacidade.
- [ ] Pedidos à equipa têm confirmação de receção.
- [ ] Há categorias para segurança, privacidade, acessibilidade e recurso.

---

## 10. Segurança técnica

- [ ] Todas as páginas usam HTTPS.
- [ ] HTTP redireciona para HTTPS.
- [x] Segredos não estão no Git nem no código do cliente.
- [x] `.env.local` está excluído pelo `.gitignore`.
- [x] Variáveis públicas usam `NEXT_PUBLIC_` apenas quando podem ser expostas.
- [ ] Dependências foram auditadas com `npm audit` ou ferramenta equivalente (10 vulnerabilidades dev conhecidas, ver `ROADMAP.md`; nenhuma em produção).
- [ ] Dependências desnecessárias foram removidas.
- [ ] Cabeçalhos de segurança foram configurados.
- [ ] Content Security Policy foi testada.
- [ ] Proteção contra clickjacking está ativa.
- [ ] Política de `Referrer-Policy` está definida.
- [ ] Permissões do navegador são restringidas por `Permissions-Policy`.
- [ ] Entradas do utilizador são validadas no servidor.
- [x] Saídas são escapadas para prevenir XSS (`react-markdown` renderiza para React, não `dangerouslySetInnerHTML`).
- [ ] Operações sensíveis têm proteção contra CSRF quando aplicável.
- [ ] Carregamentos de ficheiros têm limites e validação.
- [ ] Mensagens de erro não expõem pilhas, segredos ou detalhes internos.
- [ ] Contas administrativas usam privilégios mínimos.
- [ ] Registos não guardam palavras-passe, tokens ou conteúdo privado desnecessário.
- [ ] Cópias de segurança estão cifradas e com acesso restrito.
- [ ] Reposição de cópia de segurança foi testada.
- [ ] Procedimento de atualização urgente está documentado.
- [ ] Plano de resposta a incidentes foi ensaiado.

---

## 11. Base de dados e permissões — Anel 2/3 (opcional, com BD)

**Aplica-se quando** `COMMUNITY_DATABASE_URL` está definida. Migrações em
`lib/db/migrations.ts` (`0001_esquema_inicial`, `0002_contas`); estado com
`npm run db:status`, aplicação com `npm run db:migrate`.

- [ ] Migrações aplicam-se sem erro num ambiente limpo.
- [ ] Migrações têm estratégia de reversão (migração `down` por migração).
- [ ] Chaves estrangeiras e restrições estão definidas (`on delete cascade`).
- [ ] Dados privados não dependem apenas de filtros da interface.
- [ ] Políticas de acesso por linha estão configuradas, se a tecnologia as suportar.
- [ ] Funções globais e funções por espaço estão separadas (`spaces`, `space_members`).
- [ ] Visitante, membro, colaborador, editor, moderador, responsável e administrador foram testados.
- [ ] Um membro não consegue elevar as próprias permissões.
- [ ] Operações administrativas geram registo de auditoria.
- [ ] Eliminação e anonimização respeitam relações entre dados.
- [ ] Índices necessários à pesquisa e autorização estão criados.
- [ ] Dados de teste não existem na produção.
- [ ] `npm run db:status` mostra todas as migrações aplicadas.
- [ ] `lib/db/memory.ts` e `lib/db/postgres.ts` produzem o mesmo comportamento nos testes.

---

## 12. Fórum e comunidade

**Não implementado em v0.17.1.** Existe apenas o sistema de contribuições
(`/contribuir`, `/contribuir/mural`) com revisão humana. Manter o resto como
referência para versão futura.

- [ ] Categorias iniciais são poucas e compreensíveis.
- [ ] Regulamento e Código de Conduta estão fixos e bloqueados.
- [ ] Processo de denúncia é visível.
- [ ] Processo de recurso está disponível por PM.
- [ ] Permissões para criar, responder, editar e apagar foram testadas.
- [ ] Novos membros têm limites adequados contra spam.
- [ ] Ligações e anexos de novos membros são moderados quando necessário.
- [ ] Conteúdo duplicado pode ser unido ou redirecionado.
- [ ] Moderação consegue ocultar conteúdo perigoso rapidamente.
- [ ] Ações de moderação relevantes ficam registadas.
- [ ] Não existe classificação pública humilhante de sanções.
- [ ] Níveis e recompensas não concedem automaticamente poder de moderação.

---

## 13. Recompensas

**Não implementado em v0.17.1.** Manter como referência para versão futura.

- [ ] Valores de XP e limites estão documentados.
- [ ] XP só é atribuído após condição verificável.
- [ ] Limites diários contra atividade artificial estão ativos.
- [ ] Conteúdo rejeitado não atribui XP.
- [ ] Manipulação pode ser corrigida por administrador.
- [ ] Histórico de alterações de XP existe.
- [ ] Guia e Guardião exigem atribuição manual.
- [ ] Recompensas não concedem acesso privado ou vantagem escolar.
- [ ] Distintivos têm critérios públicos.
- [ ] Atividade privada não aparece em classificações públicas.
- [ ] O sistema foi testado com contas duplicadas e reações recíprocas.

---

## 14. Desempenho e compatibilidade

- [ ] Testado em Microsoft Edge, Mozilla Firefox, Google Chrome e Apple Safari quando disponível.
- [ ] Testado em computador e telemóvel.
- [ ] Página inicial carrega adequadamente numa ligação móvel normal.
- [x] Imagens têm dimensões e formatos adequados (regra documentada em `GUIA-IMAGENS-E-DIAGRAMAS.md`).
- [x] Fontes não bloqueiam desnecessariamente a renderização (sem download de fontes).
- [ ] JavaScript não essencial foi reduzido.
- [ ] Estados de carregamento, vazio e erro foram implementados.
- [ ] Erros de rede permitem nova tentativa.
- [ ] Páginas públicas têm metadados e URL canónica.
- [x] `robots.txt` está correto.
- [x] `sitemap.xml` contém apenas páginas públicas.
- [x] Página `404` é clara e útil.
- [x] Página de erro geral não expõe informação técnica.
- [ ] Core Web Vitals foram avaliadas em ambiente de produção ou equivalente.

---

## 15. Testes automatizados e manuais

- [x] Verificação de tipos TypeScript concluída.
- [x] ESLint concluído sem erros bloqueadores.
- [x] Compilação de produção concluída.
- [x] Testes unitários concluídos (556 testes, 24 ficheiros).
- [x] Testes de integração concluídos.
- [ ] Fluxos críticos testados de ponta a ponta.
- [ ] Registo, autenticação e recuperação testados (OAuth GitHub — manual).
- [x] Consentimento de cookies testado.
- [ ] Permissões de espaços privados testadas (com BD configurada).
- [ ] PM, bloqueio e denúncia testados (não implementado).
- [ ] Eliminação da conta testada (com BD configurada).
- [ ] Exportação ou acesso aos dados testado (JSON export existe em `/meu-espaco`).
- [x] Testes de acessibilidade executados (estruturais; axe pendente).
- [ ] Testes de segurança básicos executados.
- [ ] Não existem erros inesperados na consola do navegador.
- [ ] Não existem pedidos de rede falhados sem tratamento.

### Comandos mínimos sugeridos

```bash
npm ci
npm run lint
npm run typecheck
npm run check:fast   # pre-commit: lint + typecheck + check-docs + check-images + check:futuro + check:manifest
npm run check        # CI: check:fast + test + build
npm test             # vitest run
npm run build
```
