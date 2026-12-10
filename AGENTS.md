# Agent notes — Viable Footwear

## Production is Contabo VPS — not Vercel

- Live site: **https://viable.fashion** on a **Contabo VPS** (Caddy + systemd `viable-web.service`).
- Deploy: push `main` to GitHub, then on the server run `sudo bash scripts/deploy-vps.sh` (or SSH from a machine that has `VPS_HOST` / `VPS_USER` / `VPS_PASSWORD` in gitignored `.env.local`).
- There is **no** Vercel production host. Do not run `vercel deploy`, open Vercel MCP deploys, or treat `.vercel` / `vercel.json` as the source of truth.
- Secrets and SSH details live only in gitignored `.env` / `.env.local` / `docs/ops.local.md`.
