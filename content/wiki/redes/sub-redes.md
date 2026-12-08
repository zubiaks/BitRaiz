---
id: article-redes-subredes
title: Sub-redes IPv4
description: Aprende a dividir uma rede IPv4 em segmentos menores usando prefixos CIDR, com exemplos e diagnóstico.
category: Redes
difficulty: Intermédio
tags: ipv4, cidr, subnetting, máscara
publishedAt: 2026-12-06
updatedAt: 2026-12-08
---

## Porque dividir uma rede?

Uma rede `/24` com 254 dispositivos tem um único domínio de broadcast. Todos os pacotes de broadcast (ARP, DHCP, mDNS) chegam a todos. Dividir em sub-redes:

- Reduz tráfego de broadcast;
- Separa utilizadores de servidores;
- Facilita regras de firewall entre segmentos;
- Limita o impacto de um problema num segmento.

## Como o prefixo define a rede

O prefixo `/N` indica quantos bits identificam a rede. Os restantes `32 − N` bits identificam hosts.

| Prefixo | Máscara | Endereços totais | Hosts úteis |
|---|---|---:|---:|
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /29 | 255.255.255.248 | 8 | 6 |
| /30 | 255.255.255.252 | 4 | 2 |

Sempre **2 endereços reservados**: o da rede (todos os bits de host a 0) e o de broadcast (todos a 1).

## Caso real: `/24` dividido em quatro `/26`

Rede de origem: `192.168.10.0/24`

| Sub-rede | Endereço | Hosts úteis | Uso sugerido |
|---|---|---|---|
| 1 | `192.168.10.0/26` | `192.168.10.1` a `.62` | Utilizadores |
| 2 | `192.168.10.64/26` | `.65` a `.126` | Servidores |
| 3 | `192.168.10.128/26` | `.129` a `.190` | Wi-Fi convidados |
| 4 | `192.168.10.192/26` | `.193` a `.254` | Equipamentos de rede |

Cada sub-rede tem o seu próprio endereço de rede e broadcast — não os uses em hosts.

## Prefixos pequenos para ligações ponto-a-ponto

`/30` dá 2 hosts úteis — ideal para ligações entre routers (cada lado tem um IP). Para ligações ponto-a-ponto, `/31` (RFC 3021) dá 2 hosts sem endereço de broadcast, mas nem todos os equipamentos o suportam.

## Diagnóstico

Windows:

```powershell
ipconfig /all
route print
arp -a

Linux:

ip addr show
ip route
ip neigh
Calcular uma sub-rede:

# Linux (ipcalc)
ipcalc 192.168.10.0/26

# Online: https://jodies.de/ipcalc
Erros comuns
Usar o endereço de rede ou broadcast num host — ficam inacessíveis ou causam conflitos;

Sobrepor sub-redes — duas sub-redes no mesmo switch com intervalos que se sobrepõem dividem o domínio de broadcast;

Gateway fora da sub-rede — o router tem de ter um IP dentro da mesma sub-rede que o cliente;

Esquecer reserva para equipamentos fixos — switches, impressoras e servidores não devem estar no pool DHCP;

Aplicar /31 em equipamentos antigos — pode não funcionar.

Mini exercício
Divide 172.16.50.0/24 em quatro sub-redes iguais. Para cada uma, indica:

Endereço de rede;

Máscara;

Intervalo de hosts úteis;

Endereço de broadcast;

Um gateway possível.

Fontes
RFC 4632 — Classless Inter-domain Routing (CIDR)

RFC 3021 — Using 31-Bit Prefixes on IPv4 Point-to-Point Links

IANA — IPv4 Address Space