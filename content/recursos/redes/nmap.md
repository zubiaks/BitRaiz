---
title: Nmap
description: Ferramenta para descoberta de hosts, portas e serviços em redes com diagnóstico controlado.
category: Redes
license: Nmap Public Source License
platforms: Windows, macOS, Linux
website: https://nmap.org
difficulty: Intermédio
tags: redes, descoberta, portas, serviços, segurança
publishedAt: 2026-12-11
updatedAt: 2026-12-11
featured: false
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é?

O Nmap envia sondas controladas para descobrir dispositivos, identificar portas
abertas e reconhecer serviços. É utilizado por administradores e profissionais
de segurança para inventário e diagnóstico.

## Para quem é útil?

- Administradores que documentam redes autorizadas;
- Técnicos que confirmam serviços expostos;
- Estudantes que aprendem modelos de portas e protocolos;
- Equipas que verificam regras de firewall.

## Exemplos seguros

```bash
nmap -sn 192.168.1.0/24
nmap -sT -p 22,80,443 192.168.1.10
nmap -sV 192.168.1.10
```

Executa apenas em redes próprias ou com autorização escrita.

## Limitações

- Firewalls podem fazer portas parecerem fechadas;
- Deteção de versão é apenas inferência;
- Algumas sondas podem afetar equipamentos antigos;
- Um resultado de descoberta não prova vulnerabilidade;
- Sistemas podem bloquear ou alertar testes repetidos.

## Cuidados

- Confirmar alcance e janela de manutenção;
- Começar por varrimentos simples;
- Não usar scripts agressivos sem autorização;
- Não publicar resultados internos;
- Preferir varrimento TCP antes de técnicas avançadas.

## Alternativas

- `ping` e `traceroute` para alcance básico;
- Wireshark para observar comunicação;
- Scanners específicos de ativos ou vulnerabilidades;
- Inventário do switch ou controlador de rede.

## Website oficial

[https://nmap.org](https://nmap.org)
