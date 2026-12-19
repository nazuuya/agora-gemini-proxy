# agora-gemini-proxy

Прокси к Gemini API через Vercel. Нужен потому, что Google блокирует запросы из России, а домен `*.workers.dev` у Cloudflare в свою очередь заблокирован.

Схема: Agora → `*.vercel.app` → Gemini API.

## Развёртывание

1. Зайти на [vercel.com](https://vercel.com) и войти через GitHub.
2. **Add New** → **Project** → выбрать репозиторий `agora-gemini-proxy` → **Import**.
3. Ничего не менять в настройках сборки (фреймворк: *Other*), нажать **Deploy**.
4. После деплоя открыть **Settings** → **Environment Variables** и добавить две переменные:

| Name | Value |
|---|---|
| `GEMINI_KEY` | ключ из Google AI Studio |
| `AGORA_SECRET` | любая длинная случайная строка |

Обе — для окружения **Production** (и Preview тоже, если нужно).

5. Перейти в **Deployments** → у последнего нажать **Redeploy**, чтобы переменные применились.

## Настройки клиента

```
URL:    https://<проект>.vercel.app/v1beta/openai
Модель: gemini-3.5-flash-lite
Ключ:   значение AGORA_SECRET
```

## Проверка

```bash
curl -s "https://<проект>.vercel.app/v1beta/models" \
  -H "x-agora-secret: <AGORA_SECRET>" | head -c 300
```

Без секрета должен вернуться `403 forbidden`.

## Это не VPN

Прокси только пересылает запросы к Gemini. Он не скрывает IP, не обходит блокировки сайтов и не работает как VPN. HTTPS-трафик других приложений через него не идёт.
