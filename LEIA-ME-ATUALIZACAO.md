# Camada Zero — Recursos v0.3.0

## Novos

- `app/recursos/page.tsx`
- `app/recursos/[...slug]/page.tsx`
- `components/resources/ResourceSearch.tsx`
- `lib/resources.ts`
- 20 ficheiros em `content/recursos/`

## Substituir integralmente

- `components/layout/SiteHeader.tsx`
- `app/globals.css`

## Requisito

O módulo reutiliza `components/wiki/MarkdownContent.tsx`, já presente no projeto.

## Validação

```powershell
npm run check
npm run dev
```

Testar `/recursos`, filtros e páginas individuais. Não guardar `LEIA-ME-ATUALIZACAO.md` dentro de `content/recursos`, porque qualquer `.md` nessa árvore é tratado como recurso.
