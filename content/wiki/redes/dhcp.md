---
id: article-redes-dhcp
title: DHCP
description: Aprende como os dispositivos recebem automaticamente IP, gateway e DNS, incluindo o processo DORA e boas práticas.
category: Redes
difficulty: Intermédio
tags: dhcp, ipv4, configuração automática, dora
publishedAt: 2026-12-03
updatedAt: 2026-12-08
---

## O que é DHCP?

O Dynamic Host Configuration Protocol fornece parâmetros de rede a clientes. Evita configurar manualmente cada dispositivo e permite reutilizar endereços através de concessões temporárias.

Se ainda não estás familiarizado com routers, switches e gateways, vê primeiro [Fundamentos de redes informáticas](/wiki/redes/fundamentos-de-redes). Para entender como o cliente usa depois esses parâmetros, vê [DNS explicado](/wiki/redes/dns-explicado).

## O processo DORA

```
Cliente                                Servidor DHCP
   │                                        │
   │──── 1. Discover (broadcast) ──────────►│  "há algum servidor?"
   │                                        │
   │◄─── 2. Offer (IP proposto) ────────────│  "posso dar-te este"
   │                                        │
   │──── 3. Request (aceito a oferta) ─────►│  "aceito esse IP"
   │                                        │
   │◄─── 4. Acknowledge (concessão) ────────│  "é teu até expirar"
   │                                        │
```

| Ordem | Mensagem | Objetivo |
|---|---|---|
| 1 | Discover | Cliente procura servidores |
| 2 | Offer | Servidor propõe configuração |
| 3 | Request | Cliente pede a oferta escolhida |
| 4 | Acknowledge | Servidor confirma a concessão |

As primeiras mensagens são enviadas em **broadcast** (`255.255.255.255`), porque o cliente ainda não tem IP nem sabe quem é o servidor.

## O que pode ser entregue?

| Parâmetro | Exemplo |
|---|---|
| Endereço IPv4 | `192.168.10.104` |
| Máscara ou prefixo | `/24` ou `255.255.255.0` |
| Gateway | `192.168.10.1` |
| Servidores DNS | `192.168.10.10`, `1.1.1.1` |
| Nome de domínio | `escritorio.local` |
| Duração da concessão | `24h`, `7d` |
| Outras opções | NTP, PXE, WINS, proxy |

## Âmbito, reserva e exclusão

| Conceito | Significado |
|---|---|
| Âmbito/pool | Intervalo disponível para clientes |
| Reserva | Associação previsível a um cliente |
| Exclusão | Endereço que não deve ser distribuído |
| Lease | Concessão com duração determinada |

## Exemplo: pool numa rede /24

```
Rede 192.168.10.0/24
├─ .1               gateway
├─ .2 – .9          switches, APs, impressoras
├─ .10 – .30        servidores (reservas ou fixos)
├─ .31 – .99        exclusões / margem
└─ .100 – .220      pool DHCP
   .221 – .254      margem / futuras expansões
```

Esta separação reduz conflitos e facilita substituições sem reconfigurar clientes.

## Como o DHCP atravessa segmentos (relay)

O `Discover` inicial é broadcast — não atravessa routers. Quando clientes estão em VLANs separadas do servidor DHCP, um **DHCP relay** (ou `helper-address` no router) reencaminha os pedidos para o servidor e devolve a resposta à VLAN de origem.

```
[VLAN 10]  Cliente ─── broadcast ───► [Router com relay] ─── unicast ───► [Servidor DHCP]
[VLAN 20]  Cliente ─── broadcast ───► [Router com relay] ─── unicast ───► [Servidor DHCP]
```

## Diagnóstico no Windows

```powershell
ipconfig /all
ipconfig /release
ipconfig /renew
```

> `release` interrompe temporariamente a configuração. Não o uses remotamente sem plano de recuperação.

Um endereço `169.254.x.x` pode indicar que o cliente não obteve resposta DHCP e utilizou APIPA.

## Riscos e boas práticas

- Autorizar apenas servidores DHCP legítimos;
- Usar DHCP snooping em switches geríveis quando apropriado;
- Evitar pools sobrepostos;
- Documentar reservas;
- Definir leases adequadas à frequência de mudança;
- Utilizar relay em redes separadas quando necessário.

Um servidor DHCP não autorizado na rede pode distribuir um gateway falso e desviar tráfego — este é o ataque conhecido como **rogue DHCP**.

## Mini exercício

Planeia um pool para 50 clientes numa rede `/24`, deixando endereços separados para gateway, switches, impressoras e servidores.

## Fonte normativa

- [IETF RFC 2131 — Dynamic Host Configuration Protocol](https://www.ietf.org/ietf-ftp/rfc/rfc2131.html)
- [IETF RFC 8415 — DHCPv6](https://www.rfc-editor.org/rfc/rfc8415.html)