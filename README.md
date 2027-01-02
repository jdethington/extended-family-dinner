# Extended Family Dinner

A web application for planning recurring group meals and one-off gatherings.
A group sets the date, time, host, and location, collects RSVPs, and
coordinates a shared bring list.

The product is not built for a single family. Any group — an extended family,
a neighborhood, a club — can create its own space and run its own events
without administrator involvement. Groups and events are private and
invite-only.

**Live site:** https://extended-family-dinner.vercel.app/

**Status:** Milestones 1–4 complete (foundation, data model, authentication
and invites, groups and events). See the [roadmap](docs/roadmap.md) for milestones, product principles,
and the decision log, and the
[issues](https://github.com/jdethington/extended-family-dinner/issues) for milestone tracking.

## Technology

- [Next.js](https://nextjs.org) (App Router, TypeScript, Tailwind CSS),
  hosted on [Vercel](https://vercel.com)
- [Neon](https://neon.tech) Postgres, schema managed with
  [Drizzle ORM](https://orm.drizzle.team); see the
  [data model](docs/data-model.md)
- Progressive Web App (PWA): installable on phones, with an offline fallback
  page. Pages are never cached by the service worker, since they contain
  private group data.
- [Better Auth](https://www.better-auth.com) authentication: Google
  and email magic link, accounts linked by verified email
- [Brevo](https://www.brevo.com) transactional email (magic links;
  reminders in Milestone 7)

## Local development

Requirements: Node.js 22 or newer and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Configuration lives in `.env.local` (gitignored, never committed):

```text
DATABASE_URL=<Neon pooled connection string>
DATABASE_URL_UNPOOLED=<Neon direct connection string>
BETTER_AUTH_SECRET=<random secret, at least 32 characters>
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=<Google OAuth client ID>
GOOGLE_CLIENT_SECRET=<Google OAuth client secret>
BREVO_SMTP_LOGIN=<Brevo SMTP login>
BREVO_SMTP_KEY=<Brevo SMTP key>
EMAIL_FROM=<verified Brevo sender address>
```

On Vercel, the database variables are provisioned by the Neon integration;
the rest are set in project settings, with `BETTER_AUTH_URL` set to the
production address and a separate `BETTER_AUTH_SECRET`.

Production build:

```bash
npm run build
npm start
```

The service worker registers only in production builds, so PWA behavior
(installability, offline page) is tested against `npm start` or a deployed
preview, not the dev server.

## Project structure

```text
app/          Routes, layout, manifest, service worker registration
components/   Shared UI: header, footer, event form, install prompt, toasts
public/       Static assets: icons, offline page, service worker
docs/         Roadmap and design documents
lib/          Database schema and client, authentication, email, invite links
drizzle/      Generated SQL migrations
```

## Development workflow

Work proceeds in milestones from the roadmap. Each milestone is built on a
branch, verified locally, merged through a pull request after a preview
deployment check, and verified in production.
