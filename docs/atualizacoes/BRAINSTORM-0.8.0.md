# Brainstorming — 0.8.0

**Data:** 2026-12-09
**Estado:** substituído como recomendação pela
[PROPOSTA-CET](./PROPOSTA-CET.md). Este documento continua a valer como
inventário de opções e opiniões.
**Versão atual:** 0.7.0

Este documento existe para **decidir**, não para registar decisões. As opções
estão ordenadas por quanto mudam o projeto, não por quanto gosto delas. Cada
uma diz o que custa, o que dá e o que tira.

---

## 1. Onde estamos

| Já feito                                                    | Em falta                                    |
| ----------------------------------------------------------- | ------------------------------------------- |
| 15 artigos de wiki, 20 recursos, 11 laboratórios, 1 projeto | Contribuições não persistem em produção     |
| Comunidade sem contas (`/contribuir`, mural)                | Não há favoritos                            |
| Contrato de armazenamento e plano da BD                     | Não há contas                               |
| 399 testes, a11y verificado, `check:futuro`                 | Não há domínio próprio                      |
| —                                                           | O site não tem um único visitante conhecido |

**A pergunta que manda em tudo o resto:** a 0.8.0 deve fazer o site crescer
**por dentro** (mais funcionalidade) ou **por fora** (mais gente a chegar)?

A minha leitura honesta: **por fora primeiro.** Um fórum, favoritos ou contas
não valem nada sem ninguém para os usar. Mas há uma exceção — a persistência,
que é um defeito visível hoje.

---

## 2. O que está errado hoje (não é opinião)

Antes de ideias novas, três coisas que estão **partidas ou frágeis**:

| Problema                                                        | Gravidade                                     | Custo de resolver |
| --------------------------------------------------------------- | --------------------------------------------- | ----------------- |
| Um envio em `/contribuir` no site público **não fica guardado** | Alta — é a única interação que existe e falha | Médio (BD)        |
| O site não tem **domínio próprio** (`camada-zero.pt` não é teu) | Média — limita partilha e credibilidade       | Baixo (€, 15 min) |
| **GA4 não está ativo** em produção                              | Média — não sabes se alguém lá chega          | Baixo (15 min)    |

Isto não é brainstorming: é a lista do que se faz antes de discutir ideias
novas. E é, na minha opinião, o melhor candidato para a 0.8.0.

---

## 3. As opções

### Opção A — Persistência real (fecha o buraco)

**O que é:** Postgres no Neon ou Supabase. O formulário deixa de responder
`persisted: false`.

**A favor:** é o único item desta lista que corrige um defeito. E é o passo 1 do
plano que já existe — nada de novo a inventar.

**Contra:** não traz um único utilizador novo. Depois de feito, o site continua
a ser igual aos olhos de quem chega.

**Custo:** médio. Um ficheiro novo (`postgres-store.ts`), uma linha na fábrica,
e o esquema SQL. O contrato já está feito.

**Risco:** baixo. Se correr mal, volta-se à fábrica de ficheiro numa linha.

---

### Opção B — Favoritos (o passo que faz alguém voltar)

**O que é:** um botão em cada recurso, artigo e laboratório. Lista privada em
`/perfil/favoritos`.

**A favor:** é o passo mais barato que cria **motivo para voltar**. Alguém que
guardou o PuTTY há três meses volta ao site para o encontrar — e vê o que há de
novo.

**Contra:** exige contas, e contas sem conteúdo de utilizador são um formulário
de registo a mais. E sem visitantes, ninguém vai guardar nada.

**Custo:** alto — arrasta a autenticação (OAuth do GitHub) atrás.

**Se for escolhida:** os favoritos podem começar **sem conta**, guardados no
`localStorage` do browser, e migrar para a conta no dia em que ela existir. Isto
é uma ideia nova deste brainstorming e resolve o problema de ordem: dá o valor
hoje e prepara a conta amanhã.

---

### Opção C — Conteúdo primeiro (mais wiki, mais labs)

**O que é:** mais 15 artigos e mais 10 laboratórios, cobrindo os temas que
faltam (Windows, PowerShell, SQL, Python, Git avançado, Wi-Fi).

**A favor:** o site é uma plataforma de conhecimento. 15 artigos é pouco para
alguém considerar isto uma referência. É o que faz o Google trazer pessoas.

**Contra:** não é «comunidade», e o teu objetivo declarado é a comunidade.

**Custo:** alto em tempo, zero em arquitetura.

**A minha opinião:** é o investimento com melhor retorno a longo prazo, e o mais
chato de fazer. É o que separa um projeto bonito de uma referência.

---

### Opção D — Credibilidade e alcance

**O que é:** domínio próprio, GA4 ativo, Search Console ligado, páginas de
partilha (OG) revistas, um `README` no GitHub que venda o projeto.

**A favor:** custa quase nada e muda a perceção. `camada-zero-one.vercel.app`
diz «experiência»; `camada-zero.pt` diz «projeto».

**Contra:** não melhora nada para quem já lá está.

**Custo:** baixo. Dinheiro (€10–15/ano) e meia hora.

---

### Opção E — O fórum (a tentação)

**O que é:** discussão por artigo, contas, moderação.

**A favor:** é o que «comunidade» costuma querer dizer.

**Contra:** exige tudo o resto **mais** moderação permanente. Um fórum vazio é
pior do que nenhum. Já está decidido que entra por condição — e as condições
estão longe: 2 000 visitas/mês, 10 contribuições/mês, alguém com 2 h/semana.

**Custo:** muito alto.

**A minha opinião:** não agora. Mas há uma versão barata que vale a pena
considerar — **comentários fechados com revisão** por artigo: em vez de fórum
aberto, um campo «tens uma dúvida sobre este artigo?» que envia para
`/contribuir` com o artigo já preenchido. Custa pouco, não precisa de moderação
em tempo real, e mede a procura antes de se abrir um fórum.

---

### Opção F — Qualidade do que existe

**O que é:** revisão dos 15 artigos à luz do que aprendemos a escrever nos
recursos; ligações entre artigos, laboratórios e recursos (hoje são três ilhas);
um glossário pt-PT ↔ inglês; uma pesquisa global.

**A favor:** o site fica coeso em vez de três secções lado a lado. A pesquisa
por área é hoje uma limitação visível.

**Contra:** pouco visível de fora.

**Custo:** médio.

---

## 4. Combinações que fazem sentido

Nenhuma opção sozinha é uma versão. Estas três são coerentes:

### Caminho 1 — «Fechar o que está aberto» (recomendado)

```
D (domínio + GA4 + Search Console)   ← meia hora, muda a perceção
A (persistência)                     ← fecha o defeito visível
F (ligações entre áreas + pesquisa global) ← o site deixa de ser três ilhas
```

**Dá:** um site que funciona e que se apresenta bem.
**Não dá:** comunidade. Mas a comunidade precisa de gente, e é isto que a traz.
**Esforço:** médio.

### Caminho 2 — «Comunidade a sério»

```
A (persistência) → B-sem-conta (favoritos em localStorage) → B-com-conta (OAuth)
```

**Dá:** o início da comunidade, com valor em cada passo.
**Não dá:** nada para quem não está registado.
**Esforço:** alto.
**Risco:** construir contas para 20 visitantes.

### Caminho 3 — «Referência técnica»

```
C (mais conteúdo) + F (qualidade e ligações)
```

**Dá:** o que faz o Google trazer gente durante anos.
**Não dá:** interatividade.
**Esforço:** alto em tempo, baixo em risco.

---

## 5. A minha opinião, sem rodeios

**A 0.8.0 deve ser o Caminho 1.**

Razões:

1. **Há um defeito real.** O formulário de contribuição não guarda nada em
   produção. É a única interação do site e está partida. Corrigir defeitos vem
   antes de funcionalidades novas.
2. **Custa pouco e liberta o resto.** Domínio, GA4 e Search Console são meia
   hora e dão informação. Sem dados de visitas, qualquer decisão sobre
   comunidade é adivinhação.
3. **A ordem importa.** Contas para 20 visitantes é trabalho que não se vê.
   Conteúdo e credibilidade trazem os visitantes; a comunidade serve-os depois.
4. **Não fecha portas.** O contrato de armazenamento já está feito: quando a
   BD entrar, nada do resto é desfeito.

**O que eu faria a seguir, se concordares:** 0.8.0 = Caminho 1. Depois 0.9.0
com a comunidade a sério, já com visitantes para a justificar.

---

## 6. Ideias soltas (para não se perderem)

Nenhuma entra numa versão sem ser discutida:

- **Pesquisa global** (`/pesquisar`) — hoje procura-se por área, não no site.
- **Glossário** pt-PT ↔ inglês — resolve o problema de «router» vs «comutador».
- **Trilhas** — sequências de artigos + laboratórios («primeiros passos em
  Linux»). É o que transforma uma wiki num curso.
- **Checklist de laboratório** — marcar passos como feitos, guardado no browser.
- **Modo impresso** nos laboratórios — para quem estuda em papel.
- **RSS** — um site de conteúdo sem feed perde leitores recorrentes.
- **Página de estado** (`/estado`) — o que existe, o que não existe, em tabela.
- **Contribuições em Markdown** com pré-visualização — hoje é texto simples.
- **Perfis públicos de contribuidor** — crédito a quem corrigiu.
- **Tema claro** — o site é escuro por omissão; há quem não consiga ler assim.
- **Internacionalização** (en) — duplica o esforço de conteúdo. Não recomendo.
- **PWA** — instalar a wiki no telemóvel para ler offline. Custa pouco, serve
  quem estuda no comboio.

---

## 7. Perguntas para decidir

Responde só às que tiveres opinião — o resto decido eu e justifico:

1. **Domínio próprio:** queres `camada-zero.pt`? Ou preferes outro nome?
2. **Visitantes:** tens ideia de quantas pessoas usam o site? (Se não souberes,
   é o argumento mais forte para ligar o GA4 primeiro.)
3. **Comunidade:** quando dizes «comunidade», é **discussão** (falar com outros)
   ou **contribuição** (melhorar o site)? São coisas diferentes e levam a
   caminhos diferentes.
4. **Tempo:** quanto tempo por semana podes dedicar a moderar? A resposta
   decide se o fórum é possível.
5. **Caminho:** concordas com o Caminho 1, ou preferes apostar na comunidade
   agora e deixar a credibilidade para depois?

---

## 8. O que não está em discussão

Para não se gastar tempo com isto:

- **Passwords caseiras** — nunca (ADR-012).
- **Base de dados para o conteúdo editorial** — nunca; o Markdown fica (ADR-002).
- **Automatizar a aceitação de contribuições** — nunca (ADR-006).
- **Prometer funcionalidades com data** — nunca; condições, não datas.
