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

Open [http://localhost:3000](http://localhost:3000). Magic links are printed on the login screen while `EMAIL_MODE=console`. Demo login: `/api/auth/demo`.

Generate a sample edition from public feeds:

```bash
pnpm edition:demo
```

The EPUB lands in `data/demo/kindle-letter-demo.epub`.

Without Docker, point `DATABASE_URL` at any Postgres 16 database with the `vector` extension.

## Environment

See `.env.example`. The pipeline runs with no AI key. Email stays on the console until Resend or SMTP is configured.

## Deploy

1. Provision Postgres with pgvector.
2. Set `APP_URL`, `AUTH_SECRET`, `CRON_SECRET`, `DATABASE_URL`.
3. Run `pnpm db:migrate` on release.
4. Schedule `POST /api/cron/tick` every 15 minutes with `Authorization: Bearer $CRON_SECRET`.
5. Point inbound email for `in.kindleletter.com` at `/api/inbound`.
6. Point bounce webhooks at `/api/webhooks/email`.

## DNS checklist for kindleletter.com

- `kindleletter.com` and `www` → the app
- `send.kindleletter.com` → sending domain
- `in.kindleletter.com` → inbound MX for newsletters and saved mail
- SPF for the sending domain, including the email provider
- DKIM keys from the provider
- DMARC (`p=quarantine` once mail is verified)
- Separate bounce / complaint handling

Each user gets `u-<id>@send.kindleletter.com`. They add that one address to Amazon's Approved Personal Document E-mail List.

## Copyright and Amazon

Full text is used only for sources the reader added. Discovered stories are summary + link + QR. Kindle Letter is not affiliated with Amazon. Kindle is a trademark of Amazon. Paid plans charge for curation and formatting, not delivery. Review Amazon's Send to Kindle terms and the Kindle trademark before selling this as a SaaS.

## Tests

```bash
pnpm test
pnpm typecheck
pnpm lint
```
