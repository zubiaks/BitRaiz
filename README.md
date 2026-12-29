# BitRaiz

**Versão:** ver [`package.json`](./package.json) → `version`
**Mantenedor atual:** Zubiaks
**Idioma:** Português Europeu (pt-PT)

Plataforma comunitária modular de conhecimento informático. Wiki, recursos
verificados e laboratórios práticos — sem conta, sem bloqueios, ao teu ritmo.

---

## O que existe hoje

| Módulo               | Rota                                                                                     | Estado                                                |
| -------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **Wiki**             | `/wiki`                                                                                  | Artigos publicados, com pesquisa                      |
| **Recursos**         | `/recursos`                                                                              | Recursos verificados, com pesquisa                    |
| **Laboratórios**     | `/laboratorios`                                                                          | Laboratórios práticos (git, linux, redes)             |
| **Projetos**         | `/projetos`                                                                              | 1 publicado (a própria plataforma)                    |
| **Legal**            | `/regulamento`, `/codigo-de-conduta`, `/politica-de-privacidade`, `/politica-de-cookies` | 4 documentos                                          |
| **Consentimento**    | banner global                                                                            | GA4 só após consentimento expresso                    |
| **O meu espaço**     | `/meu-espaco`                                                                            | Favoritos, histórico, preferências no browser         |
| **Fórum**            | `/forum`                                                                                 | Tópicos, respostas, anúncios e anexos de imagem       |
| **Entrar / Perfil**  | `/entrar`, `/perfil`                                                                     | GitHub, Google, link por e-mail ou passkey — opcional |
| **Espaços fechados** | `/espacos`                                                                               | Anel 3: grupos por convite — opcional                 |

Contagens exatas de artigos, recursos e laboratórios: `npm run manifest`.

**Não existe:** mensagens privadas, níveis e recompensas. Ver
[`ROADMAP.md`](./docs/ROADMAP.md) para o que vem a seguir.

**Funcionalidades opcionais:** OAuth GitHub, base de dados PostgreSQL e
espaços fechados ficam **desligados** se as variáveis de ambiente
correspondentes não estiverem definidas. Sem elas, `/entrar` diz «não
disponível», `/espacos` devolve 404 e o fórum continua a funcionar só em
modo de leitura. Ver [`docs/ESTADO-ATUAL.md`](./docs/ESTADO-ATUAL.md).

---

## Início rápido

Requisitos:

- Node.js `>=24.15.0 <27` (ver `.nvmrc` para versão fixada)
- npm `>=10.0.0 <12`

```bash
node --version   # confirmar Node >=24.15.0 <27
npm --version    # confirmar npm 10+
npm install
cp .env.example .env.local
npm run dev
```

Abrir http://localhost:3000.

Sem `NEXT_PUBLIC_GA_MEASUREMENT_ID` configurado, o Google Analytics não
carrega — o site funciona normalmente, o banner aparece mas nenhum dado é
enviado. Para ativar o GA4 e o Search Console, seguir
[docs/tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md](docs/tecnico/GUIA-GA4-E-SEARCH-CONSOLE.md).

Para ativar as funcionalidades opcionais (contas, espaços), ver
[`docs/tecnico/CONTAS.md`](docs/tecnico/CONTAS.md) e
[`docs/tecnico/ESPACOS.md`](docs/tecnico/ESPACOS.md).

## Comandos

| Comando                  | Duração | O que faz                                           |
| ------------------------ | ------- | --------------------------------------------------- |
| `npm run dev`            | —       | Servidor de desenvolvimento                         |
| `npm run build`          | ~15s    | Build de produção                                   |
| `npm run start`          | —       | Servir o build                                      |
| `npm run lint`           | ~3s     | ESLint                                              |
| `npm run typecheck`      | ~5s     | TypeScript estrito                                  |
| `npm run format`         | ~5s     | Prettier                                            |
| `npm run test`           | ~3s     | Vitest — contagem no output, nunca escrita à mão    |
| `npm run manifest`       | ~1s     | Regenerar manifesto                                 |
| `npm run check:manifest` | ~1s     | Validar manifesto contra o filesystem               |
| `npm run diagrams`       | ~1s     | Gerar diagramas técnicos (SVG + PNG)                |
| `npm run assets`         | ~1s     | Converter diagramas/assets de `public/assets/`      |
| `npm run check:docs`     | ~1s     | Validar versões nos docs                            |
| `npm run check:images`   | ~1s     | Validar referências de imagens                      |
| `npm run check:futuro`   | ~1s     | Verificar dívida técnica e promessas sem data       |
| `npm run check:a11y`     | ~5s     | Acessibilidade do build — contagem no output        |
| `npm run check:fast`     | ~10s    | lint + typecheck + checks (pré-commit)              |
| `npm run check`          | ~30s    | check:fast + test + build + check:a11y (CI)         |
| `npm run db:migrate`     | —       | Aplicar migrações (só com `COMMUNITY_DATABASE_URL`) |
| `npm run db:status`      | —       | Ver o estado do esquema                             |
| `npm run espaco`         | —       | Criar espaços e gerar convites pela CLI             |

Antes de commit: `npm run check:fast`
Antes de push: `npm run check`

---

## Estrutura

```text
app/                    Rotas Next.js (App Router)
  api/                  Rotas API server-side
    auth/               OAuth callback, terminar sessão, apagar conta
    contribuicoes/      Receber contribuições
    espacos/            Entrar num espaço, submeter materiais
    favoritos/          Favoritos ligados à conta
  contribuir/           Formulário + mural
  entrar/               OAuth GitHub
  espacos/              Anel 3: grupos fechados
  meu-espaco/           Favoritos, histórico, preferências
  perfil/               Perfil da conta
  wiki/  recursos/  laboratorios/  projetos/

components/             Componentes React por domínio
  analytics/            consentimento GA4
  community/            formulário de contribuições
  cookies/              banner
  labs/                 pesquisa de laboratórios
  layout/               cabeçalho e rodapé
  legal/                renderização de documentos legais
  personal/             favoritos, tema, estado pessoal
  resources/            pesquisa de recursos
  wiki/                 conteúdo Markdown, pesquisa

content/                Conteúdo editorial (Markdown + frontmatter)
docs/                   Documentação interna
  tecnico/              ADRs, guias técnicos, planos
  legal/                Documentos legais (fonte única)
  planeamento/          Checklist de lançamento
  atualizacoes/         Notas de cada versão

lib/                    Lógica de negócio
  auth/                 OAuth GitHub, PKCE, sessões
  community/            contrato de contribuições
  db/                   camada SQL, migrações
  personal/             estado do browser, favoritos-api
  spaces/               Anel 3: contrato e implementação

public/                 Assets públicos
  assets/               imagens organizadas por domínio
scripts/                Verificação e geração
types/                  Tipos partilhados
```

Documentos de referência:

- [`docs/ESTADO-ATUAL.md`](./docs/ESTADO-ATUAL.md) — estado dos módulos
- [`docs/GUIA-ESTRUTURA-DE-PASTAS.md`](./docs/GUIA-ESTRUTURA-DE-PASTAS.md) — onde cada pasta vive
- [`docs/ARQUITETURA.md`](./docs/ARQUITETURA.md) — princípios estruturais
- [`docs/DECISOES-TECNICAS.md`](./docs/DECISOES-TECNICAS.md) — decisões concretas
- [`docs/ROADMAP.md`](./docs/ROADMAP.md) — o que vem a seguir
- [`docs/tecnico/BASE-DE-DADOS.md`](./docs/tecnico/BASE-DE-DADOS.md) — esquema SQL e migrações
- [`docs/tecnico/CONTAS.md`](./docs/tecnico/CONTAS.md) — OAuth GitHub e sessões
- [`docs/tecnico/ESPACOS.md`](./docs/tecnico/ESPACOS.md) — Anel 3, convites e materiais

---

## Contribuir

Ver [`CONTRIBUTING.md`](./CONTRIBUTING.md) para o processo completo.

Resumo:

1. Ler [`docs/BOAS-PRATICAS-DE-CODIGO.md`](./docs/BOAS-PRATICAS-DE-CODIGO.md).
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

| Tecnologia        | Versão                                                   |
| ----------------- | -------------------------------------------------------- |
| Next.js           | 16.5.1 (App Router, Turbopack)                           |
| React / React DOM | 19.3.1                                                   |
| TypeScript        | 5.9.3 (estrito)                                          |
| Node.js           | `>=24.15.0 <27` (`.nvmrc` fixa 24.15.0)                  |
| npm               | `>=10.0.0 <12`                                           |
| ESLint            | 10.16.0 com `eslint-config-next` 16.5.1                  |
| Markdown          | `react-markdown` + `remark-gfm` + `rehype-*`             |
| Frontmatter       | `js-yaml` ^5.5.1                                         |
| Testes            | `vitest` 5.1.2                                           |
| CSS               | CSS Modules por componente + primitivas em `globals.css` |
| Base de dados     | `pg` ^8.23.1 (opcional, via `COMMUNITY_DATABASE_URL`)    |

Detalhes e justificação em
[`docs/tecnico/VERSOES-TECNICAS.md`](./docs/tecnico/VERSOES-TECNICAS.md).
