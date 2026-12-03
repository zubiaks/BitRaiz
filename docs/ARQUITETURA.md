# Arquitetura modular

## Objetivo

Reduzir o risco de uma alteração numa área afetar outras partes da Plataforma.

## Regras

1. Cada módulo possui uma responsabilidade principal.
2. Componentes de interface não acedem diretamente à base de dados.
3. Serviços externos ficam atrás de adaptadores próprios.
4. Conteúdos Markdown ficam separados do código.
5. Funcionalidades privadas validam autorização no servidor e na base de dados.
6. Analytics nunca recebe eventos ou rotas privadas.
7. Integrações opcionais podem ser removidas sem impedir a aplicação pública.

## Módulos previstos

- `identity`: marca, navegação e layout.
- `knowledge`: wiki e pesquisa.
- `resources`: biblioteca.
- `community`: fórum e perguntas.
- `labs`: missões práticas.
- `projects`: portefólios e projetos.
- `spaces`: grupos privados.
- `auth`: contas, sessões e funções.
- `messaging`: PM e denúncias.
- `rewards`: XP e distintivos.
- `privacy`: consentimento, exportação e eliminação.
- `analytics`: métricas públicas opcionais.

## Estratégia de alterações

Criar uma branch por módulo, por exemplo `feat/wiki-search`. Integrar apenas depois de compilação, testes e revisão. Nunca desenvolver diretamente em produção.
