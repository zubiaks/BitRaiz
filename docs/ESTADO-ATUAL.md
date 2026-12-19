# Estado Atual — BitRaiz

- **Versão do pacote:** ver `package.json` (`0.20.1`)
- **Data de referência:** 2026-12-19
- **Responsável:** Equipa BitRaiz

## Resumo Operacional

- **Sincronização Local-First:** implementada em `lib/personal/sync-client.ts`, integrada em `app/meu-espaco/MeuEspacoClient.tsx` e validada com testes unitários (`lib/personal/sync-client.test.ts`).
- **Endpoint de sincronização:** `GET` e `POST` em `app/api/progresso/sync/route.ts` com união aditiva para leitura e coleções, progressão monotónica para laboratórios, tratamento de `deleted_at` e _fallback_ silencioso (`offline`, `401`, `503` ou erro de rede).
- **Base de dados:** migrações `0001_esquema_inicial` a `0005_forum` aplicadas no Neon e validadas sobre `Dialect` / `MemoryDialect`. Neon Auth e Data API declarados em `neon.ts`.
- **Verificação:** suíte de testes, `lint`, `typecheck`, `build` e `check:a11y` a passar sem erros.

## Métricas do Repositório

<!-- REPO-SUMMARY:START -->

- **Versão:** `0.20.1`
- **Branch / Commit:** `main` (`f32cf48`)
- **Wiki (`content/wiki`):** 19
- **Laboratórios (`content/laboratorios`):** 15
- **Recursos (`content/recursos`):** 23
- **Projetos (`content/projetos`):** 2
- **Total de conteúdos:** 59
- **Testes (`tests/`):** 5 | **Módulos:** 23 | **Total:** 28

<!-- REPO-SUMMARY:END -->
