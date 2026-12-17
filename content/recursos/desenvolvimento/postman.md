---
title: Postman
description: Plataforma e cliente para explorar, testar, documentar e automatizar APIs.
category: Desenvolvimento
license: Freemium; termos comerciais do fornecedor
platforms: Windows, macOS, Linux, Web
website: https://postman.com
difficulty: Intermédio
tags: api, http, testes, desenvolvimento
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é?

Uma aplicação para **testar e documentar APIs HTTP**. Em vez de escrever
`curl` no terminal e copiar a resposta, guardas pedidos com URL, cabeçalhos,
autenticação e corpo, organizas em coleções e repetes com um clique.

O que o distingue de um cliente HTTP simples: coleções partilháveis, variáveis
de ambiente (desenvolvimento, testes, produção), testes automáticos em
JavaScript, e geração de documentação a partir dos próprios pedidos.

| Característica    | Valor                                                                  |
| ----------------- | ---------------------------------------------------------------------- |
| Licença           | Freemium — plano gratuito com limites, termos comerciais do fornecedor |
| Sistemas          | Windows, macOS, Linux e web                                            |
| Protocolos        | HTTP/REST, GraphQL, gRPC, WebSocket                                    |
| Dados na nuvem    | Sim, por omissão — ver a limitação abaixo                              |
| Alternativa local | Insomnia, Bruno, HTTPie, `curl`                                        |

O ponto que mais importa: por omissão, o Postman **sincroniza as coleções para a
nuvem**. Num contexto profissional com dados de clientes, isso é uma decisão de
privacidade, não uma preferência de interface.

## Para quem é útil?

- **Quem desenvolve ou testa APIs** e precisa de repetir pedidos com
  autenticação;
- **Equipas** que partilham coleções como documentação viva da API;
- **Quem faz QA** e quer uma bateria de pedidos com asserções;
- **Quem aprende HTTP**: ver o pedido cru e a resposta lado a lado ensina mais do
  que ler a especificação.

Para um único pedido pontual, `curl` é mais rápido. O Postman compensa quando o
mesmo pedido é repetido, partilhado ou testado.

## Pontos fortes

| Ponto                    | Consequência prática                                   |
| ------------------------ | ------------------------------------------------------ |
| Coleções reutilizáveis   | O mesmo pedido com outro ambiente, sem reescrever      |
| Variáveis de ambiente    | Trocar `localhost` por produção sem editar cada pedido |
| Testes automáticos       | Asserções em JavaScript correm a cada pedido           |
| Documentação gerada      | A coleção _é_ a documentação da API                    |
| Suporte a gRPC e GraphQL | Não obriga a ferramentas diferentes por protocolo      |

## Cuidados e limitações

| Limitação                          | O que acontece                                                             | Como mitigar                                                    |
| ---------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Sincronização na nuvem por omissão | Coleções com tokens e dados de clientes ficam nos servidores do fornecedor | Desativar a sincronização e usar espaços de trabalho locais     |
| Plano gratuito limitado            | Limites de pedidos e de colaboradores                                      | Avaliar antes de recomendar à equipa                            |
| Pesado                             | Consome memória considerável, sobretudo em Linux                           | Alternativas mais leves para uso simples                        |
| Segredos nas coleções              | Tokens guardados em texto nas variáveis                                    | Usar variáveis de ambiente e não exportar coleções com segredos |
| Ficheiros de exportação            | Um JSON exportado pode conter credenciais                                  | Revisão antes de partilhar; nunca commitar no Git               |

Antes de colar um token de produção numa coleção, pergunta: **esta coleção vai
para a nuvem?** Por omissão, sim.

## Alternativas

| Alternativa                  | Quando faz sentido                                          |
| ---------------------------- | ----------------------------------------------------------- |
| **Bruno**                    | Coleções guardadas em ficheiros locais, versionáveis no Git |
| **Insomnia**                 | Interface mais simples; também tem versão local             |
| **HTTPie**                   | CLI legível, boa para aprender e para scripts               |
| **`curl`**                   | Já está em qualquer sistema; ideal para automatizar         |
| **Thunder Client (VS Code)** | Testar sem sair do editor                                   |

Se o requisito é "as coleções não saem da minha máquina", o Bruno é hoje a
escolha mais direta.

## Instalação segura

**Instalação:** descarrega de `https://postman.com` ou, em Linux, usa o
pacote oficial. Evita repositórios de terceiros — o Postman tem acesso a todas
as APIs com que trabalhas.

Primeiros passos:

1. Cria uma conta **ou** escolhe trabalhar sem conta (espaço local);
2. **Settings → Data** → desativa a sincronização se os pedidos tiverem dados
   reais;
3. Cria uma coleção por API, não uma por pessoa;
4. Guarda os segredos em **variáveis de ambiente**, nunca no corpo do pedido.

Verificar que os dados não saem da máquina: depois de criar uma coleção, ela não
deve aparecer em `web.postman.co`.

## Website oficial

[https://postman.com](https://postman.com)
