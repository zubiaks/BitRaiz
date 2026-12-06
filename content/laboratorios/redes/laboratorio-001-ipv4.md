---
id: lab-redes-001
title: Identificar a configuração IPv4
description: Recolher endereço, prefixo, gateway e DNS e testar conectividade por etapas.
category: Redes
difficulty: Iniciação
estimatedTime: 35
status: Publicado
featured: true
tags:
  - redes
  - ipv4
  - diagnostico
relatedArticles:
  - fundamentos-de-redes
  - ipv4-explicado
relatedResources:
  - wireshark
prerequisites: []
nextLab:
  - lab-redes-002
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Identificar a configuração IPv4

## Objetivo

Identificar parâmetros IPv4 e localizar a primeira etapa que falha num diagnóstico básico.

## Passos no Windows

### 1. Recolher configuração

```powershell
ipconfig /all
```

Regista:

| Campo | Valor encontrado |
|---|---|
| IPv4 |  |
| Máscara/prefixo |  |
| Gateway |  |
| DNS |  |
| DHCP ativo |  |

### 2. Testar a pilha local

```powershell
ping 127.0.0.1
```

### 3. Testar o gateway

Substitui pelo valor real:

```powershell
ping 192.168.1.1
```

### 4. Testar conectividade IP exterior

```powershell
ping 1.1.1.1
```

### 5. Testar DNS

```powershell
nslookup example.com
```

## Interpretação

| Resultado | Hipótese inicial |
|---|---|
| Gateway falha | Ligação local, VLAN, Wi-Fi ou configuração |
| IP exterior funciona, nome falha | DNS |
| IP `169.254.x.x` | Falha provável na obtenção por DHCP |

## Validação

- [ ] Registaste IPv4, gateway e DNS;
- [ ] Executaste os testes por ordem;
- [ ] Identificaste a primeira falha, se existir.

## Segurança

Não publiques capturas com IP público, hostname, domínio interno, MAC ou dados pessoais sem anonimização.
