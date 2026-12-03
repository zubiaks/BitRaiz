# Pesquisa e portal da Wiki — v0.2.1

## Novo

- `components/wiki/WikiSearch.tsx`

## Substituir integralmente

- `app/wiki/page.tsx`
- `app/globals.css`

Não juntar fragmentos de CSS. Substituir o ficheiro atual pelo `app/globals.css` completo incluído nesta atualização.

## Validar

```powershell
npm run check
npm run dev
```

Testar `/wiki` em computador e telemóvel:

- Pesquisa por `git` e `redes`;
- Filtro por categoria;
- Clique nas etiquetas;
- Botão para limpar filtros;
- Estado sem resultados;
- Navegação apenas por teclado.
