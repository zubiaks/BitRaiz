# Versões técnicas

**Versão do projeto:** 0.1.3  
**Data:** 29/11/2026

| Tecnologia | Versão fixada | Motivo |
|---|---:|---|
| Node.js | 24.14.0 LTS | Corresponde ao ambiente instalado e é suportado pelo Next.js e ESLint |
| npm | 10.9.4 | Versão instalada e suficiente para o projeto |
| Next.js | 16.4.6 | Versão estável atual |
| React | 19.3.1 | Versão estável atual compatível com Next.js |
| React DOM | 19.3.1 | Deve coincidir com React |
| TypeScript | 5.9.2 | Última linha estável suportada pelo typescript-eslint incluído |
| ESLint | 9.39.4 | Evita avisos de peer dependencies dos plugins enquanto mantém suporte atual |
| eslint-config-next | 16.4.6 | Deve acompanhar o Next.js |

## Regra de compatibilidade

A versão numericamente mais recente de cada pacote não é usada se ainda não for suportada pelo conjunto de ferramentas. O TypeScript 7.0 foi removido porque o `typescript-eslint` incluído no `eslint-config-next` ainda não o suporta.

## Atualizações futuras

Criar uma branch `chore/atualizar-dependencias`, atualizar um grupo de cada vez, rever o `package-lock.json` e executar `npm run check` antes de integrar.
