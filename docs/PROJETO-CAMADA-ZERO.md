# Projeto Camada Zero

**Versão:** ver [`package.json`](../package.json) → `version`
**Mantenedor atual:** Zubiaks
**Idioma de referência:** pt-PT

## Módulos

| Módulo | Estado | Notas |
|---|---|---|
| Wiki | **ativo** | 15 artigos publicados, com pesquisa |
| Recursos | **ativo** | 20 recursos verificados, com pesquisa |
| Laboratórios | **ativo** | 11 publicados (git: 3, linux: 5, redes: 3) |
| Projetos | **estrutura preparada** | Rota + empty state; 0 projetos publicados |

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
- [`ESTADO-ATUAL.md`](./ESTADO-ATUAL.md) — estado dos módulos