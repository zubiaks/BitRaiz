# Projetos

Esta pasta contém os projetos publicados em `/projetos`.

## Estrutura

```text
content/projetos/
├── README.md                       ← este ficheiro (ignorado)
├── TEMPLATE-PROJETO.md.txt         ← modelo, não publicado
└── <categoria>/
    └── <slug-do-projeto>.md        ← um ficheiro por projeto
```

O `slug` do projeto é o caminho relativo sem a extensão:
`content/projetos/plataforma/bitraiz.md` → `/projetos/plataforma/bitraiz`.

## Frontmatter

| Campo              | Obrigatório | Notas                                                      |
| ------------------ | ----------- | ---------------------------------------------------------- |
| `id`               | sim         | Único em toda a pasta; usado em ligações internas          |
| `title`            | sim         | Nome do projeto                                            |
| `description`      | sim         | Uma frase; aparece na listagem e no `meta description`     |
| `category`         | sim         | Agrupamento na listagem                                    |
| `status`           | sim         | `Em desenvolvimento`, `Em pausa`, `Concluído`, `Arquivado` |
| `featured`         | não         | `true` põe o projeto primeiro na listagem                  |
| `tags`             | não         | Lista separada por vírgulas                                |
| `stack`            | não         | Tecnologias; aparecem como etiquetas na página             |
| `repository`       | não         | URL http(s) do repositório                                 |
| `website`          | não         | URL http(s) do projeto em produção                         |
| `license`          | não         | Licença do projeto                                         |
| `relatedArticles`  | não         | Slugs da wiki, ex.: `redes/dns-explicado`                  |
| `relatedResources` | não         | Slugs de recursos, ex.: `redes/wireshark`                  |
| `relatedLabs`      | não         | Slugs de laboratórios, ex.: `redes/laboratorio-002-dns`    |
| `publishedAt`      | sim         | `YYYY-MM-DD`                                               |
| `updatedAt`        | sim         | `YYYY-MM-DD`                                               |
| `author`           | não         | Autor do registo (por omissão `Zubiaks`)                   |
| `reviewer`         | não         | Revisor por pares                                          |
| `reviewedAt`       | não         | Data da revisão (`YYYY-MM-DD`)                             |

## Corpo

Markdown normal. Recomendado:

1. **O problema** — o que estava mal antes do projeto existir;
2. **A ideia** — o que o projeto faz e para quem;
3. **Decisões** — o que foi escolhido e porquê, incluindo o que foi rejeitado;
4. **Estado atual** — o que está feito e o que falta, com honestidade;
5. **Ligações** — para a wiki, laboratórios e recursos relacionados.

O que não deve entrar: contagens de estrelas, adjetivos sem prova, e promessas
sobre datas que não dependem de ti.

## Regras

- Um projeto por ficheiro; o `id` tem de ser único.
- `repository` e `website` têm de ser `http` ou `https` — são validados no
  render, mas vale a pena escrevê-los bem.
- Um projeto em `Arquivado` continua publicado: o histórico é conteúdo.
