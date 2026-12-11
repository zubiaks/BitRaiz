# Espaços (Anel 3) — como funcionam

**Estado:** código pronto · 2026-12-11 · versão 0.17.0
**Decisões:** [PROPOSTA-CET](../atualizacoes/PROPOSTA-CET.md) §3 (três anéis),
[Regulamento](../legal/REGULAMENTO.md) artigo 14.9 (controlos no servidor)

---

## 1. O que é um espaço

Um grupo fechado: uma turma, um curso, um clube. Não é «o Anel 2 com mais
conteúdo» — é um sítio separado, com pertença verificada em cada pedido.

```
┌──────────────────────────────────────────────────────┐
│  ANEL 1 · Público      wiki, recursos, laboratórios  │
├──────────────────────────────────────────────────────┤
│  ANEL 2 · Conta        favoritos, perfil             │
├──────────────────────────────────────────────────────┤
│  ANEL 3 · Espaço       materiais, membros, convites  │  ← este documento
└──────────────────────────────────────────────────────┘
```

---

## 2. Como se cria um espaço

```bash
npm run espaco criar -- --slug cet-redes --nome "CET Redes 2026/27"
```

Depois dá-te como gestor, para poderes publicar:

```bash
npm run espaco convidar -- --espaco cet-redes --papel gestor --usos 1
```

O comando imprime um endereço do tipo
`/espacos/entrar?codigo=AbC123...`. Abre-o com sessão iniciada e ficas com o
papel de gestor.

Para a turma, gera um convite com vários usos:

```bash
npm run espaco convidar -- --espaco cet-redes --usos 30 --dias 30
```

Partilha esse endereço com a turma. Cada pessoa entra uma vez; o convite fica
gasto ao fim de 30 usos ou 30 dias.

Para ver o que existe:

```bash
npm run espaco listar
```

---

## 3. Os dois papéis

| Papel      | Vê                        | Publica | Convida                |
| ---------- | ------------------------- | ------- | ---------------------- |
| **membro** | materiais publicados      | não     | não                    |
| **gestor** | tudo, incluindo rascunhos | sim     | pela linha de comandos |

Dois papéis e não cinco: mais seria decidir por quem usa. Se um dia fizer falta
um «colaborador que publica mas não convida», é uma linha no `check` da coluna
`role` e um `if` em `canManage`.

---

## 4. As decisões que não se veem no código

**Todos os métodos recebem `userId`.** Não existe `listMaterials(spaceId)`. Se
existisse, alguém chamava-o de uma rota que se esqueceu de verificar a
pertença — e a rota passava nos testes, porque a função fazia o que prometia.
Recebendo `userId`, a verificação não é uma escolha do chamador.

**Quem não é membro recebe 404, não 403.** Um 403 diz «acertaste no nome, mas
não podes». Num espaço fechado, o nome é metade do segredo.

**O convite é `POST`, não `GET`.** Um link de convite num e-mail acaba num
`GET` de qualquer scanner de correio — e um convite gasto por um scanner é um
convite perdido. A página mostra o código; o botão é que o gasta.

**Usar um convite quando já se é membro não o gasta.** Quem carrega duas vezes
não rouba o lugar a outra pessoa.

**`Disallow` no `robots.txt` além do `noindex`.** O `noindex` só funciona depois
de o motor buscar a página. Um motor que não pode entrar também não pode ver o
`noindex`.

**Materiais em Markdown, como o resto.** Uma pessoa escreve num sítio, não
aprende um editor novo por cada anel.

---

## 5. O que ainda não existe

- **Entregas de trabalhos.** A PROPOSTA-CET §9.5 pergunta se são ficheiros ou
  links; sem resposta, ficou de fora. O desenho provável é uma tabela
  `space_submissions` com `material_id`, `user_id`, `url` e `submitted_at` — um
  link e não um ficheiro, para não haver armazenamento de dados de terceiros
  a gerir.
- **Conversa dentro do espaço.** A PROPOSTA-CET propõe começar sem ela, e
  continua a ser a decisão certa: mensagens de colegas exigem moderação que
  ninguém tem tempo de fazer em época de exames.
- **Uma página para gerir convites.** Hoje é a linha de comandos. Uma página de
  administração é superfície de ataque permanente para uma tarefa que acontece
  duas vezes por semestre.
- **Login sem GitHub.** É a pergunta §9.2, ainda sem resposta.

---

## 5. A UI em 0.17.0

A 0.17.0 não mudou a lógica dos espaços — mas a UI foi revista com o resto do
site (linguagem visual única). Os ficheiros tocados foram:

- `app/espacos/[slug]/page.tsx` — a página do espaço usa os componentes visuais
  novos;
- `app/espacos/[slug]/MaterialForm.tsx` — o formulário de submissão segue o
  mesmo padrão de formulário do resto.

Nenhuma regra de autorização ou de convite mudou.
