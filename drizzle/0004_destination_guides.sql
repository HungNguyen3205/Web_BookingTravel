CREATE TABLE "destination_spots" (
	"id" serial PRIMARY KEY NOT NULL,
	"destination_id" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"name" text NOT NULL,
	"name_vi" text NOT NULL,
	"name_ko" text,
	"kicker" text,
	"kicker_vi" text,
	"kicker_ko" text,
	"body" text NOT NULL,
	"body_vi" text NOT NULL,
	"body_ko" text,
	"media_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "destinations" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_vi" text NOT NULL,
	"name_ko" text,
	"tagline" text NOT NULL,
	"tagline_vi" text NOT NULL,
	"tagline_ko" text,
	"intro" text NOT NULL,
	"intro_vi" text NOT NULL,
	"intro_ko" text,
	"distance" text,
	"distance_vi" text,
	"distance_ko" text,
	"art_id" text,
	"art_has_title" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"mime" text DEFAULT 'image/webp' NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"thumb" "bytea" NOT NULL,
	"thumb_width" integer NOT NULL,
	"thumb_height" integer NOT NULL,
	"alt" text,
	"alt_vi" text,
	"alt_ko" text,
	"credit" text,
	"source" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "destination_spots" ADD CONSTRAINT "destination_spots_destination_id_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."destinations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destination_spots" ADD CONSTRAINT "destination_spots_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_art_id_media_id_fk" FOREIGN KEY ("art_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "destination_spots_order_uq" ON "destination_spots" USING btree ("destination_id","sort_order");