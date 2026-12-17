# lib/

Lógica de negócio e acesso a dados. Carrega `content/`, valida frontmatter, resolve relações, gere identidade, persistência opcional (`db/`, `auth/`, `spaces/`) e estado local (`personal/`), expondo funções tipadas para `app/` e `components/`.

**Regras:** sem JSX. Sem imports de `components/`. Tudo o que lê `content/` passa por aqui.

Ver [`docs/GUIA-ESTRUTURA-DE-PASTAS.md`](../docs/GUIA-ESTRUTURA-DE-PASTAS.md) §4.
