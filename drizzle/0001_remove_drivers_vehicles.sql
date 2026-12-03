-- Drivers, vehicles and dispatch were removed from the admin: drop their data.
-- Order matters: foreign keys and columns first, then the tables, then the enum types.
ALTER TABLE "bookings" DROP CONSTRAINT IF EXISTS "bookings_driver_id_drivers_id_fk";--> statement-breakpoint
ALTER TABLE "bookings" DROP CONSTRAINT IF EXISTS "bookings_vehicle_id_vehicles_id_fk";--> statement-breakpoint
DROP INDEX IF EXISTS "bookings_driver_date_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "bookings_vehicle_date_idx";--> statement-breakpoint
ALTER TABLE "bookings" DROP COLUMN IF EXISTS "driver_id";--> statement-breakpoint
ALTER TABLE "bookings" DROP COLUMN IF EXISTS "vehicle_id";--> statement-breakpoint
DROP TABLE IF EXISTS "drivers";--> statement-breakpoint
DROP TABLE IF EXISTS "vehicles";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."driver_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."ownership";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."vehicle_status";
