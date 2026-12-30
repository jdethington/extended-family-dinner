CREATE TYPE "public"."rsvp_status" AS ENUM('yes', 'maybe', 'no');--> statement-breakpoint
CREATE TABLE "bring_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"label" text NOT NULL,
	"quantity" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"suggested" boolean DEFAULT false NOT NULL,
	"claimed_by_user_id" uuid,
	"claimed_by_guest_name" text,
	"claimed_by_guest_token_hash" text,
	"created_by_user_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bring_items_single_claimant" CHECK (not ("bring_items"."claimed_by_user_id" is not null and "bring_items"."claimed_by_guest_token_hash" is not null))
);
--> statement-breakpoint
CREATE TABLE "rsvps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" uuid,
	"guest_name" text,
	"guest_email" text,
	"guest_token_hash" text,
	"status" "rsvp_status" NOT NULL,
	"headcount" integer DEFAULT 1 NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "rsvps_user_or_guest" CHECK (("rsvps"."user_id" is null) <> ("rsvps"."guest_token_hash" is null))
);
--> statement-breakpoint
ALTER TABLE "bring_items" ADD CONSTRAINT "bring_items_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bring_items" ADD CONSTRAINT "bring_items_claimed_by_user_id_users_id_fk" FOREIGN KEY ("claimed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bring_items" ADD CONSTRAINT "bring_items_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bring_items_event_id_idx" ON "bring_items" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rsvps_event_user_unique" ON "rsvps" USING btree ("event_id","user_id") WHERE "rsvps"."user_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "rsvps_event_guest_unique" ON "rsvps" USING btree ("event_id","guest_token_hash") WHERE "rsvps"."guest_token_hash" is not null;--> statement-breakpoint
CREATE INDEX "rsvps_event_id_idx" ON "rsvps" USING btree ("event_id");