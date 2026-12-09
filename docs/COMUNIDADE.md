# Comunidade — como contribuir e como a plataforma se molda

**Última revisão:** 2026-12-09 · versão 0.6.0

A Camada Zero é estática: não há base de dados, não há contas, não há
sessões. Isso não impede a comunidade — obriga é a desenhá-la de outra forma.
Este documento explica o modelo escolhido, o que ele permite e onde é que
falha.

---

## 1. O modelo: contribuição sem conta

```
   Leitor                     Plataforma                  Mantenedor
     │                            │                          │
     │  /contribuir (form)        │                          │
     ├───────────────────────────>│  valida e responde       │
     │                            │                          │
     │  API /api/contribuicoes    │  → content/contribuicoes.json (dev)
     │                            │  → e-mail ao mantenedor (prod)
     │                            │                          │
     │                            │  revisão manual <────────┤
     │                            │                          │
     │                            │  status: Aceite          │
     │  /contribuir/mural  <──────┤  entra no próximo build  │
     │                            │                          │
```

**O que o leitor ganha:** um canal direto, sem registo, sem password, sem
recolha de dados de navegação.

**O que o mantenedor ganha:** controlo total sobre o que é publicado. Nada
aparece no mural sem passar por `status: "Aceite"` no ficheiro.

**O que se perde:** publicação instantânea. Entre o envio e a publicação há
uma revisão humana. Para uma plataforma técnica, isso é uma vantagem, não uma
limitação — é o que impede que a wiki se encha de desinformação.

---

## 2. Como uma contribuição entra no site

### 2.1 Em desenvolvimento

`app/api/contribuicoes/route.ts` escreve diretamente em
`content/contribuicoes.json`. O ficheiro tem esta forma:

```json
{
  "version": 1,
  "contributions": [
    {
      "id": "m5x2a1-9f3k2p",
      "type": "erro",
      "status": "Nova",
      "author": "Ana",
      "email": "ana@example.com",
      "target": "/wiki/linux/permissoes-linux",
      "title": "O comando chmod falha em WSL",
      "body": "Ao correr chmod 755 num ficheiro montado, o WSL devolve um erro.",
      "createdAt": "2026-12-09",
      "reviewedAt": ""
    }
  ]
}
```

### 2.2 Em produção (Vercel)

O sistema de ficheiros é **só de leitura** e não persiste entre invocações.
A rota devolve `persisted: false` e a mensagem diz ao utilizador para enviar
também por e-mail. **Isto é honesto, mas é feio.** Ver secção 5.

### 2.3 Revisão

Para aceitar uma contribuição, o mantenedor muda dois campos no ficheiro:

```diff
-  "status": "Nova",
+  "status": "Aceite",
-  "reviewedAt": ""
+  "reviewedAt": "2026-12-10"
```

Um `npm run check` e um `push` publicam-na no mural. Se a contribuição corrigir
um artigo, a correção faz-se no Markdown do artigo e o crédito vai na secção
**Fontes** ou no fim do texto.

### 2.4 Estados

| Estado      | Aparece no mural | Significado                                            |
| ----------- | ---------------- | ------------------------------------------------------ |
| `Nova`      | Não              | Recebida, ainda não lida                               |
| `Aceite`    | Sim              | Revista e publicada                                    |
| `Arquivada` | Não              | Fora de âmbito, duplicada ou sem informação suficiente |

Não existe estado público de rejeição. Quem contribuiu e deixou e-mail recebe
uma resposta; quem não deixou, não.

---

## 3. Regras de validação

Aplicadas em `lib/contributions.ts` **e** na rota da API, para que um pedido
forjado não contorne a interface:

| Campo    | Regra                                             |
| -------- | ------------------------------------------------- |
| `type`   | Um de `erro`, `sugestao`, `artigo`, `correcao`    |
| `title`  | 5 a 120 caracteres                                |
| `body`   | 20 a 4000 caracteres                              |
| `author` | Opcional, até 60 caracteres; vazio → «Anónimo»    |
| `email`  | Opcional, até 200 caracteres; **nunca publicado** |
| `target` | Opcional, até 200 caracteres                      |
| `status` | Um de `Nova`, `Aceite`, `Arquivada`               |

Entradas inválidas são **descartadas**, não corrigidas. Um ficheiro com uma
entrada malformada perde essa entrada e mantém as restantes.

### Proteções

- **Rate limit:** 3 envios por minuto por IP, em memória do processo. Não é à
  prova de reinícios, mas trava o abuso trivial.
- **Honeypot:** um campo `website` escondido fora do ecrã. Se vier preenchido,
  a resposta é `200 ok` sem guardar nada — o bot não aprende a contornar.
- **Validação de tipos:** tudo o que entra é `unknown` até passar por
  `normalise()`.

---

## 4. Privacidade

| Dado                  | Recolhido  | Guardado | Publicado    |
| --------------------- | ---------- | -------- | ------------ |
| Texto da contribuição | Sim        | Sim      | Só se aceite |
| Nome/alcunha          | Opcional   | Sim      | Só se aceite |
| E-mail                | Opcional   | Sim      | **Nunca**    |
| Endereço IP           | Em memória | Não      | Não          |
| Cookies               | Não        | Não      | Não          |

O IP só existe para o rate limit e é esquecido quando o processo termina.
Isto está alinhado com a
[Política de Privacidade](/politica-de-privacidade) e é a razão pela qual este
modelo dispensa o aviso de cookies na página de contribuição.

---

## 5. Porque é que não há base de dados (ainda)

Um fórum a sério precisa de:

1. **Autenticação** — e-mail + password, ou OAuth. Passa a haver credenciais
   a proteger.
2. **Base de dados** — para mensagens, perfis, notificações.
3. **Moderação** — alguém a ler todos os dias. Sem isto, o fórum enche-se de
   spam em semanas.
4. **RGPD a sério** — direito ao esquecimento, exportação de dados, registo de
   tratamento.

Cada um destes pontos é uma obrigação permanente, não uma funcionalidade. Um
fórum vazio é pior do que nenhum fórum: quem chega, não encontra resposta e não
volta — e o motor de busca registra isso.

**Decisão:** a comunidade entra sem contas, com revisão manual, e escala para
contas só quando houver um motivo que o justifique.

### A condição para mudar

| Sinal                   | Limiar                                        | O que destrava            |
| ----------------------- | --------------------------------------------- | ------------------------- |
| Perguntas repetidas     | A mesma pergunta 3× sem artigo que a responda | Artigos novos (não fórum) |
| Contribuições recebidas | 10 num mês                                    | Perfis de contribuidor    |
| Tráfego orgânico        | 2 000 visitas/mês                             | Discusão comunitária      |
| Tempo de moderação      | Alguém disponível 2 h/semana                  | Fórum                     |

Nenhum destes sinais tem data. São condições, não um roadmap.

---

## 6. O que continua por fazer

- **Persistência em produção** — hoje um envio feito no site público não fica
  guardado. Alternativas: (a) um serviço de formulários de terceiros, que
  introduz um subprocessador no RGPD; (b) uma base de dados leve (Vercel KV,
  Turso) — a primeira peça de infraestrutura com estado; (c) manter o e-mail
  como único canal e retirar o formulário da produção.
- **Notificação ao contribuidor** — hoje não há resposta automática.
- **Perfis de contribuidor** — só fazem sentido com contribuições regulares.
- **Página de erro dedicada** — a contribuição do tipo «erro» ainda não
  identifica automaticamente a página de origem.

---

## 7. Ficheiros

```
content/contribuicoes.json                  Registo (só revisão manual o edita)
lib/contributions.ts                        Validação, filtros, estatísticas
lib/contributions.test.ts                   11 testes
app/api/contribuicoes/route.ts              Recebe envios (POST)
app/contribuir/page.tsx                     Formulário e explicação
app/contribuir/mural/page.tsx               Contribuições aceites
components/community/ContributionForm.tsx   Formulário (client)
tests/stubs/server-only.ts                  Stub para o vitest
```
