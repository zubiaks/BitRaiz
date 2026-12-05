---
id: lab-redes-001

title: Identificar a configuração IPv4

description: Descobrir endereçamento IP, gateway e DNS do computador.

category: Redes

difficulty: Iniciação

estimatedTime: 30

status: Publicado

tags:
  - ipv4
  - redes
  - diagnostico

relatedArticles:
  - article-redes-fundamentos
  - article-ipv4

relatedResources:
  - resource-wireshark

publishedAt: 2026-12-04

updatedAt: 2026-12-04
---

# Identificar a configuração IPv4

## Objetivo

Aprender a:

- Identificar endereço IPv4;
- Descobrir gateway;
- Identificar DNS;
- Testar conectividade.

---

## Cenário

Um utilizador não consegue aceder à Internet e precisas de verificar a configuração da rede.

---

## Pré-requisitos

- Ligação de rede ativa;
- Windows ou Linux.

---

## Passo 1

Mostrar configuração.

### Windows

```powershell
ipconfig /all
```

### Linux

```bash
ip address
```

---

## Passo 2

Identificar:

- Endereço IPv4;
- Gateway;
- DNS.

Registar os valores encontrados.

---

## Passo 3

Testar gateway.

```powershell
ping GATEWAY
```

Exemplo:

```powershell
ping 192.168.1.1
```

---

## Passo 4

Testar Internet.

```powershell
ping 1.1.1.1
```

---

## Passo 5

Testar DNS.

```powershell
nslookup example.com
```

---

## Validação Final

- [ ] IPv4 identificado
- [ ] Gateway identificado
- [ ] DNS identificado
- [ ] Ping ao gateway funcional
- [ ] Ping à Internet funcional
- [ ] DNS funcional

---

## Problemas Comuns

### Gateway inacessível

Verificar Wi‑Fi ou cabo.

### DNS falha

Testar:

```powershell
nslookup google.com 1.1.1.1
```

---

## O Que Aprendeste

- Diagnóstico básico de redes;
- Endereçamento IPv4;
- Gateway;
- DNS.

---

## Artigos Relacionados

- Fundamentos de Redes
- IPv4 Explicado
- DNS Explicado

---

## Próximo Laboratório

Lab Redes 002 — DNS na prática