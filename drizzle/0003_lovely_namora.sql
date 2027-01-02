CREATE TYPE "public"."participant_role" AS ENUM('organizer', 'participant');--> statement-breakpoint
CREATE TABLE "edit_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"granted_by" uuid NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "events" ALTER COLUMN "guest_rsvp_allowed" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "event_participants" ADD COLUMN "role" "participant_role" DEFAULT 'participant' NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "delete_after" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "timezone" text DEFAULT 'America/Phoenix' NOT NULL;--> statement-breakpoint
ALTER TABLE "edit_grants" ADD CONSTRAINT "edit_grants_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "edit_grants" ADD CONSTRAINT "edit_grants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "edit_grants" ADD CONSTRAINT "edit_grants_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "edit_grants_event_user_unique" ON "edit_grants" USING btree ("event_id","user_id");--> statement-breakpoint
CREATE INDEX "edit_grants_user_id_idx" ON "edit_grants" USING btree ("user_id");