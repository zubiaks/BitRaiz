---
title: Node.js
description: Runtime JavaScript multiplataforma para servidores, ferramentas e aplicações de linha de comandos.
category: Desenvolvimento
license: MIT e licenças de componentes
platforms: Windows, macOS, Linux
website: https://nodejs.org
difficulty: Intermédio
tags: nodejs, javascript, npm, backend
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é?

Um ambiente de execução de JavaScript **fora do browser**. Onde antes o
JavaScript só corria numa página web, o Node.js permite correr o mesmo código
no servidor, numa linha de comandos ou num contentor.

Construído sobre o motor V8 do Chrome, usa um modelo **assíncrono e orientado a
eventos**: em vez de criar uma thread por pedido, mantém uma thread a coordenar
operações de entrada/saída. É o que o torna eficiente para servidores com muitos
pedidos simultâneos e pouca computação.

| Característica    | Valor                                                            |
| ----------------- | ---------------------------------------------------------------- |
| Licença           | MIT (com componentes sob outras licenças)                        |
| Sistemas          | Windows, macOS, Linux                                            |
| Versões           | LTS (par, suporte longo) e Current (mais recente)                |
| Gestor de pacotes | npm, incluído; pnpm e yarn como alternativas                     |
| Motor             | V8 (o mesmo do Chrome)                                           |
| Casos típicos     | APIs, ferramentas de linha de comandos, servidores em tempo real |

Não é a melhor escolha para cálculo intensivo de CPU: uma tarefa longa bloqueia
a thread que coordena tudo. Para isso há `worker_threads` ou outro ambiente.

## Para quem é útil?

- **Quem desenvolve para a web** e quer usar a mesma linguagem no browser e no
  servidor;
- **Quem escreve ferramentas de linha de comandos** — `npm`, `eslint`, `prettier`
  e o próprio Next.js correm em Node;
- **Quem constrói APIs** com muitos pedidos simultâneos e pouca computação;
- **Quem está a aprender JavaScript**: corre ficheiros `.js` diretamente, sem
  HTML nem browser pelo meio.

Se o teu trabalho é análise de dados ou cálculo numérico, Python é mais direto.
Se é interface, precisas de Node na mesma para as ferramentas de build.

## Pontos fortes

| Ponto                                    | Consequência prática                                     |
| ---------------------------------------- | -------------------------------------------------------- |
| Mesma linguagem no browser e no servidor | Menos contexto a mudar; modelos e validações partilhados |
| npm com mais de 2 milhões de pacotes     | Quase tudo o que precisas já existe                      |
| Assíncrono por omissão                   | Milhares de ligações com pouca memória                   |
| Ecossistema de ferramentas               | Build, testes, lint e formatação no mesmo sítio          |
| Multiplataforma                          | O mesmo código corre em Windows, macOS e Linux           |

O `npm` é ao mesmo tempo a maior vantagem e o maior risco: cada dependência traz
as suas, e uma árvore de 1 000 pacotes é normal.

## Cuidados e limitações

| Limitação               | O que acontece                                               | Como mitigar                                                          |
| ----------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------- |
| Dependências em cascata | Uma vulnerabilidade numa dependência de dependência afeta-te | `npm audit`, `npm outdated`, e travar versões com `package-lock.json` |
| Pacotes abandonados     | Um pacote sem manutenção continua a instalar-se              | Preferir pacotes com atividade recente e poucas dependências          |
| Bloqueio da thread      | Cálculo pesado trava todos os pedidos                        | `worker_threads`, ou separar o cálculo noutro serviço                 |
| `node_modules` enorme   | Ocupa centenas de MB e milhares de ficheiros                 | Nunca versionar; `npm ci` reproduz a partir do lockfile               |
| Scripts de instalação   | `npm install` pode correr código arbitrário                  | `npm ci --ignore-scripts` quando não são precisos                     |

A regra que evita a maior parte dos problemas: **nunca corras `npm install` num
projeto que não conheces** sem ler o `package.json` primeiro.

## Alternativas

| Alternativa                  | Quando faz sentido                                           |
| ---------------------------- | ------------------------------------------------------------ |
| **Deno**                     | Queres permissões explícitas por omissão e TypeScript nativo |
| **Bun**                      | Prioridade em velocidade de arranque e instalação            |
| **Python (FastAPI, Django)** | Cálculo, dados e equipas com essa base                       |
| **Go**                       | Serviços com muita concorrência e binários únicos            |
| **PHP, Java, .NET**          | Ecossistema já existente na organização                      |

O Node continua a ser a escolha por omissão quando a equipa já escreve
JavaScript. Mudar de ambiente por preferência pessoal raramente compensa.

## Instalação segura

**Instalador oficial:** `nodejs.org` — escolhe a versão **LTS**, não a
_Current_. A LTS recebe correções de segurança durante anos; a Current muda de
API com frequência.

**Com gestor de versões (recomendado):** permite ter várias versões do Node no
mesmo computador, o que evita o erro `Unsupported engine` ao mudar de projeto.

```bash
# Windows: winget install CoreyButler.NVMforWindows
# macOS/Linux:
curl -o- https://githubusercontent.com | bash
nvm install --lts
nvm use --lts
```

Verificar:

```bash
node --version     # v22.x ou superior
npm --version
```

Numa organização, confirma a política de versões antes de instalar: o Node é
uma dependência de build, não uma aplicação isolada.

## Website oficial

[https://nodejs.org](https://nodejs.org)
