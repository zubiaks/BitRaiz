# Camada Zero

**Versão:** 0.1.3  
**Responsável:** Zubiaks

O **Camada Zero** é uma plataforma comunitária modular dedicada à informática. Esta primeira versão consolidada inclui a fundação Next.js, identidade inicial, documentação pública, consentimento de cookies e integração opcional com Google Analytics 4.

## Início rápido

```bash
node --version
npm --version
npm install
cp .env.example .env.local
npm run dev
```

Abrir `http://localhost:3000`.

## Regras de bom uso

- Não colocar palavras-passe, tokens, chaves ou credenciais no repositório.
- Trabalhar uma funcionalidade por módulo e por branch.
- Executar `npm run check` antes de integrar alterações.
- Não recolher dados nem ativar serviços opcionais antes de atualizar as políticas aplicáveis.
- Não expor nomes, rotas, ficheiros ou atividade de espaços privados.
- Manter português europeu em interface, documentação e commits.
- Descrever o motivo de cada alteração no commit e no `CHANGELOG.md`.

## Estrutura

- `app/`: rotas e composição visual.
- `components/`: componentes reutilizáveis separados por responsabilidade.
- `content/`: conteúdos editáveis sem alterar componentes.
- `docs/`: documentos legais, versões para fórum, planeamento e instruções técnicas.
- `lib/`: funções partilhadas sem interface.
- `types/`: tipos TypeScript comuns.
- `public/`: recursos públicos como ícones e imagens.

Consultar [`ESTRUTURA-DE-FICHEIROS.md`](docs/ESTRUTURA-DE-FICHEIROS.md) e [`ARQUITETURA.md`](docs/ARQUITETURA.md).

## Publicação recomendada

1. Criar primeiro o repositório no GitHub.
2. Fazer o primeiro commit local e enviar para a branch `main`.
3. Importar o repositório na Vercel.
4. Cada push futuro gera uma nova publicação; branches e pull requests geram pré-visualizações.
5. Só configurar Google Analytics depois de criar a propriedade GA4 e preencher as políticas.

## Estado da versão

Esta versão usa dependências estáveis atuais e é uma fundação pública rápida. Ainda não inclui fórum funcional, autenticação, base de dados, PM ou espaços privados. Esses módulos devem ser adicionados em fases separadas.


## Versões técnicas fixadas

- Node.js 24.14.0 LTS ou superior dentro das linhas LTS suportadas;
- npm 10.9.4;
- Next.js 16.4.6;
- React e React DOM 19.3.1;
- TypeScript 5.9.2;
- ESLint 9.39.4 com eslint-config-next 16.4.6.

As versões estão fixadas para produzir instalações reproduzíveis. Atualizações futuras devem ser feitas numa branch própria e validadas com `npm run check`.
