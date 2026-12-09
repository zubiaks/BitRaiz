# Checklist de Lançamento do Camada Zero

**Versão do checklist:** 2.1  
**Última atualização:** 2026-12-09  
**Aplicável a:** v1.0.0 (lançamento público completo)  
**Responsável:** Zubiaks

> Este documento cobre o lançamento da **plataforma completa** — wiki,
> recursos, laboratórios, projetos, fórum, autenticação, espaços privados,
> PM, recompensas.
>
> No estado atual (v0.5.6), a maioria destes módulos não existe. Ver
> secção **"Aplicável hoje (v0.5.6)"** abaixo para saber o que verificar
> agora. As restantes secções ficam como referência para quando cada
> módulo for implementado.
>
> Um item só deve ser assinalado quando tiver sido **executado e verificado**.

---

## Como usar este checklist

Cada secção aplica-se num estado específico do projeto. Antes de percorrer
o documento, identifique o estado atual:

| Secção                       | Aplica-se                     |
| ---------------------------- | ----------------------------- |
| 1. Âmbito                    | v0.5.6 (adaptar versão)       |
| 2. Identidade e conteúdo     | v0.5.6                        |
| 3. Documentos públicos       | v0.5.6                        |
| 4. Privacidade e RGPD        | v0.5.6 (parcial — sem contas) |
| 5. Cookies e GA4             | v0.5.6                        |
| 6. Acessibilidade            | v0.5.6                        |
| 7. Autenticação              | quando `auth` existir         |
| 8. Espaços privados          | quando `spaces` existir       |
| 9. PM                        | quando `messaging` existir    |
| 10. Segurança técnica        | v0.5.6                        |
| 11. Base de dados            | quando DB existir             |
| 12. Fórum e comunidade       | quando `community` existir    |
| 13. Recompensas              | quando `rewards` existir      |
| 14. Desempenho               | v0.5.6                        |
| 15. Testes                   | v0.5.6                        |
| 16. Infraestrutura           | v0.5.6 (depende de domínio)   |
| 17. Git e documentação       | v0.5.6                        |
| 18. Preparação da comunidade | quando `community` existir    |
| 19. Ensaio                   | v1.0.0                        |
| 20. Aprovação                | v1.0.0                        |

---

## Aplicável hoje (v0.5.6)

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
- [x] Nenhum link de partilha social quebrado: `og/camada-zero.png` (1200×630) existe e responde 200
- [ ] Acessibilidade: zero violações "serious" ou "critical" em axe DevTools — **teste manual**
- [x] Nenhuma página responde com erro 500 em navegação normal (59 páginas SSG, todas 200)

### Recomendado — antes de promoção ativa

- [x] `app/not-found.tsx` — página 404 clara e útil
- [x] `app/error.tsx` — boundary de erro amigável (mostra `digest`, não a stack)
- [x] `app/sitemap.ts` — sitemap XML automático
- [x] `app/robots.ts` — robots.txt com regras corretas
- [x] `favicon.ico`, `apple-touch-icon.png`, `manifest.webmanifest` em `public/`
- [x] `og/camada-zero.png` (1200×630)
- [x] `react-markdown` + `remark-gfm` em `dependencies`
- [x] Tipografia: as fontes do sistema estão assumidas (`Inter`/`Space Grotesk` como
      primeira escolha da pilha, sem download). `0.5.0.md` descreve a pilha real.
- [x] `vitest` instalado, 6 ficheiros e 364 testes (`lib/`, `tests/`)
- [x] `.github/workflows/ci.yml` a correr `npm run check`
- [x] `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `README.md` atualizados
- [x] Handle `@camadazero` removido da metadata do X (a conta não existe)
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

- Toda a secção 7 (autenticação), 8 (espaços privados), 9 (PM), 11 (base de dados), 12 (fórum), 13 (recompensas)
- Em §4: eliminação de conta, processo de direitos, exportação
- Em §5: "espaços privados, PM e áreas administrativas não enviam..."
- Em §6: teste com NVDA/Edge (a fazer quando houver CI de acessibilidade)
- Em §16: monitorização, alertas, cópias de segurança (quando houver produção)
- Em §18: tudo (precisa de fórum e comunidade)
- Em §19 e §20: ensaio completo e assinatura (v1.0.0)

---

> **Nota sobre `npm test`:** o script existe (`vitest run`) e corre dentro de
> `npm run check`. Ver `BOAS-PRATICAS-DE-CODIGO.md` §8.

---

## Estado geral

- [ ] **Nome da versão:** definido, por exemplo `0.1.0`.
- [ ] **Data prevista de lançamento:** definida.
- [ ] **Responsável pelo lançamento:** Zubiaks.
- [ ] **Ambiente de produção:** identificado.
- [ ] **Domínio público:** definido e configurado.
- [ ] **Plano de reversão:** preparado e testado.
- [ ] **Decisão final:** `APROVADO`, `ADIADO` ou `CANCELADO`.

---

## 1. Âmbito da primeira versão

- [ ] Funcionalidades incluídas na versão `0.4.1` documentadas.
- [ ] Funcionalidades adiadas identificadas no roteiro.
- [ ] Não existem páginas ou botões que prometam funções indisponíveis.
- [ ] Conteúdo de demonstração removido ou claramente identificado.
- [ ] Pesquisa, navegação e páginas públicas funcionam sem conta.
- [ ] Área administrativa não está acessível a visitantes.
- [ ] Espaços privados permanecem invisíveis para utilizadores sem autorização.
- [ ] Mensagens de funcionalidades futuras são claras e não induzem em erro.

### Critério de aprovação

A primeira versão tem um objetivo limitado, compreensível e executável. Nenhuma função crítica depende de trabalho ainda não concluído.

---

## 2. Identidade e conteúdo

- [ ] Nome **Camada Zero** aplicado de forma consistente.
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

- [ ] `REGULAMENTO.md` publicado na versão `1.0`.
- [ ] `REGULAMENTO-FORUM.md` preparado para tópico fixo e bloqueado.
- [ ] `CODIGO-DE-CONDUTA.md` publicado na versão `1.0`.
- [ ] `CODIGO-DE-CONDUTA-FORUM.md` preparado para tópico fixo e bloqueado.
- [ ] `POLITICA-DE-PRIVACIDADE.md` publicada e acessível antes do registo.
- [ ] `POLITICA-DE-COOKIES.md` publicada e ligada ao banner.
- [ ] Campos `[A DEFINIR ANTES DO LANÇAMENTO]` resolvidos ou a funcionalidade correspondente desativada.
- [ ] Datas, versões e nome do responsável são consistentes.
- [ ] Índices e ligações internas funcionam no Git.
- [ ] Formatação foi verificada no fórum real.
- [ ] Alterações futuras têm um processo de versionamento definido.
- [ ] Documentos podem ser consultados sem iniciar sessão.

### Bloqueio de lançamento

O lançamento público não deve avançar se a Política de Privacidade mantiver por preencher prestadores efetivamente usados, local de tratamento, canal alternativo às PM ou configuração de conservação do Google Analytics 4.

---

## 4. Privacidade e RGPD

- [ ] Responsável pelo tratamento identificado como **Zubiaks**.
- [ ] Canal alternativo às PM definido para quem não consegue aceder à conta.
- [ ] Finalidades e fundamentos jurídicos correspondem ao funcionamento real.
- [ ] Apenas são recolhidos dados necessários.
- [ ] Campos facultativos ficam vazios ou privados por defeito.
- [ ] Email não é apresentado em perfis públicos.
- [ ] Preferências de acessibilidade permanecem privadas.
- [ ] Processo de acesso, retificação, eliminação, oposição e portabilidade testado.
- [ ] Pedidos de direitos ficam registados com data e estado.
- [ ] Resposta a pedidos prevista, em regra, no prazo de um mês.
- [ ] Processo de eliminação da conta testado de ponta a ponta.
- [ ] Conteúdo colaborativo é anonimizado quando aplicável.
- [ ] Prazos de conservação foram implementados tecnicamente.
- [ ] Cópias de segurança respeitam a rotação definida.
- [ ] Idade mínima de 16 anos é apresentada no registo.
- [ ] Não são criadas contas autónomas para menores de 16 anos.
- [ ] Prestadores e subcontratantes estão documentados.
- [ ] Acordos de tratamento de dados foram verificados, quando aplicável.
- [ ] Transferências internacionais e mecanismos jurídicos foram registados.
- [ ] Procedimento de violação de dados pessoais está documentado.
- [ ] Existe método para comunicar uma violação sem iniciar sessão.

---

## 5. Cookies e Google Analytics 4

- [ ] Banner apresentado na primeira visita antes de qualquer análise opcional.
- [ ] Botões **Aceitar opcionais**, **Recusar opcionais** e **Personalizar** funcionam.
- [ ] Aceitar e recusar têm facilidade e destaque equivalentes.
- [ ] Nenhuma caixa opcional está selecionada por defeito.
- [ ] Fechar ou ignorar o banner não é interpretado como consentimento.
- [ ] Escolha guardada em `camada-zero-cookie-consent-v1`.
- [ ] Botão permanente **Definições de cookies** disponível após a escolha.
- [ ] Retirada do consentimento é tão simples como a autorização.
- [ ] Google Analytics 4 não carrega antes do consentimento.
- [ ] ID `NEXT_PUBLIC_GA_MEASUREMENT_ID` configurado apenas no ambiente adequado.
- [ ] `analytics_storage` só é autorizado após consentimento.
- [ ] `ad_storage`, `ad_user_data` e `ad_personalization` permanecem recusados.
- [ ] Google Signals está desativado.
- [ ] Google Ads, remarketing e publicidade personalizada estão desativados.
- [ ] Cookies `_ga` e `_ga_<ID>` foram confirmados numa auditoria real.
- [ ] Duração real dos cookies foi atualizada na Política de Cookies.
- [ ] Prazo de retenção da propriedade GA4 foi definido e registado.
- [ ] O DebugView do GA4 recebe eventos apenas após consentimento.
- [ ] A retirada do consentimento impede novos eventos.
- [ ] Espaços privados, PM e áreas administrativas não enviam nomes, conteúdos ou identificadores sensíveis para análise.
- [ ] URLs e títulos de páginas privadas não são enviados para o GA4.
- [ ] IP e outros dados não são usados para publicidade ou perfis comerciais.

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
- [ ] Erros são explicados em texto e não apenas por cor — **manual** (hoje só há um formulário de pesquisa, sem validação)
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
- [x] Não existem limites de tempo injustificados — não há sessões nem temporizadores.
- [ ] Processo para comunicar barreiras de acessibilidade está disponível — **falta criar uma página de contacto/`mailto:`**

### Ferramentas de verificação

- [x] Verificação estrutural automática — `npm run check:a11y` (corre dentro de
      `npm run check`), 57 páginas: `lang`, `main` único, `h1`, salto, níveis de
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

## 7. Autenticação e contas

- [ ] Registo utiliza apenas os campos necessários.
- [ ] Termos e políticas são ligados junto à criação da conta.
- [ ] Aceitação não usa caixas previamente selecionadas.
- [ ] Verificação de email funciona.
- [ ] Recuperação de palavra-passe funciona.
- [ ] Mensagens de recuperação não confirmam indevidamente a existência de contas.
- [ ] Palavras-passe nunca são guardadas em texto simples.
- [ ] Autenticação multifator está disponível para administradores.
- [ ] Sessões podem ser terminadas e revogadas.
- [ ] Alteração de email requer confirmação adequada.
- [ ] Proteções contra tentativas repetidas foram implementadas.
- [ ] Contas não confirmadas são eliminadas após o prazo definido.
- [ ] Conta suspensa não consegue contornar restrições através de nova sessão.
- [ ] Processo de eliminação da conta é acessível e confirmado.
- [ ] Estado de autenticação não é incluído em páginas armazenadas publicamente em cache.

---

## 8. Espaços privados

- [ ] Espaços privados são invisíveis por defeito.
- [ ] Um visitante não consegue confirmar que um espaço existe.
- [ ] A resposta sem autorização é genérica.
- [ ] Nomes de espaços não surgem em pesquisa pública.
- [ ] Espaços não surgem em perfis, feeds, recomendações ou mapas do site.
- [ ] Páginas privadas incluem `noindex` e não são expostas por pré-visualizações.
- [ ] Permissões são validadas no servidor e na base de dados.
- [ ] Identificadores não permitem enumeração simples.
- [ ] Ficheiros privados usam autorização e ligações temporárias quando necessário.
- [ ] Convites são individuais, revogáveis e têm validade limitada.
- [ ] Remoção de membro revoga imediatamente sessões e acesso ao espaço.
- [ ] Recompensas privadas não revelam a identidade do grupo.
- [ ] Notificações não expõem conteúdo privado no assunto ou pré-visualização.
- [ ] Google Analytics 4 não recebe rotas, títulos ou eventos de espaços privados.
- [ ] Acesso administrativo excecional é registado.
- [ ] Regras internas de cada espaço são visíveis apenas a pessoas autorizadas.

### Testes de autorização obrigatórios

- [ ] Visitante tenta abrir URL privada conhecida.
- [ ] Membro de um espaço tenta abrir outro espaço.
- [ ] Antigo membro tenta reutilizar uma ligação ou sessão.
- [ ] Convite expirado é rejeitado.
- [ ] Ficheiro privado não abre sem autorização.
- [ ] Pesquisa não devolve títulos ou excertos privados.

---

## 9. Mensagens privadas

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
- [ ] Segredos não estão no Git nem no código do cliente.
- [ ] `.env.local` está excluído pelo `.gitignore`.
- [ ] Variáveis públicas usam `NEXT_PUBLIC_` apenas quando podem ser expostas.
- [ ] Dependências foram auditadas com `npm audit` ou ferramenta equivalente.
- [ ] Dependências desnecessárias foram removidas.
- [ ] Cabeçalhos de segurança foram configurados.
- [ ] Content Security Policy foi testada.
- [ ] Proteção contra clickjacking está ativa.
- [ ] Política de `Referrer-Policy` está definida.
- [ ] Permissões do navegador são restringidas por `Permissions-Policy`.
- [ ] Entradas do utilizador são validadas no servidor.
- [ ] Saídas são escapadas para prevenir XSS.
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

## 11. Base de dados e permissões

- [ ] Migrações aplicam-se sem erro num ambiente limpo.
- [ ] Migrações têm estratégia de reversão.
- [ ] Chaves estrangeiras e restrições estão definidas.
- [ ] Dados privados não dependem apenas de filtros da interface.
- [ ] Políticas de acesso por linha estão configuradas, se a tecnologia as suportar.
- [ ] Funções globais e funções por espaço estão separadas.
- [ ] Visitante, membro, colaborador, editor, moderador, responsável e administrador foram testados.
- [ ] Um membro não consegue elevar as próprias permissões.
- [ ] Operações administrativas geram registo de auditoria.
- [ ] Eliminação e anonimização respeitam relações entre dados.
- [ ] Índices necessários à pesquisa e autorização estão criados.
- [ ] Dados de teste não existem na produção.

---

## 12. Fórum e comunidade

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
- [ ] Imagens têm dimensões e formatos adequados.
- [ ] Fontes não bloqueiam desnecessariamente a renderização.
- [ ] JavaScript não essencial foi reduzido.
- [ ] Estados de carregamento, vazio e erro foram implementados.
- [ ] Erros de rede permitem nova tentativa.
- [ ] Páginas públicas têm metadados e URL canónica.
- [ ] `robots.txt` está correto.
- [ ] `sitemap.xml` contém apenas páginas públicas.
- [ ] Página `404` é clara e útil.
- [ ] Página de erro geral não expõe informação técnica.
- [ ] Core Web Vitals foram avaliadas em ambiente de produção ou equivalente.

---

## 15. Testes automatizados e manuais

- [ ] Verificação de tipos TypeScript concluída.
- [ ] ESLint concluído sem erros bloqueadores.
- [ ] Compilação de produção concluída.
- [ ] Testes unitários concluídos.
- [ ] Testes de integração concluídos.
- [ ] Fluxos críticos testados de ponta a ponta.
- [ ] Registo, autenticação e recuperação testados.
- [ ] Consentimento de cookies testado.
- [ ] Permissões de espaços privados testadas.
- [ ] PM, bloqueio e denúncia testados.
- [ ] Eliminação da conta testada.
- [ ] Exportação ou acesso aos dados testado.
- [ ] Testes de acessibilidade executados.
- [ ] Testes de segurança básicos executados.
- [ ] Não existem erros inesperados na consola do navegador.
- [ ] Não existem pedidos de rede falhados sem tratamento.

### Comandos mínimos sugeridos

```bash
npm ci
npm run lint
npm run typecheck
npm run check:fast   # pre-commit: lint + typecheck + check-docs + check-images
npm run check        # CI: check:fast + test + build
npm test             # vitest run
npm run build
```

Todos os comandos acima existem e passam na v0.5.6.
---

## 16. Infraestrutura e operação

- [ ] Domínio e DNS estão configurados.
- [ ] Certificado TLS está válido e renova automaticamente.
- [ ] Ambientes de desenvolvimento, teste e produção estão separados.
- [ ] Variáveis de ambiente de produção estão configuradas.
- [ ] Acesso à plataforma de alojamento está protegido por MFA.
- [ ] Monitorização de disponibilidade está ativa.
- [ ] Alertas críticos chegam a Zubiaks.
- [ ] Registos têm acesso restrito e prazo de conservação.
- [ ] Cópias de segurança automáticas estão ativas.
- [ ] Reposição foi testada e documentada.
- [ ] Limites do plano gratuito ou pago são conhecidos.
- [ ] Existe plano para excesso de tráfego, armazenamento ou email.
- [ ] Estado dos prestadores externos pode ser consultado.
- [ ] Processo de manutenção programada está definido.

---

## 17. Git e documentação técnica

- [ ] Repositório tem `README.md` atualizado.
- [ ] Instruções de instalação funcionam num ambiente limpo.
- [ ] `LICENSE` foi escolhido e incluído.
- [ ] `CHANGELOG.md` inclui a versão de lançamento.
- [ ] `SECURITY.md` explica como comunicar vulnerabilidades.
- [ ] `CONTRIBUTING.md` define como contribuir.
- [ ] Documentos públicos estão organizados em `docs/`.
- [ ] Ficheiros de fórum estão identificados como versões de publicação.
- [ ] Não existem segredos no histórico Git.
- [ ] Branch principal está protegida.
- [ ] Alterações exigem revisão ou verificações automáticas quando possível.
- [ ] Tag da versão foi preparada, por exemplo `v0.1.0`.
- [ ] Commit de lançamento tem resumo e descrição completos.

---

## 18. Preparação da comunidade

- [ ] Página de boas-vindas explica o objetivo do Camada Zero.
- [ ] Primeiros passos apresentam como explorar, perguntar e contribuir.
- [ ] Existe conteúdo suficiente para a Plataforma não parecer vazia.
- [ ] Pelo menos uma página de cada área pública inicial foi revista.
- [ ] Existe uma pergunta e resposta de exemplo claramente identificada.
- [ ] Existe um laboratório introdutório seguro.
- [ ] Processo de sugestão de conteúdo funciona.
- [ ] Moderadores ou responsáveis iniciais conhecem as regras.
- [ ] Mensagens automáticas usam tom claro, inclusivo e não infantil.
- [ ] Não existem espaços privados ou membros reais expostos em capturas de ecrã ou demonstrações.

---

## 19. Ensaio do lançamento

- [ ] Foi criado um ambiente equivalente à produção.
- [ ] Foi executado o processo completo de publicação.
- [ ] Migrações foram aplicadas.
- [ ] Foi criada uma conta normal e uma conta administrativa.
- [ ] Foi criado e removido um espaço privado de teste.
- [ ] Foi enviado e denunciado um PM de teste.
- [ ] Foi aceite e retirado consentimento de análise.
- [ ] Foi solicitada e concluída a eliminação de uma conta de teste.
- [ ] Foi simulada indisponibilidade de um prestador.
- [ ] Foi testada a reversão para a versão anterior.
- [ ] Problemas encontrados foram registados e resolvidos ou aceites formalmente.

---

## 20. Aprovação final

### Bloqueadores absolutos

O lançamento deve ser adiado se existir qualquer uma destas situações:

- [ ] Uma pessoa sem autorização consegue consultar ou confirmar um espaço privado.
- [ ] Google Analytics 4 carrega antes do consentimento.
- [ ] Segredos ou credenciais estão expostos.
- [ ] Não é possível eliminar ou revogar uma conta.
- [ ] Não existe canal alternativo para pedidos de privacidade sem acesso à conta.
- [ ] Documentos legais não correspondem ao funcionamento real.
- [ ] Falhas críticas de teclado ou leitor de ecrã impedem funções essenciais.
- [ ] Cópias de segurança não existem ou nunca foram testadas.
- [ ] A compilação de produção falha.
- [ ] Existem vulnerabilidades críticas conhecidas sem mitigação.

### Assinatura de lançamento

- [ ] Âmbito aprovado.
- [ ] Testes aprovados.
- [ ] Segurança aprovada.
- [ ] Privacidade aprovada.
- [ ] Acessibilidade aprovada.
- [ ] Conteúdo aprovado.
- [ ] Reversão preparada.

**Decisão:** [ ] APROVADO [ ] ADIADO [ ] CANCELADO  
**Versão:** ____________________  
**Data:** ____________________  
**Responsável:** Zubiaks  
**Observações:**

```text
____________________________________________________________________
____________________________________________________________________
____________________________________________________________________
```

---

## Registo de versões

| Versão |    Data    | Alteração                                                                                              |
| :----: | :--------: | ------------------------------------------------------------------------------------------------------ |
|  2.0   | 2026-12-08 | Separar itens aplicáveis hoje (v0.5.0) dos que dependem de módulos futuros; corrigir comandos de teste |
|  1.0   | 01/12/2026 | Primeira versão do checklist de lançamento                                                             |

---

**Checklist de Lançamento do Camada Zero · Versão 2.0**  
**Responsável:** Zubiaks
