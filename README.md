# Camada Zero

**Versão:** ver [`package.json`](./package.json) → `version`
**Mantenedor atual:** Zubiaks
**Idioma:** Português Europeu (pt-PT)

Plataforma comunitária modular de conhecimento informático. Wiki, recursos
verificados e laboratórios práticos — sem conta, sem bloqueios, ao teu ritmo.

---

## O que existe hoje

| Módulo | Rota | Estado |
|---|---|---|
| **Wiki** | `/wiki` | 15 artigos publicados, com pesquisa |
| **Recursos** | `/recursos` | 20 recursos verificados, com pesquisa |
| **Laboratórios** | `/laboratorios` | 11 laboratórios publicados (git, linux, redes) |
| **Projetos** | `/projetos` | Placeholder (`robots: noindex`) |
| **Legal** | `/regulamento`, `/codigo-de-conduta`, `/politica-de-privacidade`, `/politica-de-cookies` | 4 documentos |
| **Consentimento** | banner global | GA4 só após consentimento expresso |

**Ainda não existe:** fórum, autenticação, base de dados, mensagens privadas,
espaços privados, sistema de recompensas. Ver
[`ROADMAP.md`](./docs/ROADMAP.md) para quando entram.

---

## Início rápido

Requisitos:

- Node.js `>=20.9.0 <27` (ver `.nvmrc` para versão fixada)
- npm `>=10.0.0 <12`

```bash
node --version   # confirmar Node 20.9+
npm --version    # confirmar npm 10+
npm install
cp .env.example .env.local
npm run dev