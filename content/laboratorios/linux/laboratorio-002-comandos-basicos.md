---
id: lab-linux-002

title: Primeiros comandos Linux

description: Aprender a navegar no sistema de ficheiros e executar comandos essenciais.

category: Linux

difficulty: Iniciação

estimatedTime: 45

status: Publicado

tags:
  - linux
  - terminal
  - bash

relatedArticles:
  - article-linux-introducao
  - article-linux-comandos

relatedResources:
  - resource-ubuntu

prerequisites:
  - lab-linux-001

publishedAt: 2026-12-04

updatedAt: 2026-12-04
---

# Primeiros comandos Linux

## Objetivo

Aprender a utilizar o terminal Linux para:

- Identificar utilizadores;
- Navegar pelo sistema;
- Criar ficheiros e diretórios;
- Consultar informação do sistema.

---

## Cenário

Depois de instalar uma máquina virtual Linux, é necessário aprender a trabalhar através do terminal.

---

## Pré-requisitos

- Laboratório Linux 001 concluído;
- Ubuntu instalado;
- Acesso ao terminal.

---

## Recursos necessários

### Sistema

- Ubuntu Desktop

---

## Passo 1

Descobrir o utilizador atual.

```bash
whoami
```

### Resultado esperado

```text
nome-utilizador
```

---

## Passo 2

Descobrir a pasta atual.

```bash
pwd
```

### Resultado esperado

```text
/home/utilizador
```

---

## Passo 3

Listar ficheiros.

```bash
ls
```

Depois:

```bash
ls -la
```

---

## Passo 4

Criar uma pasta.

```bash
mkdir laboratorio2
```

Verificar:

```bash
ls
```

---

## Passo 5

Entrar na pasta.

```bash
cd laboratorio2
```

Verificar:

```bash
pwd
```

---

## Passo 6

Criar um ficheiro.

```bash
touch notas.txt
```

Verificar:

```bash
ls
```

---

## Passo 7

Escrever conteúdo.

```bash
echo "Camada Zero" > notas.txt
```

Ler:

```bash
cat notas.txt
```

---

## Validação Final

- [ ] Comando `whoami` executado
- [ ] Comando `pwd` executado
- [ ] Pasta `laboratorio2` criada
- [ ] Ficheiro `notas.txt` criado
- [ ] Conteúdo apresentado através de `cat`

---

## Problemas Comuns

### Comando não encontrado

Verificar escrita correta do comando.

### Diretório inexistente

Confirmar o nome da pasta com:

```bash
ls
```

---

## O Que Aprendeste

- Navegação em Linux;
- Gestão básica de ficheiros;
- Utilização do terminal;
- Estrutura de diretórios.

---

## Artigos Relacionados

- Introdução ao Linux
- Comandos Essenciais Linux

---

## Próximo Laboratório

Lab Linux 003 — Permissões e Utilizadores