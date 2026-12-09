---
title: Oracle VirtualBox
description: Hipervisor de virtualização geral para executar máquinas virtuais em computadores pessoais e laboratórios.
category: Virtualização
license: Base GPLv3; Extension Pack sob PUEL ou termos comerciais
platforms: Windows, macOS, Linux, Solaris
website: https://www.virtualbox.org/wiki/Downloads
difficulty: Intermédio
tags: virtualização, máquinas virtuais, laboratório
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Um **hipervisor tipo 2** da Oracle: uma aplicação que corre sobre o sistema
operativo e cria máquinas virtuais completas. É a forma mais comum de instalar
Linux num computador Windows sem o alterar.

A diferença face ao Hyper-V está na arquitetura: o VirtualBox pede os recursos
ao sistema anfitrião, pelo que é mais lento mas mais portátil — corre em Windows,
macOS, Linux e até em modo _headless_ num servidor.

| Característica     | Valor                                                                      |
| ------------------ | -------------------------------------------------------------------------- |
| Licença            | GPL-3.0 (base); Extension Pack com termos próprios                         |
| Tipo               | Hipervisor tipo 2                                                          |
| Sistemas anfitrião | Windows, macOS, Linux, Solaris                                             |
| Convidados         | Windows, Linux, BSD, Solaris e outros                                      |
| Extras             | Pastas partilhadas, área de transferência, USB, instantâneos               |
| Extension Pack     | USB 2.0/3.0, RDP, cifra de disco (licença PUEL, gratuita para uso pessoal) |

A distinção importante: o **Extension Pack** não é software livre. É gratuito
para uso pessoal e educacional, mas exige aceitação de termos.Adequado para laboratórios isolados, testes de sistemas e snapshots.

## Para quem é útil?

- **Quem quer experimentar Linux** sem alterar o computador;
- **Quem tem Windows Home** e não tem Hyper-V;
- **Quem faz laboratórios de redes** com várias VMs em rede isolada;
- **Quem testa software em sistemas diferentes** (versões de Windows, Debian,
  Fedora);
- **Quem ensina**: instantâneos permitem voltar ao estado inicial.

Para VMs com bom desempenho em Windows Pro, o Hyper-V é melhor. Para uso
doméstico e educacional, o VirtualBox é mais simples.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto              | Consequência prática                               |
| ------------------ | -------------------------------------------------- |
| Multiplataforma    | A mesma ferramenta em Windows, macOS e Linux       |
| Instantâneos       | Guardar o estado e voltar atrás depois de um teste |
| Pastas partilhadas | Acesso a ficheiros do anfitrião sem rede           |
| Rede configurável  | NAT, bridge, rede interna e só-anfitrião           |
| Clonagem           | Duplicar uma VM configurada para outro teste       |
| `VBoxManage`       | Automatizar criação e arranque de VMs              |
| Gratuito           | Sem custo para uso pessoal e educacional           | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Virtualização**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                   | O que acontece                                            | Como mitigar                                        |
| --------------------------- | --------------------------------------------------------- | --------------------------------------------------- |
| Tipo 2                      | Desempenho inferior ao Hyper-V, sobretudo em disco        | Discos em SSD, memória suficiente                   |
| Conflito com Hyper-V        | Com o Hyper-V ativo, as VMs de 64 bits podem não arrancar | Desativar o Hyper-V, ou usar a versão 7 com Hyper-V |
| Guest Additions             | Sem elas, não há resolução correta nem pastas partilhadas | Instalar dentro do convidado                        |
| Extension Pack              | Termos de licença próprios                                | Confirmar antes de usar em empresa                  |
| Sem aceleração gráfica real | Jogos e CAD não funcionam bem                             | Passagem de GPU não é suportada                     |
| Discos dinâmicos            | Crescem e nunca encolhem sozinhos                         | `VBoxManage modifymedium --compact`                 |
| Ficheiros partilhados       | Podem quebrar permissões Linux                            | Usar `vboxsf` com `uid`/`gid`, ou partilhar por SSH |

O erro mais comum em laboratórios: configurar a VM com 2 GB de RAM e 1 CPU e
depois concluir que «Linux é lento». A VM precisa de recursos reais — e o
anfitrião precisa de os ter.A licença do Extension Pack difere da base; verifica virtualização na UEFI e recursos disponíveis.

## Alternativas

| Alternativa                   | Quando faz sentido                              |
| ----------------------------- | ----------------------------------------------- |
| **Hyper-V**                   | Windows Pro; melhor desempenho                  |
| **VMware Workstation Player** | Melhor desempenho gráfico, uso pessoal gratuito |
| **QEMU/KVM**                  | Linux, com controlo total e bom desempenho      |
| **Multipass**                 | VMs Ubuntu descartáveis em linha de comandos    |
| **WSL 2**                     | Só precisas de Linux para desenvolvimento       |
| **UTM**                       | macOS com Apple Silicon                         |

Para quem quer aprender Linux, o VirtualBox continua a ser a porta de entrada
com menos fricção.Hyper-V, VMware Workstation, GNOME Boxes. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `virtualbox.org/wiki/Downloads` — escolhe o pacote para o teu
sistema e a versão correspondente do **Extension Pack** (se precisares de USB
2.0/3.0).

No Windows, o instalador pede para instalar drivers de rede — aceita; sem eles a
VM não tem rede.

**Criar a primeira VM:**

1. **New** → nome e tipo (Debian/Ubuntu deteta automaticamente);
2. Memória: 2 GB mínimo, 4 GB recomendado;
3. Disco: 20 GB, **VDI**, alocação dinâmica;
4. **Settings → System → Processor**: 2 CPUs;
5. **Settings → Network**: **NAT** para acesso à Internet, **Bridged** para
   aparecer na rede local.

**Guest Additions** (depois de instalar o sistema convidado):

```bash
sudo apt update
sudo apt install build-essential dkms linux-headers-$(uname -r)
# Devices → Insert Guest Additions CD image
sudo mount /dev/cdrom /mnt
sudo /mnt/VBoxLinuxAdditions.run
```

**Instantâneo antes de experimentar:** **Machine → Take Snapshot**. É o que
transforma um laboratório em algo que se pode estragar sem consequências.

Verificar a versão e o estado das VMs pela linha de comandos:

```bash
VBoxManage --version
VBoxManage list vms
```

Segue o [Laboratório 001 — VM Linux](/laboratorios/linux/laboratorio-001-vm-linux)
para o exercício completo.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://www.virtualbox.org/wiki/Downloads](https://www.virtualbox.org/wiki/Downloads)
