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

Uma rede `/24` com 254 dispositivos tem um único domínio de broadcast. Todos os
pacotes de broadcast (ARP, DHCP, mDNS) chegam a todos.

| Vantagem                 | Efeito prático                                                    |
| ------------------------ | ----------------------------------------------------------------- |
| Menos broadcast          | Cada segmento recebe só o seu                                     |
| Separação por função     | Utilizadores, servidores e Wi-Fi de convidados em redes distintas |
| Firewall entre segmentos | Regras claras: o segmento A não fala com o B                      |
| Menor raio de impacto    | Um loop ou uma tempestade de broadcast fica contido               |

Se ainda não estás confortável com máscaras e endereços, vê primeiro [IPv4 explicado](/wiki/redes/ipv4-explicado). Para o contexto geral de equipamentos, vê [Fundamentos de redes informáticas](/wiki/redes/fundamentos-de-redes).

## Como o prefixo define a rede

O prefixo `/N` indica quantos bits identificam a rede. Os restantes `32 − N` bits identificam hosts.

| Prefixo | Máscara         | Endereços totais | Hosts úteis |
| ------- | --------------- | ---------------: | ----------: |
| /24     | 255.255.255.0   |              256 |         254 |
| /25     | 255.255.255.128 |              128 |         126 |
| /26     | 255.255.255.192 |               64 |          62 |
| /27     | 255.255.255.224 |               32 |          30 |
| /28     | 255.255.255.240 |               16 |          14 |
| /29     | 255.255.255.248 |                8 |           6 |
| /30     | 255.255.255.252 |                4 |           2 |

Sempre **2 endereços reservados**: o da rede (todos os bits de host a 0) e o de
broadcast (todos a 1). A fórmula dos hosts úteis é **2^(32−N) − 2**.

![192.168.10.0/24 dividido em quatro sub-redes /26](/assets/wiki/redes/sub-redes-26.png)

```text
/24  ─┬─ .0                  todos os bits de host a 0  → rede
      ├─ .1 .. .254          hosts utilizáveis
      └─ .255                todos os bits de host a 1  → broadcast

/26  ─┬─ .0 / .64 / .128 / .192   → rede de cada sub-rede
      ├─ 62 hosts utilizáveis por sub-rede
      └─ .63 / .127 / .191 / .255 → broadcast de cada sub-rede
```

O "salto" entre sub-redes é o tamanho de cada uma: num `/26` são 64 endereços,
por isso as redes começam em `.0`, `.64`, `.128` e `.192`. Multiplicar o salto
sucessivamente dá-te todas as sub-redes sem fazer conversões binárias.

## Caso real: `/24` dividido em quatro `/26`

Rede de origem: `192.168.10.0/24`

```
192.168.10.0/24
┌────────────────┬────────────────┬────────────────┬────────────────┐
│  .0   →  .63   │  .64  → .127   │ .128  → .191   │ .192  → .255   │
│  /26 uso 1     │  /26 uso 2     │  /26 uso 3     │  /26 uso 4     │
└────────────────┴────────────────┴────────────────┴────────────────┘
```

| Sub-rede | Endereço            | Hosts úteis            | Uso sugerido         |
| -------- | ------------------- | ---------------------- | -------------------- |
| 1        | `192.168.10.0/26`   | `192.168.10.1` a `.62` | Utilizadores         |
| 2        | `192.168.10.64/26`  | `.65` a `.126`         | Servidores           |
| 3        | `192.168.10.128/26` | `.129` a `.190`        | Wi-Fi convidados     |
| 4        | `192.168.10.192/26` | `.193` a `.254`        | Equipamentos de rede |

Cada sub-rede tem o seu próprio endereço de rede e broadcast — não os uses em
hosts. Repara que o broadcast da sub-rede 1 (`.63`) é um endereço perfeitamente
normal na sub-rede 2 (`.64`–`.127`): o significado depende do prefixo, não do
número.

## Prefixos pequenos para ligações ponto-a-ponto

`/30` dá 2 hosts úteis — ideal para ligações entre routers (cada lado tem um IP). Para ligações ponto-a-ponto, `/31` (RFC 3021) dá 2 hosts sem endereço de broadcast, mas nem todos os equipamentos o suportam.

## Diagnóstico

Windows:

```powershell
ipconfig /all
route print
arp -a
```

Linux:

```bash
ip addr show
ip route
ip neigh
```

Calcular uma sub-rede:

```bash
# Linux (ipcalc)
ipcalc 192.168.10.0/26

# Online: https://jodies.de/ipcalc
```

| Ferramenta                 | Uso                                        |
| -------------------------- | ------------------------------------------ |
| `ipcalc`                   | Calcula rede, broadcast, hosts por prefixo |
| `sipcalc`                  | Alternativa multiplataforma                |
| `ip route` / `route print` | Ver rotas instaladas                       |
| `arp -a` / `ip neigh`      | Ver vizinhos na mesma sub-rede             |

## Erros comuns

| Erro                                          | Consequência                                                 | Correção                                    |
| --------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------- |
| Usar o endereço de rede ou broadcast num host | Fica inacessível ou gera conflitos                           | Só `.1` a `.254` num `/24`                  |
| Sobrepor sub-redes                            | Tráfego imprevisível; o router não sabe para onde encaminhar | Mapa de endereçamento antes de configurar   |
| Gateway fora da sub-rede                      | O cliente não sai da rede local                              | Gateway com IP dentro do prefixo do cliente |
| Sem reserva para equipamentos fixos           | Conflito entre DHCP e IPs estáticos                          | Pool DHCP separado dos IPs fixos            |
| `/31` em equipamentos antigos                 | A ligação não sobe                                           | `/30` (2 hosts úteis)                       |
| Aplicar a máscara só de um lado               | Um lado acha que é a mesma rede, o outro não                 | Máscara igual nas duas pontas               |

## Mini exercício

Divide `172.16.50.0/24` em quatro sub-redes iguais. Para cada uma, indica:

- Endereço de rede;
- Máscara;
- Intervalo de hosts úteis;
- Endereço de broadcast;
- Um gateway possível.

<details>
<summary>Ver resposta</summary>

Quatro sub-redes iguais num `/24` são `/26`: salto de 64.

| Sub-rede | Endereço           | Máscara           | Hosts úteis     | Broadcast | Gateway |
| -------- | ------------------ | ----------------- | --------------- | --------- | ------- |
| 1        | `172.16.50.0/26`   | `255.255.255.192` | `.1` – `.62`    | `.63`     | `.1`    |
| 2        | `172.16.50.64/26`  | `255.255.255.192` | `.65` – `.126`  | `.127`    | `.65`   |
| 3        | `172.16.50.128/26` | `255.255.255.192` | `.129` – `.190` | `.191`    | `.129`  |
| 4        | `172.16.50.192/26` | `255.255.255.192` | `.193` – `.254` | `.255`    | `.193`  |

Confirmar com `ipcalc 172.16.50.64/26` evita erros de aritmética.

</details>

## Fontes

- [IETF RFC 4632 — Classless Inter-domain Routing (CIDR)](https://www.rfc-editor.org/rfc/rfc4632)
- [IETF RFC 3021 — Using 31-Bit Prefixes on IPv4 Point-to-Point Links](https://www.rfc-editor.org/rfc/rfc3021)
- [IANA — IPv4 Address Space](https://www.iana.org/assignments/ipv4-address-space/ipv4-address-space.xhtml)
