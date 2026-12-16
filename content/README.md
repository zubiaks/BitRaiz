# content/

Conteúdo editorial em Markdown com frontmatter YAML. Cada subpasta é um módulo: `wiki/`, `recursos/`, `laboratorios/`, `projetos/`.

- **Frontmatter obrigatório:** `id`, `title`, `description`, `category`, `difficulty`, `tags`, `publishedAt`, `updatedAt`.
- **Frontmatter editorial e de módulo:** `status`, `author`, `reviewer`, `reviewedAt`, `featured` (além dos campos específicos de cada módulo, como `estimatedTime` e `prerequisites` nos laboratórios, ou `license` e `platforms` nos recursos).

Validado automaticamente por `lib/*.ts`, `npm run test` e `npm run check:images`. Alterar um `.md` não exige alterar código da aplicação.
