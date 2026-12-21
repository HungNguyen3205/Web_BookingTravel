import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const root = fileURLToPath(new URL("../", import.meta.url));
const migrations = join(root, "drizzle");
const execute = promisify(execFile);

test("upgrading an existing catalog keeps booking references, prices, visibility and custom photos", async () => {
  const oldFolder = mkdtempSync(join(tmpdir(), "dndg-migrations-"));
  const client = new PGlite();
  try {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(join(oldFolder, "meta"));
    const journal = JSON.parse(readFileSync(join(migrations, "meta/_journal.json"), "utf8"));
    writeFileSync(join(oldFolder, "meta/_journal.json"), JSON.stringify({ ...journal, entries: journal.entries.slice(0, 2) }));
    for (const entry of journal.entries.slice(0, 2)) copyFileSync(join(migrations, `${entry.tag}.sql`), join(oldFolder, `${entry.tag}.sql`));
    const database = drizzle(client);
    await migrate(database, { migrationsFolder: oldFolder });
    await client.exec(`
      INSERT INTO services (id, type, name, name_vi, price, image, active) VALUES
        ('5-day', 'tour', 'Previous five-day route', 'Lịch trình cũ', 1234000, 'places/hue-2.jpg', false),
        ('bana', 'tour', 'Existing Ba Na tour', 'Bà Nà hiện tại', 900000, 'day-3.webp', true),
        ('airport', 'transfer', 'Airport transfer', 'Đưa đón sân bay', 0, 'airport.webp', true),
        ('private-car', 'transfer', 'Private car', 'Thuê xe riêng', 0, 'car.webp', true);
      INSERT INTO itinerary_days (service_id, day_number, title, title_vi, details, details_vi)
        VALUES ('5-day', 6, 'An obsolete sixth day', 'Ngày cũ', 'Old route', 'Lịch trình cũ'),
               ('bana', 1, 'Keep my custom itinerary', 'Giữ lịch riêng', 'Do not replace', 'Giữ nguyên');
      INSERT INTO bookings (id, service_id, service_name, customer_name, contact, travel_date, guests, vehicle_seats, pickup)
        VALUES ('upgrade-check', '5-day', 'Previous five-day route', 'Test guest', 'test@example.invalid', '2027-01-05', 2, 4, 'Da Nang');
    `);
    await migrate(database, { migrationsFolder: migrations });
    const { rows: tours } = await client.query<{ name: string; price: number; image: string; active: boolean; featured: boolean }>("SELECT name, price, image, active, featured FROM services WHERE id = '5-day'");
    assert.match(tours[0].name, /5 Days/);
    assert.equal(Number(tours[0].price), 1234000);
    assert.equal(tours[0].image, "places/hue-2.jpg");
    assert.equal(tours[0].active, false);
    assert.equal(tours[0].featured, true);
    assert.equal((await client.query("SELECT * FROM bookings WHERE service_id = '5-day'")).rows.length, 1);
    const counts = await client.query<{ service_id: string; count: number }>("SELECT service_id, count(*)::int FROM itinerary_days GROUP BY service_id");
    const days = Object.fromEntries(counts.rows.map((row) => [row.service_id, row.count]));
    assert.deepEqual(days, { "6-day": 6, "5-day": 5, "4-day": 4, "2-day": 2, danang: 6, heritage: 5, countryside: 7, bana: 1 });
    assert.equal((await client.query<{ title: string }>("SELECT title FROM itinerary_days WHERE service_id = 'bana'")).rows[0].title, "Keep my custom itinerary");
    assert.equal((await client.query<{ image: string }>("SELECT image FROM services WHERE id = 'bana'")).rows[0].image, "places/ba-na-hills.jpg");
    // 0003: private car hire and airport transfers are hidden on the site
    const hidden = await client.query<{ id: string; active: boolean }>("SELECT id, active FROM services WHERE id IN ('airport', 'private-car') ORDER BY id");
    assert.deepEqual(hidden.rows.map((row) => [row.id, row.active]), [["airport", false], ["private-car", false]]);
    await client.exec("UPDATE services SET featured = false, name = 'An admin edit after migration' WHERE id = '5-day'");
    await migrate(database, { migrationsFolder: migrations });
    const edited = (await client.query<{ name: string; featured: boolean }>("SELECT name, featured FROM services WHERE id = '5-day'")).rows[0];
    assert.equal(edited.name, "An admin edit after migration");
    assert.equal(edited.featured, false);
  } finally {
    await client.close();
    rmSync(oldFolder, { recursive: true, force: true });
  }
});

test("fresh setup seeds the full catalog and repeated seed preserves admin edits and removed stops", async () => {
  const folder = mkdtempSync(join(tmpdir(), "dndg-seed-"));
  const dir = join(folder, "database");
  const env = { ...process.env, DATABASE_URL: "", PGLITE_DIR: dir, ADMIN_PASSWORD: "" };
  const run = (script: string) => execute(process.execPath, ["--import", "tsx", `scripts/${script}.ts`], { cwd: root, env, timeout: 60000 });
  try {
    await run("migrate");
    await run("seed");
    const first = new PGlite(dir);
    try {
      // 16 seeded products + the day tours added by migrations (0009 flyer tours, 0015 join-in daily tours)
      assert.equal((await first.query<{ count: number }>("SELECT count(*)::int FROM services")).rows[0].count, 35);
      assert.equal((await first.query<{ count: number }>("SELECT count(*)::int FROM services WHERE join_tour")).rows[0].count > 4, true);
      assert.equal((await first.query<{ count: number }>("SELECT count(*)::int FROM itinerary_days")).rows[0].count, 47);
      await first.exec("UPDATE services SET featured = false, name = 'Custom tour name' WHERE id = '6-day'; DELETE FROM itinerary_days WHERE service_id = '6-day' AND day_number = 6");
    } finally { await first.close(); }
    await run("seed");
    const second = new PGlite(dir);
    try {
      const edited = (await second.query<{ name: string; featured: boolean }>("SELECT name, featured FROM services WHERE id = '6-day'")).rows[0];
      assert.equal(edited.name, "Custom tour name");
      assert.equal(edited.featured, false);
      assert.equal((await second.query<{ count: number }>("SELECT count(*)::int FROM itinerary_days")).rows[0].count, 46);
    } finally { await second.close(); }
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
