---
id: lab-redes-003
title: Diagnosticar uma concessão DHCP
description: Observar uma concessão DHCP, renovar a configuração e reconhecer sinais de falha.
category: Redes
difficulty: Intermédio
estimatedTime: 40
status: Publicado
featured: false
tags:
  - redes
  - dhcp
  - ipv4
relatedArticles:
  - dhcp
  - ipv4-explicado
relatedResources:
  - wireshark
prerequisites:
  - lab-redes-002
nextLab: []
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Diagnosticar uma concessão DHCP

## Objetivo

Identificar os parâmetros fornecidos por DHCP, renovar a concessão num ambiente local e reconhecer APIPA.

## Atenção

`ipconfig /release` remove temporariamente a configuração. Não executes numa sessão remota nem num equipamento de produção sem autorização e plano de recuperação.

## Passos no Windows

### 1. Consultar a concessão

```powershell
ipconfig /all
```

Regista:

- DHCP ativado;
- Servidor DHCP;
- Concessão obtida;
- Expiração da concessão;
- IPv4, gateway e DNS.

### 2. Libertar e renovar

Executa apenas num computador local de laboratório:

```powershell
ipconfig /release
ipconfig /renew
```

### 3. Confirmar os novos dados

```powershell
ipconfig /all
```

## Processo DORA

| Ordem | Mensagem |
|---:|---|
| 1 | Discover |
| 2 | Offer |
| 3 | Request |
| 4 | Acknowledge |

## Diagnóstico

| Sintoma | Possível causa |
|---|---|
| `169.254.x.x` | Sem resposta DHCP |
| Sem gateway | Opção DHCP incompleta |
| IP duplicado | Reserva/pool/configuração manual incorreta |
| Renovação falha | Ligação, VLAN, relay ou servidor |

## Validação

- [ ] Identificaste o servidor DHCP;
- [ ] Registaste duração da concessão;
- [ ] Renovaste a configuração localmente;
- [ ] Confirmaste gateway e DNS após a renovação.

## Boas práticas

- Documentar pools, exclusões e reservas;
- Não executar servidores DHCP não autorizados;
- Separar endereços estáticos do pool dinâmico.
