# Google Analytics com consentimento — Setup

**Versão:** 2.0
**Última atualização:** 2026-12-08
**Responsável:** Zubiaks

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
