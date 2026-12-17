---
title: PuTTY
description: Cliente SSH e Telnet com utilitários SCP, SFTP, agente e geração de chaves.
category: Redes
license: MIT
platforms: Windows, Unix
website: https://greenend.org.uk
difficulty: Intermédio
tags: ssh, terminal, putty, administração
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é?

Um cliente de **SSH, Telnet e série** para Windows. Nasceu quando o Windows não
trazia cliente SSH e continua útil por três razões: é pequeno (um único `.exe`
não precisa de instalação), funciona em máquinas antigas, e traz ferramentas
que o `ssh` da linha de comandos não tem — `pscp` e `psftp` para copiar
ficheiros, e `puttygen` para chaves.

| Característica    | Valor                                          |
| ----------------- | ---------------------------------------------- |
| Licença           | MIT                                            |
| Sistemas          | Windows, Unix                                  |
| Protocolos        | SSH-2, Telnet, rlogin, série                   |
| Portátil          | Sim — o `.exe` corre sozinho                   |
| Chaves            | Gera e converte em `puttygen` (formato `.ppk`) |
| Linha de comandos | `plink`, `pscp`, `psftp`                       |

O detalhe que confunde quem vem de Linux: o PuTTY usa o seu próprio formato de
chave, `.ppk`. Uma chave gerada com `ssh-keygen` tem de ser convertida no
`puttygen` antes de o PuTTY a aceitar.

## Para quem é útil?

- **Quem administra servidores Windows** e precisa de SSH sem instalar nada;
- **Quem trabalha com equipamentos de rede** — muitos só expõem consola por
  série ou Telnet;
- **Quem usa chaves SSH no Windows** e precisa de `puttygen` para as converter;
- **Quem precisa de uma sessão guardada** com todas as opções, sem decorar
  argumentos.

No Windows 10 e 11 atuais, o `ssh` já vem incluído (`ssh utilizador@servidor`),
por isso o PuTTY compensa sobretudo pelas sessões guardadas, pela consola série
e pelas ferramentas de chave.

## Pontos fortes

| Ponto             | Consequência prática                                     |
| ----------------- | -------------------------------------------------------- |
| Portátil          | Um `.exe` sem instalação — útil em máquinas de terceiros |
| Sessões guardadas | Host, porta, utilizador e chave numa entrada com nome    |
| Consola série     | Acesso a switches e routers sem cabo de rede             |
| `puttygen`        | Converte chaves entre `.ppk` e OpenSSH                   |
| `pscp` / `psftp`  | Copiar ficheiros em linha de comandos, estilo `scp`      |
| Leve              | Funciona em máquinas com poucos recursos                 |

## Cuidados e limitações

| Limitação                              | O que acontece                                             | Como mitigar                                        |
| -------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------- |
| Formato `.ppk`                         | Uma chave OpenSSH não funciona diretamente                 | Converter com `puttygen → Conversions → Import key` |
| Interface datada                       | Opções espalhadas por categorias                           | Guardar a sessão assim que estiver a funcionar      |
| Telnet continua disponível             | Tráfego em texto simples, incluindo palavras-passe         | Nunca usar Telnet fora de uma rede de laboratório   |
| Sem suporte a chaves modernas recentes | Versões antigas falham com servidores que exigem `ed25519` | Atualizar para a versão mais recente                |
| Guardar a palavra-passe                | O PuTTY pode gravá-la, mal protegida                       | Usar chaves, não palavras-passe                     |
| Sessões em ficheiro                    | As configurações ficam no registo do Windows               | Exportar as sessões ao mudar de máquina             |

A tentação de usar Telnet porque "é mais rápido de configurar" é a origem de
muitas credenciais expostas. Se o equipamento só fala Telnet, trata-o como rede
não confiável.

## Alternativas

| Alternativa                     | Quando faz sentido                                     |
| ------------------------------- | ------------------------------------------------------ |
| **OpenSSH incluído no Windows** | Uso corrente: `ssh`, `scp`, `ssh-keygen` já instalados |
| **MobaXterm**                   | Queres separadores, SFTP lateral e X11 no mesmo sítio  |
| **Termius**                     | Interface moderna, sincronização entre dispositivos    |
| **Windows Terminal**            | Melhor experiência de terminal, sem substituir o SSH   |
| **`ssh` em Linux/macOS**        | Qualquer situação fora do Windows                      |

Para trabalho diário no Windows, o `ssh` nativo é hoje a escolha por omissão. O
PuTTY fica para consola série, máquinas antigas e para quem já tem sessões
configuradas.

## Instalação segura

**Instalação:** descarrega o instalador MSI de
`chiark.greenend.org.uk/~sgtatham/putty/latest.html` — é a página oficial do
autor, Simon Tatham. O Windows também o oferece via `winget install PuTTY.PuTTY`.

Configurar uma sessão SSH com chave:

1. **puttygen → Generate** (mexe o rato para gerar entropia);
2. Guarda a chave privada (`.ppk`) e copia a pública para o servidor
   (`~/.ssh/authorized_keys`);
3. Em **Session**, preenche host e porta 22;
4. Em **Connection → SSH → Auth → Credentials**, escolhe o `.ppk`;
5. Volta a **Session**, dá um nome em **Saved Sessions** e **Save**.

Verificar a ligação pela linha de comandos, sem abrir a janela:

```powershell
plink -v utilizador@servidor "hostname"
```

O `-v` mostra a negociação e a chave usada — é o que permite distinguir uma
falha de rede de uma falha de autenticação.

## Website oficial

[https://greenend.org.uk](https://greenend.org.uk)
