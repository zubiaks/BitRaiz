---
title: Wireshark
description: Analisador de protocolos para capturar e inspecionar tráfego de rede em detalhe.
category: Redes
license: GPL-2.0
platforms: Windows, macOS, Linux, Unix
website: https://www.wireshark.org/
difficulty: Avançado
tags: redes, captura, protocolos, diagnóstico
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Um **analisador de protocolos**: captura os pacotes que passam numa interface
de rede e mostra-os descodificados, camada a camada. É a ferramenta que
transforma "a rede está lenta" em "o DNS demora 3 segundos a responder".

O que o distingue de ferramentas como o `tcpdump`: o `tcpdump` mostra o pacote
em bruto; o Wireshark descodifica mais de mil protocolos e mostra os campos por
nome — o `Transaction ID` do DNS, o `SYN`/`ACK` do TCP, o certificado do TLS.

| Característica | Valor                                               |
| -------------- | --------------------------------------------------- |
| Licença        | GPL-2.0                                             |
| Sistemas       | Windows, macOS, Linux, Unix                         |
| Protocolos     | Mais de mil, com descodificação por campo           |
| Captura        | Interface gráfica, ou `tshark` em linha de comandos |
| Formato        | `.pcapng` (o clássico `.pcap` também)               |
| Filtros        | De captura (BPF) e de visualização (próprios)       |

A distinção que importa desde o primeiro dia: os filtros de **captura** decidem
o que é gravado; os de **visualização** decidem o que é mostrado. Confundi-los
é a razão pela qual "o filtro não funciona".
Ajuda a diagnosticar DNS, TCP, TLS, DHCP e centenas de protocolos.

## Para quem é útil?

- **Quem diagnostica redes**: lentidão, perdas, DNS que falha, TLS que não
  completa;
- **Quem estuda protocolos**: ver o handshake TCP ou o DORA do DHCP a acontecer
  ensina mais do que ler sobre eles;
- **Quem investiga incidentes de segurança** numa rede autorizada;
- **Quem desenvolve protocolos ou APIs** e precisa de ver o que sai no fio.

Não é uma ferramenta de monitorização contínua: para isso há NetFlow, Zabbix ou
Prometheus. O Wireshark é para uma captura com início e fim.

- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;
- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                    | Consequência prática                                         |
| ------------------------ | ------------------------------------------------------------ |
| Descodificação por campo | Vês o valor do `TTL`, do `Transaction ID`, do `SYN`          |
| Filtros de visualização  | `dns`, `tcp.port == 443`, `ip.addr == 192.168.1.10`          |
| Seguir stream TCP        | Reconstrói uma conversa inteira, incluindo HTTP em texto     |
| Estatísticas             | «Conversations» mostra quem fala com quem e quanto           |
| Comparação temporal      | Vês o atraso entre pedido e resposta, ao microssegundo       |
| `tshark`                 | A mesma descodificação em scripts e servidores sem interface |

- Disponibilidade e documentação no website oficial;
- Integração com fluxos de trabalho comuns da área **Redes**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                             | O que acontece                                         | Como mitigar                                                   |
| ------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------- |
| Precisa de privilégios                | Capturar exige acesso à interface (root/Administrador) | Usar `dumpcap` com permissões mínimas, não o Wireshark inteiro |
| Só vê o que passa pela interface      | Num switch, o tráfego dos outros não chega à tua porta | Port mirroring (SPAN) ou captura no próprio equipamento        |
| Wi-Fi cifrado                         | Sem a chave, só vês cabeçalhos                         | Configurar a chave WPA na captura, em rede própria             |
| Ficheiros `pcapng` com dados pessoais | Podem conter palavras-passe, cookies e conteúdo        | Tratar como dado pessoal: apagar depois de analisar            |
| Interface pesada                      | Milhões de pacotes travam a aplicação                  | Filtrar na captura, não na visualização                        |
| É fácil perder tempo                  | Sem hipótese definida, analisa-se tudo                 | Definir a pergunta antes de capturar                           |

A regra legal e ética: **captura apenas em redes que administras ou para as
quais tens autorização escrita**. Intercetar tráfego de terceiros é crime em
Portugal, independentemente da intenção.
Captura apenas em redes autorizadas; ficheiros pcap podem conter credenciais e dados pessoais.

## Alternativas

| Alternativa                   | Quando faz sentido                             |
| ----------------------------- | ---------------------------------------------- |
| **`tcpdump`**                 | Servidor sem interface gráfica; captura rápida |
| **`tshark`**                  | Automatizar análises em scripts                |
| **Microsoft Network Monitor** | Legado; não recomendado hoje                   |
| **`nmap`**                    | Descoberta e varredura, não análise de tráfego |
| **`ss` / `netstat`**          | Ver ligações abertas, sem capturar pacotes     |
| **Fiddler / Charles**         | Tráfego HTTP/HTTPS de uma aplicação específica |

Para diagnóstico de uma aplicação, muitas vezes o proxy HTTP (Fiddler) resolve
mais depressa do que uma captura de rede completa.
tcpdump, tshark, Microsoft Message Analyzer legado. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `wireshark.org/download.html`. Em Windows, durante a
instalação é oferecido o **Npcap** — aceita, é o driver de captura. Desativa a
opção «Install Npcap in WinPcap API-compatible Mode» a menos que tenhas software
antigo que a exija.

Em Linux, o grupo `wireshark` permite capturar sem `sudo`:

```bash
sudo apt install wireshark
sudo usermod -aG wireshark "$USER"
# terminar sessão e entrar de novo
```

Primeira captura útil — o DNS:

1. Escolhe a interface com tráfego (não `lo`);
2. Filtro de captura: `port 53`;
3. Abre uma página no browser;
4. Filtro de visualização: `dns`;
5. Compara o tempo entre a _query_ e a _response_.

Verificar a captura em linha de comandos:

```bash
tshark -i any -f "port 53" -c 20
```

O mesmo exercício está no [Laboratório de DNS](/laboratorios/redes/laboratorio-002-dns)
e explicado em [DNS explicado](/wiki/redes/dns-explicado).

1. Abre o website oficial através da ligação apresentada nesta página;
2. Confirma o sistema operativo e arquitetura;
3. Lê requisitos, licença e notas da versão;
4. Verifica assinatura ou checksum quando disponibilizado;
5. Mantém o instalador e a aplicação atualizados;
6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://www.wireshark.org/](https://www.wireshark.org/)
