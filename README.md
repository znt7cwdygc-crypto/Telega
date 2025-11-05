# Telegram Auth (Vercel API)

Minimal serverless endpoint: `/api/auth/telegram`

## Env vars (Vercel → Settings → Environment Variables)
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY` (service_role)
- `SUPABASE_JWT_SECRET` (Supabase Auth → JWT secret)
- `TG_BOT_TOKEN` (BotFather)

## Deploy
1) Push to GitHub
2) Import to Vercel → Deploy
3) Test:
```
POST https://<your-project>.vercel.app/api/auth/telegram
{ "initData": "<Telegram.WebApp.initData>" }
```
You will get `{ "access_token": "..." }` for Supabase REST.
