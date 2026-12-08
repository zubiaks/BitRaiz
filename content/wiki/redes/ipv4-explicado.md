---
id: article-redes-ipv4
title: IPv4 explicado
description: Aprende a interpretar endereços IPv4, máscaras, gateways e intervalos privados sem começar pela matemática avançada.
category: Redes
difficulty: Iniciação
tags: ipv4, endereçamento, gateway, rede
publishedAt: 2026-12-03
updatedAt: 2026-12-08
---

## Para que serve um endereço IPv4?

Um endereço IPv4 identifica uma interface numa rede IP. Tem 32 bits e costuma ser escrito em quatro números decimais entre 0 e 255, como `192.168.1.10`.

Se ainda não estás confortável com routers e switches, vê primeiro [Fundamentos de redes informáticas](/wiki/redes/fundamentos-de-redes). Para dividir uma rede em segmentos, vê [Sub-redes IPv4](/wiki/redes/sub-redes).

## Anatomia de um endereço

Um endereço IPv4 tem 32 bits, divididos em quatro grupos de 8 (_octetos_). Cada
octeto vai de 0 a 255.

```text
    192      .    168      .      1      .     10
  ┌───────┐    ┌───────┐     ┌───────┐    ┌───────┐
  │ 8 bits│    │ 8 bits│     │ 8 bits│    │ 8 bits│
  └───────┘    └───────┘     └───────┘    └───────┘
  └──────────────── 32 bits ────────────────────────┘
                      │
                      ├─ parte de rede  (depende do prefixo)
                      └─ parte de host  (os restantes bits)
```

A mesma máscara em duas notações:

| Notação         | Valor           | Bits de rede                          |
| --------------- | --------------- | ------------------------------------- |
| Prefixo         | `/24`           | 24                                    |
| Máscara decimal | `255.255.255.0` | `11111111.11111111.11111111.00000000` |

O prefixo é o número de bits à esquerda reservados à rede. Um `/24` deixa 8 bits
para hosts — 2⁸ = 256 endereços, dos quais 254 são atribuíveis.

## Configuração típica

| Campo    | Exemplo         | Finalidade               |
| -------- | --------------- | ------------------------ |
| Endereço | `192.168.1.10`  | Identifica o dispositivo |
| Prefixo  | `/24`           | Define a parte da rede   |
| Máscara  | `255.255.255.0` | Forma decimal do prefixo |
| Gateway  | `192.168.1.1`   | Saída para outras redes  |
| DNS      | `192.168.1.1`   | Resolve nomes            |

O gateway tem **obrigatoriamente** de estar na mesma sub-rede que o cliente —
caso contrário, o sistema não consegue encaminhar tráfego para fora.

| Endereço do cliente | Máscara | Gateway válido | Gateway inválido |
| ------------------- | ------- | -------------- | ---------------- |
| `192.168.1.10`      | `/24`   | `192.168.1.1`  | `192.168.2.1`    |
| `10.0.5.20`         | `/16`   | `10.0.0.1`     | `192.168.1.1`    |
| `172.16.4.7`        | `/24`   | `172.16.4.254` | `172.16.5.1`     |

Sem gateway configurado, o dispositivo comunica na sua sub-rede mas não sai dela —
é o sintoma "a rede local funciona, a Internet não".

## Endereços privados

| Intervalo                         | Prefixo          | Nº de endereços |
| --------------------------------- | ---------------- | --------------- |
| `10.0.0.0` a `10.255.255.255`     | `10.0.0.0/8`     | ~16,7 milhões   |
| `172.16.0.0` a `172.31.255.255`   | `172.16.0.0/12`  | ~1 milhão       |
| `192.168.0.0` a `192.168.255.255` | `192.168.0.0/16` | 65 536          |

Estes intervalos podem ser reutilizados em redes privadas e não devem aparecer como origem encaminhável na Internet pública.

## Endereços reservados e especiais

| Intervalo         | Uso                                         |
| ----------------- | ------------------------------------------- |
| `127.0.0.0/8`     | Loopback (`127.0.0.1` = "este dispositivo") |
| `169.254.0.0/16`  | APIPA (autoatribuído quando DHCP falha)     |
| `224.0.0.0/4`     | Multicast                                   |
| `255.255.255.255` | Broadcast limitado à rede local             |
| `0.0.0.0`         | "Sem endereço" / todas as interfaces        |

Um endereço `169.254.x.x` é o sinal clássico de que o cliente não obteve resposta DHCP — ver [DHCP](/wiki/redes/dhcp).

## Exemplo com `/24`

Na rede `192.168.1.0/24`:

```
192.168.1.0/24
├─ .0           endereço de rede  (não atribuir a hosts)
├─ .1 – .254    hosts utilizáveis (254 disponíveis)
└─ .255         broadcast da sub-rede (não atribuir)
```

| Elemento         | Valor                           | Atribuível a um host?      |
| ---------------- | ------------------------------- | -------------------------- |
| Endereço de rede | `192.168.1.0`                   | Não                        |
| Gateway habitual | `192.168.1.1`                   | Sim (costuma ser o router) |
| Hosts            | `192.168.1.2` – `192.168.1.254` | Sim                        |
| Broadcast        | `192.168.1.255`                 | Não                        |

Total: 256 endereços, 254 atribuíveis. O primeiro e o último estão reservados por
convenção.

Para divisões em `/25`, `/26`, `/27`, vê [Sub-redes IPv4](/wiki/redes/sub-redes).

## IP não é identidade permanente

Um dispositivo pode receber endereços diferentes ao longo do tempo. Além disso, uma rede pode usar NAT, fazendo vários equipamentos partilharem um endereço público.

| Cenário               | O IP identifica                             |
| --------------------- | ------------------------------------------- |
| LAN doméstica sem NAT | Dispositivo                                 |
| LAN com NAT doméstico | Dispositivo (IP privado)                    |
| Internet pública      | Operadora / empresa (IP público partilhado) |
| Servidor dedicado     | Máquina (IP fixo)                           |

## Diagnóstico

Windows:

```powershell
ipconfig /all
ping 192.168.1.1
arp -a
```

Linux:

```bash
ip address
ip route
ip neighbour
```

| Comando                        | O que revela               |
| ------------------------------ | -------------------------- |
| `ipconfig /all` / `ip address` | IP, máscara, gateway, DNS  |
| `ip route` / `route print`     | Tabela de rotas            |
| `arp -a` / `ip neighbour`      | Vizinhos na mesma sub-rede |
| `ping <gateway>`               | Alcançabilidade do gateway |

## Erros comuns

| Erro                             | Sintoma                                                   | Correção                                           |
| -------------------------------- | --------------------------------------------------------- | -------------------------------------------------- |
| Mesmo IP em dois dispositivos    | Ligações intermitentes, avisos de "IP duplicado"          | Reservas no DHCP ou IPs estáticos fora do pool     |
| Gateway fora da sub-rede         | Rede local funciona, Internet não                         | Gateway na mesma sub-rede que o cliente            |
| Confundir IP público com privado | Não se explica porque um serviço não é alcançável de fora | Consultar o intervalo antes de publicar um serviço |
| Máscara incorreta                | Dois equipamentos "vizinhos" que não se alcançam          | Confirmar o prefixo com quem administra a rede     |
| IP fixo dentro do pool DHCP      | Conflito quando o DHCP atribui o mesmo                    | Reserva por MAC ou IP estático fora do pool        |

## Mini exercício

Para `192.168.50.25/24`, identifica a rede, o intervalo de hosts, o broadcast e um
gateway possível.

<details>
<summary>Ver resposta</summary>

| Elemento         | Valor                             |
| ---------------- | --------------------------------- |
| Rede             | `192.168.50.0`                    |
| Hosts            | `192.168.50.1` – `192.168.50.254` |
| Broadcast        | `192.168.50.255`                  |
| Gateway possível | `192.168.50.1`                    |

</details>

O passo seguinte é dividir esta rede em segmentos menores: [Sub-redes IPv4](/wiki/redes/sub-redes).
O laboratório correspondente é o [Laboratório Redes 001](/laboratorios/redes/laboratorio-001-ipv4).

## Fontes

- [IANA — Private-use IP addresses](https://www.iana.org/help/private-addresses)
- [IANA — IPv4 Address Space](https://www.iana.org/assignments/ipv4-address-space/ipv4-address-space.xhtml)
- [IETF RFC 1918 — Address Allocation for Private Internets](https://www.rfc-editor.org/rfc/rfc1918)
