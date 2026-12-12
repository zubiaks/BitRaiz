# Visão da comunidade — do estático à base de dados

**Estado:** referência · 2026-12-12 · versão 0.17.2
**Relação:** detalha a [ADR-004](DECISOES-ARQUITETURA.md) e antecipa as
ADRs 009 a 014.

> **Nota de estado.** Este documento descreve o **plano** da comunidade. O
> estado real de implementação está em
> [`ESTADO-ATUAL.md`](../ESTADO-ATUAL.md) e no [`ROADMAP.md`](../ROADMAP.md).
> Resumo à data desta versão:
>
> | Passo                        | Estado                                     |
> | ---------------------------- | ------------------------------------------ |
> | 1. Persistência sem contas   | ✅ implementado (0.7.0)                    |
> | 2. Contas OAuth GitHub       | ✅ implementado (0.11.0)                   |
> | 3. Favoritos na conta        | ✅ implementado (0.11.0)                   |
> | 4. Projetos dos utilizadores | 🟡 tabela `projects` criada, sem interface |
> | 5. «Muitas outras coisas»    | 🟡 parcial — 3 de 6 sub-features feitas    |

---

## 1. O objetivo, por palavras do autor

> «O grande objetivo é a comunidade, depois de ter as áreas feitas e uma base
> de dados: ter como partilhar os seus projetos e poder meter em favorito as
> suas ferramentas, entre muitas outras coisas a implementar.»

Traduzido em requisitos:

| #   | Requisito                                                | Depende de                                                                |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| R1  | As quatro áreas de conteúdo estão feitas                 | ✅ concluído (0.6.x)                                                      |
| R2  | Uma base de dados                                        | ✅ implementado (0.10.0)                                                  |
| R3  | Contas de utilizador                                     | ✅ implementado (0.11.0)                                                  |
| R4  | Partilhar projetos próprios                              | R2, R3 — tabela criada, interface pendente                                |
| R5  | Marcar ferramentas como favoritas                        | ✅ implementado (0.11.0)                                                  |
| R6  | «Muitas outras coisas» — perfil, histórico, notificações | R2, R3 — parcial (perfil, histórico e coleções existem; notificações não) |

A ordem importa: **cada passo tem de ser útil sozinho.** Se a comunidade não
crescer, o que foi construído continua a valer para quem mantém o site.

---

## 2. O que não se faz

Três coisas que parecem atalhos e não são:

1. **Guardar senhas à mão.** Passwords com `bcrypt`/`argon2` escritos em casa é
   onde projetos pequenos se afundam. Ou um provedor de identidade, ou uma
   biblioteca auditada — nunca criptografia caseira.
2. **Misturar "conteúdo" com "dados de utilizador".** O Markdown em `content/`
   continua a ser a fonte da verdade do conteúdo. A base de dados guarda o que
   **muda com o utilizador** — nunca artigos.
3. **Abrir contas antes de haver o que fazer dentro delas.** Um registo para
   uma página vazia é um formulário que perde o utilizador na primeira visita.

---

## 3. A base de dados — o que fica onde

Esta é a decisão que condiciona tudo o resto.

```text
content/            Markdown + frontmatter       Conteúdo editorial
                    ↓ build (estático)
                    Páginas públicas            Sempre em CDN, sem BD

base de dados       contas, sessões             Muda com o utilizador
                    favoritos
                    projetos submetidos
                    histórico, notificações
```
