# AI Executive Manager

Luxury executive command center — Expo (React Native + Web) frontend + FastAPI backend.

**Wallet (crypto rail):** `0x64079288D2e7cF7376C5E621CcC265B69eb640fC` (Polygon · USDT)
**Payout / Support:** `moazvip43@gmail.com`

## Quick start

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env       # then fill in EMERGENT_LLM_KEY, STRIPE_API_KEY, …
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

You'll need a local MongoDB instance reachable at `MONGO_URL`.

### 2. Frontend (Expo)

```bash
cd frontend
yarn install
cp .env.example .env       # set EXPO_PUBLIC_BACKEND_URL to your backend host
npx expo start
```

Web is available at `http://localhost:8081`. Scan the QR with the Expo Go
app for iOS/Android, or run `npx expo run:ios` / `npx expo run:android`
for native builds (required for AdMob, TTS silent-mode override, and
WalletConnect deep links).

## Folder layout

```
backend/
  server.py            FastAPI app — auth, leads, tasks, premium (Stripe + Crypto)
  requirements.txt
  .env.example         Required environment variables

frontend/
  app/
    _layout.tsx        Root navigator + providers
    index.tsx          Welcome / landing screen
    auth.tsx           Sign in / Create account (email + Apple + Google)
    (tabs)/
      dashboard.tsx    Stats + Eisenhower grid + AdMob slot
      leads.tsx        AI Business Filtration (Gmail sync demo)
      matrix.tsx       Full Eisenhower matrix + voice-to-task
      voice.tsx        Smart TTS alarms in 5 languages
      settings.tsx     Language switcher + security posture
    lead/[id].tsx      Lead detail + Gemini counter-proposal
    checkout.tsx       Hybrid premium (Stripe + Polygon USDT)
  src/
    api.ts             Backend client + SecureStore session
    app-context.tsx    Session + i18n + premium state
    i18n.ts            5-language dictionary + RTL handling
    theme.ts           Brand tokens
    components/        AdBanner, AppButton, LeadCard, PulseDot, SparkleBurst, Toast
    utils/storage/     Cross-platform SecureStore wrapper
  package.json
  app.json
```

## Production checklist

Before you ship, fill these in `backend/.env`:

| Key | Where to get it |
|---|---|
| `EMERGENT_LLM_KEY` | Emergent dashboard → Universal Key |
| `STRIPE_API_KEY` | Stripe Dashboard → Developers → API keys (`sk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe Dashboard → Webhooks → register `/api/premium/stripe/webhook` |
| `WALLETCONNECT_PROJECT_ID` | https://cloud.walletconnect.com |

Notes:

- **Gmail sync** currently returns a curated demo dataset. To swap to real
  Gmail OAuth2, replace the body of `gmail_sync()` in `backend/server.py`
  with a Google OAuth2 + Gmail API client. The frontend already polls
  `/api/gmail/sync` so no UI changes are needed.
- **Polygon verify** currently flips premium deterministically. For
  production, replace `verify_payment()` in `backend/server.py` with an
  Alchemy/Infura `Transfer`-event watcher for ERC-20 transfers to
  `PREMIUM_WALLET_ADDRESS`.
- **AdMob native banner** mounts only in EAS builds (the placeholder you
  see in Expo Go is pixel-faithful but inert). Drop in
  `react-native-google-mobile-ads` and register the `<BannerAd>` inside
  `src/components/AdBanner.tsx`.

## License

Proprietary — © Moaz, 2026.
