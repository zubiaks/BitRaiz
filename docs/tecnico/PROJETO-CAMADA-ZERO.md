# Projeto Camada Zero

**Versão:** 0.5.0
**Mantenedor atual:** Zubiaks
**Idioma de referência:** pt-PT

## Módulos

| Módulo | Estado | Notas |
|---|---|---|
| Wiki | **ativo** | Pesquisa + artigos publicados |
| Recursos | **ativo** | Catálogo pesquisável |
| Laboratórios | **ativo** | Listagem + detalhe + pré-requisitos |
| Projetos | **estrutura preparada** | Rota + empty state; conteúdo não publicado |

**Legenda de estados**

- **ativo** — conteúdo público e pesquisável.
- **estrutura preparada** — rotas e componentes existem, sem conteúdo publicado.
- **planeado** — sem código.

## Regras

1. Conteúdo separado da interface (`lib/*`).
2. CSS Modules por módulo.
3. Documentação atualizada na mesma PR que altera estado.
4. `npm run check:fast` antes de commit — inclui verificação de versão
   entre `package.json`, este ficheiro e `ROADMAP.md`.

## Ver também

- [`ROADMAP.md`](./ROADMAP.md) — trabalho concluído e planeado
- [`INVENTARIO.md`](./INVENTARIO.md) — contagens reais
