# Espaços (Anel 3) — como funcionam

**Estado:** código pronto e em produção · 2026-12-19 · versão 0.20.1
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

| Papel      | Vê                        | Publica | Edita | Apaga | Convida                |
| ---------- | ------------------------- | ------- | ----- | ----- | ---------------------- |
| **membro** | materiais publicados      | não     | não   | não   | não                    |
| **gestor** | tudo, incluindo rascunhos | sim     | sim   | sim   | pela linha de comandos |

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

## 5. Materiais: criar, editar, apagar

Um gestor pode gerir os materiais de um espaço: publicar, editar, apagar. Um
membro só vê os publicados — nunca os rascunhos, nunca os apagados.

### O slug é gerado do título

O leitor escreve texto livre no **título** — o slug do URL é gerado no
servidor (`slugify`): "Resolução do exercício 3" → `resolucao-do-exercicio-3`.
Se o slug já existir no espaço, o servidor tenta `-2`, `-3`, … até 5
tentativas; se todas falharem, devolve `409` (conflito) e o utilizador escolhe
outro título.

**Editar o título não muda o slug.** Um link para o material continua válido
depois de uma correção ortográfica no título. É a mesma decisão do GitHub:
renomear um repo não muda a URL.

O campo «Endereço» **desapareceu do formulário** — era fricção sem valor. O
leitor escreve texto livre, o sistema trata do URL.

### Rascunho e publicado

`published boolean` — dois estados. Um material rascunho tem **borda tracejada
e badge «Rascunho»** na lista; um publicado não tem. O checkbox «Publicar já»
no formulário decide o estado. **Despublicar** um material é desmarcar o
checkbox na edição — volta a rascunho, o gestor continua a vê-lo, os membros
deixam de o ver.

`arquivado` (como estado separado) fica para uma migração `0004` futura, se
alguma vez fizer falta.

### Editar e apagar

Editar usa `PATCH /api/espacos/materiais/<id>` com
`{spaceId, title?, body?, published?}`. Apagar usa `DELETE` com `{spaceId}`.
Os dois verificam a pertença via o store (`membership` + role `gestor`) —
nunca na UI.

O formulário de edição aparece **acima da lista**, preenchido com os valores
atuais, com botão «Guardar alterações» e «Cancelar». Reutiliza o mesmo
`MaterialForm` do form de criação (a presença de `material` decide o modo).

Quando um material é apagado, o `on delete cascade` **não** se aplica à coluna
`created_by` (é `set null` por design) — o material desaparece da lista e da
BD; se o utilizador for apagado, o material fica com `created_by = null`.

### Erros visíveis

A rota devolve `400` com `{error: "titulo-invalido"}` etc. O form lê o corpo
(`response.json()`) e mostra o erro real — `(titulo-invalido)` — em vez de uma
mensagem genérica. Sem isto, o utilizador via «não consegui publicar» e não
sabia que o problema era o título de 1 carácter.

## 6. O que ainda não existe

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
- **Organização avançada.** Categorias/módulos, ordem manual, pin no topo,
  `arquivado` como estado — implicam uma migração `0004`. Não há decisão
  tomada; o `published boolean` serve por agora.

---

## 7. A UI (histórico)

A 0.17.0 não mudou a lógica dos espaços — mas a UI foi revista com o resto do
site (linguagem visual única). A 0.18.0 acrescentou:

- Badge «Rascunho» e borda tracejada (`[data-draft="true"]`) nos materiais
  não publicados;
- Cabeçalho do material (`.materialHeader`) com título + badge + acções à
  direita (`.materialActions` — botões Editar/Apagar);
- Form de edição reutilizado acima da lista;
- `.danger` para o botão Apagar.

Nenhuma regra de autorização ou de convite mudou em nenhuma das versões.

---

## Ver também

- [`lib/spaces/store.ts`](../../lib/spaces/store.ts) — o contrato (autorização no storage)
- [`lib/spaces/stores/postgres-spaces.ts`](../../lib/spaces/stores/postgres-spaces.ts) — implementação Postgres
- [`app/api/espacos/materiais/route.ts`](../../app/api/espacos/materiais/route.ts) — criar material
- [`app/api/espacos/materiais/[id]/route.ts`](../../app/api/espacos/materiais/[id]/route.ts) — editar e apagar
- [`app/espacos/[slug]/SpaceMaterialsClient.tsx`](../../app/espacos/[slug]/SpaceMaterialsClient.tsx) — lista e acções (client)
- [`app/espacos/[slug]/MaterialForm.tsx`](../../app/espacos/[slug]/MaterialForm.tsx) — criar/editar (dois modos)
