---
title: WinSCP
description: Cliente gráfico para transferências SFTP, SCP, FTP, WebDAV e S3 em Windows.
category: Redes
license: GPLv3+; elementos visuais com termos próprios
platforms: Windows
website: https://winscp.net/eng/download.php
difficulty: Intermédio
tags: sftp, scp, ficheiros, windows
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
---

## O que é?

Um cliente **SFTP, SCP e FTP** para Windows, com uma interface de dois painéis:
a pasta local à esquerda, a remota à direita. Foi criado para quem quer copiar
ficheiros para servidores sem escrever comandos, e é hoje uma das formas mais
usadas de editar ficheiros em servidores web.

O que o distingue de um cliente FTP simples: suporta **SFTP sobre SSH**,
sincronização de pastas, edição remota com o editor que escolheres, e scripts
para automatizar transferências.

| Característica                                                              | Valor                                                |
| --------------------------------------------------------------------------- | ---------------------------------------------------- |
| Licença                                                                     | GPLv3+; alguns elementos visuais com termos próprios |
| Sistemas                                                                    | Windows                                              |
| Protocolos                                                                  | SFTP, SCP, FTP, FTPS, WebDAV                         |
| Edição remota                                                               | Abre o ficheiro no editor local e envia ao guardar   |
| Sincronização                                                               | Compara e copia só o que mudou                       |
| Automação                                                                   | Linha de comandos e scripts `.txt`                   |
| Combina gestão de ficheiros remotos, sincronização, edição e automatização. |

## Para quem é útil?

- **Quem mantém um site ou servidor** e precisa de enviar ficheiros;
- **Quem edita ficheiros de configuração remotamente** e quer usar o seu editor;
- **Quem migra conteúdo** entre servidores, com comparação de pastas;
- **Quem faz cópias de segurança simples** de uma pasta remota.

Para transferências automatizadas em servidor Linux, `rsync` e `scp` são mais
adequados. O WinSCP compensa quando há um humano a decidir o que copiar.

- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;
- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                | Consequência prática                              |
| -------------------- | ------------------------------------------------- |
| Dois painéis         | Vês origem e destino ao mesmo tempo               |
| SFTP nativo          | Usa a mesma autenticação do SSH, incluindo chaves |
| Edição remota        | Abre no VS Code ou Notepad++ e envia ao guardar   |
| Sincronização        | Copia apenas o que mudou, em vez de tudo          |
| Scripts              | Automatiza rotinas com um ficheiro de comandos    |
| Registo de operações | Fica o rasto do que foi transferido               |

- Disponibilidade e documentação no website oficial;
- Integração com fluxos de trabalho comuns da área **Redes**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação              | O que acontece                                                      | Como mitigar                                           |
| ---------------------- | ------------------------------------------------------------------- | ------------------------------------------------------ |
| FTP sem cifra          | Utilizador e palavra-passe viajam em texto simples                  | Usar SFTP, ou FTPS se o servidor não tiver SSH         |
| `known_hosts` ignorado | Aceitar uma chave de servidor nova sem verificar permite interceção | Confirmar a fingerprint com quem administra o servidor |
| Permissões erradas     | Ficheiros enviados ficam com `644` ou `777` e o site quebra         | Ajustar as permissões no WinSCP ou por `chmod`         |
| Fins de linha          | Ficheiros `.sh` enviados em CRLF falham com `bad interpreter`       | Usar modo binário, ou converter                        |
| Credenciais guardadas  | As sessões podem gravar palavras-passe                              | Usar chaves e não guardar a palavra-passe              |
| Só Windows             | Não corre em Linux nem macOS                                        | FileZilla, Cyberduck, ou `rsync`                       |

O erro mais comum em servidores web: enviar um `.sh` ou um `.conf` com fins de
linha do Windows. O servidor responde `bad interpreter: /bin/bash^M` — o `^M` é
o `\r` que sobrou.
Prefere SFTP/SCP/FTPS; confirma host, protocolo e caminho antes de sincronizar ou apagar.

## Alternativas

| Alternativa            | Quando faz sentido                                 |
| ---------------------- | -------------------------------------------------- |
| **FileZilla**          | Precisa de Windows, macOS e Linux no mesmo cliente |
| **Cyberduck**          | macOS com integração no sistema                    |
| **`scp` / `sftp`**     | Transferência pontual a partir de qualquer sistema |
| **`rsync`**            | Sincronização eficiente e retomável                |
| **VS Code Remote SSH** | Editar remotamente sem transferir ficheiros        |
| **Rclone**             | Copiar entre serviços de armazenamento em nuvem    |

Para editar código num servidor, o VS Code Remote é hoje mais prático do que
transferir ficheiros para trás e para a frente.
FileZilla, Cyberduck, scp. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `winscp.net/eng/download.php`. O instalador é assinado; existe
também uma versão portátil.

Primeira ligação:

1. **New Session** → protocolo **SFTP** (nunca FTP, se houver escolha);
2. Host, porta 22, utilizador;
3. **Advanced → SSH → Authentication** para escolher a chave privada
   (aceita `.ppk` e OpenSSH);
4. **Save** para guardar a sessão.

Na primeira ligação, o WinSCP mostra a fingerprint do servidor. **Compara-a**
com a que o administrador indicar; aceitar sem verificar anula a proteção do
SSH contra interceção.

Para transferir um site inteiro só com o que mudou: **Commands → Synchronize**,
com o modo «Local → Remote» e a opção de pré-visualizar. A pré-visualização
mostra exatamente o que vai ser enviado antes de enviar — o mesmo princípio do
`git status` antes do `git add`.

1. Abre o website oficial através da ligação apresentada nesta página;
2. Confirma o sistema operativo e arquitetura;
3. Lê requisitos, licença e notas da versão;
4. Verifica assinatura ou checksum quando disponibilizado;
5. Mantém o instalador e a aplicação atualizados;
6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://winscp.net/eng/download.php](https://winscp.net/eng/download.php)
