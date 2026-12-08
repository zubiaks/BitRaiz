---
id: article-redes-dhcp
title: DHCP
description: Aprende como os dispositivos recebem automaticamente IP, gateway e DNS, incluindo o processo DORA e boas práticas.
category: Redes
difficulty: Intermédio
tags: dhcp, ipv4, configuração automática, dora
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## O que é DHCP?

O Dynamic Host Configuration Protocol fornece parâmetros de rede a clientes. Evita configurar manualmente cada dispositivo e permite reutilizar endereços através de concessões temporárias.

## O processo DORA

| Ordem | Mensagem | Objetivo |
|---|---|---|
| 1 | Discover | Cliente procura servidores |
| 2 | Offer | Servidor propõe configuração |
| 3 | Request | Cliente pede a oferta escolhida |
| 4 | Acknowledge | Servidor confirma a concessão |

## O que pode ser entregue?

- Endereço IPv4;
- Máscara ou prefixo;
- Gateway;
- Servidores DNS;
- Nome de domínio;
- Duração da concessão;
- Outras opções específicas.

## Âmbito, reserva e exclusão

| Conceito | Significado |
|---|---|
| Âmbito/pool | Intervalo disponível para clientes |
| Reserva | Associação previsível a um cliente |
| Exclusão | Endereço que não deve ser distribuído |
| Lease | Concessão com duração determinada |

## Exemplo

Uma rede `192.168.10.0/24` pode ter gateway `192.168.10.1`, servidores em `.10` a `.30` e pool DHCP `.100` a `.220`. Esta separação reduz conflitos.

## Diagnóstico no Windows

```powershell
ipconfig /all
ipconfig /release
ipconfig /renew
```

> `release` interrompe temporariamente a configuração. Não o uses remotamente sem plano de recuperação.

Um endereço `169.254.x.x` pode indicar que o cliente não obteve resposta DHCP e utilizou APIPA.

## Riscos e boas práticas

- Autorizar apenas servidores DHCP legítimos;
- Usar DHCP snooping em switches geríveis quando apropriado;
- Evitar pools sobrepostos;
- Documentar reservas;
- Definir leases adequadas à frequência de mudança;
- Utilizar relay em redes separadas quando necessário.

## Mini exercício

Planeia um pool para 50 clientes numa rede `/24`, deixando endereços separados para gateway, switches, impressoras e servidores.

## Fonte normativa

- [IETF RFC 2131 — Dynamic Host Configuration Protocol](https://www.ietf.org/ietf-ftp/rfc/rfc2131.html)
