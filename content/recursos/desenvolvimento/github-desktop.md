---
title: GitHub Desktop
description: Interface gráfica para Git e GitHub, orientada a commits, branches e pull requests.
category: Desenvolvimento
license: MIT
platforms: Windows, macOS
website: https://desktop.github.com/
difficulty: Iniciação
tags: github, git, interface gráfica
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Uma interface gráfica oficial do GitHub para o Git. Não substitui o Git —
usa-o por baixo, e traz o seu próprio binário, por isso não precisas de o
instalar à parte.

O que a torna diferente de outros clientes gráficos: integra o **fluxo do
GitHub** (clonar, criar branch, abrir pull request, ver revisões) sem sair da
janela, e mostra o diff por linha, o que torna óbvio o que vais commitar.

| Característica    | Valor                                     |
| ----------------- | ----------------------------------------- |
| Licença           | MIT                                       |
| Sistemas          | Windows, macOS                            |
| Inclui Git        | Sim, uma versão própria                   |
| Contas            | GitHub.com e GitHub Enterprise            |
| Pull requests     | Abrir e acompanhar, sem ir ao browser     |
| Linha de comandos | Tem «Repository → Open in Command Prompt» |

## Para quem é útil?

- **Quem está a começar com Git** e ainda confunde staging com commit — o
  interface torna o conceito visível: as caixas de seleção _são_ o staging area;
- **Quem usa o Git esporadicamente** e não quer decorar comandos;
- **Quem revê código no GitHub** e quer ver as alterações com contexto local.

Não é para quem trabalha em Linux (não existe versão), nem para fluxos que
exijam operações avançadas: `rebase -i`, `cherry-pick` ou `reflog` continuam a
precisar do terminal.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                    | Consequência prática                                                         |
| ------------------------ | ---------------------------------------------------------------------------- |
| Staging visível          | Vês exatamente o que vai no próximo commit                                   |
| Diff por linha           | Detetas alterações acidentais antes de commitar                              |
| Git incluído             | Funciona numa máquina sem Git instalado                                      |
| Pull requests integrados | Abrir e acompanhar revisões sem trocar de janela                             |
| Desfazer claro           | «Discard changes» diz o que vai perder — ao contrário de `git checkout -- .` |

A grande vantagem sobre o terminal não é a velocidade: é **ver antes de agir**.- Disponibilidade e documentação no website oficial;

- Integração com fluxos de trabalho comuns da área **Desenvolvimento**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                     | O que acontece                                           | Como mitigar                                              |
| ----------------------------- | -------------------------------------------------------- | --------------------------------------------------------- |
| Só Windows e macOS            | Não há versão para Linux                                 | Usar `git` e um cliente como GitKraken ou o VS Code       |
| Operações avançadas ausentes  | `rebase -i`, `reflog`, `stash` parcial não existem na UI | Abrir o terminal a partir do próprio GitHub Desktop       |
| Esconde o Git                 | Quem só usa a UI não aprende os conceitos                | Alternar com o terminal nos laboratórios                  |
| Só GitHub                     | Não fala GitLab nem Bitbucket de forma nativa            | Usar o repositório remoto por URL                         |
| Git próprio, por vezes antigo | Pode ficar atrás da versão do sistema                    | `GitHub Desktop → About` mostra a versão; atualizar a app |

A armadilha mais comum: clicar em «Discard changes» a pensar que guarda. Essa
ação **apaga** as alterações não commitadas — não há recuperação fora do
histórico.Revê sempre os ficheiros selecionados e confirma a branch antes de publicar.

## Alternativas

| Alternativa                  | Quando faz sentido                                      |
| ---------------------------- | ------------------------------------------------------- |
| **Linha de comandos `git`**  | Controlo total; funciona em qualquer sistema            |
| **VS Code (Source Control)** | Já usas o editor e queres diff integrado                |
| **GitKraken**                | Precisa de UI em Linux e Windows com grafos de branches |
| **Sourcetree**               | Windows/macOS com mais funcionalidades que o Desktop    |
| **GitHub web**               | Alteração pequena, sem clonar nada                      |

O GitHub Desktop é o mais simples dos clientes gráficos; é uma escolha para
aprender, não para ficar.GitKraken, Sourcetree, terminal Git. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Windows e macOS:** descarrega de `desktop.github.com` (assinado pela GitHub,
Inc.) e instala. O Git vem incluído.

No primeiro arranque:

1. **Sign in to GitHub.com** — abre o browser para autorizar;
2. Escolhe nome e email de commit (podem ser diferentes dos da conta);
3. **Clone a repository** ou **Create New Repository**.

Se já tens o Git instalado e configurado, o GitHub Desktop importa essa
configuração — vale a pena verificar em **Settings → Git** que o email é o
correto, para os commits aparecerem associados à tua conta.

Para usar com GitLab ou outro servidor: **File → Clone repository → URL** e cola
o endereço HTTPS do repositório.

Depois, segue o [Laboratório 002 — branches](/laboratorios/git/laboratorio-002-branches),
que pode ser feito na UI ou no terminal.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://desktop.github.com/](https://desktop.github.com/)
