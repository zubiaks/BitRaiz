---
id: article-redes-ipv4
title: IPv4 explicado
description: Aprende a interpretar endereços IPv4, máscaras, gateways e intervalos privados sem começar pela matemática avançada.
category: Redes
difficulty: Iniciação
tags: ipv4, endereçamento, gateway, rede
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## Para que serve um endereço IPv4?

Um endereço IPv4 identifica uma interface numa rede IP. Tem 32 bits e costuma ser escrito em quatro números decimais entre 0 e 255, como `192.168.1.10`.

## Configuração típica

| Campo | Exemplo | Finalidade |
|---|---|---|
| Endereço | `192.168.1.10` | Identifica o dispositivo |
| Prefixo | `/24` | Define a parte da rede |
| Máscara | `255.255.255.0` | Forma decimal do prefixo |
| Gateway | `192.168.1.1` | Saída para outras redes |
| DNS | `192.168.1.1` | Resolve nomes |

## Endereços privados

| Intervalo | Prefixo |
|---|---|
| `10.0.0.0` a `10.255.255.255` | `10.0.0.0/8` |
| `172.16.0.0` a `172.31.255.255` | `172.16.0.0/12` |
| `192.168.0.0` a `192.168.255.255` | `192.168.0.0/16` |

Estes intervalos podem ser reutilizados em redes privadas e não devem aparecer como origem encaminhável na Internet pública.

## Exemplo com `/24`

Na rede `192.168.1.0/24`:

- Endereço da rede: `192.168.1.0`;
- Hosts habituais: `192.168.1.1` a `192.168.1.254`;
- Broadcast: `192.168.1.255`;
- Total: 256 endereços, normalmente 254 utilizáveis por hosts.

## IP não é identidade permanente

Um dispositivo pode receber endereços diferentes ao longo do tempo. Além disso, uma rede pode usar NAT, fazendo vários equipamentos partilharem um endereço público.

## Diagnóstico

```powershell
ipconfig /all
ping 192.168.1.1
arp -a
```

Em Linux:

```bash
ip address
ip route
ip neighbour
```

## Erros comuns

- Atribuir o mesmo IP a dois dispositivos;
- Usar gateway fora da sub-rede;
- Confundir IP público com privado;
- Introduzir máscara incorreta;
- Configurar IP fixo dentro do intervalo DHCP sem reserva.

## Mini exercício

Para `192.168.50.25/24`, identifica a rede, o intervalo de hosts, o broadcast e um gateway possível.

## Fontes

- [IANA — Private-use IP addresses](https://www.iana.org/help/private-addresses)
- [IANA — IPv4 Address Space](https://www.iana.org/assignments/ipv4-address-space/ipv4-address-space.xhtml)
