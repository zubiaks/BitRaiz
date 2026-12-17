---
id: article-redes-dns
title: DNS explicado
description: Compreende como nomes de domínio são convertidos em endereços IP, como funciona a cache e como diagnosticar falhas.
category: Redes
difficulty: Iniciação
tags: dns, resolução de nomes, internet, nslookup
publishedAt: 2026-12-03
updatedAt: 2026-12-08
author: Zubiaks
reviewer:
reviewedAt:
---

![Resolução de um nome DNS: cliente, resolvedor, raiz, TLD e autoritativo](/assets/wiki/redes/dns-resolucao.png)

## O problema que o DNS resolve

As pessoas preferem nomes como `example.com`; as redes usam endereços IP. O Domain Name System liga estes dois mundos.

Se precisares de rever como os dispositivos obtêm endereço IP, gateway e servidor DNS, vê [DHCP](/wiki/redes/dhcp). Para o contexto geral de redes, vê [Fundamentos de redes informáticas](/wiki/redes/fundamentos-de-redes).

## Participantes numa consulta

| Elemento              | Responsabilidade                |
| --------------------- | ------------------------------- |
| Cliente               | Pede a resolução de um nome     |
| Cache local           | Guarda respostas recentes       |
| Resolvedor recursivo  | Procura a resposta pelo cliente |
| Servidor raiz         | Indica o servidor do TLD        |
| Servidor TLD          | Indica o servidor autoritativo  |
| Servidor autoritativo | Fornece os registos do domínio  |

## Percurso de uma consulta

```text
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

As quatro etapas, em tabela:

|   # | Quem pergunta | A quem                   | O que recebe                        |
| --: | ------------- | ------------------------ | ----------------------------------- |
|   1 | Cliente       | Cache local              | A resposta, se ainda for válida     |
|   2 | Resolvedor    | Servidor raiz (`.`)      | Endereço do servidor do TLD         |
|   3 | Resolvedor    | Servidor do TLD (`.com`) | Endereço do autoritativo do domínio |
|   4 | Resolvedor    | Autoritativo             | O registo `A` com o TTL             |

O cliente nunca fala com a raiz nem com o TLD: quem faz o trabalho é o
**resolvedor recursivo** (o do router, do ISP ou o que configuraste).

## Tipos de registo comuns

| Tipo  | Utilização                          | Exemplo                             |
| ----- | ----------------------------------- | ----------------------------------- |
| A     | Nome para endereço IPv4             | `example.com → 93.184.216.34`       |
| AAAA  | Nome para endereço IPv6             | `example.com → 2606:2800:...`       |
| CNAME | Nome alternativo para outro nome    | `www → example.com`                 |
| MX    | Servidores de correio               | `example.com → https://example.com` |
| TXT   | Texto, validações e políticas       | SPF, DKIM, DMARC                    |
| NS    | Servidores autoritativos            | `example.com → ns1.exemplo`         |
| PTR   | Resolução inversa                   | `34.216.184.93 → example.com`       |
| CAA   | Que autoridades emitem certificados | `letsencrypt.org`                   |
| SRV   | Serviço e porta                     | `_sip._https://example.com`         |

Regras que evitam erros:

- Um `CNAME` não pode coexistir com outros registos no **mesmo nome** — por isso
  `example.com` costuma ter `A` e `www` ter o `CNAME`;
- `MX` aponta para um nome, nunca para um IP;
- O TTL de um `CNAME` não controla o TTL do destino.

## Cache e TTL

As respostas podem ser guardadas durante o valor TTL. Isto reduz latência e
consultas, mas também significa que uma alteração pode demorar a ser observada
por todos os resolvedores.

```text
alteras o registo às 10:00 (TTL 3600)
  ├─ 10:05  quem nunca consultou  → vê o valor novo
  ├─ 10:30  quem tem cache antiga → continua a ver o valor antigo
  └─ 11:00  todas as caches expiraram → valor novo em toda a parte
```

É isto que se chama "propagação" — não é uma difusão ativa, é a expiração
progressiva de caches. Uma dica prática: **baixa o TTL** para 300 s antes de uma
migração planeada, e volta a subi-lo depois.

| TTL típico     | Contexto                         |
| -------------- | -------------------------------- |
| 300 s (5 min)  | Serviços com mudanças frequentes |
| 3600 s (1 h)   | Uso geral                        |
| 86400 s (24 h) | Registos estáveis                |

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

| Comando                    | O que faz                      |
| -------------------------- | ------------------------------ |
| `nslookup <nome>`          | Consulta simples A/AAAA        |
| `nslookup -type=mx <nome>` | Consulta registos MX           |
| `dig +trace`               | Mostra o percurso desde a raiz |
| `ipconfig /flushdns`       | Limpa a cache local            |
| `ipconfig /displaydns`     | Mostra a cache atual           |

## Diagnóstico por etapas

|   # | Passo                            | Comando                        | O que conclui                   |
| --: | -------------------------------- | ------------------------------ | ------------------------------- |
|   1 | Confirmar conectividade IP       | `ping 1.1.1.1`                 | Se falhar, o problema não é DNS |
|   2 | Testar o nome                    | `nslookup example.com`         | Se falhar aqui, é resolução     |
|   3 | Comparar resolvedores            | `nslookup example.com 1.1.1.1` | Isola o resolvedor local        |
|   4 | Verificar registo e TTL          | `nslookup -type=<tipo>`        | Confirma o valor publicado      |
|   5 | Limpar a cache, se fizer sentido | `ipconfig /flushdns`           | Muda o resultado? Era cache     |
|   6 | Confirmar se é DNS ou HTTPS      | `curl -I https://<ip>`         | Separa nome de aplicação        |

```text
nome não resolve?
  ├─ IP direto responde → problema de DNS
  └─ IP direto também falha → problema de rede

nome resolve mas o site não abre?
  └─ DNS está bem: procurar HTTPS, proxy, firewall ou certificado
```

O passo 6 apanha o caso mais mal diagnosticado: um certificado inválido, um proxy
ou uma firewall de aplicação parecem "problemas de DNS" mas a resolução está
perfeita.

## Segurança

DNS tradicional não garante confidencialidade. DNSSEC ajuda a validar autenticidade de respostas, enquanto DNS over HTTPS e DNS over TLS protegem o transporte até ao resolvedor compatível. São objetivos diferentes.

| Mecanismo | Protege                         | Não protege             |
| --------- | ------------------------------- | ----------------------- |
| DNSSEC    | Autenticidade e integridade     | Confidencialidade       |
| DoH / DoT | Confidencialidade no transporte | Autenticidade da origem |
| Ambos     | Cobertura combinada             | Configuração do cliente |

## Erros comuns

| Erro                                 | Porque é errado                                      | Correção                              |
| ------------------------------------ | ---------------------------------------------------- | ------------------------------------- |
| Dizer que DNS "liga ao site"         | Só traduz nome em endereço; a ligação é outra camada | Descrever DNS como resolução de nomes |
| Alterar DNS para contornar políticas | Fuga a controlos da organização                      | Pedir exceção a quem administra       |
| Confundir propagação com cache       | Não há propagação: há expiração de TTL               | Baixar o TTL antes de uma mudança     |
| CNAME onde é exigido outro tipo      | O nome fica inválido para `A`, `MX` ou `TXT`         | Usar `A`/`AAAA` no ápice do domínio   |
| Esquecer MX, SPF, DKIM e DMARC       | O correio cai em spam ou é rejeitado                 | Publicar os quatro registos e testar  |

O último é o mais custoso: um domínio com site impecável e correio mal
configurado perde mensagens de clientes sem dar erro visível a ninguém.

## Mini exercício

Consulta três tipos de registo (`A`, `MX`, `NS`) para um domínio à tua escolha
com `nslookup` ou `dig`. Regista os resultados e o TTL de cada um. Depois compara
com uma consulta a um segundo resolvedor público (`1.1.1.1`, `8.8.8.8`) e
verifica se os valores coincidem.

```powershell
nslookup -type=NS example.com
nslookup -type=MX example.com
nslookup -type=MX example.com 1.1.1.1
```

Se os valores diferirem entre resolvedores, o mais provável é TTL em curso, não
erro de configuração. O laboratório com o passo a passo é o
[Laboratório Redes 002](/laboratorios/redes/laboratorio-002-dns-na-pratica).

## Fontes

- [Cloudflare Learning Center — What is DNS?](https://cloudflare.com)
- [Cloudflare Learning Center — DNS Server](https://cloudflare.com)
