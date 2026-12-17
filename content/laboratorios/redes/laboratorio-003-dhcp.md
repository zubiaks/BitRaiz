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
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Identificar os parâmetros fornecidos por DHCP, renovar a concessão num ambiente local e reconhecer APIPA.

## Atenção

`ipconfig /release` remove temporariamente a configuração — a máquina fica sem
IP até à renovação. Não executes numa sessão remota (perdes a ligação) nem num
equipamento de produção sem autorização e plano de recuperação.

## Passos no Windows

### 1. Consultar a concessão

```powershell
ipconfig /all
```

Procura a secção `DHCP Enabled : Yes` do adaptador em uso. Se estiver `No`, o
endereço é estático e não há concessão a renovar.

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

`/release` devolve o endereço ao servidor; `/renew` pede um novo. Em Wi-Fi, o
`/release` pode falhar ou demorar: o adaptador renegocia a associação. Se
precisares de renovar apenas um adaptador, acrescenta o nome entre aspas, por
exemplo `ipconfig /renew "Wi-Fi"`.

### 3. Confirmar os novos dados

```powershell
ipconfig /all
```

## Processo DORA

| Ordem | Mensagem    | Quem envia          | O que contém                                                 |
| ----: | ----------- | ------------------- | ------------------------------------------------------------ |
|     1 | Discover    | Cliente → broadcast | "Há algum servidor DHCP?"                                    |
|     2 | Offer       | Servidor → cliente  | Uma proposta de IP e parâmetros                              |
|     3 | Request     | Cliente → broadcast | "Aceito a oferta X" (o broadcast avisa os outros servidores) |
|     4 | Acknowledge | Servidor → cliente  | Confirmação e duração da concessão                           |

O broadcast do passo 3 é intencional: se houver dois servidores DHCP na rede,
ambos ficam a saber que a oferta não escolhida pode ser libertada.

## Diagnóstico

| Sintoma               | Possível causa                                                   |
| --------------------- | ---------------------------------------------------------------- |
| `169.254.x.x` (APIPA) | Sem resposta DHCP: cabo, Wi-Fi, servidor em baixo ou VLAN errada |
| Sem gateway           | Opção DHCP incompleta na configuração do servidor                |
| IP duplicado          | Reserva, pool ou configuração manual incorreta                   |
| Renovação falha       | Ligação, VLAN, relay (IP helper) ou servidor                     |
| Concessão muito curta | Duração mal configurada: provoca renovações constantes           |

## Validação

- Identificaste o servidor DHCP;
- Registaste duração da concessão;
- Renovaste a configuração localmente;
- Confirmaste gateway e DNS após a renovação.

## Segurança e reversão

- Documentar pools, exclusões e reservas;
- Não executar servidores DHCP não autorizados — um servidor intruso distribui
  gateway e DNS e desvia o tráfego (o _rogue DHCP_ é um ataque real);
- Separar endereços estáticos do pool dinâmico;
- Em redes segmentadas, o DHCP precisa de _relay_ configurado no router;
- Se executaste `ipconfig /release` e a ligação ficou sem IP, repõe a configuração com `ipconfig /renew` (ou desliga e volta a ligar o adaptador).

## O que aprendeste

- Onde ler a concessão e a sua duração;
- O processo DORA e porque o Request é broadcast;
- Que `169.254.x.x` é o sintoma clássico de DHCP sem resposta;
- Como renovar só um adaptador.

## Fontes

- [RFC 2131 — Dynamic Host Configuration Protocol](https://rfc-editor.org)
- [Microsoft Learn — ipconfig](https://microsoft.com)
