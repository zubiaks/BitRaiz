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

| Etapa         | Exemplo              | Componentes envolvidos |
| ------------- | -------------------- | ---------------------- |
| Entrada       | Clicar com o rato    | Rato, USB, placa-mãe   |
| Processamento | Abrir uma aplicação  | CPU e RAM              |
| Armazenamento | Guardar um documento | SSD ou HDD             |
| Saída         | Mostrar a imagem     | GPU e ecrã             |

## Componentes principais

| Componente | Função                               | Analogia simples           | O que observar                          |
| ---------- | ------------------------------------ | -------------------------- | --------------------------------------- |
| CPU        | Executa instruções                   | Pessoa que realiza tarefas | Núcleos, frequência, geração            |
| RAM        | Mantém dados em uso                  | Mesa de trabalho           | Capacidade, velocidade, compatibilidade |
| SSD/HDD    | Guarda dados sem energia             | Arquivo                    | Capacidade, velocidade, estado de saúde |
| Placa-mãe  | Interliga componentes                | Rede de estradas           | Socket, chipset, ligações               |
| GPU        | Processa gráficos e cálculo paralelo | Oficina gráfica            | Memória de vídeo, consumo, finalidade   |
| Fonte      | Converte e distribui energia         | Quadro elétrico            | Potência, qualidade, eficiência         |

## O que acontece ao abrir o navegador?

|   # | Passo                        | Componente    | O que se observa                    |
| --: | ---------------------------- | ------------- | ----------------------------------- |
|   1 | Lê os ficheiros do programa  | SSD/HDD       | Disco a 100% nos primeiros segundos |
|   2 | Copia os dados para memória  | RAM           | Consumo de memória sobe             |
|   3 | Executa as instruções        | CPU           | Carga da CPU sobe e desce           |
|   4 | Compõe a imagem da interface | GPU           | Sem impacto no disco                |
|   5 | Contacta os servidores       | Placa de rede | Tráfego de rede                     |
|   6 | Mostra o resultado           | Ecrã          | —                                   |

Nenhum componente trabalha sozinho. O sistema é tão rápido como o **mais lento**
dos seus elos — o chamado _gargalo_ (bottleneck).

![O computador é tão rápido como o elo mais lento](/assets/wiki/hardware/gargalo.png)

| Sintoma                          | Gargalo provável  | Como confirmar                         |
| -------------------------------- | ----------------- | -------------------------------------- |
| Disco a 100%, tudo lento         | Armazenamento     | Gestor de Tarefas → Desempenho → Disco |
| Sistema a usar a página em disco | RAM insuficiente  | Memória "em uso" acima de ~85 %        |
| Uma aplicação lenta, o resto bem | CPU num só núcleo | Carga por núcleo                       |
| Jogos com poucos FPS e CPU baixa | GPU               | Utilização da GPU                      |
| Rede lenta só num dispositivo    | Placa ou Wi-Fi    | Teste por cabo                         |

## Para utilizadores não técnicos

Se o computador estiver lento, não significa automaticamente que "o processador
é fraco". Verifica primeiro:

| Verificação             | Onde                        | Sinal de problema                  |
| ----------------------- | --------------------------- | ---------------------------------- |
| Espaço livre no SSD     | Explorador de ficheiros     | Menos de 10–15 % livre             |
| Aplicações abertas      | Gestor de Tarefas           | Dezenas de separadores e programas |
| Utilização da RAM       | Gestor de Tarefas           | Perto de 100 % em uso              |
| Temperaturas            | Ferramenta do fabricante    | Ventoinha sempre no máximo         |
| Atualizações e malware  | Definições / antivírus      | Sistema sem atualizações há meses  |
| Estado do armazenamento | SMART / ferramenta do disco | Avisos de setores danificados      |

A ordem importa: espaço livre e RAM resolvem a maioria dos casos, e são
gratuitos. Comprar um processador novo raramente é a primeira resposta certa.

Para o contexto de software, vê [Introdução ao Linux](/wiki/linux/introducao-ao-linux) e [Fundamentos de redes informáticas](/wiki/redes/fundamentos-de-redes).

## Para técnicos

Um diagnóstico inicial deve separar CPU, memória, armazenamento, gráficos, rede e
alimentação — e medir, não adivinhar.

| Domínio          | Windows                          | Linux                           |
| ---------------- | -------------------------------- | ------------------------------- |
| CPU e processos  | Gestor de Tarefas, `Get-Process` | `top`, `htop`, `ps aux`         |
| Memória          | Gestor de Tarefas → Memória      | `free -h`                       |
| Armazenamento    | Gestor de Discos, SMART          | `lsblk`, `df -h`, `smartctl -a` |
| Gráficos         | Gestor de Tarefas → GPU          | `nvidia-smi`, `glxinfo`         |
| Rede             | Monitor de Recursos              | `ip -s link`, `ss -tulpn`       |
| Arranque e erros | Visualizador de Eventos          | `dmesg`, `journalctl -b`        |

`dmesg | grep -i error` no arranque apanha falhas de hardware que o sistema
esconde bem. `smartctl -a /dev/sda` mostra setores realocados — o indicador mais
fiável de um disco a caminho do fim.

## Erros comuns

| Erro                                    | Consequência                            | Prevenção                                       |
| --------------------------------------- | --------------------------------------- | ----------------------------------------------- |
| Comprar sem confirmar compatibilidade   | A peça não encaixa ou não arranca       | Verificar socket, tipo de RAM e versão da placa |
| Confundir armazenamento com RAM         | Compra a peça errada                    | RAM é volátil e rápida; SSD guarda              |
| Fonte de alimentação de baixa qualidade | Instabilidade e risco de danos          | Fonte certificada com margem de potência        |
| Limpar com o equipamento ligado         | Choque elétrico e danos                 | Desligar da corrente e descarregar estática     |
| Testar um disco sem cópia               | Perda dos dados que se queria recuperar | Copiar primeiro, testar depois                  |
| Ignorar a refrigeração                  | Throttling e envelhecimento precoce     | Limpar pó; verificar temperaturas               |

## Mini exercício

Abre o gestor de tarefas do teu sistema e identifica:

1. Modelo da CPU;
2. RAM instalada e utilizada;
3. Tipo de armazenamento;
4. Utilização da rede;
5. Processos que mais recursos consomem.

Regista numa tabela como esta, com os valores reais da tua máquina:

| Item                         | Valor observado | Está limitado? |
| ---------------------------- | --------------- | -------------- |
| CPU                          |                 |                |
| RAM instalada / em uso       |                 |                |
| Armazenamento (tipo e livre) |                 |                |
| Rede                         |                 |                |
| Processo com mais CPU        |                 |                |

Se o item mais carregado for sempre o mesmo, encontraste o gargalo.

## Perguntas frequentes

### Mais RAM torna sempre o computador mais rápido?

Só quando a RAM disponível é insuficiente. Se existe memória livre, adicionar
mais pode não alterar nada. O sinal de falta de RAM é o sistema a usar o disco
como memória (_swap_ / ficheiro de paginação), o que se sente como lentidão em
tudo.

### SSD e RAM são a mesma coisa?

Não. A RAM é rápida e volátil (perde-se ao desligar); o SSD guarda ficheiros sem
energia e é centenas de vezes mais lento que a RAM. Por isso um computador com
pouca RAM fica lento mesmo com um SSD rápido.

### Formatar o computador resolve lentidão?

Resolve software acumulado — malware, demasiados programas no arranque,
fragmentação de configurações. Não resolve falta de RAM, disco no fim da vida
nem sobreaquecimento: nesses casos, o problema volta em semanas.

## Fontes

- [Computer Basics — What is a Computer?](https://edu.gcfglobal.org/en/computerbasics/what-is-a-computer/1/)
- Documentação do fabricante dos componentes utilizados.
