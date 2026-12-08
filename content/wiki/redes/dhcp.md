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

![Processo DORA: Discover, Offer, Request, Acknowledge](/assets/wiki/redes/dhcp-dora.png)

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

| Ordem | Mensagem    | Objetivo                        |
| ----- | ----------- | ------------------------------- |
| 1     | Discover    | Cliente procura servidores      |
| 2     | Offer       | Servidor propõe configuração    |
| 3     | Request     | Cliente pede a oferta escolhida |
| 4     | Acknowledge | Servidor confirma a concessão   |

As primeiras mensagens são enviadas em **broadcast** (`255.255.255.255`), porque
o cliente ainda não tem IP nem sabe quem é o servidor.

| Mensagem    | Origem do endereço            | Porquê                                                                |
| ----------- | ----------------------------- | --------------------------------------------------------------------- |
| Discover    | `0.0.0.0` → `255.255.255.255` | Ainda não tem IP nenhum                                               |
| Offer       | Servidor → cliente            | Usa o IP proposto e o MAC de destino                                  |
| Request     | `0.0.0.0` → broadcast         | Ainda não recebeu confirmação; o broadcast avisa os outros servidores |
| Acknowledge | Servidor → cliente            | Confirma IP, duração e opções                                         |

O `Request` ser broadcast é intencional: se houver dois servidores DHCP na rede,
ambos ficam a saber que a oferta não escolhida pode ser libertada.

## O que pode ser entregue?

| Parâmetro            | Exemplo                    |
| -------------------- | -------------------------- |
| Endereço IPv4        | `192.168.10.104`           |
| Máscara ou prefixo   | `/24` ou `255.255.255.0`   |
| Gateway              | `192.168.10.1`             |
| Servidores DNS       | `192.168.10.10`, `1.1.1.1` |
| Nome de domínio      | `escritorio.local`         |
| Duração da concessão | `24h`, `7d`                |
| Outras opções        | NTP, PXE, WINS, proxy      |

## Âmbito, reserva e exclusão

| Conceito    | Significado                           |
| ----------- | ------------------------------------- |
| Âmbito/pool | Intervalo disponível para clientes    |
| Reserva     | Associação previsível a um cliente    |
| Exclusão    | Endereço que não deve ser distribuído |
| Lease       | Concessão com duração determinada     |

## Exemplo: pool numa rede /24

```text
Rede 192.168.10.0/24
├─ .1               gateway
├─ .2 – .9          switches, APs, impressoras
├─ .10 – .30        servidores (reservas ou fixos)
├─ .31 – .99        exclusões / margem
├─ .100 – .220      pool DHCP
└─ .221 – .254      margem / futuras expansões
```

Esta separação reduz conflitos e facilita substituições sem reconfigurar clientes.

| Faixa         | Vai ao DHCP?    | Porquê                                           |
| ------------- | --------------- | ------------------------------------------------ |
| `.1`          | Nunca           | Gateway: o cliente tem de saber sempre onde está |
| `.2`–`.9`     | Nunca           | Infraestrutura: precisa de endereço previsível   |
| `.10`–`.30`   | Reserva por MAC | Servidores: IP fixo, mas gerido no DHCP          |
| `.31`–`.99`   | Exclusão        | Margem para crescimento e impressoras futuras    |
| `.100`–`.220` | Sim             | Portáteis, telemóveis, convidados                |

A margem entre o fim do pool e o broadcast evita que um dispositivo mal
configurado com IP estático caia dentro do intervalo dinâmico.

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

| Comando                   | Para quê                                  | Cuidado               |
| ------------------------- | ----------------------------------------- | --------------------- |
| `ipconfig /all`           | Ver IP, servidor DHCP, concessão e opções | —                     |
| `ipconfig /release`       | Devolver o endereço ao servidor           | A máquina fica sem IP |
| `ipconfig /renew`         | Pedir um novo (novo DORA)                 | —                     |
| `ipconfig /renew "Wi-Fi"` | Renovar apenas esse adaptador             | —                     |

> `release` interrompe temporariamente a configuração. Não o uses remotamente
> sem plano de recuperação — perdes a ligação e já não consegues voltar a entrar.

Um endereço `169.254.x.x` indica que o cliente não obteve resposta DHCP e
utilizou APIPA (autoatribuição local, só válida dentro do próprio segmento).

| Sintoma                 | Causa provável                    | Onde investigar                    |
| ----------------------- | --------------------------------- | ---------------------------------- |
| `169.254.x.x`           | Nenhuma resposta DHCP             | Cabo, Wi-Fi, servidor, VLAN, relay |
| IP correto, sem gateway | Opção 3 em falta no servidor      | Configuração do âmbito             |
| IP duplicado            | Reserva ou IP fixo dentro do pool | Pool, exclusões, reservas          |
| Concessão de minutos    | Lease demasiado curta             | Configuração do âmbito             |

## Riscos e boas práticas

| Prática                                    | Protege contra                                 |
| ------------------------------------------ | ---------------------------------------------- |
| Autorizar apenas servidores DHCP legítimos | Servidor intruso na rede                       |
| DHCP snooping em switches geríveis         | Respostas DHCP de portas não confiáveis        |
| Pools não sobrepostos                      | Conflitos entre segmentos                      |
| Reservas documentadas                      | Perda de tempo em substituições de equipamento |
| Leases adequadas à rotatividade            | Renovações constantes ou IPs presos            |
| Relay nas redes separadas                  | Clientes sem resposta em VLANs                 |

Um servidor DHCP não autorizado na rede pode distribuir um **gateway falso** e
desviar todo o tráfego — este é o ataque conhecido como _rogue DHCP_, e o cliente
não tem forma de o distinguir de um legítimo. A defesa é na infraestrutura:
`DHCP snooping` marca como não confiáveis todas as portas onde não deve haver
servidor.

## Mini exercício

Planeia um pool para 50 clientes numa rede `/24`, deixando endereços separados
para gateway, switches, impressoras e servidores.

<details>
<summary>Ver uma proposta</summary>

| Faixa         | Uso                         |
| ------------- | --------------------------- |
| `.1`          | Gateway                     |
| `.2`–`.9`     | Switches e pontos de acesso |
| `.10`–`.19`   | Impressoras (reserva)       |
| `.20`–`.49`   | Servidores (reserva)        |
| `.50`–`.99`   | Pool DHCP (50 endereços)    |
| `.100`–`.254` | Livre para crescimento      |

O pool começa depois dos equipamentos fixos e tem exatamente os 50 endereços
pedidos, deixando o resto livre.

</details>

O laboratório com o passo a passo é o
[Laboratório Redes 003](/laboratorios/redes/laboratorio-003-dhcp).

## Fonte normativa

- [IETF RFC 2131 — Dynamic Host Configuration Protocol](https://www.ietf.org/ietf-ftp/rfc/rfc2131.html)
- [IETF RFC 8415 — DHCPv6](https://www.rfc-editor.org/rfc/rfc8415.html)
