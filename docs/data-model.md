# Data Model

The database schema is defined in `lib/db/schema.ts` using Drizzle ORM
(Object-Relational Mapping) against Neon Postgres. That file is the source of
truth for columns and types; this document records the structure, the purpose
of each table, and the design rules behind them.

Schema changes are made by editing `lib/db/schema.ts`, generating a migration
with `npm run db:generate`, reviewing the generated SQL (Structured Query
Language), and applying it with `npm run db:migrate`. Applied migrations are
never edited or rewritten.

## Structure

```mermaid
erDiagram
    users ||--o{ accounts : "sign-in methods"
    users ||--o{ sessions : "signed-in devices"
    users ||--o{ memberships : "belongs to"
    groups ||--o{ memberships : "has members"
    groups ||--o{ events : "contains"
    events ||--o{ rsvps : "responses"
    events ||--o{ bring_items : "sign-up list"
    groups ||--o{ invite_links : "group invites"
    events ||--o{ invite_links : "event invites"
    groups ||--o{ theme_ideas : "suggestions"
    theme_ideas ||--o{ theme_votes : "votes"
    users ||--o{ theme_votes : "casts"
    events ||--o{ edit_history : "changes"
    groups ||--o{ edit_history : "changes"
    users ||--|| reminder_preferences : "settings"
    users ||--o{ push_subscriptions : "devices"
    events ||--o{ reminder_log : "sent reminders"
    events ||--o{ event_participants : "participants"
    users ||--o{ event_participants : "joins"
```

`verification_tokens` stands alone; it holds short-lived magic-link tokens
keyed by email address.

## Tables

### Identity

- **users** — one row per person, regardless of sign-in method. Email is
  unique; it is the account-linking key across sign-in methods.
- **accounts** — sign-in methods (Google, email magic link). One user may
  have several. Shape follows the Better Auth Drizzle adapter.
- **sessions** — signed-in devices.
- **verification_tokens** — short-lived magic-link sign-in tokens.

### Groups and events

- **groups** — standing circles with recurring or occasional events. Carries
  the group's editing policy, default timezone, and optional rollover
  settings.
- **memberships** — a user's membership in a group, with role (`organizer`
  or `member`). A membership row is the access grant: no row, no visibility.
- **events** — one gathering. A null `group_id` means a one-off event that
  belongs to no group; the same RSVP and bring-list
  machinery serves both. The host may be a member account or a plain name.
  A null editing policy inherits the group's policy.

### Participation

- **rsvps** — one response per person per event, with status (`yes`,
  `maybe`, `no`) and headcount. A response belongs to either a signed-in
  user or a guest, never both and never neither.
- **bring_items** — the shared sign-up list for an event. A null claim means
  the item is still needed. Quantity is free text ("2 dozen", "a large
  crockpot") because that is how sign-up lists are written.
- **event_participants** — access grant for one gathering, created by redeeming
  an event invite. Separate from RSVP: a participant may view and respond to the
  event without belonging to its group, and changing an RSVP never removes access.
- **invite_links** — shareable join links. One link joins either a group or
  a single event. Only the token hash is stored; regenerating a link
  replaces the row, which revokes the old link.

### Themes

- **theme_ideas** — reusable dinner themes with suggested bring items.
  Group ideas are private to the group. Rows with no group and the starter
  flag form the built-in starter library shown to every group. Past themes
  are derived from completed events, not stored separately.
- **theme_votes** — one vote per user per idea, enforced by a unique index.

### History and reminders

- **edit_history** — append-only log of event and group changes: field, old
  value, new value, and who changed it. Supports last-changed-by display and
  organizer undo.
- **reminder_preferences** — one row per user: email and push toggles,
  reminder timing in days before the event (default one week and one day),
  and RSVP-nudge opt-in.
- **push_subscriptions** — one row per browser or device opted in to web
  push: endpoint and encryption keys.
- **reminder_log** — one row per reminder sent. A unique dedupe key prevents
  the daily reminder job from sending duplicates.

## Design rules

- **Membership is the privacy boundary.** Groups and events are private and
  invite-only. Access checks resolve to membership rows (or an event invite
  for one-off guests), never to guessable identifiers. Primary keys are
  UUIDs (Universally Unique Identifiers).
- **User-or-guest identity.** RSVPs and bring-item claims belong to a
  signed-in user or to a guest identified by a hashed manage-link token.
  Check constraints enforce exactly one identity where required, and partial
  unique indexes enforce one RSVP per person per event.
- **Tokens are stored hashed.** Invite links and guest manage links carry
  the raw token; the database stores only its hash, so a database leak does
  not hand out working links.
- **Event times are instants plus a timezone.** Start and end times are
  stored with timezone as absolute instants. The event's timezone is stored
  beside them for display and for rollover, where "same time next month" is
  a wall-clock idea.
- **Enums for closed value sets.** Editing policy, membership role, event
  status, RSVP status, and reminder kind/channel are Postgres enums, so
  invalid values cannot be written. Open-ended values such as theme season
  stay free text.
- **Deletion behavior is deliberate.** Memberships, RSVPs, and similar
  dependent rows cascade with their group, event, or user. Rows that should
  survive account deletion — edit history, theme ideas, bring items — set
  the user reference to null instead. A group or event creator cannot be
  deleted until that ownership is handled.
- **No public data.** There is no public theme sharing, public group
  directory, or search surface. The starter theme library is seed data, not
  user content.
