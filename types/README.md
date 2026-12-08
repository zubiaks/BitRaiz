# types/

Tipos TypeScript partilhados entre `lib/` e `components/`.

**Estado atual:** vazio — os tipos vivem em `lib/*.ts` (exportados como `WikiArticle`, `Resource`, `Lab`). Este diretório será ativado quando um terceiro módulo precisar de um tipo comum (ex: união `ContentEntity`).

**Regra:** não criar ficheiros aqui até dois módulos os importarem.