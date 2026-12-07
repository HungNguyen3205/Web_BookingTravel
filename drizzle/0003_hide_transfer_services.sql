-- Owner decision (2026-12-07): private car hire and airport transfers are no longer offered on the site.
-- Hide the two catalog products once; the admin can switch them back on later (this runs only once).
UPDATE "services" SET "active" = false, "updated_at" = now() WHERE "id" IN ('airport', 'private-car');
