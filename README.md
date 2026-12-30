# Extended Family Dinner

A web application for planning recurring group meals and one-off gatherings.
A group sets the date, time, host, and location, collects RSVPs, and
coordinates a shared bring list.

The product is not built for a single family. Any group — an extended family,
a neighborhood, a club — can create its own space and run its own events
without administrator involvement. Groups and events are private and
invite-only.

**Live site:** https://extended-family-dinner.vercel.app/

**Status:** Milestone 1 (foundation) complete. See the
[roadmap](docs/roadmap.md) for milestones, product principles, and the
decision log, and the
[issues](https://github.com/jdethington/extended-family-dinner/issues) for
milestone tracking.

## Technology

- [Next.js](https://nextjs.org) (App Router, TypeScript, Tailwind CSS),
  hosted on [Vercel](https://vercel.com)
- [Neon](https://neon.tech) Postgres, schema managed with
  [Drizzle ORM](https://orm.drizzle.team); see the
  [data model](docs/data-model.md)
- Progressive Web App (PWA): installable on phones, with an offline fallback
  page. Pages are never cached by the service worker, since they contain
  private group data.

## Local development

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Database-backed features require a Neon connection string in `.env.local`
(gitignored, never committed):

```text
DATABASE_URL=<Neon pooled connection string>
DATABASE_URL_UNPOOLED=<Neon direct connection string>
```

On Vercel, these variables are provisioned by the Neon integration.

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
public/       Static assets: icons, offline page, service worker
docs/         Roadmap and design documents
lib/          Database schema and client
drizzle/      Generated SQL migrations
```

## Development workflow

Work proceeds in milestones from the roadmap. Each milestone is built on a
branch, verified locally, merged through a pull request after a preview
deployment check, and verified in production.
