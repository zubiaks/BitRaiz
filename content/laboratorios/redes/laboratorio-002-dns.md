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
---

# Diagnosticar DNS na prática

## Objetivo

Consultar registos DNS e determinar se uma falha ocorre na resolução de nomes ou noutra camada.

## Passos

### 1. Consultar o resolvedor configurado

```powershell
nslookup example.com
```

Identifica o servidor que respondeu e o endereço devolvido.

### 2. Consultar um registo específico

```powershell
nslookup -type=mx example.com
```

### 3. Comparar com outro resolvedor autorizado

```powershell
nslookup example.com 1.1.1.1
```

Não alteres permanentemente o DNS de uma organização sem autorização.

### 4. Ver a cache local no Windows

```powershell
ipconfig /displaydns
```

### 5. Separar DNS de conectividade

```powershell
ping 1.1.1.1
nslookup example.com
```

Se o IP responde e `nslookup` falha, investiga primeiro DNS.

## Registos comuns

| Tipo | Finalidade |
|---|---|
| A | IPv4 |
| AAAA | IPv6 |
| MX | Correio |
| CNAME | Nome alternativo |
| TXT | Validações e políticas |

## Validação

- [ ] Identificaste o resolvedor;
- [ ] Consultaste A/AAAA ou MX;
- [ ] Comparaste respostas;
- [ ] Distinguistes DNS de conectividade IP.

## Problemas comuns

Uma resposta diferente não significa necessariamente erro. Cache, balanceamento e localização podem produzir resultados legítimos distintos.
