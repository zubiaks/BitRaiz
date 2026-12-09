---
title: Hyper-V
description: Plataforma de virtualização integrada em edições profissionais do Windows e Windows Server.
category: Virtualização
license: Componente do Windows; sujeito à licença do sistema
platforms: Windows Pro, Windows Enterprise, Windows Server
website: https://learn.microsoft.com/pt-pt/windows-server/virtualization/hyper-v/host-hardware-requirements
difficulty: Intermédio
tags: hyper-v, virtualização, windows, servidor
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
---

## O que é?

O **hipervisor tipo 1** incluído nas edições Pro, Enterprise e Education do
Windows. Ao contrário do VirtualBox, não é uma aplicação que corre sobre o
Windows: corre **por baixo** dele, diretamente sobre o hardware.

Isso tem consequências práticas nos dois sentidos: as máquinas virtuais são
mais rápidas e mais estáveis, mas a virtualização passa a estar sempre ativa — o
que interfere com outros hipervisores (VirtualBox, VMware) e com ferramentas de
desenvolvimento Android.

| Característica      | Valor                                               |
| ------------------- | --------------------------------------------------- |
| Licença             | Incluído no Windows Pro/Enterprise/Education        |
| Tipo                | Hipervisor tipo 1                                   |
| Sistemas convidados | Windows, Linux, FreeBSD (e outros via ISO)          |
| Gestão              | `Hyper-V Manager`, PowerShell, Windows Admin Center |
| Rede                | Switch virtual (externo, interno, privado)          |
| Instantâneos        | Sim, com pontos de verificação                      |

A limitação que exclui muita gente: **as edições Home do Windows não incluem o
Hyper-V**.Inclui switches virtuais, checkpoints e gestão por PowerShell.

## Para quem é útil?

- **Quem administra Windows** e precisa de VMs com bom desempenho;
- **Quem testa sistemas** sem alterar o computador principal;
- **Quem usa Docker Desktop no Windows** — que usa o WSL 2, por sua vez assente
  no Hyper-V;
- **Quem precisa de snapshots** antes de mudanças arriscadas.

Para testar Linux num portátil doméstico com Windows Home, o VirtualBox é a
escolha. Para servidores Windows, o Hyper-V é o caminho natural.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                  | Consequência prática                                    |
| ---------------------- | ------------------------------------------------------- |
| Tipo 1                 | Menos overhead: as VMs correm quase à velocidade nativa |
| Incluído no Windows    | Sem licença adicional nas edições Pro                   |
| Switch virtual         | Rede isolada ou partilhada, configurável                |
| Pontos de verificação  | Voltar atrás depois de um teste falhado                 |
| PowerShell             | Criar e gerir VMs por script                            |
| Integração com Windows | Arranque mais rápido de VMs Windows                     | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Virtualização**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                          | O que acontece                                       | Como mitigar                                                              |
| ---------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------- |
| Não existe em Home                 | Só Pro, Enterprise e Education                       | VirtualBox, ou atualizar a edição                                         |
| Conflito com outros hipervisores   | VirtualBox e VMware ficam lentos ou falham           | Desativar o Hyper-V (`bcdedit /set hypervisorlaunchtype off`) e reiniciar |
| Exige SLAT e virtualização na BIOS | Sem VT-x/AMD-V a instalação falha                    | Ativar na BIOS/UEFI                                                       |
| Gestão menos amigável              | Interface datada, sem pastas partilhadas automáticas | PowerShell e Windows Admin Center                                         |
| Memória fixa                       | Uma VM com 8 GB reservados tira-os ao sistema        | Ajustar memória dinâmica                                                  |
| Sem USB simples                    | Passagem de dispositivos USB é limitada              | Enhanced Session Mode, ou partilhar por rede                              |

O detalhe que trava muitos tutoriais: com o Hyper-V ativo, o VirtualBox pode
recusar arrancar VMs de 64 bits. Não é um erro do VirtualBox — os dois
hipervisores não partilham o mesmo acesso às extensões de virtualização.Requer edição compatível, SLAT, virtualização ativa e memória suficiente para host e convidados.

## Alternativas

| Alternativa                   | Quando faz sentido                                |
| ----------------------------- | ------------------------------------------------- |
| **VirtualBox**                | Windows Home, ou queres convidados muito variados |
| **VMware Workstation Player** | Melhor desempenho gráfico, uso pessoal gratuito   |
| **WSL 2**                     | Só precisas de Linux para desenvolvimento         |
| **Proxmox VE**                | Servidor dedicado a virtualização                 |
| **QEMU/KVM**                  | Linux com controlo total                          |

Para laboratórios de redes, o VirtualBox é mais fácil; para servidores Windows, o
Hyper-V.VirtualBox, VMware Workstation. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Ativar o Hyper-V** (Windows Pro ou superior):

```powershell
# Verificar se o processador suporta virtualização
systeminfo | Select-String "Virtualization"

# Ativar (executar como administrador)
Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All
```

Reiniciar depois. O `Hyper-V Manager` aparece no menu Iniciar.

**Criar uma VM por PowerShell:**

```powershell
New-VM -Name "lab-debian" -MemoryStartupBytes 2GB -Generation 2
New-VHD -Path "C:\VMs\lab-debian.vhdx" -SizeBytes 20GB -Dynamic
Add-VMVHDDrive -VMName "lab-debian" -Path "C:\VMs\lab-debian.vhdx"
```

**Rede:** cria um **External Virtual Switch** para a VM ter acesso à Internet e à
rede local; um **Internal Switch** isola-a, útil para laboratórios.

**Antes de instalar um sistema, confirma:** Secure Boot desativado se o convidado
não o suportar, e memória suficiente — 2 GB é o mínimo prático para um Linux com
interface gráfica.

Segue o [Laboratório 001 — VM Linux](/laboratorios/linux/laboratorio-001-vm-linux)
para o processo completo, passo a passo.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://learn.microsoft.com/pt-pt/windows-server/virtualization/hyper-v/host-hardware-requirements](https://learn.microsoft.com/pt-pt/windows-server/virtualization/hyper-v/host-hardware-requirements)
