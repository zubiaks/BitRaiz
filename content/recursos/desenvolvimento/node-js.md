---
title: Node.js
description: Runtime JavaScript multiplataforma para servidores, ferramentas e aplicações de linha de comandos.
category: Desenvolvimento
license: MIT e licenças de componentes
platforms: Windows, macOS, Linux
website: https://nodejs.org/
difficulty: Intermédio
tags: nodejs, javascript, npm, backend
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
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
Executa JavaScript fora do navegador e inclui o ecossistema npm.

## Para quem é útil?

- **Quem desenvolve para a web** e quer usar a mesma linguagem no browser e no
  servidor;
- **Quem escreve ferramentas de linha de comandos** — `npm`, `eslint`, `prettier`
  e o proprio Next.js correm em Node;
- **Quem constrói APIs** com muitos pedidos simultâneos e pouca computação;
- **Quem está a aprender JavaScript**: corre ficheiros `.js` diretamente, sem
  HTML nem browser pelo meio.

Se o teu trabalho e análise de dados ou cálculo numérico, Python é mais direto.
Se e interface, precisas de Node na mesma para as ferramentas de build.

- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;
- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                                    | Consequência prática                                     |
| ---------------------------------------- | -------------------------------------------------------- |
| Mesma linguagem no browser e no servidor | Menos contexto a mudar; modelos e validacoes partilhados |
| npm com mais de 2 milhões de pacotes     | Quase tudo o que precisas já existe                      |
| Assíncrono por omissão                   | Milhares de ligações com pouca memória                   |
| Ecossistema de ferramentas               | Build, testes, lint e formatação no mesmo sítio          |
| Multiplataforma                          | O mesmo código corre em Windows, macOS e Linux           |

O `npm` e ao mesmo tempo a maior vantagem e o maior risco: cada dependência traz
as suas, e uma árvore de 1 000 pacotes e normal.

- Disponibilidade e documentação no website oficial;
- Integração com fluxos de trabalho comuns da área **Desenvolvimento**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação               | O que acontece                                               | Como mitigar                                                          |
| ----------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------- |
| Dependencias em cascata | Uma vulnerabilidade numa dependência de dependência afeta-te | `npm audit`, `npm outdated`, e travar versões com `package-lock.json` |
| Pacotes abandonados     | Um pacote sem manutenção continua a instalar-se              | Preferir pacotes com atividade recente e poucas dependências          |
| Bloqueio da thread      | Cálculo pesado trava todos os pedidos                        | `worker_threads`, ou separar o cálculo noutro serviço                 |
| `node_modules` enorme   | Ocupa centenas de MB e milhares de ficheiros                 | Nunca versionar; `npm ci` reproduz a partir do lockfile               |
| Scripts de instalação   | `npm install` pode correr código arbitrario                  | `npm ci --ignore-scripts` quando não são precisos                     |

A regra que evita a maior parte dos problemas: **nunca corras `npm install` num
projeto que não conheces**, sem ler o `package.json` primeiro.
Prefere versões LTS; fixa versões e não executes pacotes desconhecidos sem revisão.

## Alternativas

| Alternativa                  | Quando faz sentido                                           |
| ---------------------------- | ------------------------------------------------------------ |
| **Deno**                     | Queres permissoes explicitas por omissão e TypeScript nativo |
| **Bun**                      | Prioridade em velocidade de arranque e instalação            |
| **Python (FastAPI, Django)** | Calculo, dados e equipas com essa base                       |
| **Go**                       | Servicos com muita concorrencia e binarios unicos            |
| **PHP, Java, .NET**          | Ecossistema já existente na organizacao                      |

O Node continua a ser a escolha por omissão quando a equipa ja escreve
JavaScript. Mudar de ambiente por preferência pessoal raramente compensa.
Deno, Bun. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalador oficial:** `nodejs.org` — escolhe a versão **LTS**, nao a
_Current_. A LTS recebe correções de segurança durante anos; a Current muda de
API com frequência.

**Com gestor de versões (recomendado):** permite ter várias versões do Node no
mesmo computador, o que evita o erro `Unsupported engine` ao mudar de projeto.

```bash
# Windows: winget install CoreyButler.NVMforWindows
# macOS/Linux:
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install --lts
nvm use --lts
```

Verificar:

```bash
node --version     # v22.x ou superior
npm --version
```

Numa organização, confirma a política de versoes antes de instalar: o Node e
uma dependência de build, nao uma aplicação isolada.

1. Abre o website oficial através da ligação apresentada nesta página;
2. Confirma o sistema operativo e arquitetura;
3. Lê requisitos, licença e notas da versão;
4. Verifica assinatura ou checksum quando disponibilizado;
5. Mantém o instalador e a aplicação atualizados;
6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://nodejs.org/](https://nodejs.org/)
