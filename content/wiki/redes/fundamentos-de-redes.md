---
id: article-redes-fundamentos
title: Fundamentos de redes informáticas
description: Introdução prática a redes, equipamentos, comunicação e diagnóstico para utilizadores técnicos e não técnicos.
category: Redes
difficulty: Iniciação
tags: redes, lan, router, switch, wifi
publishedAt: 2026-12-03
updatedAt: 2026-12-08
---

![Diagrama de uma rede de pequeno escritório](/assets/wiki/rede-pequeno-escritorio.png)

## O que é uma rede?

Uma rede informática liga dispositivos para partilhar dados e serviços. A rede de casa pode incluir o router, telemóveis, computadores, televisão e impressora. Numa organização podem existir switches, servidores, pontos de acesso e firewalls separados.

## Equipamentos essenciais

| Equipamento | Função principal | Confusão comum |
|---|---|---|
| Modem/ONT | Liga ao serviço do operador | Não gere necessariamente toda a rede |
| Router | Encaminha tráfego entre redes | Pode integrar switch, Wi-Fi e firewall |
| Switch | Liga equipamentos na rede local | Não substitui normalmente um router |
| Ponto de acesso | Disponibiliza Wi-Fi | Não é obrigatoriamente o router |
| Firewall | Aplica regras de segurança | Não elimina a necessidade de atualizações |
| Servidor | Presta serviços a clientes | Pode ser físico, virtual ou cloud |

## LAN, WAN e Internet

| Sigla | Significado | Âmbito típico |
|---|---|---|
| LAN | Local Area Network | Casa, escritório, edifício |
| WLAN | Wireless LAN | LAN servida por Wi-Fi |
| WAN | Wide Area Network | Liga locais geograficamente separados |
| Internet | Conjunto mundial de redes interligadas | Global |

## Como circulam os dados?

Quando um portátil abre um site, o pedido pode seguir este percurso:

```
[Portátil]
    │ Wi-Fi
    ▼
[Ponto de acesso] ── cabo ──► [Switch]
                                  │
                                  ▼
                              [Router / Firewall]
                                  │
                                  ▼
                              [Modem / ONT]
                                  │
                                  ▼
                              [Operador] ──► [Internet] ──► [Servidor]
```

Os protocolos dividem responsabilidades:

| Camada | Protocolo típico | Função |
|---|---|---|
| Ligação local | Ethernet, Wi-Fi | Transporta quadros no segmento |
| Rede | IP | Identifica e encaminha entre redes |
| Transporte | TCP, UDP | Entrega fiável ou rápida |
| Aplicação | HTTPS, DNS, DHCP | Serviços concretos |

Se quiseres aprofundar como os dispositivos obtêm endereço IP, vê [DHCP](/wiki/redes/dhcp). Para a tradução de nomes em endereços, vê [DNS explicado](/wiki/redes/dns-explicado). Para cálculos de rede e máscaras, vê [Sub-redes](/wiki/redes/sub-redes).

## Comandos de diagnóstico

```powershell
ipconfig /all
ping 127.0.0.1
ping 192.168.1.1
ping 1.1.1.1
nslookup example.com
tracert example.com
```

| Teste | O que ajuda a verificar |
|---|---|
| `ping 127.0.0.1` | Pilha TCP/IP local |
| `ping gateway` | Comunicação com a rede local |
| `ping 1.1.1.1` | Conectividade IP externa |
| `nslookup` | Resolução DNS |
| `tracert` | Caminho aproximado dos pacotes |

> Um equipamento bloquear `ping` não significa necessariamente que esteja indisponível.

## Segurança básica

- Alterar credenciais predefinidas;
- Aplicar atualizações ao router e pontos de acesso;
- Usar WPA2 ou WPA3;
- Separar convidados e equipamentos IoT quando possível;
- Não expor administração à Internet sem necessidade;
- Manter inventário de equipamentos e cópias da configuração.

## Mini exercício

Desenha a tua rede. Inclui modem/ONT, router, dispositivos por cabo, Wi-Fi e impressoras. Depois identifica qual equipamento atribui os endereços IP.

## Fontes

- [IANA — IPv4 Address Space](https://www.iana.org/assignments/ipv4-address-space/ipv4-address-space.xhtml)
- Documentação do router, switch ou ponto de acesso instalado.