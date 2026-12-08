---
id: article-hardware-como-funciona
title: Como funciona um computador
description: Percebe como CPU, RAM, armazenamento, placa-mãe e periféricos trabalham em conjunto, com exemplos úteis para qualquer pessoa.
category: Hardware
difficulty: Iniciação
tags: computador, cpu, ram, ssd, hardware
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

![Diagrama dos componentes e do fluxo de dados num computador](/assets/wiki/computador-componentes.png)

## Visão rápida

Um computador recebe dados, processa-os, guarda-os e apresenta resultados. Essa ideia aplica-se a um computador de secretária, portátil, consola, smartphone ou servidor. A diferença está na potência, dimensão e finalidade dos componentes.

| Etapa | Exemplo | Componentes envolvidos |
|---|---|---|
| Entrada | Clicar com o rato | Rato, USB, placa-mãe |
| Processamento | Abrir uma aplicação | CPU e RAM |
| Armazenamento | Guardar um documento | SSD ou HDD |
| Saída | Mostrar a imagem | GPU e ecrã |

## Componentes principais

| Componente | Função | Analogia simples | O que observar |
|---|---|---|---|
| CPU | Executa instruções | Pessoa que realiza tarefas | Núcleos, frequência, geração |
| RAM | Mantém dados em uso | Mesa de trabalho | Capacidade, velocidade, compatibilidade |
| SSD/HDD | Guarda dados sem energia | Arquivo | Capacidade, velocidade, estado de saúde |
| Placa-mãe | Interliga componentes | Rede de estradas | Socket, chipset, ligações |
| GPU | Processa gráficos e cálculo paralelo | Oficina gráfica | Memória de vídeo, consumo, finalidade |
| Fonte | Converte e distribui energia | Quadro elétrico | Potência, qualidade, eficiência |

## O que acontece ao abrir o navegador?

1. O sistema lê ficheiros do SSD.
2. Os dados necessários são colocados na RAM.
3. A CPU executa as instruções do programa.
4. A GPU prepara a imagem da interface.
5. A placa de rede envia e recebe dados da Internet.
6. O ecrã apresenta o resultado.

Nenhum componente trabalha sozinho. Um processador rápido pode ficar limitado por pouca RAM, armazenamento lento ou refrigeração inadequada.

## Para utilizadores não técnicos

Se o computador estiver lento, não significa automaticamente que “o processador é fraco”. Verifica primeiro:

- Espaço livre no SSD;
- Quantidade de aplicações abertas;
- Utilização da RAM;
- Temperaturas;
- Atualizações e malware;
- Estado do armazenamento.

Para o contexto de software, vê [Introdução ao Linux](/wiki/linux/introducao-ao-linux) e [Fundamentos de redes informáticas](/wiki/redes/fundamentos-de-redes).

## Para técnicos

Um diagnóstico inicial deve separar CPU, memória, armazenamento, gráficos, rede e alimentação. No Windows, o Gestor de Tarefas ajuda a observar carga e memória; em Linux, `top`, `free -h`, `lsblk` e `dmesg` fornecem informação útil.

## Erros comuns

- Comprar componentes sem confirmar compatibilidade com a placa-mãe;
- Confundir armazenamento com memória RAM;
- Usar uma fonte de alimentação de baixa qualidade;
- Limpar componentes com o equipamento ligado;
- Ignorar cópias de segurança antes de testar um disco com problemas.

## Mini exercício

Abre o gestor de tarefas do teu sistema e identifica:

1. Modelo da CPU;
2. RAM instalada e utilizada;
3. Tipo de armazenamento;
4. Utilização da rede;
5. Processos que mais recursos consomem.

## Perguntas frequentes

### Mais RAM torna sempre o computador mais rápido?
Só quando a RAM disponível é insuficiente. Se existe memória livre, adicionar mais pode não alterar o desempenho.

### SSD e RAM são a mesma coisa?
Não. A RAM é rápida e temporária; o SSD guarda ficheiros mesmo sem energia.

## Fontes

- [Computer Basics — What is a Computer?](https://edu.gcfglobal.org/en/computerbasics/what-is-a-computer/1/)
- Documentação do fabricante dos componentes utilizados.
