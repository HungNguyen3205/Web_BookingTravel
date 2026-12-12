ALTER TABLE "media" ADD COLUMN "tags" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "video_files" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "video_files" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "video_files" ADD COLUMN "tags" text[] DEFAULT '{}'::text[] NOT NULL;