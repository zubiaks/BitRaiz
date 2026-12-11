---
id: article-redes-arp
title: ARP explicado
description: Entende como IPv4 encontra o endereço MAC usado para entregar uma mensagem na rede local.
category: Redes
difficulty: Iniciação
tags: redes, arp, ipv4, ethernet, mac
publishedAt: 2026-12-11
updatedAt: 2026-12-11
author: Zubiaks
reviewer:
reviewedAt:
---

## O problema que o ARP resolve

O endereço IP identifica um destino na camada de rede. Uma rede Ethernet entrega
fotogramas usando o endereço MAC. O **Address Resolution Protocol (ARP)** liga
ambos na rede local.

O funcionamento é simples:

1. Uma máquina sabe o IP destino;
2. verifica a tabela ARP;
3. se não tiver o MAC, envia uma pergunta em broadcast;
4. o dono do IP responde com o seu MAC;
5. o par IP/MAC fica em cache durante algum tempo.

```text
192.168.1.20 ── "Quem tem 192.168.1.1?" ──► Rede local
192.168.1.1  ── "Sou eu; MAC aa:bb:cc:dd:ee:ff" ──► 192.168.1.20
```

## Consultar a tabela

Em Linux:

```bash
ip neigh
ping -c 2 192.168.1.1
ip neigh
```

Em Windows:

```powershell
arp -a
ping 192.168.1.1
arp -a
```

Em sistemas antigos, `arp -an` ainda é usado. Prefere `ip neigh` em Linux
quando está disponível.

## Estado das entradas

| Estado    | Significado                                     |
| --------- | ----------------------------------------------- |
| REACHABLE | O par foi confirmado recentemente               |
| STALE     | Existe cache, mas a validade não foi confirmada |
| DELAY     | O sistema está a preparar uma nova confirmação  |
| PROBE     | Uma confirmação está a ser enviada              |
| FAILED    | A resolução não conseguiu concluir              |

## ARP só funciona na rede local

Quando o destino está noutra rede, o dispositivo envia o fotograma ao MAC do
gateway configurado. Depois, o gateway encaminha o pacote pela próxima rede.

Por isso não verás o MAC do servidor remoto na tua tabela ARP. Vês o MAC do
gateway ou do dispositivo da próxima camada.

## Segurança

ARP não autentica respostas. Em redes não protegidas, uma máquina pode anunciar
um IP que não lhe pertence — isto pode conduzir a ataques do tipo ARP spoofing.

Proteções possíveis incluem VLANs, filtrar portas não usadas, Dynamic ARP
Inspection em switches, encaminhamento seguro e monitorização.

Não se deve alterar entradas ARP numa rede sem autorização. A cache pode ser
limpa para diagnóstico, mas a causa de respostas incorretas pode estar em DHCP,
IP duplicado ou equipamento mal configurado.

## Diagnóstico

| Sintoma                         | Possíveis causas                        | Primeiro teste         |
| ------------------------------- | --------------------------------------- | ---------------------- |
| IP local sem MAC associado      | Host desligado, VLAN errada ou firewall | Confirmar VLAN e cabo  |
| Entrada com endereço inesperado | IP duplicado ou ARP spoofing            | Ver interface e switch |
| Gateway sem entrada             | Rota, firewall ou interface inativa     | `ip route` e `ping`    |
| Ping IP funciona, DNS falha     | Problema de resolução de nomes          | Consultar DNS separado |

## Fontes

- [IETF RFC 826 — An Ethernet Address Resolution Protocol](https://datatracker.ietf.org/doc/html/rfc826)
- [Linux ip-neighbour manual](https://man7.org/linux/man-pages/man8/ip-neighbour.8.html)
