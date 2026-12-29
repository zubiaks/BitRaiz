# Contribuir

**Última atualização:** 2026-12-15

## Setup

```bash
git clone [https://github.com/zubiaks/BitRaiz](https://github.com/zubiaks/BitRaiz)
cd BitRaiz
npm install
cp .env.example .env.local
npm run dev
```

Requisitos: Node >=24.15.0 <27, npm >=10.0.0 <12.

Antes de começar
Lê docs/BOAS-PRATICAS-DE-CODIGO.md.

Consulta docs/ESTADO-ATUAL.md e docs/ROADMAP.md.

Para reportar vulnerabilidades, ver SECURITY.md — não abras issue pública.

Fluxo
Abre issue (bug ou proposta) ou comenta numa existente.

Cria branch: feat/<descricao>, fix/<descricao>, docs/<descricao>.

Altera um módulo por PR. Se tocar múltiplos, justifica na descrição.

Commits em Conventional Commits: feat(wiki): ..., fix(labs): ..., docs(roadmap): ....

Corre npm run check:fast antes de commit.

Corre npm run check antes de push (ou deixa a CI correr).

Atualiza CHANGELOG.md se a alteração for visível para utilizadores.

Abre PR com: o que muda, porquê, como testar.

Regras
Português europeu em interface, docs e commits.

Sem segredos: nunca commitar .env*, tokens, chaves. Ver docs/BOAS-PRATICAS-DE-CODIGO.md §7.

Conteúdo em content/ — frontmatter obrigatório (ver content/README.md).

CSS — CSS Modules por componente. Sem estilos inline, exceto casos justificados.

Acessibilidade — testar teclado, foco visível, prefers-reduced-motion. Ver docs/BOAS-PRATICAS-DE-CODIGO.md §5.

Documentação — atualizar docs na mesma PR que altera estado.

O que não aceitar
PRs que incluam dados pessoais, materiais protegidos por copyright ou credenciais.

Alterações fora do âmbito declarado na issue.

Reformatções massivas sem alteração de comportamento.

Deps novas sem justificação na descrição.

Dúvidas
Issue pública para perguntas técnicas. Para assuntos sensíveis, ver SECURITY.md.

```

```
