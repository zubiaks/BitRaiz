# Visão da comunidade — do estático à base de dados

**Estado:** referência · 2026-12-11 · versão 0.17.0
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
> | 5. «Muitas outras coisas»    | ⬜ não iniciado                            |

---

## 1. O objetivo, por palavras do autor

> «O grande objetivo é a comunidade, depois de ter as áreas feitas e uma base
> de dados: ter como partilhar os seus projetos e poder meter em favorito as
> suas ferramentas, entre muitas outras coisas a implementar.»

Traduzido em requisitos:

| #   | Requisito                                                | Depende de                                                     |
| --- | -------------------------------------------------------- | -------------------------------------------------------------- |
| R1  | As quatro áreas de conteúdo estão feitas                 | ✅ concluído (0.6.x)                                           |
| R2  | Uma base de dados                                        | ✅ implementado (0.10.0)                                       |
| R3  | Contas de utilizador                                     | ✅ implementado (0.11.0)                                       |
| R4  | Partilhar projetos próprios                              | R2, R3 — tabela criada, interface pendente                     |
| R5  | Marcar ferramentas como favoritas                        | ✅ implementado (0.11.0)                                       |
| R6  | «Muitas outras coisas» — perfil, histórico, notificações | R2, R3 — parcial (perfil existe; histórico e notificações não) |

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

Regra (ADR-005 estendida): uma página que só mostra conteúdo continua
estática. Só as páginas que dependem do utilizador passam a dinâmicas — e são
poucas: /perfil, /meu-espaco, /espacos. /perfil e /meu-espaco são
híbridas: o perfil é dinâmico, mas o conteúdo de content/ continua estático.

Consequência prática: o site mantém o tempo de resposta de hoje nas páginas de
conteúdo, e só paga o custo da base de dados onde faz sentido.

Escolha do motor
Opção	A favor	Contra	Veredicto
Postgres gerido (Neon, Supabase)	SQL a sério, migrações, relações, jsonb	Um serviço a manter	Escolhido
Vercel KV / Redis	Simples, rápido para chaves	Sem relações, sem consultas	Só para cache de sessão
SQLite gerido (Turso)	Leve, SQL completo	Menos ferramentas de migração	Alternativa viável
Ficheiro JSON no repo	Zero infraestrutura	Não escala, não persiste	Só em desenvolvimento
Postgres porque as relações são reais (utilizador → favoritos → recurso,
utilizador → projetos) e porque migrar depois de Postgres para outra coisa
nunca é preciso. O caminho inverso — começar em JSON e ir para Postgres — é o
que dói.

Esquema (v1, conforme lib/db/migrations.ts)
O esquema completo está em lib/db/migrations.ts (migrações
0001_esquema_inicial e 0002_contas). Resumo:

users (id, handle, display_name, email opcional, provider, provider_id,
bio, avatar_url, created_at, updated_at)

sessions (token opaco, user_id, criada em, expira em)

favourites (user_id, kind, slug) — chave primária composta

projects (id, owner_id, slug, título, resumo, corpo Markdown, stack,
repository, website, status, published_at)

contributions (id, type, status, author_name, author_email, user_id,
target, title, body, created_at, reviewed_at) — id é text, não uuid,
para preservar os ids existentes em content/contribuicoes.json

spaces, space_members, space_invites, space_materials (Anel 3)

Duas notas de desenho:

favourites.kind é um campo, não uma tabela por tipo. Um favorito de um
recurso e de um artigo são a mesma coisa: uma referência. Quando houver
favoritos de coisas que não existem em content/ (mensagens, por exemplo),
acrescenta-se um kind novo — não uma tabela nova.

projects na base de dados não substitui content/projetos/. Os
projetos editoriais (como o da própria plataforma) continuam em Markdown. A
tabela serve os projetos dos utilizadores, que precisam de rascunho e revisão.

4. Autenticação
A decisão: provedor de identidade, não passwords caseiras
Opção	A favor	Contra
E-mail + password	Sem terceiros	Hash, reset, verificação, força de password — tudo por nossa conta
OAuth (GitHub, Google)	Sem passwords nossas; perfil pré-preenchido	Dependência de terceiros; RGPD com subprocessador
Passkeys (WebAuthn)	Sem passwords, phishing-resistente	Ecossistema ainda em adoção
Escolhido: OAuth primeiro, e-mail+password depois se for mesmo preciso.
Para uma plataforma de informática, o GitHub é a identidade natural: quem
partilha projetos já lá está. O handle pode ser pré-preenchido a partir do
perfil.

O que fica guardado: id, handle, email, display_name, nada mais. Sem
passwords, sem perguntas de segurança, sem data de nascimento.

Sessões
Cookie httpOnly, Secure, SameSite=Lax, com um token opaco em base de
dados (não JWT). Sessões em tabela permitem revogar — um JWT não. Implementado
em lib/auth/store.ts e lib/auth/stores/postgres-store.ts.

5. O que cada passo entrega
Cada passo é um release, útil sozinho, reversível. O estado real está no topo
deste documento; abaixo fica a descrição do plano.

Passo 1 — Persistência sem contas (0.7.0) · ✅ feito
O que muda: as contribuições passam a ser guardadas em Postgres. O
formulário de /contribuir deixa de responder persisted: false.

O que o utilizador nota: o que envia fica guardado. Nada mais.

Porque primeiro: resolve o único problema real de hoje, sem introduzir
contas nem RGPD de contas.

Esforço: um adaptador em lib/db/, a rota a chamar a interface em vez do
ficheiro, migração dos dados atuais.

Passo 2 — Contas (0.8.0 planeado; implementado em 0.11.0) · ✅ feito
O que muda: /entrar com OAuth do GitHub, /perfil com o essencial.

O que o utilizador nota: pode entrar, ver o próprio perfil e as suas
contribuições.

Porque agora: só faz sentido depois de haver contribuições guardadas — o
perfil mostra-as.

Atenção: este passo ativa a Política de Privacidade
e o Regulamento na parte que hoje dizem «quando existirem».
Implementado em lib/auth/, app/api/auth/*, app/entrar/, app/perfil/.

Passo 3 — Favoritos (0.9.0 planeado; implementado em 0.11.0) · ✅ feito
O que muda: um botão em cada recurso, artigo e laboratório. /meu-espaco
lista-os.

O que o utilizador nota: deixa de perder a ferramenta que encontrou há três
meses.

Porque é o passo mais barato com mais valor: é uma tabela de três colunas e
dois botões. E é o que faz alguém voltar ao site — o favorito só serve se a
pessoa voltar.

Decisão de desenho: favoritos são privados por omissão. Uma lista
pública de favoritos é uma declaração de interesses que ninguém pediu para
fazer. Implementado em lib/personal/favourites-api.ts,
app/api/favoritos/route.ts.

Passo 4 — Projetos dos utilizadores (1.0.0) · 🟡 tabela criada
O que muda: /projetos/submeter, com rascunho, pré-visualização e revisão.
Um projeto publicado aparece em /projetos com o autor.

O que o utilizador nota: pode mostrar o que construiu, não só ler o que
outros fizeram.

Porque por último: é o passo com mais risco — conteúdo de terceiros
publicado no site traz responsabilidade editorial, licenças e moderação. Os
três passos anteriores dão a base (contas, revisão, avisos) que este exige.

Passo 5 — «Muitas outras coisas» · ⬜ não iniciado
Por ordem de utilidade, não de entusiasmo:

Ideia	Valor	Custo
Histórico de leitura	Retomar onde parou	Baixo
Notificações de resposta	Saber que a contribuição foi aceite	Baixo
Coleções («a minha stack»)	Agrupar favoritos	Médio
Progresso nos laboratórios	Ver o que já fez	Médio
Perfis públicos	Mostrar contribuições	Médio
Discussão por artigo	Perguntas junto ao conteúdo	Alto — é o fórum, outra vez
A discussão por artigo é a última de propósito: é a funcionalidade que exige
moderação permanente. Tudo o resto funciona sem ninguém a vigiar.

6. Contratos que sobrevivem à mudança
A regra da ADR-005 aplica-se aqui: nenhum
componente fala com a base de dados.

app/…/page.tsx        →  lib/community/*   →  lib/db/*
componentes (client)  →  rotas de API      →  lib/db/*

As funções públicas que já existem mantêm a assinatura:

getContributions(): Promise<StoredContribution[]>
getAcceptedContributions(): Promise<PublicContribution[]>
getContributionStats(): Promise<Stats>

Mudar de ficheiro JSON para Postgres não muda estas três assinaturas — muda só
o corpo. É o teste de que a abstração estava certa.

Novas, seguindo o mesmo padrão:

getFavourites(userId): Promise<Favourite[]>
addFavourite(userId, kind, slug): Promise<void>
removeFavourite(userId, kind, slug): Promise<void>
getUserProjects(userId): Promise<UserProject[]>

7. Privacidade e RGPD — o que muda com contas
Hoje o site não recolhe nada de utilizadores sem conta. Com contas, passa a
haver:

Obrigação	Como se cumpre
Base legal	Consentimento no registo + execução do contrato
Direito de acesso	Exportação em JSON em /meu-espaco (existe)
Direito ao esquecimento	Apagar conta → on delete cascade em tudo
Minimização	Só id, handle, email, display_name
Subprocessadores	Provedor de identidade e de base de dados na política
Conservação	Sessões expiram; contribuições sem conta ficam anónimas
A Política de Privacidade já tem as secções
escritas — faltam os números e os nomes dos subprocessadores quando existirem.

8. Critérios de aceitação por passo
Um passo só está concluído quando:

□ npm run check passa, incluindo check:futuro a 0 sinais;
□ há testes para as funções novas de lib/;
□ a página nova tem <h1> único, alt em todas as imagens e foco visível;
□ o sitemap inclui as páginas públicas e exclui as privadas;
□ docs/tecnico/DECISOES-ARQUITETURA.md tem a ADR do passo;
□ docs/legal/ reflete o que passou a existir;
□ o estado vazio explica o que fazer, sem prometer datas.
9. O que não está decidido
Três perguntas abertas, a resolver quando o passo chegar:

Onde ficam os ficheiros dos projetos? Markdown na base de dados (simples)
ou repositório Git do utilizador, lido por API (mais rico, mais frágil)?

Favoritos públicos ou privados por omissão? Proposta: privados, com
opção de tornar público um perfil.

Um utilizador pode editar um projeto publicado? Proposta: sim, mas com
histórico de versões — sem isso, um projeto que muda de licença depois de
publicado é irreconstituível.
```
