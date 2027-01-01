// Database schema. Tables are added milestone by milestone;
// see docs/roadmap.md.

import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm/sql";

// Identity tables. Shape required by the Better Auth Drizzle
// adapter; plural names and UUID keys match the rest of the schema.

// Users: one row per person, regardless of sign-in method.
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  timezone: text("timezone").notNull().default("America/Phoenix"), // Preferred timezone for display and new-event defaults.
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

// Sessions: signed-in devices, with origin recorded.
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (session) => [index("sessions_user_id_idx").on(session.userId)],
);

// Accounts: sign-in methods. One user may have several,
// linked by verified email.
export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      mode: "date",
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      mode: "date",
    }),
    scope: text("scope"),
    idToken: text("id_token"),
    password: text("password"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (account) => [
    uniqueIndex("accounts_provider_account_unique").on(
      account.providerId,
      account.accountId,
    ),
    index("accounts_user_id_idx").on(account.userId),
  ],
);

// Verifications: short-lived magic-link sign-in tokens.
export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (verification) => [
    index("verifications_identifier_idx").on(verification.identifier),
  ],
);

// Groups and memberships. A membership row is the access grant:
// no row, no visibility.

// Editing policy: who may change event details in this group.
//                 Group settings and memberships are always organizer-only.
export const editingPolicy = pgEnum("editing_policy", [
  "open",
  "organizer_only",
]);

// Groups: standing circles with recurring or occasional events.
export const groups = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  editingPolicy: editingPolicy("editing_policy").notNull().default("open"),
  timezone: text("timezone").notNull().default("America/Phoenix"),
  rolloverEnabled: boolean("rollover_enabled").notNull().default(false),
  rolloverIntervalMonths: integer("rollover_interval_months")
    .notNull()
    .default(1),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

// Membership Role: Organizers manage the group; members participate.
export const membershipRole = pgEnum("membership_role", [
  "organizer",
  "member",
]);

// Memberships: Each row represents a user's membership in a group, with a role and join date.
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: membershipRole("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { mode: "date" }).notNull().defaultNow(),
  },
  (membership) => [
    index("memberships_user_id_idx").on(membership.userId),
    uniqueIndex("memberships_group_id_user_id_idx").on(
      membership.groupId,
      membership.userId,
    ),
  ],
);

// Events: one gathering. A null group_id means a one-off event
// that belongs to no group.

// Event status: scheduled = upcoming, cancelled = called off, completed = finished.
export const eventStatus = pgEnum("event_status", [
  "scheduled",
  "cancelled",
  "completed",
]);

// Events table: host may be a member account or a plain name; null editing_policy inherits the group's policy.
export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").references(() => groups.id, {
      onDelete: "cascade",
    }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    title: text("title").notNull(),
    theme: text("theme"),
    notes: text("notes"),
    location: text("location"),
    hostUserId: uuid("host_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    hostName: text("host_name"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    timezone: text("timezone").notNull().default("America/Phoenix"),
    status: eventStatus("status").notNull().default("scheduled"),
    editingPolicy: editingPolicy("editing_policy"),
    guestRsvpAllowed: boolean("guest_rsvp_allowed").notNull().default(true),
    sourceEventId: uuid("source_event_id"),
    deleteAfter: timestamp("delete_after", { withTimezone: true }), // When a cancelled event should be hard-deleted; null = keep.
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (event) => [
    index("events_group_starts_idx").on(event.groupId, event.startsAt),
    index("events_starts_idx").on(event.startsAt),
  ],
);

// Participant role: organizers run the event; participants attend.
export const participantRole = pgEnum("participant_role", [
  "organizer",
  "participant",
]);

// Event participants: access grant for one gathering, created by
// redeeming an event invite. Separate from RSVP: access and
// response are different facts.

// Event participants table: who may see and join one event without belonging to its group.
export const eventParticipants = pgTable(
  "event_participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: participantRole("role").notNull().default("participant"),
    joinedAt: timestamp("joined_at", { mode: "date" }).notNull().defaultNow(),
  },
  (participant) => [
    uniqueIndex("event_participants_event_user_unique").on(
      participant.eventId,
      participant.userId,
    ),
    index("event_participants_user_id_idx").on(participant.userId),
  ],
);

// Edit grants: temporary edit access to one event, given by an
// organizer to a member/participant. Expired grants are ignored
// and cleaned up by the daily job.

// Edit grants table: one active grant per user per event.
export const editGrants = pgTable(
  "edit_grants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    grantedBy: uuid("granted_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (grant) => [
    uniqueIndex("edit_grants_event_user_unique").on(
      grant.eventId,
      grant.userId,
    ),
    index("edit_grants_user_id_idx").on(grant.userId),
  ],
);

// RSVPs and bring items. Each row belongs to either a signed-in
// user or a guest identified by a hashed manage-link token,
// never both, never neither.

// RSVP status: yes = coming, maybe = undecided, no = not coming.
export const rsvpStatus = pgEnum("rsvp_status", ["yes", "maybe", "no"]);

// RSVPs table: one response per person per event, with headcount.
export const rsvps = pgTable(
  "rsvps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    guestTokenHash: text("guest_token_hash"),
    status: rsvpStatus("status").notNull(),
    headcount: integer("headcount").notNull().default(1),
    note: text("note"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (rsvp) => [
    check(
      "rsvps_user_or_guest",
      sql`(${rsvp.userId} is null) <> (${rsvp.guestTokenHash} is null)`,
    ),
    uniqueIndex("rsvps_event_user_unique")
      .on(rsvp.eventId, rsvp.userId)
      .where(sql`${rsvp.userId} is not null`),
    uniqueIndex("rsvps_event_guest_unique")
      .on(rsvp.eventId, rsvp.guestTokenHash)
      .where(sql`${rsvp.guestTokenHash} is not null`),
    index("rsvps_event_id_idx").on(rsvp.eventId),
  ],
);

// Bring items table: the shared sign-up list for an event.
// A null claim means the item is still needed.
export const bringItems = pgTable(
  "bring_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    quantity: text("quantity"),
    sortOrder: integer("sort_order").notNull().default(0),
    suggested: boolean("suggested").notNull().default(false),
    claimedByUserId: uuid("claimed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    claimedByGuestName: text("claimed_by_guest_name"),
    claimedByGuestTokenHash: text("claimed_by_guest_token_hash"),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (item) => [
    check(
      "bring_items_single_claimant",
      sql`not (${item.claimedByUserId} is not null and ${item.claimedByGuestTokenHash} is not null)`,
    ),
    index("bring_items_event_id_idx").on(item.eventId),
  ],
);

// Invite links: one link joins either a group or a single event.
// Only the token hash is stored; regenerating replaces the row.

// Invite links table: shareable join links, revocable by deletion.
export const inviteLinks = pgTable(
  "invite_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").references(() => groups.id, {
      onDelete: "cascade",
    }),
    eventId: uuid("event_id").references(() => events.id, {
      onDelete: "cascade",
    }),
    tokenHash: text("token_hash").notNull().unique(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (link) => [
    check(
      "invite_links_single_target",
      sql`(${link.groupId} is null) <> (${link.eventId} is null)`,
    ),
    index("invite_links_group_id_idx").on(link.groupId),
    index("invite_links_event_id_idx").on(link.eventId),
  ],
);

// Theme ideas: group-private suggestions plus a built-in starter
// library. Past themes come from completed events, not this table.

// Theme ideas table: reusable dinner themes with suggested items.
export const themeIdeas = pgTable(
  "theme_ideas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").references(() => groups.id, {
      onDelete: "cascade",
    }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    season: text("season"),
    suggestedItems: jsonb("suggested_items")
      .$type<string[]>()
      .notNull()
      .default([]),
    isStarter: boolean("is_starter").notNull().default(false),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (idea) => [index("theme_ideas_group_id_idx").on(idea.groupId)],
);

// Theme votes table: one vote per user per idea.
export const themeVotes = pgTable(
  "theme_votes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    themeIdeaId: uuid("theme_idea_id")
      .notNull()
      .references(() => themeIdeas.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (vote) => [
    uniqueIndex("theme_votes_idea_user_unique").on(
      vote.themeIdeaId,
      vote.userId,
    ),
  ],
);

// Edit history: who changed what, for last-changed-by display
// and organizer undo.

// Edit history table: append-only log of event and group changes.
export const editHistory = pgTable(
  "edit_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id").references(() => events.id, {
      onDelete: "cascade",
    }),
    groupId: uuid("group_id").references(() => groups.id, {
      onDelete: "cascade",
    }),
    changedByUserId: uuid("changed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    changedByGuestName: text("changed_by_guest_name"),
    field: text("field").notNull(),
    oldValue: jsonb("old_value"),
    newValue: jsonb("new_value"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (entry) => [
    check(
      "edit_history_single_target",
      sql`(${entry.eventId} is null) <> (${entry.groupId} is null)`,
    ),
    index("edit_history_event_id_idx").on(entry.eventId),
    index("edit_history_group_id_idx").on(entry.groupId),
  ],
);

// Reminders: per-user channel and timing preferences, push
// subscriptions per device, and a send log that prevents
// duplicate reminders.

// Reminder preferences table: one row per user.
export const reminderPreferences = pgTable("reminder_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  emailEnabled: boolean("email_enabled").notNull().default(true),
  pushEnabled: boolean("push_enabled").notNull().default(true),
  daysBefore: jsonb("days_before").$type<number[]>().notNull().default([7, 1]),
  rsvpNudgesEnabled: boolean("rsvp_nudges_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

// Push subscriptions table: one row per browser/device opted in.
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    deviceLabel: text("device_label"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (subscription) => [
    index("push_subscriptions_user_id_idx").on(subscription.userId),
  ],
);

// Reminders:
//          kind: which reminder was sent.
export const reminderKind = pgEnum("reminder_kind", [
  "upcoming",
  "rsvp_nudge",
  "bring_signup",
  "bring_summary",
  "event_changed",
  "rsvp_changed",
]);
//          channel: how it was delivered.
export const reminderChannel = pgEnum("reminder_channel", ["email", "push"]);

// Reminder log table: one row per reminder sent, keyed to
// prevent the daily job from sending duplicates.
export const reminderLog = pgTable(
  "reminder_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    guestEmail: text("guest_email"),
    kind: reminderKind("kind").notNull(),
    channel: reminderChannel("channel").notNull(),
    dedupeKey: text("dedupe_key").notNull().unique(),
    sentAt: timestamp("sent_at", { mode: "date" }).notNull().defaultNow(),
  },
  (entry) => [index("reminder_log_event_id_idx").on(entry.eventId)],
);
