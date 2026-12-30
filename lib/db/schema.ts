// Database schema. Tables are added milestone by milestone;
// see docs/roadmap.md.

import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  index,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Identity tables. Shape required by the Auth.js Drizzle adapter;
// see docs/roadmap.md

// Users: one row per person, regardless of sign-in method.
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

// Accounts: sign-in methods. One user may have several, linked by verified email.
export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type")
      .$type<"oauth" | "oidc" | "email" | "webauthn">()
      .notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ],
);

// Sessions: signed-in devices.
export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

// // Verification tokens: short-lived magic-link sign-in tokens.
export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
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
