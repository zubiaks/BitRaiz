---
title: 7-Zip
description: Compactador e gestor de arquivos com suporte amplo de formatos e cifragem AES-256.
category: Utilitários
license: LGPL, BSD e restrições unRAR em componentes
platforms: Windows, Linux CLI, macOS CLI
website: https://www.7-zip.org/
difficulty: Iniciação
tags: compressão, arquivos, 7z, zip
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Um **arquivador de ficheiros** com compressão 7z, ZIP, TAR, GZIP, BZIP2, XZ e
leitura de vários formatos proprietários (RAR, ISO, DMG, MSI). É pequeno, não
tem anúncios nem telemetria, e é a referência no Windows para abrir qualquer
arquivo comprimido.

O formato `7z` comprime mais do que o ZIP por usar um algoritmo mais moderno
(LZMA2) e um filtro de pré-processamento. A diferença é grande em código-fonte e
em texto, e pequena em ficheiros já comprimidos como JPEG ou MP4.

| Característica      | Valor                                               |
| ------------------- | --------------------------------------------------- |
| Licença             | LGPL (parte do código sob BSD e domínio público)    |
| Sistemas            | Windows (gráfico), Linux, macOS (linha de comandos) |
| Formatos de leitura | 7z, ZIP, RAR, TAR, GZ, BZ2, XZ, ISO, DMG, MSI, WIM  |
| Formatos de escrita | 7z, ZIP, TAR, GZ, BZ2, XZ                           |
| Cifra               | AES-256 no 7z e no ZIP                              |
| Interface           | Gráfica no Windows; `7z` em linha de comandos       | Cria e extrai 7z, ZIP, TAR, GZIP e muitos outros formatos. |

## Para quem é útil?

- **Quem precisa de abrir** um `.rar`, `.7z` ou uma imagem `.iso` no Windows;
- **Quem envia ficheiros grandes** e quer o menor tamanho possível;
- **Quem faz cópias de segurança** com cifra AES-256;
- **Quem automatiza** compressão em scripts, com `7z` na linha de comandos.

Para uso diário no Windows 11, o Explorer já abre ZIP. O 7-Zip compensa pelos
outros formatos, pela cifra e pela compressão melhor.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                   | Consequência prática                                    |
| ----------------------- | ------------------------------------------------------- |
| Gratuito e sem anúncios | Sem barra de ferramentas no browser nem ofertas         |
| Sem telemetria          | Não comunica com servidores                             |
| Compressão 7z           | Ficheiros de texto até 30–50 % mais pequenos do que ZIP |
| AES-256                 | Cópias de segurança cifradas com norma séria            |
| Muitos formatos         | Um só programa para RAR, ISO, DMG, MSI                  |
| Linha de comandos       | `7z a`, `7z x`, integrável em scripts                   |
| Código aberto           | Auditável; sem risco de versão modificada               | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Utilitários**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                         | O que acontece                                        | Como mitigar                                          |
| --------------------------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| Interface datada                  | Botões minúsculos, sem temas                          | Usar em conjunto com o menu de contexto               |
| Não escreve RAR                   | Só lê                                                 | Para criar RAR é preciso o WinRAR, que é pago         |
| 7z não é universal                | Destinatários sem 7-Zip não abrem                     | Para partilhar, usar ZIP                              |
| Cifra sem verificação             | Uma palavra-passe mal escrita não se deteta até abrir | Testar a extração logo após criar                     |
| Não recupera arquivos danificados | Um byte corrompido pode invalidar tudo                | Guardar com recuperação (`-rr`) em cópias importantes |
| Nomes de ficheiro em Windows-1252 | Arquivos antigos mostram acentos errados              | `7z x -mcp=850`, ou abrir e renomear                  |

A limitação de segurança mais séria: **um arquivo comprimido é conteúdo de
terceiros**. Extrair um `.exe` de um arquivo descarregado e executá-lo é o mesmo
risco que descarregá-lo diretamente — o arquivador não verifica nada.Não abras arquivos inesperados; cifra com palavra-passe forte e guarda-a separadamente.

## Alternativas

| Alternativa               | Quando faz sentido                                  |
| ------------------------- | --------------------------------------------------- |
| **ZIP nativo do Windows** | Uso simples; já está lá                             |
| **WinRAR**                | Precisas de criar `.rar`                            |
| **PeaZip**                | Interface mais moderna, com suporte a mais formatos |
| **Bandizip**              | Windows com melhor integração visual                |
| **`tar`/`gzip` em Linux** | Fluxo normal em servidores                          |
| **`zstd`**                | Velocidade em pipelines e contentores               |

Se só precisas de ZIP, não instales nada. Se precisas de RAR, 7z e ISO, o 7-Zip
resolve tudo exceto criar RAR.PeaZip, WinRAR, ferramentas do sistema. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `7-zip.org` — o único site oficial. Atenção aos sítios que
aparecem nos anúncios com nomes parecidos: `7zip.pt`, `7-zip.com` e afins não
são do projeto.

Escolhe a versão **64-bit** (`.exe`) e assina a verificação: o instalador é
assinado digitalmente por Igor Pavlov.

Depois de instalar, usar pela linha de comandos:

```powershell
7z a -t7z -mx=9 backup.7z C:\dados\     # criar com compressão máxima
7z l backup.7z                            # listar conteúdo sem extrair
7z x backup.7z -oC:\restauro             # extrair para uma pasta
7z a -p -mhe=on seguro.7z segredos\      # cifrar, incluindo os nomes
```

O `-mhe=on` é o detalhe que muita gente esquece: sem ele, os **nomes** dos
ficheiros ficam visíveis mesmo com palavra-passe.

Verificar a integridade de um arquivo:

```powershell
7z t backup.7z
```

Um teste depois de criar uma cópia de segurança vale mais do que a cópia em
si — é o que distingue uma cópia de uma esperança.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://www.7-zip.org/](https://www.7-zip.org/)
