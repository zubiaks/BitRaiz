# Utilização do CookieConsentBanner

Copiar os dois ficheiros para, por exemplo:

```text
src/components/cookies/
├── CookieConsentBanner.tsx
└── CookieConsentBanner.module.css
```

Adicionar o componente ao `app/layout.tsx`:

```tsx
import CookieConsentBanner from '@/components/cookies/CookieConsentBanner';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-PT">
      <body>
        {children}
        <CookieConsentBanner policyHref="/politica-de-cookies" />
      </body>
    </html>
  );
}
```

A rota `/politica-de-cookies` deve apresentar o conteúdo de `POLITICA-DE-COOKIES.md`.

## Ativar preferências opcionais

O componente publica o evento `camada-zero:cookie-consent` e define:

```text
<html data-cookie-preferences="allowed">
```

ou:

```text
<html data-cookie-preferences="denied">
```

Também pode receber uma função:

```tsx
<CookieConsentBanner
  policyHref="/politica-de-cookies"
  onConsentChange={(consent) => {
    console.info('Preferências autorizadas:', consent.preferences);
  }}
/>
```

Não carregar scripts opcionais antes de existir consentimento. A categoria de análise permanece desativada nesta primeira versão.
