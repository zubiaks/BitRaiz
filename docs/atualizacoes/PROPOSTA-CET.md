# Camada Zero — o CET como primeiro caso de uso

**Data:** 2026-12-09 · **Estado:** proposta para discussão
**Versão atual:** 0.7.0 · **Relação:** substitui a recomendação do
[BRAINSTORM-0.8.0](./BRAINSTORM-0.8.0.md)

---

## 1. O que mudou

O brainstorming anterior recomendava «credibilidade primeiro, comunidade
depois», porque a comunidade sem gente não vale nada.

**Estar num CET muda o cálculo por completo.** Não é preciso esperar por
visitantes: há uma turma, com nomes, com trabalhos, com datas de entrega e com
matérias que precisam de um sítio. A comunidade deixa de ser uma aposta e passa
a ter **utilizadores reais no dia em que abre**.

Isso não torna o projeto mais fácil — torna-o mais exigente. Um espaço privado
com dados de colegas é uma responsabilidade a sério.

---

## 2. O que pediste, em requisitos

| #   | Requisito                                                        | Nota                                   |
| --- | ---------------------------------------------------------------- | -------------------------------------- |
| R1  | **Parte aberta ao público** — só leitura para quem não tem conta | É o site que já existe, mais contas    |
| R2  | **Parte fechada à turma** — invisível para fora                  | Materiais, trabalhos, entregas         |
| R3  | **Inscritos têm mais opções**                                    | Favoritos, contribuições, comentários  |
| R4  | **Níveis**                                                       | O Regulamento já os define (artigo 17) |
| R5  | Aproveitar em paralelo com as matérias do curso                  | O conteúdo cresce com o curso          |

**O Regulamento já tem tudo isto escrito.** Artigos 14 e 15 (espaços privados),
16 (materiais de cursos), 17 (recompensas e níveis), 4 e 5 (contas e perfis).
Foram escritos em 2026 para uma plataforma que não os tinha. Agora passam a ter
uso — **não é preciso inventar regras, é preciso cumpri-las.**

---

## 3. Arquitetura: três anéis, não dois

```
┌──────────────────────────────────────────────────────────┐
│  ANEL 1 · Público — sem conta                            │
│  Wiki · Recursos · Laboratórios · Projetos · Mural       │
│  Só leitura. Estático, em CDN. Nada muda.                │
└──────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────┐
│  ANEL 2 · Inscritos — conta                            │
│  Favoritos · Contribuir · Histórico · Nível e distintivos│
│  Páginas dinâmicas.                                      │
└──────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────┐
│  ANEL 3 · Turma — conta + convite                       │
│  Materiais · Trabalhos · Entregas · Apontamentos         │
│  Invisível por omissão. Nenhum resultado no Google.      │
└──────────────────────────────────────────────────────────┘
```

**A regra que protege tudo:** o Anel 3 não é «o Anel 2 com mais conteúdo». É
um espaço separado, com verificação de pertença em **cada pedido**, no servidor.
O artigo 14.9 diz exatamente isto: _«os controlos de acesso devem ser aplicados
no servidor e na base de dados, e não apenas através da interface»_.

### Porque não um fórum da turma

Um fórum fechado à turma parece o pedido natural, mas é o que mais risco traz:
mensagens de colegas, dados pessoais, conversas que ninguém vai moderar em
época de exames. **Proposta:** o Anel 3 começa por **materiais, trabalhos e
entregas** — assíncrono, estruturado, sem conversa. Discussão fica para quando
houver tempo de moderação.

---

## 4. Como isto ajuda o curso (e não só o projeto)

A ideia que faz o projeto valer a pena **para ti**, não só para o site:

| Matéria do CET     | O que fazes na Camada Zero                             |
| ------------------ | ------------------------------------------------------ |
| Redes              | Cada laboratório de redes vira um artigo publicado     |
| Linux              | Os apontamentos de aula viram artigos de wiki revistos |
| Hardware           | Fichas de recursos com licença e limitações            |
| Trabalhos de grupo | Submissão no Anel 3, com versões e prazo               |
| Portefólio         | Os teus projetos do curso publicados em `/projetos`    |

**O ciclo:** estudar → praticar → escrever → publicar. O trabalho de casa e o
projeto passam a ser a mesma coisa. É a única forma de isto ser sustentável num
semestre com exames.

---

## 5. Níveis — como se ganha e o que destrancam

O Regulamento define os cinco níveis. A proposta de mecanismo:

| Nível          | Como se chega                                      | O que destranca                    |
| -------------- | -------------------------------------------------- | ---------------------------------- |
| **Curioso**    | Conta criada                                       | Favoritos, contribuir              |
| **Explorador** | 3 laboratórios concluídos ou 1 contribuição aceite | Comentários em artigos             |
| **Ligado**     | 10 contribuições aceites ou 10 laboratórios        | Propor artigos, votar em correções |
| **Construtor** | 1 projeto publicado                                | Perfil público                     |
| **Veterano**   | Reconhecimento manual                              | Distintivo, sem poderes            |

**Três regras que não podem ser quebradas** (artigo 17):

1. **XP não dá acesso a espaços privados.** Um nível é reconhecimento, não uma
   chave. O Anel 3 entra-se por convite, nunca por pontos.
2. **XP não dá vantagem escolar.** Nada do que se ganha aqui conta para a nota
   — e isso tem de estar escrito, para não haver ambiguidade.
3. **XP de espaços privados não aparece publicamente.** Se ganhares XP num
   trabalho de turma, o mundo não sabe que a turma existe.

**Um aviso honesto:** XP é fácil de escrever e difícil de manter justo. A
primeira versão deve ser **só um contador e um distintivo**, sem ranking. Um
ranking entre colegas de turma cria problemas que nenhum código resolve.

---

## 6. Privacidade — a parte que não se pode fazer mal

O Anel 3 tem dados de colegas. Isto muda a natureza do projeto de «site
estático» para «tratamento de dados pessoais».

| Regra              | Como se cumpre                                                                    |
| ------------------ | --------------------------------------------------------------------------------- |
| Base legal         | Consentimento explícito de cada membro ao entrar no espaço                        |
| Minimização        | Nome e e-mail. Nada de número de aluno, morada, telefone                          |
| Invisibilidade     | `noindex`, `robots.txt`, sem sitemap, sem OG tags, mensagem genérica em 404       |
| Acesso por convite | Convite individual, revogável, com validade (artigo 14.7)                         |
| Saída              | Sair apaga o acesso; apagar conta apaga tudo (`on delete cascade`)                |
| Materiais de aula  | Artigo 16: não se redistribui material alheio, nem se publicam notas ou presenças |
| Subprocessadores   | Provedor de identidade e de BD nomeados na Política de Privacidade                |

**A pergunta que tens de responder antes de isto avançar:** a turma sabe e
concorda? Um espaço fechado onde colegas põem trabalhos, gerido por um colega,
precisa de um aviso claro — e de ninguém ser obrigado a entrar.

---

## 7. Ordem de construção — revista

O plano da 0.7.0 dizia: persistência → contas → favoritos → projetos. Com o CET
à frente, a ordem muda:

| Passo | Versão | O que entrega                                                | Porque agora                            |
| ----- | ------ | ------------------------------------------------------------ | --------------------------------------- |
| **1** | 0.8.0  | Postgres + **contas** (OAuth GitHub **e** e-mail mágico)     | O CET não pode depender de ter GitHub   |
| **2** | 0.9.0  | **Anel 2**: favoritos, perfil, contribuições ligadas à conta | Dá valor imediato aos inscritos         |
| **3** | 0.10.0 | **Anel 3 mínimo**: um espaço, convites, materiais, trabalhos | O uso real do curso                     |
| **4** | 0.11.0 | **Níveis e distintivos**                                     | Só depois de haver atividade para medir |
| **5** | 1.0.0  | Projetos dos utilizadores, entrega de trabalhos com versões  | O portefólio                            |

**O que saiu:** domínio próprio e GA4 continuam importantes, mas deixam de ser
a 0.8.0 — passam a tarefas de meia hora a fazer em paralelo, quando der.

**O que ficou de fora de propósito:** fórum, discussão por artigo, mensagens
privadas. Nenhum é necessário para o CET funcionar.

---

## 8. Riscos

| Risco                                    | Probabilidade    | Mitigação                                                                |
| ---------------------------------------- | ---------------- | ------------------------------------------------------------------------ |
| O semestre acaba e o projeto fica a meio | **Alta**         | Passos pequenos; o passo 1 é útil sozinho                                |
| Dados de colegas expostos por um erro    | Baixa, mas grave | Verificação no servidor; testes de acesso; nunca `noindex` só no cliente |
| A turma não usa                          | Média            | Começar por **um** espaço e **um** caso de uso: entregas                 |
| XP cria competição doentia               | Média            | Sem ranking na v1                                                        |
| Ficar sem tempo para os exames           | Alta             | O projeto tem de poupar tempo, não gastá-lo                              |

**A pergunta séria:** isto vai ajudar-te no curso ou vai competir com ele? A
resposta depende de uma coisa só — se os apontamentos que já tens de fazer
passam a ser os artigos. Se sim, poupa tempo. Se não, é um segundo trabalho.

---

## 9. Decisões que preciso de ti

1. **Turma:** quantas pessoas? E já sabes se concordam em usar isto?
2. **Login sem GitHub:** e-mail com link mágico chega, ou a escola dá contas?
3. **Anel 3 mínimo:** materiais + entregas, ou precisas também de conversa?
4. **Nome do espaço:** o da turma, o do curso, ou genérico («CET Redes 2026/27»)?
5. **Trabalhos:** queres submeter ficheiros (PDF, ZIP) ou só registar a entrega
   com um link?
