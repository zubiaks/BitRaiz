---
id: article-redes-dns
title: DNS explicado
description: Compreende como nomes de domínio são convertidos em endereços IP, como funciona a cache e como diagnosticar falhas.
category: Redes
difficulty: Iniciação
tags: dns, resolução de nomes, internet, nslookup
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

![Diagrama do processo de resolução DNS](/assets/wiki/dns-resolucao.png)

## O problema que o DNS resolve

As pessoas preferem nomes como `example.com`; as redes usam endereços IP. O Domain Name System liga estes dois mundos.

## Participantes numa consulta

| Elemento | Responsabilidade |
|---|---|
| Cliente | Pede a resolução de um nome |
| Cache local | Guarda respostas recentes |
| Resolvedor recursivo | Procura a resposta pelo cliente |
| Servidor raiz | Indica o servidor do TLD |
| Servidor TLD | Indica o servidor autoritativo |
| Servidor autoritativo | Fornece os registos do domínio |

## Tipos de registo comuns

| Tipo | Utilização |
|---|---|
| A | Nome para endereço IPv4 |
| AAAA | Nome para endereço IPv6 |
| CNAME | Nome alternativo para outro nome |
| MX | Servidores de correio |
| TXT | Texto, validações e políticas |
| NS | Servidores autoritativos |
| PTR | Resolução inversa |

## Cache e TTL

As respostas podem ser guardadas durante o valor TTL. Isto reduz latência e consultas, mas também significa que uma alteração pode demorar a ser observada por todos os resolvedores.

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

## Diagnóstico por etapas

1. Confirmar conectividade IP com um endereço conhecido;
2. Testar o nome com `nslookup`;
3. Comparar resolvedores autorizados pela organização;
4. Verificar o registo e TTL;
5. Evitar limpar caches sem compreender o impacto;
6. Confirmar se o problema é DNS ou HTTPS/aplicação.

## Segurança

DNS tradicional não garante confidencialidade. DNSSEC ajuda a validar autenticidade de respostas, enquanto DNS over HTTPS e DNS over TLS protegem o transporte até ao resolvedor compatível. São objetivos diferentes.

## Erros comuns

- Dizer que DNS “liga ao site”; DNS encontra o endereço;
- Alterar DNS para contornar políticas sem autorização;
- Confundir propagação com cache;
- Criar CNAME onde é exigido outro tipo de registo;
- Esquecer que email depende de MX, SPF, DKIM e DMARC.

## Fontes

- [Cloudflare Learning Center — What is DNS?](https://www.cloudflare.com/learning/dns/what-is-dns/)
- [Cloudflare Learning Center — DNS Server](https://www.cloudflare.com/learning/dns/what-is-a-dns-server/)
