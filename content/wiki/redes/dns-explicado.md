---
id: article-redes-dns
title: DNS explicado
description: Compreende como nomes de domínio são convertidos em endereços IP, como funciona a cache e como diagnosticar falhas.
category: Redes
difficulty: Iniciação
tags: dns, resolução de nomes, internet, nslookup
publishedAt: 2026-12-03
updatedAt: 2026-12-08
---

![Diagrama do processo de resolução DNS](/assets/wiki/dns-resolucao.png)

## O problema que o DNS resolve

As pessoas preferem nomes como `example.com`; as redes usam endereços IP. O Domain Name System liga estes dois mundos.

Se precisares de rever como os dispositivos obtêm endereço IP, gateway e servidor DNS, vê [DHCP](/wiki/redes/dhcp). Para o contexto geral de redes, vê [Fundamentos de redes informáticas](/wiki/redes/fundamentos-de-redes).

## Participantes numa consulta

| Elemento | Responsabilidade |
|---|---|
| Cliente | Pede a resolução de um nome |
| Cache local | Guarda respostas recentes |
| Resolvedor recursivo | Procura a resposta pelo cliente |
| Servidor raiz | Indica o servidor do TLD |
| Servidor TLD | Indica o servidor autoritativo |
| Servidor autoritativo | Fornece os registos do domínio |

## Percurso de uma consulta

```
[Cliente] ──1──► [Cache local]  (hit? devolve)
                     │ miss
                     ▼
                [Resolvedor recursivo]  ──2──► [Servidor raiz .]
                     │                            │ indica TLD .com
                     │◄───────────────────────────┘
                     │
                     ├──3──► [Servidor TLD .com]  → indica autoritativo
                     │◄─────┘
                     │
                     └──4──► [Servidor autoritativo example.com]
                                  │ devolve registo A
                     ◄────────────┘
                     │
                     └──► cliente recebe 93.184.216.34
```

## Tipos de registo comuns

| Tipo | Utilização | Exemplo |
|---|---|---|
| A | Nome para endereço IPv4 | `example.com → 93.184.216.34` |
| AAAA | Nome para endereço IPv6 | `example.com → 2606:2800:...` |
| CNAME | Nome alternativo para outro nome | `www → example.com` |
| MX | Servidores de correio | `example.com → mail.example.com` |
| TXT | Texto, validações e políticas | SPF, DKIM, DMARC |
| NS | Servidores autoritativos | `example.com → ns1.exemplo` |
| PTR | Resolução inversa | `34.216.184.93 → example.com` |

## Cache e TTL

As respostas podem ser guardadas durante o valor TTL. Isto reduz latência e consultas, mas também significa que uma alteração pode demorar a ser observada por todos os resolvedores.

| TTL típico | Contexto |
|---|---|
| 300 s (5 min) | Serviços com mudanças frequentes |
| 3600 s (1 h) | Uso geral |
| 86400 s (24 h) | Registos estáveis |

## Testes práticos

```powershell
nslookup example.com
nslookup -type=mx example.com
ipconfig /displaydns
ipconfig /flushdns
```

Em sistemas com ferramentas DNS:

```bash
dig example.com A
dig example.com MX
dig +trace example.com
```

| Comando | O que faz |
|---|---|
| `nslookup <nome>` | Consulta simples A/AAAA |
| `nslookup -type=mx <nome>` | Consulta registos MX |
| `dig +trace` | Mostra o percurso desde a raiz |
| `ipconfig /flushdns` | Limpa a cache local |
| `ipconfig /displaydns` | Mostra a cache atual |

## Diagnóstico por etapas

1. Confirmar conectividade IP com um endereço conhecido;
2. Testar o nome com `nslookup`;
3. Comparar resolvedores autorizados pela organização;
4. Verificar o registo e TTL;
5. Evitar limpar caches sem compreender o impacto;
6. Confirmar se o problema é DNS ou HTTPS/aplicação.

## Segurança

DNS tradicional não garante confidencialidade. DNSSEC ajuda a validar autenticidade de respostas, enquanto DNS over HTTPS e DNS over TLS protegem o transporte até ao resolvedor compatível. São objetivos diferentes.

| Mecanismo | Protege | Não protege |
|---|---|---|
| DNSSEC | Autenticidade e integridade | Confidencialidade |
| DoH / DoT | Confidencialidade no transporte | Autenticidade da origem |
| Ambos | Cobertura combinada | Configuração do cliente |

## Erros comuns

- Dizer que DNS "liga ao site"; DNS encontra o endereço;
- Alterar DNS para contornar políticas sem autorização;
- Confundir propagação com cache;
- Criar CNAME onde é exigido outro tipo de registo;
- Esquecer que email depende de MX, SPF, DKIM e DMARC.

## Mini exercício

Consulta três tipos de registo (`A`, `MX`, `NS`) para um domínio à tua escolha com `nslookup` ou `dig`. Regista os resultados e o TTL de cada um. Depois compara com uma consulta a um segundo resolvedor público (`1.1.1.1`, `8.8.8.8`) e verifica se os valores coincidem.

## Fontes

- [Cloudflare Learning Center — What is DNS?](https://www.cloudflare.com/learning/dns/what-is-dns/)
- [Cloudflare Learning Center — DNS Server](https://www.cloudflare.com/learning/dns/what-is-a-dns-server/)