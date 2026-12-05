# Decisões Técnicas

**Versão:** 1.1
**Última atualização:** 2026-12-05
**Responsável:** Zubiaks

---

## 1. Stack

1. **Next.js (App Router)** com **TypeScript estrito**.
2. **Markdown** como fonte editorial única.
3. **CSS Modules** por página/componente.
4. `globals.css` apenas para estilos universais.
5. **Frontmatter YAML** obrigatório em todo o conteúdo.

## 2. Estrutura

6. Conteúdo separado da interface: `content/` nunca é importado diretamente por `app/`.
7. Acesso a conteúdo apenas via `lib/`.
8. Componentes de `components/ui/` não conhecem domínios.
9. Rotas dinâmicas via `[...slug]` para Wiki e Recursos.

## 3. Conteúdo

10. Português Europeu (pt-PT) em todo o projeto.
11. UTF-8, LF, sem BOM.
12. IDs estáveis para relações entre conteúdos (`article-*`, `resource-*`, `lab-*`, `project-*`).
13. Imagens sempre em `public/<domínio>/<categoria>/`.

## 4. Qualidade

14. Funcionalidades incompletas são **identificadas**, não simuladas.
15. Documentação mestre acompanha o código — sem exceções.
16. `npm run check` antes de qualquer commit.

## 5. Segurança e privacidade

17. Analytics (GA4) só carrega após consentimento expresso.
18. Espaços privados invisíveis por defeito.
19. Validação de permissões no servidor e na base de dados (quando existir).
20. Segredos nunca entram no Git (`.env.local` no `.gitignore`).

## 6. Versionamento

21. Versão estrutural em `PROJETO-CAMADA-ZERO.md` e `ESTADO-ATUAL.md`.
22. Notas de versão em `docs/atualizacoes/<versao>.md`.
23. Alterações relevantes em `CHANGELOG.md`.

---

**Histórico:** este documento estava referido nos guias mestre mas ausente na árvore. Recriado na v0.4.1.