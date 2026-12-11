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

| Equipamento     | Função principal                | Confusão comum                            |
| --------------- | ------------------------------- | ----------------------------------------- |
| Modem/ONT       | Liga ao serviço do operador     | Não gere necessariamente toda a rede      |
| Router          | Encaminha tráfego entre redes   | Pode integrar switch, Wi-Fi e firewall    |
| Switch          | Liga equipamentos na rede local | Não substitui normalmente um router       |
| Ponto de acesso | Disponibiliza Wi-Fi             | Não é obrigatoriamente o router           |
| Firewall        | Aplica regras de segurança      | Não elimina a necessidade de atualizações |
| Servidor        | Presta serviços a clientes      | Pode ser físico, virtual ou cloud         |

## LAN, WAN e Internet

| Sigla    | Significado                            | Âmbito típico                         |
| -------- | -------------------------------------- | ------------------------------------- |
| LAN      | Local Area Network                     | Casa, escritório, edifício            |
| WLAN     | Wireless LAN                           | LAN servida por Wi-Fi                 |
| WAN      | Wide Area Network                      | Liga locais geograficamente separados |
| Internet | Conjunto mundial de redes interligadas | Global                                |

## Como circulam os dados?

Quando um portátil abre um site, o pedido pode seguir este percurso:

```text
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

| Salto | Dispositivo     | O que decide                                                  |
| ----- | --------------- | ------------------------------------------------------------- |
| 1     | Portátil        | Para onde enviar: gateway se o destino for fora da sub-rede   |
| 2     | Ponto de acesso | Transporta o Wi-Fi para o cabo                                |
| 3     | Switch          | Para que porta vai o quadro (por endereço MAC)                |
| 4     | Router/firewall | Para que rede vai o pacote (por endereço IP) e se é permitido |
| 5     | Modem/ONT       | Converte para o meio do operador                              |
| 6     | Operador        | Encaminha até à Internet                                      |

Cada salto só olha para o que lhe compete: o switch vê MAC, o router vê IP, a
firewall vê portas e regras. É por isso que "a Internet não funciona" pode ter
causas completamente diferentes em cada salto.

Os protocolos dividem responsabilidades:

| Camada        | Protocolo típico | Função                             | Unidade            | Identificador |
| ------------- | ---------------- | ---------------------------------- | ------------------ | ------------- |
| Ligação local | Ethernet, Wi-Fi  | Transporta quadros no segmento     | Quadro             | MAC           |
| Rede          | IP               | Identifica e encaminha entre redes | Pacote             | IP            |
| Transporte    | TCP, UDP         | Entrega fiável ou rápida           | Segmento/datagrama | Porta         |
| Aplicação     | HTTPS, DNS, DHCP | Serviços concretos                 | Dados              | —             |

| TCP                         | UDP                       |
| --------------------------- | ------------------------- |
| Confirma receção e reordena | Não confirma nada         |
| Mais lento                  | Mais rápido               |
| Web, correio, SSH           | DNS, videochamadas, jogos |

A escolha entre TCP e UDP é uma escolha de compromisso: para uma página web,
perder um pacote sem o recuperar estraga o resultado; numa videochamada, esperar
pela recuperação estraga a conversa.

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

| Teste                  | O que ajuda a verificar        | Se falhar                        |
| ---------------------- | ------------------------------ | -------------------------------- |
| `ping 127.0.0.1`       | Pilha TCP/IP local             | Problema no sistema, não na rede |
| `ping <gateway>`       | Comunicação com a rede local   | Cabo, Wi-Fi, VLAN ou gateway     |
| `ping 1.1.1.1`         | Conectividade IP externa       | Router, operador ou firewall     |
| `nslookup example.com` | Resolução DNS                  | Servidor DNS ou configuração     |
| `tracert example.com`  | Caminho aproximado dos pacotes | Onde a rota se interrompe        |

Faz os testes **por esta ordem**: o primeiro que falhar indica a camada onde está
o problema, e evita investigar DNS quando o cabo está desligado.

> Um equipamento bloquear `ping` não significa necessariamente que esteja
> indisponível. Muitos routers e servidores ignoram ICMP por política.

## Segurança básica

| Prática                             | Protege contra                                   | Como                                            |
| ----------------------------------- | ------------------------------------------------ | ----------------------------------------------- |
| Alterar credenciais predefinidas    | Acesso administrativo trivial                    | Password única, gestor de palavras-passe        |
| Atualizar router e APs              | Vulnerabilidades conhecidas                      | Verificar atualizações do fabricante            |
| Usar WPA2 ou WPA3                   | Interceção do Wi-Fi                              | WPA3 se o equipamento suportar; nunca WEP       |
| Separar convidados e IoT            | Um dispositivo comprometido chegar aos restantes | Rede de convidados ou VLAN                      |
| Não expor administração à Internet  | Tentativas de acesso de fora                     | Administração só na rede local ou por VPN       |
| Inventário e cópias da configuração | Perda de tempo em avarias                        | Documentar equipamentos e guardar configurações |

O item mais esquecido é o último: sem cópia da configuração do router, uma
substituição de emergência torna-se uma reconfiguração de horas.

## Mini exercício

Desenha a tua rede. Inclui modem/ONT, router, dispositivos por cabo, Wi-Fi e
impressoras. Depois identifica qual equipamento atribui os endereços IP.

```text
[Operador]
    │
[Modem/ONT]
    │
[Router] ── Wi-Fi ── [telemóvel] [portátil]
    │
[Switch] ── [PC] [impressora] [NAS]
```

Para descobrir quem atribui os endereços, consulta o gateway em
`ipconfig /all` (`DHCP Server`) ou, em Linux, `ip route`. Se o `DHCP Server` for
o próprio router, é ele que gere as concessões — ver [DHCP](/wiki/redes/dhcp).

O laboratório correspondente é o
[Laboratório Redes 001](/laboratorios/redes/laboratorio-001-ipv4).

Para perceber como o gateway é convertido em endereço local na Ethernet, consulta
[ARP explicado](/wiki/redes/arp-explicado).

## Fontes

- [IANA — IPv4 Address Space](https://www.iana.org/assignments/ipv4-address-space/ipv4-address-space.xhtml)
- Documentação do router, switch ou ponto de acesso instalado.
