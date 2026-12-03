# Google Analytics com consentimento

## 1. Variável de ambiente

Criar `.env.local`:

```env
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

Substituir pelo ID de medição GA4 real.

## 2. Instalação

Colocar na mesma pasta:

```text
src/components/cookies/
├── AnalyticsConsentProvider.tsx
├── CookieConsentBanner.tsx
├── CookieConsentBanner.module.css
└── GoogleAnalytics.tsx
```

No `app/layout.tsx`:

```tsx
import AnalyticsConsentProvider from '@/components/cookies/AnalyticsConsentProvider';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-PT">
      <body>
        {children}
        <AnalyticsConsentProvider />
      </body>
    </html>
  );
}
```

## Comportamento

- O Google Analytics não é carregado antes do consentimento.
- `Recusar opcionais` desativa preferências e análise.
- `Aceitar opcionais` ativa preferências e análise.
- `Personalizar` permite escolher cada categoria.
- Publicidade, Google Signals e personalização de anúncios permanecem desativados.
- Ao retirar o consentimento, o componente deixa de carregar Analytics e tenta eliminar os cookies `_ga` associados ao domínio atual.

## Verificação

1. Abrir o site numa janela privada.
2. Antes de aceitar, confirmar em DevTools > Network que não existem pedidos a `googletagmanager.com` ou `google-analytics.com`.
3. Aceitar análise e confirmar o carregamento de `gtag/js`.
4. Confirmar no DebugView do GA4.
5. Retirar o consentimento em `Definições de cookies` e confirmar que novos eventos deixam de ser enviados.
