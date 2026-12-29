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

## Módulos

### Implementados

- `identity`: marca, navegação e layout.
- `knowledge`: wiki e pesquisa.
- `resources`: biblioteca.
- `community`: contribuições (canal sem conta, mural).
- `labs`: missões práticas.
- `projects`: portefólios e projetos.
- `spaces`: grupos fechados por convite (Anel 3, v0.15.0).
- `auth`: contas OAuth GitHub/Google, sessões e funções (v0.11.0).
- `forum`: tópicos, respostas, moderação, bans, RBAC, categorias e prefixos.
- `admin`: painel de administração (roles, utilizadores, categorias, auditoria, moderação).
- `privacy`: consentimento, exportação do estado pessoal, eliminação de conta (v0.14.0).
- `analytics`: GA4, só após consentimento.

### Previstos (sem data)

- `messaging`: PM e denúncias.
- `rewards`: XP e distintivos.

## Estratégia de alterações

Criar uma branch por módulo, por exemplo `feat/wiki-search`. Integrar apenas depois de compilação, testes e revisão. Nunca desenvolver diretamente em produção.
