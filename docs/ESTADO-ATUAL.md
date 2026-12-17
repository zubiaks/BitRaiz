# Estado Atual — BitRaiz

- **Versão do pacote:** ver `package.json` (`0.18.0`)
- **Data de referência:** 2026-12-17
- **Responsável:** Equipa BitRaiz

## Resumo Operacional

- **Sincronização Local-First:** implementada em `lib/personal/sync-client.ts`, integrada em `app/meu-espaco/MeuEspacoClient.tsx` e validada com testes unitários (`lib/personal/sync-client.test.ts`).
- **Endpoint de sincronização:** `GET` e `POST` em `app/api/progresso/sync/route.ts` com união aditiva para leitura e coleções, progressão monotónica para laboratórios, tratamento de `deleted_at` e _fallback_ silencioso (`offline`, `401`, `503` ou erro de rede).
- **Base de dados:** migração `0004_progresso_e_colecoes` aplicada no Neon e validada sobre `Dialect` / `MemoryDialect`.
- **Verificação:** suíte de testes, `lint`, `typecheck`, `build` e `check:a11y` a passar sem erros.

## Métricas do Repositório

<!-- REPO-SUMMARY:START -->

- **Versão:** `0.18.0`
- **Branch / Commit:** `main` (`ab72fc4`)
- **Wiki (`content/wiki`):** 19
- **Laboratórios (`content/laboratorios`):** 15
- **Recursos (`content/recursos`):** 23
- **Projetos (`content/projetos`):** 2
- **Total de conteúdos:** 59
- **Testes (`tests/`):** 6 | **Módulos:** 23 | **Total:** 29

<!-- REPO-SUMMARY:END -->
