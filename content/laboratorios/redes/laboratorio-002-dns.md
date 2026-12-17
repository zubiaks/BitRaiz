---
id: lab-redes-002
title: Diagnosticar DNS na prática
description: Consultar registos DNS, comparar respostas e distinguir falhas de DNS de falhas de conectividade.
category: Redes
difficulty: Iniciação
estimatedTime: 35
status: Publicado
featured: false
tags:
  - redes
  - dns
  - nslookup
relatedArticles:
  - dns-explicado
  - fundamentos-de-redes
relatedResources:
  - wireshark
prerequisites:
  - lab-redes-001
nextLab:
  - lab-redes-003
publishedAt: 2026-12-06
updatedAt: 2026-12-06
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Consultar registos DNS e determinar se uma falha ocorre na resolução de nomes ou noutra camada.

## Passos

### 1. Consultar o resolvedor configurado

```powershell
nslookup example.com
```

A resposta tem duas partes: o **servidor** que respondeu (primeiras linhas) e a
**resposta** (`Name` + `Address`). Se aparecer `Non-authoritative answer`, a
resposta veio de uma cache — não de um servidor autoritativo do domínio. Isso é
normal e não é erro.

### 2. Consultar um registo específico

```powershell
nslookup -type=mx example.com
```

Um domínio sem serviço de correio pode devolver `No mail exchanger records exist`
— ausência de registo é uma resposta válida, não uma falha de DNS.

### 3. Comparar com outro resolvedor autorizado

```powershell
nslookup example.com 1.1.1.1
```

O último argumento pede a consulta **diretamente** a esse servidor, sem passar
pelo resolvedor configurado. Se o teu servidor falha e o `1.1.1.1` responde, a
falha está no resolvedor local. O mesmo comando serve para políticas de correio,
por exemplo `nslookup -type=txt _https://example.com 1.1.1.1`.

Não alteres permanentemente o DNS de uma organização sem autorização.

### 4. Ver a cache local no Windows

```powershell
ipconfig /displaydns
```

A cache guarda respostas recentes. Se um registo mudou e a máquina continua a
devolver o valor antigo, a cache explica-o. `ipconfig /flushdns` limpa-a (não
afeta o resolvedor, só a cache local).

### 5. Separar DNS de conectividade

```powershell
ping 1.1.1.1
nslookup example.com
```

Se o IP responde e `nslookup` falha, investiga primeiro DNS. Se **ambos** falham,
o problema é de conectividade e não vale a pena mexer em DNS.

## Registos comuns

| Tipo  | Finalidade               | Exemplo                                  |
| ----- | ------------------------ | ---------------------------------------- |
| A     | IPv4                     | `example.com` → `93.184.216.34`          |
| AAAA  | IPv6                     | `example.com` → `2606:2800:…`            |
| MX    | Correio                  | Prioridade + servidor                    |
| CNAME | Nome alternativo         | `www` → `example.com`                    |
| TXT   | Validações e políticas   | SPF, DKIM, DMARC, verificação de domínio |
| NS    | Servidores autoritativos | Quem pode responder por este domínio     |

## Validação

- Identificaste o resolvedor;
- Consultaste A/AAAA ou MX;
- Comparaste respostas;
- Distinguistes DNS de conectividade IP.

## Problemas comuns

### `Non-existent domain`

O domínio ou o tipo de registo não existe. Confirma que não escreveste o nome com
um erro — é a causa mais comum, e a que menos se admite.

### `Server failed` / `Request to ... timed out`

O resolvedor não respondeu. Testa outro servidor (`1.1.1.1`, `8.8.8.8`) para
distinguir falha do teu servidor de falha de rede.

### Respostas diferentes entre consultas

Uma resposta diferente não significa necessariamente erro. Cache, balanceamento
(BYOIP, CDN) e localização produzem resultados legítimos distintos. Para comparar
com rigor, limpa a cache entre consultas.

## Segurança e reversão

- Não alteres servidores DNS nas propriedades do adaptador de rede de uma organização sem autorização;
- Passar um servidor como segundo argumento no `nslookup` (`nslookup example.com 1.1.1.1`) aplica-se apenas a essa consulta e não deixa alterações persistentes;
- Se limpares a cache local com `ipconfig /flushdns`, o sistema volta a preenchê-la automaticamente nas consultas seguintes.

## O que aprendeste

- Ler a resposta completa de `nslookup` (servidor, resposta, autoridade);
- Consultar tipos de registo específicos;
- Usar um servidor externo para isolar o resolvedor local;
- Distinguir cache de erro e DNS de conectividade.

## Fontes

- [RFC 1035 — Domain names, implementation and specification](https://rfc-editor.org)
- [Microsoft Learn — nslookup](https://microsoft.com)
