# Estrutura de ficheiros

Cada pasta contém apenas ficheiros com uma finalidade semelhante.

## Raiz

- `package.json`: dependências, versão e comandos do projeto.
- `next.config.ts`: configuração global e cabeçalhos básicos de segurança.
- `tsconfig.json`: regras TypeScript e alias `@/`.
- `.env.example`: lista de variáveis sem valores secretos.
- `.gitignore`: impede a inclusão de ficheiros locais e segredos.
- `README.md`: apresentação e instruções principais.

## `app/`

Rotas públicas e composição Next.js. Cada subpasta corresponde a uma página. As páginas legais são atualmente pontos de integração para os Markdown em `docs/legal/`.

## `components/`

- `layout/`: cabeçalho e rodapé.
- `cookies/`: interface e estado do consentimento.
- `analytics/`: carregamento condicional do Google Analytics 4.

## `content/`

Conteúdo editorial futuro. Alterar um guia ou recurso nesta pasta não deve exigir mudanças no código da aplicação.

## `docs/`

- `legal/`: documentos oficiais do projeto.
- `forum/`: versões adaptadas para publicação em tópicos fixos.
- `planeamento/`: listas de verificação e fases.
- `tecnico/`: instalação, integrações e protótipos.

## `public/`

Ficheiros públicos entregues diretamente pelo servidor. Nunca colocar aqui dados privados.

## `lib/` e `types/`

Funções partilhadas e contratos TypeScript. Não devem incluir componentes visuais.
