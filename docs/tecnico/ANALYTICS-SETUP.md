# Google Analytics com consentimento — Setup

**Versão:** 2.1
**Última atualização:** 2026-12-09
**Responsável:** Zubiaks

> **Configuração da conta Google (criar propriedade, definir a variável na
> Vercel, verificar o consentimento):** ver
> [`GUIA-GA4-E-SEARCH-CONSOLE.md`](./GUIA-GA4-E-SEARCH-CONSOLE.md). Este
> documento explica o código; o outro explica o processo.

---

## 1. Estado atual

Os componentes **já estão implementados** em `components/analytics/` e `components/cookies/`
e já estão integrados no `layout.tsx`. Este documento é uma referência de manutenção,
não um guia de instalação.

**Ficheiros existentes:**

```text
components/
├── analytics/
│   ├── AnalyticsConsentProvider.tsx   ← estado + orquestração
│   └── GoogleAnalytics.tsx            ← carregamento condicional do gtag.js
└── cookies/
    ├── CookieConsentBanner.tsx        ← UI do banner (renderizado por AnalyticsConsentProvider)
    └── CookieConsentBanner.module.css
```
