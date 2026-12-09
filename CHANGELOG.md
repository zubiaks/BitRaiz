# Histórico de alterações

## 0.9.0 — 2026-12-09 · Identidade BitRaiz e importação

- **Mudança de nome: Camada Zero → BitRaiz.** 67 ficheiros de código e
  documentação, 3 ficheiros renomeados, identidade visual redesenhada.
- **`lib/site.ts`** — nome, sigla, descrição e chaves de armazenamento num só
  sítio; a próxima mudança de identidade é uma edição de um ficheiro.
- **Migração de chaves** — favoritos, tema e consentimento guardados sob o nome
  antigo continuam a ser lidos. A chave antiga nunca é apagada pelo código.
- **Importação do estado pessoal** em `/meu-espaco` («Recuperar de um
  ficheiro»), com limite de 1 MB, confirmação e mensagens de erro claras.
- **Cartão de partilha e ícone novos** — raiz binária, legível a 32 px.
- **14 testes novos** (9 de identidade, 6 de importação).
- **Marca no menu e no rodapé** passam a ler `lib/site.ts`: o cabeçalho ainda
  tinha «Camada Zero» escrito à mão, em duas tags separadas.
- **Repositório renomeado** para `zubiaks/BitRaiz`.
- **Documentos legais na v1.2** — identidade atualizada e notas de estado
  corrigidas: diziam «na v0.5.0 não existe tema nem preferências», o que já não
  é verdade. Registo de versões em cada um dos quatro documentos.

## 0.8.1 — 2026-12-09 · Temas e acessibilidade

- **Tema claro e escuro** com opção «seguir o sistema». A escolha é aplicada
  antes do primeiro pintar, sem flash escuro.
- **`app/temas.css`** — o tema claro é um bloco de variáveis; 62 cores fixas
  passaram a variáveis em 14 ficheiros, para um tema ser mesmo uma troca de
  paleta.
- **Contraste medido em teste** — `lib/personal/contrast.test.ts` verifica
  12 pares texto/fundo do tema claro contra o mínimo AA (4.5:1).
- **`prefers-contrast: more`** e **`forced-colors: active`** respeitados.
- Seletor de tema com `fieldset`/`legend` e botões de rádio: teclado e leitor
  de ecrã incluídos.

## 0.8.0 — 2026-12-09 · Personalização sem contas

- **`/meu-espaco`** — favoritos, visto recentemente, progresso de laboratórios
  e preferências, guardados no browser. Com exportação para JSON e botão para
  apagar tudo.
- **`lib/personal/`** — contrato de estado e armazenamento de browser. Chaves
  `(kind, slug)` em vez de ids de base de dados: migrar para conta é copiar.
- **`PersonalProvider`** — estado pessoal distribuído pela aplicação, sem
  erros de hidratação e sem renders em cascata.
- **`FavouriteButton`** — botão Guardar com `aria-pressed` e anúncio a
  leitores de ecrã; presente nas fichas de recurso.
- Novo item de navegação **O meu espaço**.

## 0.7.0 — 2026-12-09 · Contrato de armazenamento e visão da comunidade

- **`docs/tecnico/VISAO-COMUNIDADE.md`** — plano da comunidade: base de dados,
  esquema inicial, autenticação, favoritos, projetos de utilizadores e os
  critérios de aceitação de cada passo.
- **`lib/community/`** — interface `ContributionStore`, implementação de
  ficheiro, fábrica e funções públicas. Mudar de armazenamento é um ficheiro
  novo e uma linha na fábrica.
- **`lib/contributions.ts`** — passa a ter só tipos e validação, sem
  `server-only`, e por isso testável diretamente.
- **`npm run revisao`** — usa a camada de dados em vez de regras próprias.
- **8 testes de contrato** — correm contra a fábrica; servem de garantia para o
  Postgres futuro.
- ADRs 009 a 013.

## 0.6.1 — 2026-12-09 · Preparado para o futuro

- **`docs/tecnico/DECISOES-ARQUITETURA.md`** — oito ADRs que registam o que se
  decidiu, porquê e como se reverte.
- **`npm run check:futuro`** — verificador de dívida técnica: promessas sem
  data, placeholders mortos, contagens à mão e TODO esquecidos. Entra em
  `check:fast`.
- **`npm run revisao`** — fila de revisão local para aceitar, arquivar ou
  reabrir contribuições.
- As quatro áreas deixam de dizer «volta em breve» no estado vazio.
- Ficha do projeto: fora as contagens escritas à mão; a comunidade passa a
  área ativa.

## 0.6.0 — 2026-12-09 · Comunidade

- **`/contribuir`** — formulário sem contas para erros, correções, sugestões e
  propostas de artigo; honeypot, rate limit e validação dupla.
- **`/contribuir/mural`** — as contribuições aceites, com nome do autor e sem
  e-mail.
- **`POST /api/contribuicoes`** — valida e regista envios. Em desenvolvimento
  escreve em `content/contribuicoes.json`; em produção responde
  `persisted: false` e pede para enviar também por e-mail.
- Novo item **Comunidade** no cabeçalho; rodapé passa a apontar para páginas
  reais em vez de «Brevemente».
- Home: roadmap marca Comunidade como ativa e a secção final explica o modelo.
- `docs/COMUNIDADE.md` — modelo, regras de validação, privacidade e a condição
  para abrir contas e fórum.
- `vitest.config.ts` ganha um stub de `server-only`, para os loaders poderem ser
  testados diretamente.

## 0.5.10 — 2026-12-09 · Projetos sem «brevemente» e comunidade repensada

- Etiqueta «Brevemente» removida do item Projetos na navegação; o roadmap marca
  Projetos como concluído e o Fórum passa a ser o próximo passo — sem data.
- Ficha do projeto reescrita: o que a plataforma faz hoje, as decisões técnicas
  e a decisão de **não** abrir contas, perfis, fórum e espaços privados sem
  tração que os justifique.
- Regulamento v1.1: artigo 1 separa o que a plataforma disponibiliza do que está
  previsto; as restantes referências a PM e a datas «v0.6.0» saem do Código de
  Conduta, da Política de Privacidade e da Política de Cookies.

## 0.5.9 — 2026-12-09 · Módulo Projetos

- `lib/projects.ts`: loader com validação de `id` único, estado, datas e
  frontmatter obrigatório.
- `/projetos` passa de placeholder a listagem real: cartões com categoria,
  estado colorido, descrição e tecnologias.
- `/projetos/[...slug]` com página de detalhe, JSON-LD e ligações para o
  repositório e para o site em produção.
- Primeiro projeto publicado: a própria BitRaiz, com o problema, as
  decisões técnicas e o que falta.
- `noindex` removido e `/projetos` retirado de `robots.txt`; entra no sitemap.
- `tests/projects-frontmatter.test.ts` — 16 testes novos.

## 0.5.8 — 2026-12-09 · Recursos revistos

- **20 recursos reescritos** (`content/recursos/`): tabela de características
  (licença, sistemas, formato), «Para quem é útil» com quem **não** é para quem,
  pontos fortes com consequência prática, limitações com mitigação, alternativas
  com critério e instalação com comandos verificáveis.
- Conteúdo concreto em vez de genérico: o `.ppk` do PuTTY, o `^M` que quebra
  scripts, a licença do Docker Desktop, o Snap no Ubuntu, o SELinux no Fedora.
- Ligações a laboratórios e artigos da wiki a partir dos recursos relevantes.

## 0.5.7 — 2026-12-09 · Acessibilidade verificável

- `npm run check:a11y` audita 57 páginas do build e corre dentro de `npm run check`.
- `app/global-error.tsx` criado: fronteira de erro com `lang="pt-PT"` e tema.
- Corrigidos dois `<main>` nas páginas 404 e de erro.
- `docs/tecnico/ACESSIBILIDADE.md` e checklist §6 atualizado.

## 0.5.6 — 2026-12-09 · Metadata e assets

- Removido o handle `@camadazero` da metadata do X (a conta não existe).
- `og/bitraiz.png`, `apple-touch-icon.png`, `icon-192/512` e `favicon.ico`
  regenerados a partir dos SVG de origem e verificados.
- `public/README.md` e `docs/ESTADO-ATUAL.md` atualizados.
- **Checklist de lançamento revisto (v2.1)**: 21 itens verificados e marcados,
  com o que falta e porque falta (GA4, Search Console).
- `docs/atualizacoes/0.5.0.md` e `ESTADO-ATUAL.md` deixam de sugerir
  `next/font/google`: a pilha do sistema é a decisão assumida.

## 0.5.5 — 2026-12-09 · Wiki revista e diagramas

- 15 artigos da wiki revistos: tabelas com critério, consequência e alternativa
  em vez de listas vagas.
- `scripts/gen-diagrams.mjs` (`npm run diagrams`): 8 diagramas técnicos gerados
  em SVG + PNG na paleta do site.
- Imagens antigas recomprimidas de ~1,7 MB para ~0,4 MB cada.
- Guia de imagens atualizado com o fluxo de geração.
- Exercícios com resposta em `<details>` e ligações artigo ↔ laboratório.

## 0.5.4 — 2026-12-09 · Revisão dos laboratórios

- Os 11 laboratórios publicados revistos: sai o texto genérico partilhado,
  entra conteúdo específico de cada um.
- Cada comando acompanha explicação e resultado esperado, com mensagens de
  erro reais (`Author identity unknown`, `CONFLICT (content)`,
  `Could not get lock /var/lib/dpkg/lock-frontend`).
- Novas secções `## O que aprendeste` e `## Fontes` em todos os laboratórios.
- Correções de rigor: `Set-Content -Encoding utf8` no Git 001; `apt remove`
  mantém ficheiros de configuração; `git branch -d` como proteção;
  `ipconfig /all` com a linha real de cada parâmetro.
- 364 testes.

## 0.5.3 — 2026-12-08 · Links internos, páginas legais e sitemap

- 21 links internos partidos corrigidos em 9 artigos da wiki (slug com
  categoria).
- `tests/internal-links.test.ts`: links, imagens, artigos órfãos e âncoras.
- Wiki interligada: os 6 artigos sem ligações de entrada passam a ter.
- Rotas legais renderizam `docs/legal/*.md` em vez de um aviso.
- Sitemap sem `README`/`TEMPLATE-*`/laboratórios não publicados; `robots.txt`
  sem `Host`.
- Âncoras com hífen (`artigo-1-objeto`) e índices do Regulamento corrigidos.
- Homepage lê a versão de `package.json`.
- 364 testes.

## 0.5.2 — 2026-12-08 · Testes de conteúdo, CI e utilitários dos loaders

- `lib/loader-utils.ts`: `shouldIgnoreFile` e `matchesReference` partilhados
  por wiki, recursos e laboratórios.
- `lib/resources.ts` passa a ignorar templates e ficheiros com `_`.
- Testes de frontmatter sobre `content/` (wiki, recursos, laboratórios):
  campos obrigatórios, datas, IDs, referências cruzadas e ciclos.
- Testes unitários de `matchesReference` (regressão `lab-1` → `lab-11`).
- `.github/workflows/ci.yml` a correr `npm run check` em `main` e PRs.
- 351 testes; build com 59 páginas SSG.

## 0.5.1 — 2026-12-06 · Módulo de laboratórios completo (código)

- Listagem com pesquisa, filtros e percursos por categoria.
- Rota de detalhe com pré-requisitos, conteúdo relacionado e próximo lab.
- JSON-LD `LearningResource`.
- 11 laboratórios publicados (git: 3, linux: 5, redes: 3).

## 0.5.0 — 2026-12-06 · Homepage temática e fundações técnicas

- Homepage redesenhada com dados reais.
- Sistema de tokens em `globals.css`, identidade por módulo.
- SEO por página (canonical, OpenGraph, Twitter).
- JSON-LD em rotas dinâmicas e de listagem.
- ISR (`revalidate`) em listagens, `cache()` em loaders.
- Correções: `formatDate` timezone-safe, `makeMatcher`, filtro de publicados.
- Acessibilidade: landmarks, `<ol>` breadcrumbs, listas semânticas.

## 0.4.1 — 2026-12-05 · Laboratórios (código)

- `lib/labs.ts`, páginas de listagem e detalhe.
- 5 laboratórios iniciais (cresceu para 11 em 0.5.1).

## 0.4.0 — 2026-12-04 · Fundação

- 5 componentes UI (`Badge`, `Card`, `EmptyState`, `SectionHeader`, `StatCard`).
- Estrutura preparada para Laboratórios e Projetos.
- CSS Modules completos.

## 0.3.1 — 2026-12-04 · Refatoração CSS Modules

- Migração de estilos globais para CSS Modules por componente/página.
- `globals.css` reduzido ao essencial.

## 0.1.4 — 2026-12-03 · Fundação modular

- Criação da aplicação Next.js modular.
- Página inicial responsiva e acessível.
- Regulamento, Código de Conduta e políticas.
- Consentimento de cookies com escolha granular.
- Google Analytics 4 opcional, após consentimento.

## Antes de 0.1.4

Histórico anterior não versionado no git. Ver `git log --reverse`.
