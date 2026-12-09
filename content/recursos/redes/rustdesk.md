---
title: RustDesk
description: Ferramenta open source de ambiente de trabalho remoto com opção de infraestrutura própria.
category: Redes
license: AGPL-3.0; edição Server Pro com termos próprios
platforms: Windows, macOS, Linux, Android, iOS
website: https://rustdesk.com/
difficulty: Intermédio
tags: remote desktop, suporte, self-hosted
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
---

## O que é?

Um software de **acesso remoto** ao estilo do TeamViewer, mas open source e
com a possibilidade de **alojar o servidor de retransmissão em casa**. É essa
última parte que o torna diferente: com o TeamViewer ou o AnyDesk, o vídeo da
tua sessão passa pelos servidores da empresa; com o RustDesk, podes fazer passar
por um servidor teu.

| Característica   | Valor                                                         |
| ---------------- | ------------------------------------------------------------- |
| Licença          | AGPL-3.0; edição Server Pro com termos próprios               |
| Sistemas         | Windows, macOS, Linux, Android, iOS                           |
| Servidor próprio | Sim — `hbbs` (sinalização) e `hbbr` (retransmissão)           |
| Cifra            | TLS entre cliente e servidor; AES na sessão                   |
| Autenticação     | Palavra-passe por dispositivo, ou código de acesso temporário |
| Alternativa a    | TeamViewer, AnyDesk, VNC                                      |

A diferença prática entre usar o servidor público do projeto e um servidor
próprio não é a velocidade: é **quem consegue ver os metadados da ligação**.Permite assistência remota e pode usar servidor self-hosted.

## Para quem é útil?

- **Quem dá suporte a familiares ou clientes** à distância, sem instalar VPN;
- **Quem administra servidores gráficos** ou máquinas de escritório remotas;
- **Organizações que não podem** deixar o tráfego de ecrã sair para terceiros;
- **Quem quer uma alternativa ao TeamViewer** sem licença comercial.

Para administração de servidores sem interface gráfica, SSH é mais adequado: o
RustDesk transmite o ecrã, o que é pesado e desnecessário.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                    | Consequência prática                                         |
| ------------------------ | ------------------------------------------------------------ |
| Servidor próprio         | As ligações passam pelo teu servidor, não pelo de terceiros  |
| Open source              | Código auditável; sem risco de mudança unilateral de licença |
| Multiplataforma          | Windows, macOS, Linux, Android e iOS com o mesmo protocolo   |
| Leve                     | Funciona em máquinas modestas e ligações lentas              |
| Código temporário        | Acesso pontual sem criar conta permanente                    |
| Sem custo por utilizador | O servidor próprio tem o custo da máquina, não da licença    | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Redes**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                                   | O que acontece                                                              | Como mitigar                                                     |
| ------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Servidor público por omissão                | Metadados (IDs, horários) passam por infraestrutura do projeto              | Montar `hbbs`/`hbbr` próprios e configurar os clientes           |
| Palavra-passe fixa                          | Quem a souber entra quando quiser                                           | Usar palavra-passe longa e trocá-la; desativar acesso permanente |
| AGPL                                        | Se ofereceres o serviço a terceiros modificado, tens de publicar alterações | Confirmar com a organização antes de redistribuir                |
| Acesso total ao ecrã                        | Quem entra vê tudo o que está aberto                                        | Fechar aplicações sensíveis; usar uma conta separada             |
| Portas expostas                             | `21115`–`21119` abertas à Internet                                          | Firewall restrito e servidor atrás de VPN quando possível        |
| Sem registo de auditoria na versão gratuita | Não sabes quem entrou e quando                                              | Registar no servidor ou usar a edição Pro                        |

A regra de segurança: **um acesso remoto permanente é uma porta aberta**. Se só
precisas de ajudar alguém de vez em quando, usa o código temporário e fecha o
acesso depois.Obtém consentimento do utilizador, limita acesso não assistido e protege credenciais permanentes.

## Alternativas

| Alternativa                  | Quando faz sentido                                     |
| ---------------------------- | ------------------------------------------------------ |
| **TeamViewer**               | Precisa de suporte comercial e de uma empresa por trás |
| **AnyDesk**                  | Menor latência em ligações fracas                      |
| **VNC (TigerVNC, TightVNC)** | Rede local controlada; simples e antigo                |
| **SSH com X11 forwarding**   | Só precisa de uma aplicação gráfica                    |
| **Guacamole**                | Acesso remoto pelo browser, sem instalar cliente       |
| **Moonlight/Sunshine**       | Streaming de baixa latência em rede local              |

Se o objetivo é dar suporte a clientes, confirma primeiro a política da
organização: a maioria exige registo de sessões e consentimento explícito.Quick Assist, AnyDesk, TeamViewer. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `rustdesk.com/download` — versões assinadas para cada sistema.
Em Linux, prefere o pacote `.deb`/`.rpm` oficial aos repositórios de terceiros.

**Com servidor próprio (recomendado para uso sério):**

1. Uma VM pequena (1 vCPU, 1 GB) com IP público;
2. Instalar `hbbs` e `hbbr` seguindo a documentação do projeto;
3. Abrir no firewall as portas `21115`–`21119` (TCP) e `21116` (UDP);
4. Nos clientes: **Settings → Network → ID/Relay Server** com o IP do teu
   servidor e a chave pública gerada.

Verificar que a ligação está a usar o teu servidor: nos logs do `hbbs` deve
aparecer o ID do cliente no momento da ligação. Se não aparecer, o cliente está
a usar o servidor público.

Boas práticas mínimas, em qualquer cenário:

- Palavra-passe longa e diferente por máquina;
- Desativar «Enable permanent password» em máquinas partilhadas;
- Confirmar por telefone quem pede acesso antes de aceitar;
- Encerrar o RustDesk quando não está a ser usado.1. Abre o website oficial através da ligação apresentada nesta página;

2. Confirma o sistema operativo e arquitetura;
3. Lê requisitos, licença e notas da versão;
4. Verifica assinatura ou checksum quando disponibilizado;
5. Mantém o instalador e a aplicação atualizados;
6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://rustdesk.com/](https://rustdesk.com/)
