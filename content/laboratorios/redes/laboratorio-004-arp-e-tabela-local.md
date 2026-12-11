---
id: lab-redes-004
title: Observar a resolução ARP local
description: Consultar a tabela IP/MAC, gerar uma resolução para o gateway e interpretar estados de cache.
category: Redes
difficulty: Iniciação
estimatedTime: 30
status: Publicado
featured: false
tags:
  - redes
  - arp
  - ipv4
  - gateway
relatedArticles:
  - fundamentos-de-redes
  - arp-explicado
  - ipv4-explicado
relatedResources: []
prerequisites:
  - lab-redes-001
nextLab:
  - lab-redes-002
publishedAt: 2026-12-11
updatedAt: 2026-12-11
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Relacionar um endereço IPv4 da rede local com o endereço MAC usado pela ligação
Ethernet sem alterar a tabela ARP.

## Cenário

Um colega perde a ligação ao gateway. Vais confirmar a rota, limpar apenas
cache de diagnóstico quando necessário e observar as entradas da tabela.

## Passos

### 1. Confirmar a interface e a rota

Linux:

```bash
ip addr
ip route
ip route get 1.1.1.1
```

Windows:

```powershell
ipconfig
route print
```

Anota o gateway da interface ativa.

### 2. Consultar a tabela

Linux:

```bash
ip neigh
```

Windows:

```powershell
arp -a
```

O gateway já pode estar em cache.

### 3. Gerar uma resolução

Linux:

```bash
ping -c 2 "$(ip route | awk '/default/ {print $3; exit}')"
ip neigh
```

Windows:

```powershell
$gateway = (Get-NetRoute -DestinationPrefix '0.0.0.0/0' |
  Sort-Object RouteMetric |
  Select-Object -First 1).NextHop
ping $gateway
arp -a
```

Apenas consulta e gera tráfego normal de rede local. Não alteres entradas.

### 4. Identificar o endereço MAC

Compara o IP do gateway com a entrada da tabela. Em Linux, o estado pode mudar
entre `REACHABLE`, `STALE` e `DELAY`.

### 5. Confirmar que o destino remoto não é resolvido diretamente

```bash
ping -c 2 1.1.1.1
ip neigh
```

A entrada criada continua a apontar para o gateway local, não para o servidor
de destino remoto.

## Validação

- [ ] Identificaste a interface ativa;
- [ ] Identificaste o gateway;
- [ ] Consultaste a tabela antes e depois do ping;
- [ ] Encontraste o MAC do gateway;
- [ ] Confirmaste que o destino externo não aparece diretamente.

## Problemas comuns

| Sintoma            | Causa provável                            | Resolução                             |
| ------------------ | ----------------------------------------- | ------------------------------------- |
| Gateway vazio      | Não há rede IPv4 ou interface desligada   | Confirmar `ip addr`                   |
| MAC não aparece    | Entrada expirou ou tráfego bloqueado      | Confirmar gateway e firewall          |
| Entrada inesperada | IP duplicado ou alteração não autorizada  | Não assumir; escalar à equipa de rede |
| Muitas entradas    | Vários serviços da VLAN foram consultados | Filtrar pelo gateway                  |

## Segurança e reversão

- Não alteres entradas estáticas sem autorização;
- Não limpes toda a tabela numa rede de produção;
- Não anuncies IP alheio;
- Este laboratório é apenas observacional.

## O que aprendeste

- A diferença entre endereço IP e MAC;
- Como o gateway é usado para destinos externos;
- Como interpretar estados da tabela ARP;
- Como usar observação antes de alterações.

## Fontes

- [RFC 826](https://datatracker.ietf.org/doc/html/rfc826)
- [Linux ip-neighbour](https://man7.org/linux/man-pages/man8/ip-neighbour.8.html)
