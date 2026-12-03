---
title: Fundamentos de redes informáticas
description: Descobre como os dispositivos comunicam e aprende os conceitos essenciais antes de configurar uma rede.
category: Redes
difficulty: Iniciação
tags: redes, tcp/ip, equipamentos
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---
## O que é uma rede informática?

Uma rede informática é um conjunto de dispositivos que comunicam para partilhar dados, serviços e recursos. Computadores, telemóveis, impressoras, pontos de acesso e servidores podem fazer parte da mesma rede.

## Componentes comuns

- **Placa de rede:** liga o dispositivo à rede por cabo ou Wi-Fi.
- **Switch:** interliga dispositivos dentro de uma rede local.
- **Router:** encaminha tráfego entre redes diferentes.
- **Ponto de acesso:** disponibiliza ligação sem fios.
- **Servidor:** presta serviços a outros dispositivos.

## Rede local e Internet

Uma **LAN** liga dispositivos numa área limitada, como uma casa, escola ou empresa. A Internet liga muitas redes através de operadores e sistemas de encaminhamento.

## Identificação dos dispositivos

Cada interface pode ter:

- Um endereço MAC associado à comunicação local.
- Um endereço IP usado para comunicação numa rede IP.
- Uma máscara ou prefixo que identifica a parte da rede.
- Um gateway predefinido para alcançar outras redes.
- Servidores DNS para converter nomes em endereços IP.

## Primeira verificação no Windows

```powershell
ipconfig /all
ping 127.0.0.1
ping 1.1.1.1
nslookup example.com
```

O primeiro comando apresenta a configuração. Os restantes ajudam a testar a pilha local, a conectividade IP e a resolução DNS.

> Não alteres endereços, DNS ou gateway antes de registar a configuração atual e compreender o efeito da mudança.

## Próximos temas

Depois destes fundamentos, avança para IPv4, máscaras de rede, DHCP, DNS, switching e routing.
