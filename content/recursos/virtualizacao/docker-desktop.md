---
title: Docker Desktop
description: Ambiente para desenvolver e executar contentores com Docker Engine, Compose e ferramentas integradas.
category: Virtualização
license: Subscrição Docker; utilização gratuita condicionada pelos termos
platforms: Windows, macOS, Linux
website: https://www.docker.com/products/docker-desktop/
difficulty: Intermédio
tags: docker, contentores, desenvolvimento, devops
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Uma aplicação de ambiente de trabalho que instala e gere o **Docker Engine**
num computador com Windows ou macOS, com interface gráfica, linha de comandos e
uma VM Linux por baixo.

A parte que confunde: no Linux, os contentores correm diretamente sobre o
kernel. No Windows e no macOS, o Docker Desktop cria uma **máquina virtual
Linux** (WSL 2 no Windows) e corre os contentores lá dentro. É por isso que
precisa de recursos e por isso há uma camada de rede entre o teu sistema e os
contentores.

| Característica    | Valor                                                                          |
| ----------------- | ------------------------------------------------------------------------------ |
| Licença           | Docker Desktop: termos próprios (pago em empresas grandes); Engine: Apache-2.0 |
| Sistemas          | Windows, macOS, Linux                                                          |
| Backend           | WSL 2 (Windows), Virtualization.framework (macOS)                              |
| Inclui            | `docker`, `docker compose`, Kubernetes opcional                                |
| Interface         | Gráfica e linha de comandos                                                    |
| Limite de licença | Gratuito para uso pessoal, educação e empresas pequenas                        |

O ponto a confirmar antes de instalar numa empresa: **o Docker Desktop exige
licença paga** em organizações com mais de 250 funcionários ou mais de 10
milhões de dólares de receita anual.Facilita imagens, contentores, volumes, redes e ambientes locais reproduzíveis.

## Para quem é útil?

- **Quem desenvolve aplicações** que têm de correr igual em qualquer máquina;
- **Quem quer experimentar software** sem instalar dependências no sistema;
- **Quem trabalha com bases de dados e serviços** (Postgres, Redis) sem os
  instalar;
- **Equipas** que partilham um `docker-compose.yml` como ambiente de
  desenvolvimento.

Para produção, o Docker Desktop não é a ferramenta: usa-se o Docker Engine em
Linux, ou um orquestrador (Kubernetes, ECS).- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                 | Consequência prática                               |
| --------------------- | -------------------------------------------------- |
| Ambiente reprodutível | O mesmo `compose.yml` funciona na máquina de todos |
| Isolamento            | Uma dependência conflituosa não estraga o sistema  |
| Serviços descartáveis | Uma base de dados sobe e desce em segundos         |
| Interface e CLI       | Ver contentores e volumes sem decorar comandos     |
| Volumes               | Os dados persistem entre reinícios                 |
| Imagens oficiais      | Muitas ferramentas publicam imagens mantidas       | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Virtualização**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                    | O que acontece                                        | Como mitigar                                |
| ---------------------------- | ----------------------------------------------------- | ------------------------------------------- |
| Licença comercial            | Pago em empresas com mais de 250 funcionários         | Docker Engine, Rancher Desktop ou Podman    |
| Consumo de RAM               | A VM Linux reserva memória                            | Limitar em **Settings → Resources**         |
| Desempenho de ficheiros      | Ficheiros do host montados em contentores são lentos  | Manter o código dentro do WSL 2 no Windows  |
| Contentores não são máquinas | Um contentor partilha o kernel; não isola como uma VM | Não usar para executar código não confiável |
| `sudo` dentro do contentor   | Muitos Dockerfiles usam root por omissão              | `USER` não-root, `--cap-drop=all`           |
| Imagens de terceiros         | Uma imagem pode conter o que quiser                   | Preferir imagens oficiais, com digest fixo  |
| Volumes sem cópia            | `docker volume rm` apaga dados                        | Cópias de segurança dos volumes com dados   |

A confusão mais perigosa: **um contentor não é uma sandbox de segurança**. Código
malicioso num contentor com acesso ao socket do Docker controla a máquina.Confirma os termos para uso empresarial; não guardes segredos nas imagens e usa imagens confiáveis.

## Alternativas

| Alternativa                  | Quando faz sentido                              |
| ---------------------------- | ----------------------------------------------- |
| **Podman Desktop**           | Queres licença livre e _rootless_ por omissão   |
| **Rancher Desktop**          | Alternativa com Kubernetes incluído             |
| **Docker Engine em Linux**   | Servidor; sem interface gráfica                 |
| **WSL 2 direto**             | Só precisas de um Linux no Windows              |
| **Vagrant**                  | Precisas de máquinas virtuais completas         |
| **Dev Containers (VS Code)** | Ambiente de desenvolvimento isolado por projeto |

Se o requisito é «sem licença comercial», o Podman é o caminho mais direto e usa
os mesmos comandos na maioria dos casos.Podman Desktop, Rancher Desktop. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `docker.com/products/docker-desktop` — confirma primeiro a
licença para o teu contexto.

**Windows:** ativa o WSL 2 antes de instalar:

```powershell
wsl --install
wsl --set-default-version 2
```

**Verificar a instalação:**

```bash
docker --version
docker run --rm hello-world
docker compose version
```

**Configuração que evita problemas:**

1. **Settings → Resources**: limita CPUs e memória (por exemplo 4 CPUs, 8 GB);
2. **Settings → General**: ativa «Use the WSL 2 based engine»;
3. No Windows, guarda o código em `\\wsl$\Ubuntu\home\...` para desempenho de
   ficheiros;
4. **Settings → Docker Engine**: confirma que não expões o socket TCP.

**Boas práticas de segurança em contentores:**

```bash
docker run --rm --read-only --cap-drop=all imagem
docker scout quickview imagem:tag
```

O primeiro comando corre a imagem sem escrita no sistema de ficheiros e sem
capacidades extra; o segundo mostra vulnerabilidades conhecidas na imagem.

Segue o [Laboratório de instalação de software](/laboratorios/linux/laboratorio-005-instalacao-de-software)
para praticar gestão de pacotes antes de passar a contentores.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)
