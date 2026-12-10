# Jackz Live

A dark, live Roblox game statistics dashboard for testers.

## Run locally

Open `index.html` directly in a browser, or start a static server:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## How to use

Paste a Roblox game URL, a Universe ID, or a Place ID. The dashboard resolves the ID and fetches public live data from Roblox APIs every 30 seconds.

> Roblox public APIs must allow browser CORS requests. If direct access is blocked in a hosting environment, deploy with a small serverless proxy.
