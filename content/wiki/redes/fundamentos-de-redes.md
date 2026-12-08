---
id: article-redes-fundamentos
title: Fundamentos de redes informáticas
description: Introdução prática a redes, equipamentos, comunicação e diagnóstico para utilizadores técnicos e não técnicos.
category: Redes
difficulty: Iniciação
tags: redes, lan, router, switch, wifi
publishedAt: 2026-12-03
updatedAt: 2026-12-03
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

- **LAN:** rede local, como uma casa ou escritório;
- **WAN:** liga locais geograficamente separados;
- **Internet:** conjunto mundial de redes interligadas;
- **WLAN:** rede local sem fios.

## Como circulam os dados?

Quando um portátil abre um site, o pedido pode seguir este percurso:

1. Portátil para ponto de acesso por Wi-Fi;
2. Ponto de acesso para switch;
3. Switch para router/firewall;
4. Router para o operador;
5. Internet até ao servidor;
6. Resposta pelo percurso inverso.

Os protocolos dividem responsabilidades. Ethernet e Wi-Fi tratam a ligação local, IP identifica e encaminha, TCP ou UDP transporta dados, e aplicações usam protocolos como HTTPS e DNS.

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
