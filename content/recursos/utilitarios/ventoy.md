---
title: Ventoy
description: Ferramenta para criar uma unidade USB multiboot copiando imagens ISO, WIM, IMG, VHD(x) e EFI.
category: Utilitários
license: GPLv3+ e licenças dos componentes
platforms: Windows, Linux
website: https://www.ventoy.net/en/download.html
difficulty: Intermédio
tags: usb, boot, iso, multiboot
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Uma ferramenta para **criar uma pen USB de arranque com várias imagens ISO
ao mesmo tempo**. O método tradicional (Rufus, `dd`) grava uma ISO e apaga tudo
o resto; o Ventoy instala um pequeno gestor de arranque na pen e depois basta
**copiar os ficheiros `.iso` para lá** — como se fossem ficheiros normais.

No arranque, aparece um menu com todas as ISOs da pen. Escolhes uma e o Ventoy
expõe-na como se fosse um CD, ou descompacta-a para memória conforme o tipo.

| Característica | Valor                                               |
| -------------- | --------------------------------------------------- |
| Licença        | GPL-3.0                                             |
| Sistemas       | Windows, Linux                                      |
| Formatos       | `.iso`, `.img`, `.vhd`, `.efi`, `.wim`              |
| Arranque       | UEFI e Legacy BIOS, Secure Boot (com chave própria) |
| Partições      | Duas: uma de arranque (exFAT) e uma EFI             |
| Atualização    | Basta trocar os ficheiros ISO, sem reformatar       |

O que muda no dia a dia: uma pen com Ubuntu, Debian, Windows e uma ferramenta de
diagnóstico deixa de ser um problema de logística.Permite manter várias imagens na mesma unidade e escolher no arranque.

## Para quem é útil?

- **Quem instala sistemas com frequência** e não quer reformatar a pen de cada
  vez;
- **Quem faz suporte técnico** e leva várias ferramentas de arranque;
- **Quem testa distribuições** — copiar uma ISO nova é arrastar um ficheiro;
- **Quem faz formação** e precisa de arrancar máquinas diferentes.

Para uma única instalação, o Rufus é mais direto. O Ventoy compensa a partir da
segunda ISO.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                    | Consequência prática                              |
| ------------------------ | ------------------------------------------------- |
| Várias ISOs na mesma pen | Um menu de arranque com tudo o que precisas       |
| Sem reformatar           | Copiar e apagar ficheiros `.iso` como no Explorer |
| UEFI e Legacy            | Funciona em máquinas antigas e recentes           |
| Secure Boot              | Suportado com a chave do projeto, ou desativado   |
| Persistência opcional    | Guardar alterações de um sistema _live_           |
| Código aberto            | Sem componentes opacos no arranque                | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Utilitários**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                    | O que acontece                                           | Como mitigar                                                        |
| ---------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------- |
| Secure Boot                  | Algumas máquinas bloqueiam a chave do Ventoy             | Instalar a chave pela interface do Ventoy, ou desativar Secure Boot |
| Instalação da pen apaga tudo | O processo de instalação do Ventoy formata o dispositivo | Confirmar que escolheste o disco certo — é irreversível             |
| ISOs não reconhecidas        | Alguns formatos exóticos não arrancam                    | Verificar a lista de compatibilidade do projeto                     |
| Não é para uso permanente    | O Ventoy não é um sistema para instalar e usar           | Usar só como ferramenta de arranque                                 |
| Pen lenta                    | Muitas ISOs num USB 2.0 demoram a ler                    | USB 3.0, e menos ISOs por pen                                       |
| Antivírus                    | Alguns sinalizam o gestor de arranque como suspeito      | Verificar a assinatura e a origem do download                       |

O erro clássico e irreversível: escolher o disco errado na instalação do Ventoy.
O instalador **formata** o dispositivo escolhido. Antes de confirmar, confirma o
tamanho e a letra da unidade.A instalação altera a tabela de partições do USB. Confirma o disco e faz cópia dos dados.

## Alternativas

| Alternativa                     | Quando faz sentido                             |
| ------------------------------- | ---------------------------------------------- |
| **Rufus**                       | Uma ISO de cada vez, com opções finas          |
| **balenaEtcher**                | Interface simples, multiplataforma             |
| **`dd`**                        | Linux, linha de comandos, sem interface        |
| **Windows Media Creation Tool** | Instalar Windows oficialmente                  |
| **Easy2Boot**                   | Alternativa mais antiga, com mais configuração |

Para uso pontual, Rufus. Para uma pen de ferramentas, Ventoy.Rufus, balenaEtcher. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `ventoy.net/en/download.html` — descarrega o `.zip` para
Windows (não precisa de instalação) ou o `tar.gz` para Linux.

**Windows:**

1. Liga a pen USB e confirma a letra da unidade;
2. Abre `Ventoy2Disk.exe` (executar como administrador);
3. Em **Device**, escolhe **a pen certa** — verifica o tamanho duas vezes;
4. **Install** (formata) e confirma;
5. Copia os ficheiros `.iso` para a pen, para a raiz ou para uma pasta.

**Verificação obrigatória depois de copiar:** comparar o SHA-256 da ISO na pen
com o do site oficial.

```powershell
Get-FileHash -Algorithm SHA256 E:\ubuntu-24.04.iso
```

Se os hashes não coincidirem, a ISO está corrompida ou foi alterada — não
arranques com ela.

**Secure Boot:** na primeira máquina que arrancar com a pen, escolhe
**Enroll key** no menu do Ventoy, ou desativa o Secure Boot na BIOS. Sem isto, o
arranque é bloqueado e parece que a pen não funciona.

Para praticar a instalação de um sistema, segue o
[Laboratório 001 — VM Linux](/laboratorios/linux/laboratorio-001-vm-linux).1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://www.ventoy.net/en/download.html](https://www.ventoy.net/en/download.html)
