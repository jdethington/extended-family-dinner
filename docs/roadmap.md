# Extended Family Dinner — Roadmap

## Overview

Extended Family Dinner is a web application for planning recurring group
meals and one-off gatherings. A group sets the date, time, host, and
location, collects RSVPs, and coordinates a shared bring list.

The product is not built for a single family. Any group — an extended family,
a neighborhood, a club — can create its own space and run its own events
without administrator involvement. The first groups are monthly family
dinners; occasional gatherings and one-time parties are supported by the same
machinery.

Live site: https://extended-family-dinner.vercel.app/

## Product principles

1. **Self-service by default.** Account creation, group setup, joining, and
   member management require no administrator approval or manual provisioning.
   Ongoing operation does not depend on any one person.
2. **Private by default.** Groups and events are invite-only and are not
   publicly searchable. Dates, addresses, and member lists are visible only
   to members.
3. **Mobile-first and installable.** The application ships as a Progressive
   Web App (PWA) rather than native store apps.
4. **Low operating cost.** The service runs on free tiers. Features that
   introduce per-message or per-user costs are out of scope.
5. **No public user content.** Anything that would require moderation is out
   of scope; it conflicts with principle 1.

## Technology

- Next.js (App Router, TypeScript, Tailwind CSS), hosted on Vercel
- Neon Postgres with Drizzle ORM (Object-Relational Mapping); see docs/data-model.md
- Better Auth for authentication (Google and email magic link)
- No custom domain; the `*.vercel.app` address is canonical for now
- Public repository; secrets live in environment variables only

Development proceeds in milestones. Each milestone is built on a branch,
verified locally, merged through a pull request after a preview deployment
check, and verified in production. The live site is never left half-finished
between milestones.

## Milestones

| #   | Milestone                | Scope                                      | Status                     |
| --- | ------------------------ | ------------------------------------------ | -------------------------- |
| 1   | Foundation               | App scaffold, hosting, database, PWA shell | ✅ Complete (Dec 28, 2026) |
| 2   | Data model               | Schema, migrations, query layer            | ✅ Complete (Dec 30, 2026) |
| 3   | Authentication & invites | Google + magic-link sign-in, invite links  | ✅ Complete (Dec 31, 2026) |
| 4   | Groups & events          | Core planning features, install prompt     | ✅ Complete (Jan 1, 2027)  |
| 5   | Rollover & history       | Recurring events, cloning, past events     | Planned                    |
| 6   | Administration           | Members, co-organizers, edit history       | Planned                    |
| 7   | Reminders                | Calendar, email, push, nudges              | Planned                    |
| 8   | Theme ideas              | Suggestions, voting, past themes           | Planned                    |
| 9   | Polish & launch          | Landing page, design pass, privacy basics  | Planned                    |

### 1. Foundation ✅

Next.js application, public GitHub repository, Vercel deployment, Neon
database, and the PWA shell: web app manifest, icon set, layout metadata,
offline page, and service worker with production-only registration. Verified
with a local production build (manifest parses with no installability errors,
service worker activates, offline reload serves the offline page), merged via
pull request, and verified in production.

### 2. Data model ✅

Database schema designed before authentication code, so account tables fit
the same schema: users, groups, memberships with roles, events, guests,
RSVPs, bring items, invite links, edit history, theme ideas and votes, past
themes, reminder settings, and push subscriptions. Includes the query
approach and migration workflow.

Exit criteria: migrations run cleanly locally and on Vercel, and the schema
covers every decision in the decision log without requiring a redesign.

Completed Dec 30, 2026: sixteen-table schema, initial migration applied to
Neon and verified, design rules documented in docs/data-model.md.

### 3. Authentication and invites ✅

Google sign-in and email magic links, with account linking so the same
verified email address resolves to one account regardless of sign-in method.
Sign-in/sign-out pages and session handling. Invite links for groups (join
the whole group) and events (join one gathering), regenerable if leaked.

Exit criteria: a new user can sign in and join a group from an invite link
with no administrator action.

Completed Dec 31, 2026: Google and email magic-link sign-in via Better Auth
with account linking by verified email, invite-link creation and redemption
for groups and events, verified locally end to end including signed-out
invite redemption.

### 4. Groups and events ✅

Group and one-off event creation; event details (date/time, host, location,
theme, notes) with last-changed-by attribution; creator-chosen editing
permissions (open to members or organizer-only); RSVPs with headcount;
creator-chosen guest RSVP policy; bring list with add, claim, and release.

Includes the install prompt. Most users do not know a website can be
installed, so after joining a group or RSVPing, the application presents a
dismissible card explaining the benefit (home-screen icon, full-screen,
notifications). On Android and desktop Chromium the card offers a one-tap
install using the browser's install event. On iPhone and iPad, where no
install prompt exists, the card shows Share → Add to Home Screen
instructions. The card never appears when the application is already running
installed, and dismissal is remembered. A permanent install entry in
settings follows with the settings UI. Milestone 7 reuses this flow for
push notification opt-in, which requires installation on iPhone.

Exit criteria: a real group can run a real dinner end to end.

Completed Jan 1, 2027: group and one-off event creation, editing with
creator-chosen permissions and temporary editor grants in the schema,
cancellation with deletion timing, RSVPs with headcount, guest RSVP through
invite links with cookie and manage-link identity, bring list with claim
rules tied to RSVP status, and the install prompt. Verified locally end to
end, including signed-out guest flows in a private window.

### 5. Rollover and history

Optional monthly rollover for standing groups, event cloning for occasional
groups, past-event history, and converting a one-off event into a group.

Exit criteria: a monthly group needs no manual event creation; an occasional
group can schedule its next gathering in a few taps.

### 6. Administration

Member list, invite sharing, member removal, co-organizers, edit history
with undo, and event-link expiry.

Exit criteria: no group depends on a single person, including the site
operator.

### 7. Reminders

Three channels: add-to-calendar with a subscribable group calendar feed,
email, and web push. Default timing is one week before and the day before;
each user controls their own channels and timing. Reminder content splits by
response status: RSVP nudges for non-responders and maybes, bring-list
nudges listing unclaimed items for attendees who have not claimed anything,
claimed items listed in the day-before reminder, and an unclaimed-items
summary to the organizer. Date or location changes notify RSVP'd users
immediately. Delivery runs from a daily scheduled job, plus a monthly
keep-alive send for the email provider key (see decision log).

Exit criteria: reminders deliver on schedule for a real event and stop
correctly when a user changes their RSVP to no.

### 8. Theme ideas

Per-group ideas page: members suggest themes with a description, category,
and suggested bring items, and vote on them. A host can select an idea when
creating an event, filling the theme and seeding the bring list. Past themes
collect automatically from completed events, with search, use-again cloning,
and a warning when a theme was used recently. A built-in seasonal starter
library prevents an empty page for new groups. Ideas are group-private; there
is no public sharing.

Exit criteria: a host can select the next theme from the group's voted ideas.

### 9. Polish and launch readiness

Landing page and copy, final icon and design pass, accessibility and mobile
review, error pages, README with setup instructions, and privacy basics:
what data is stored, and account and group deletion. Final end-to-end test
with a fresh account.

Exit criteria: the site is ready to share beyond its first groups.

## Decision log

**Authentication: Google + email magic link, no passwords, via Better Auth.**
Passwords add reset flows and support burden for a non-technical audience.
Account linking by verified email is enabled so the two methods cannot create
duplicate accounts. Sign in with Apple was rejected: it requires a paid Apple
Developer membership, which conflicts with the low-cost principle. Auth.js was
the original library choice, and the Milestone 2 identity tables were shaped
for its adapter. At the start of Milestone 3 (Dec 30, 2026), a recheck found
Auth.js in maintenance mode — security fixes only, v5 still beta — maintained
by the Better Auth team, which recommends Better Auth for new projects. The
switch was made before any user accounts existed, when the cost was one schema
migration reshaping the identity tables. Better Auth provides a Drizzle adapter,
Google sign-in, and a magic-link plugin, so no product decision changed.

**Email: Brevo free plan, no custom domain.** Without a verified domain,
resend-style providers restrict sending to the account owner, which cannot
support magic links for other users. Brevo permits a single verified sender
on its free plan, with the sender rewritten to a Brevo domain and no
deliverability guarantee — an accepted tradeoff while the product has no
domain. The 300-email daily quota is shared between magic links and
reminders. Brevo deactivates keys after 90 days without a successful send;
regular reminder traffic plus a monthly automatic keep-alive send cover
quiet periods. Provider terms are rechecked at Milestone 3.

**Reminder email identity: host name with Reply-To.** Reminders display the
host's name and set Reply-To to the host's address, sent from the site's
provider address. Sending from each host's own mailbox was rejected: it
requires every organizer to grant mailbox send permission, triggers
sensitive-scope verification with Google, stores tokens for many accounts,
and puts hosts' account reputations at risk from spam complaints.

**No SMS reminders.** US application-to-person texting carries per-message
costs, a rented number, and A2P 10DLC brand/campaign registration, plus
phone-number collection and opt-in/STOP handling. In a self-service product,
those costs would be billed to the operator for strangers' groups. Calendar,
email, and push cover the need at no marginal cost.

**Two entry points: groups and one-off events.** Standing groups and single
gatherings share invite, RSVP, and bring-list machinery. Groups require no
fixed schedule, and a one-off event can become a group if it repeats.

**Creator-chosen policies.** Editing permissions (open vs organizer-only)
and guest RSVP (account required vs guest allowed) are set per group/event by
the creator, because a monthly family group and a one-time party have
opposite needs. Members can always RSVP and add or claim bring items.
Proposed defaults are listed under open decisions.

**unRSVP releases claimed items.** RSVP is changeable at any time
(yes/maybe/no plus headcount; guests use a personal manage link). Changing to
no stops that user's reminders, updates the calendar feed, notifies the
host, and returns claimed bring items to the unclaimed list so others can
take them. Re-joining claims items fresh; nothing is held.

**Theme ideas are group-private.** Public idea sharing would require
reporting and moderation tooling, violating the self-service principle. A
curated seasonal starter library provides the cold-start content instead.

**Service worker never caches pages.** Event pages contain private data;
cached copies could serve stale details or persist after sign-out.
Navigations are network-first with a self-contained offline fallback page.
Static assets rely on standard HTTP caching; icons are cache-first. Push
handling joins the same worker in Milestone 7.

**PWA instead of store apps.** One codebase, instant updates, invite links
that work without an app download, and no store fees or review delays. Store
apps also force Sign in with Apple alongside Google sign-in under App Store
guideline 4.8. The backend stays structured so a future native client can
reuse it.

**Data layer: Drizzle ORM.** Alternatives considered: Prisma and plain SQL
via the Neon serverless driver. Drizzle was selected for its TypeScript
schema, SQL-like query API, generated SQL migrations, and official adapters
for the authentication library. Previous projects used hand-written SQL
(`@vercel/postgres`, `@neondatabase/serverless`) and the raw MongoDB driver;
this project is the first use of an ORM, chosen deliberately as the schema
grows to roughly sixteen related tables.

## Non-goals

- Native App Store / Google Play applications (revisit only if the PWA proves
  insufficient)
- Custom domain (revisit if email deliverability or branding requires it)
- SMS reminders
- Public theme-idea sharing or any public user-generated content
- Public event discovery or search

## Open decisions

- Default editing policy: proposed open for groups, organizer-only for
  one-off events
- Default guest RSVP policy: proposed account-required for group events,
  guest-allowed for one-off events
- Rollover horizon and who may enable it (Milestone 5)
