# Kindle Letter

A calm morning paper on your Kindle, picked for you.

Kindle Letter builds a short, beautifully formatted daily EPUB and delivers it through Amazon's Send to Kindle email. You approve one personal sender address. The paper stays small on purpose: a reading budget, a front page, and a download link if the Kindle is offline.

This repository is proprietary. All rights reserved, Diego Leite.

## Vision

Read more. Scroll less. The product is the edition: masthead, numbered stories, clean text, takeaways, a QR code back to the original, and a hard cap so the backlog never grows. Kindle Letter is e-reader agnostic. Every edition can be downloaded for Kobo and other readers.

## Architecture

```
Browser / PWA
    │
    ▼
Next.js App Router  ── magic link session
    │
    ├── Postgres + pgvector (users, sources, editions, deliveries)
    ├── Pipeline
    │     collect RSS / HN / saved links / newsletters
    │     extract (Readability) → cluster → score + MMR → budget
    │     LLM pick when OPENAI_API_KEY is set, heuristics otherwise
    ├── EPUB builder (nav + NCX, grayscale images, QR codes)
    ├── Local disk or S3-compatible storage
    └── Email provider (console / Resend / SMTP)
              │
              ▼
     u-<id>@send.kindleletter.com  →  user's @kindle.com
```

A cron hits `/api/cron/tick` every 15 minutes. The worker fans out users whose local delivery window is open.

## Local setup

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). While `EMAIL_MODE=console`, the sign-in link is printed in the server log. For a local demo login, set `DEMO_MODE=true` and open `/api/auth/demo` during `pnpm dev`.

Generate a sample edition from public feeds:

```bash
pnpm edition:demo
```

The EPUB lands in `data/demo/kindle-letter-demo.epub`.

Without Docker, point `DATABASE_URL` at any Postgres 16 database with the `vector` extension.

## Environment

See `.env.example`. The pipeline runs with no AI key. Email stays on the console until Resend or SMTP is configured.

## Production, in one path

Recommended host: **Fly.io** (or Railway). Both give a long-running Node process, Postgres, and a cron machine. Vercel also works if Postgres and the 15-minute cron live elsewhere.

```bash
# after the app and Postgres exist
pnpm install
pnpm db:migrate
pnpm build
pnpm start
```

Required environment variables:

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Public URL, `https://kindleletter.com` |
| `DATABASE_URL` | Postgres 16 with `vector` |
| `AUTH_SECRET` | Session and feedback signatures |
| `CRON_SECRET` | Protects `/api/cron/tick` |
| `EMAIL_MODE` | `resend` or `smtp` |
| `EMAIL_FROM` | Fallback From header |
| `RESEND_API_KEY` or `SMTP_URL` | Outbound mail, including Send to Kindle |
| `SEND_DOMAIN` | `send.kindleletter.com` |
| `INBOUND_DOMAIN` | `in.kindleletter.com` |
| `OPENAI_API_KEY` | Optional. Without it, curation stays heuristic |
| `DEMO_MODE` | Leave unset in production |

Then:

1. Schedule `POST /api/cron/tick` every 15 minutes with `Authorization: Bearer $CRON_SECRET`.
2. Point inbound mail for `in.kindleletter.com` at `/api/inbound`.
3. Point bounce webhooks at `/api/webhooks/email`.

## Deploy

1. Provision Postgres with pgvector.
2. Set `APP_URL`, `AUTH_SECRET`, `CRON_SECRET`, `DATABASE_URL`.
3. Run `pnpm db:migrate` on release.
4. Schedule `POST /api/cron/tick` every 15 minutes with `Authorization: Bearer $CRON_SECRET`.
5. Point inbound email for `in.kindleletter.com` at `/api/inbound`.
6. Point bounce webhooks at `/api/webhooks/email`.

## DNS checklist for kindleletter.com

| Record | Name | Value |
| --- | --- | --- |
| A / CNAME | `kindleletter.com` and `www` | the app host |
| TXT | `send.kindleletter.com` | SPF including the email provider |
| CNAME | provider DKIM selectors on `send.kindleletter.com` | values from Resend, SES, or Postmark |
| TXT | `_dmarc.kindleletter.com` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@kindleletter.com` |
| MX | `in.kindleletter.com` | inbound provider for newsletters and saved mail |
| TXT | `in.kindleletter.com` | SPF for the inbound provider |

Each user gets `u-<id>@send.kindleletter.com`. They add that one address to Amazon's Approved Personal Document E-mail List.

## Copyright and Amazon

Full text is used only for sources the reader added. Discovered stories are summary + link + QR. Kindle Letter is not affiliated with Amazon. Kindle is a trademark of Amazon. Paid plans charge for curation and formatting, not delivery. Review Amazon's Send to Kindle terms and the Kindle trademark before selling this as a SaaS.

## Tests

```bash
pnpm test
pnpm typecheck
pnpm lint
```
