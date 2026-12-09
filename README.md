# Camada Zero

**Versão:** ver [`package.json`](./package.json) → `version`
**Mantenedor atual:** Zubiaks
**Idioma:** Português Europeu (pt-PT)

Plataforma comunitária modular de conhecimento informático. Wiki, recursos
verificados e laboratórios práticos — sem conta, sem bloqueios, ao teu ritmo.

---

## O que existe hoje

| Módulo            | Rota                                                                                     | Estado                                         |
| ----------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Wiki**          | `/wiki`                                                                                  | 15 artigos publicados, com pesquisa            |
| **Recursos**      | `/recursos`                                                                              | 20 recursos verificados, com pesquisa          |
| **Laboratórios**  | `/laboratorios`                                                                          | 11 laboratórios publicados (git, linux, redes) |
| **Projetos**      | `/projetos`                                                                              | Placeholder (`robots: noindex`)                |
| **Legal**         | `/regulamento`, `/codigo-de-conduta`, `/politica-de-privacidade`, `/politica-de-cookies` | 4 documentos                                   |
| **Consentimento** | banner global                                                                            | GA4 só após consentimento expresso             |

**Ainda não existe:** fórum, autenticação, base de dados, mensagens privadas,
espaços privados, sistema de recompensas. Ver
[`ROADMAP.md`](./docs/ROADMAP.md) para quando entram.

---

## Início rápido

Requisitos:

- Node.js `>=20.9.0 <27` (ver `.nvmrc` para versão fixada)
- npm `>=10.0.0 <12`

```bash
node --version   # confirmar Node 20.9+
npm --version    # confirmar npm 10+
npm install
cp .env.example .env.local
npm run dev

Abrir http://localhost:3000.

Sem NEXT_PUBLIC_GA_MEASUREMENT_ID configurado, o Google Analytics não
carrega — o site funciona normalmente, o banner aparece mas nenhum dado é
enviado. Para ativar o GA4 e o Search Console, seguir
[docs/tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md](docs/tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md).

Comandos
Comando	Duração	O que faz
npm run dev	—	Servidor de desenvolvimento
npm run build	~15s	Build de produção (59 páginas SSG)
npm run start	—	Servir o build
npm run lint	~3s	ESLint
npm run typecheck	~5s	TypeScript estrito
npm run format	~5s	Prettier
npm run test	~3s	Vitest (364 testes)
npm run manifest	~1s	Regenerar manifesto
npm run check:docs	~1s	Validar versões nos docs
npm run check:images	~1s	Validar referências de imagens
npm run check:a11y	~5s	Acessibilidade do build (57 páginas)
npm run check:fast	~10s	lint + typecheck + checks (pré-commit)
npm run check	~30s	check:fast + test + build (CI)
Antes de commit: npm run check:fast
Antes de push: npm run check

---

## Estrutura
app/ Rotas Next.js (App Router)
components/ Componentes React por domínio
layout/ navegação global
wiki/ domínio wiki
resources/ domínio recursos
labs/ domínio laboratórios
ui/ genéricos
analytics/ consentimento GA4
cookies/ banner
content/ Conteúdo editorial (Markdown + frontmatter)
docs/ Documentação interna
lib/ Lógica de negócio
public/ Assets públicos
scripts/ Verificação (check-docs, check-images, manifest)
types/ Tipos partilhados


Documentos de referência:

- [`docs/ESTADO-ATUAL.md`](./docs/ESTADO-ATUAL.md) — estado dos módulos
- [`docs/GUIA-ESTRUTURA-DE-PASTAS.md`](./docs/GUIA-ESTRUTURA-DE-PASTAS.md) — onde cada pasta vive
- [`docs/ARQUITETURA.md`](./docs/ARQUITETURA.md) — princípios estruturais
- [`docs/DECISOES-TECNICAS.md`](./docs/DECISOES-TECNICAS.md) — decisões concretas
- [`docs/ROADMAP.md`](./docs/ROADMAP.md) — o que vem a seguir

---

## Contribuir

Ver [`CONTRIBUTING.md`](./CONTRIBUTING.md) para o processo completo.

Resumo:

1. Ler [`docs/BOAS-PRATICAS.md`](./docs/BOAS-PRATICAS.md) e
   [`docs/BOAS-PRATICAS-DE-CODIGO.md`](./docs/BOAS-PRATICAS-DE-CODIGO.md).
2. Abrir issue ou PR com Conventional Commits (`feat:`, `fix:`, `docs:`...).
3. Correr `npm run check:fast` antes de commit, `npm run check` antes de push.
4. Atualizar `CHANGELOG.md` para alterações visíveis.

**Regras:**

- Nunca commitar credenciais.
- Conteúdo técnico em pt-PT.
- Um commit por feature, não commit em `main`.
- Estrutura definida em `docs/GUIA-ESTRUTURA-DE-PASTAS.md`.

---

## Segurança

Para reportar vulnerabilidades, ver [`SECURITY.md`](./SECURITY.md).

**Não** abrir issues públicas para problemas de segurança.

---

## Licença

- **Código:** MIT — ver [`LICENSE-CODE.md`](./LICENSE-CODE.md)
- **Conteúdo** (wiki, recursos, laboratórios, projetos, docs): CC BY-NC-SA 4.0 — ver [`LICENSE-CONTENT.md`](./LICENSE-CONTENT.md)

Resumo em [`LICENSE`](./LICENSE).

---

## Stack

| Tecnologia | Versão |
|---|---|
| Next.js | 16.4.6 (App Router, Turbopack) |
| React / React DOM | 19.3.1 |
| TypeScript | 5.9.2 (estrito) |
| Node.js | `>=20.9.0 <27` (`.nvmrc` fixa 24.14.0) |
| npm | `>=10.0.0 <12` |
| ESLint | 9.39.4 com `eslint-config-next` 16.4.6 |
| Markdown | `react-markdown` + `remark-gfm` |
| Frontmatter | `js-yaml` 4.1.x |
| Testes | `vitest` 2.1.x |
| CSS | CSS Modules por componente |

Detalhes e justificação em
[`docs/tecnico/VERSOES-TECNICAS.md`](./docs/tecnico/VERSOES-TECNICAS.md).
```
