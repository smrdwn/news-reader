# News Reader

A Flipboard-like news reader built with React + Vite and an Express proxy for TheNewsApi.

## How to Run

```bash
npm run server:install
npm run dev
```

Set `THENEWSAPI_TOKEN` in `.env` before running.
Never commit real tokens.

## Netlify

This project uses Netlify Functions for the proxy.
Set `THENEWSAPI_TOKEN` as an environment variable in Netlify.
