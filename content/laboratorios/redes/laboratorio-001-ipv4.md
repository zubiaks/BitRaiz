---
id: lab-redes-001
title: Identificar a configuração IPv4
description: Recolher endereço, prefixo, gateway e DNS e testar conectividade por etapas.
category: Redes
difficulty: Iniciação
estimatedTime: 35
status: Publicado
featured: true
tags:
  - redes
  - ipv4
  - diagnostico
relatedArticles:
  - fundamentos-de-redes
  - ipv4-explicado
relatedResources:
  - wireshark
prerequisites: []
nextLab:
  - lab-redes-002
publishedAt: 2026-12-06
updatedAt: 2026-12-06
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Identificar parâmetros IPv4 e localizar a primeira etapa que falha num
diagnóstico básico — não adivinhar a causa, mas estreitar o âmbito até sobrar uma
hipótese.

## Passos no Windows

### 1. Recolher configuração

```powershell
ipconfig /all
```

`/all` mostra tudo; `ipconfig` sozinho esconde gateway, DNS, servidor DHCP e
duração da concessão. Procura o adaptador que está realmente a transportar o
tráfego (Wi-Fi ou Ethernet), não os adaptadores virtuais desligados.

Regista:

| Campo           | Onde aparece em `ipconfig /all` |
| --------------- | ------------------------------- |
| IPv4            | `IPv4 Address`                  |
| Máscara/prefixo | `Subnet Mask`                   |
| Gateway         | `Default Gateway`               |
| DNS             | `DNS Servers`                   |
| DHCP ativo      | `DHCP Enabled`                  |

Copia os valores para um bloco de notas: vais precisar deles no passo 3.

### 2. Testar a pilha local

```powershell
ping 127.0.0.1
```

`127.0.0.1` é a _loopback_: o pedido nunca sai da máquina. Se isto falhar, a pilha
TCP/IP está danificada e o resto do diagnóstico não tem sentido.

### 3. Testar o gateway

Substitui pelo valor real:

```powershell
ping 192.168.1.1
```

Um `Request timed out` aqui não prova que o gateway está em baixo: alguns
equipamentos bloqueiam ICMP. Cruza com `arp -a` — se o gateway aparecer com um
endereço MAC, a camada 2 está a funcionar.

### 4. Testar conectividade IP exterior

```powershell
ping 1.1.1.1
```

Um IP público dispensa DNS. Se responde e os nomes não resolvem, o problema está
na resolução de nomes, não na ligação.

### 5. Testar DNS

```powershell
nslookup example.com
```

`nslookup` devolve o servidor que respondeu e o endereço encontrado. Se a resposta
vier de um servidor que não é o que registaste no passo 1, há um resolvedor
intermédio (VPN, DNS do router ou cache do sistema).

## Interpretação

| Resultado                            | Hipótese inicial                           |
| ------------------------------------ | ------------------------------------------ |
| Loopback falha                       | Pilha TCP/IP do sistema                    |
| Gateway falha                        | Ligação local, VLAN, Wi-Fi ou configuração |
| IP exterior funciona, nome falha     | DNS                                        |
| IP `169.254.x.x`                     | Falha provável na obtenção por DHCP        |
| Tudo responde mas os sites não abrem | Proxy, firewall de aplicação ou HTTPS      |

O diagnóstico avança sempre **da camada mais próxima para a mais distante**:
loopback → gateway → IP público → nome. A primeira que falhar é onde se
investiga.

## Validação

- Registaste IPv4, gateway e DNS;
- Executaste os testes por ordem;
- Identificaste a primeira falha, se existir.

## Segurança e reversão

- Não publiques capturas com IP público, hostname, domínio interno, MAC ou dados
  pessoais sem anonimização;
- Este laboratório é apenas de leitura e diagnóstico — não altera a configuração de rede do sistema.

## O que aprendeste

- Ler a configuração IPv4 completa, incluindo origem (DHCP ou estática);
- Testar por camadas, da loopback ao nome;
- Que `ping` bloqueado não significa necessariamente equipamento em baixo;
- Distinguir falha de conectividade de falha de resolução de nomes.

## Fontes

- [Microsoft Learn — ipconfig](https://microsoft.com)
- [RFC 1918 — Address Allocation for Private Internets](https://rfc-editor.org)
