// One-time import of the legacy Supabase export (data/legacy-export/*.json)
// into SQLite. Idempotent: rows are upserted by their legacy primary keys,
// so re-running never duplicates data.
//
// visa_streams has no dedicated export; streams are reconstructed from the
// (visa_stream_id, stream_name) pairs embedded in processing_times.json.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dbPath =
  process.env.DATABASE_PATH ?? path.join(root, "data", "visa-tracker.db");
const exportDir = path.join(root, "data", "legacy-export");

const readJson = (name) =>
  JSON.parse(fs.readFileSync(path.join(exportDir, name), "utf8"));

const categories = readJson("categories.json");
const visas = readJson("visas.json");
const times = readJson("processing_times.json");

// Presentation metadata the legacy frontend hard-coded per category id.
const CATEGORY_META = {
  1: { slug: "visitor", description: "For people visiting Australia for tourism or leisure", sort: 1 },
  2: { slug: "study", description: "For people who want to study at an Australian university or college", sort: 2 },
  3: { slug: "family", description: "For family members and partners of Australian citizens or permanent residents", sort: 3 },
  4: { slug: "work", description: "For people who want to work or use their skills in Australia", sort: 4 },
  6: { slug: "other", description: "Bridging, resident return, humanitarian and other visa types", sort: 5 },
};

const db = new Database(dbPath);
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(path.join(root, "db", "schema.sql"), "utf8"));

const insertCategory = db.prepare(`
  INSERT INTO visa_categories (id, name, slug, description, sort_order)
  VALUES (@id, @name, @slug, @description, @sort)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name, slug = excluded.slug,
    description = excluded.description, sort_order = excluded.sort_order`);

const insertVisa = db.prepare(`
  INSERT INTO visa_types (id, code, name, category_id)
  VALUES (@id, @code, @name, @category_id)
  ON CONFLICT(id) DO UPDATE SET
    code = excluded.code, name = excluded.name, category_id = excluded.category_id`);

const insertStream = db.prepare(`
  INSERT INTO visa_streams (id, visa_type_id, name)
  VALUES (@id, @visa_type_id, @name)
  ON CONFLICT(id) DO UPDATE SET visa_type_id = excluded.visa_type_id, name = excluded.name`);

const insertTime = db.prepare(`
  INSERT INTO processing_times (id, visa_type_id, visa_stream_id, percent_50, percent_90, collected_at)
  VALUES (@id, @visa_type_id, @visa_stream_id, @percent_50, @percent_90, @collected_at)
  ON CONFLICT(id) DO NOTHING`);

const run = db.transaction(() => {
  for (const c of categories) {
    const meta = CATEGORY_META[c.id] ?? { slug: `category-${c.id}`, description: "", sort: 99 };
    insertCategory.run({ id: c.id, name: c.name, slug: meta.slug, description: meta.description, sort: meta.sort });
  }

  for (const v of visas) insertVisa.run(v);

  const streams = new Map();
  for (const t of times) {
    if (t.visa_stream_id != null) {
      streams.set(t.visa_stream_id, {
        id: t.visa_stream_id,
        visa_type_id: t.visa_type_id,
        name: t.stream_name ?? `Stream ${t.visa_stream_id}`,
      });
    }
  }
  for (const s of streams.values()) insertStream.run(s);

  for (const t of times) {
    insertTime.run({
      id: t.id,
      visa_type_id: t.visa_type_id,
      visa_stream_id: t.visa_stream_id ?? null,
      percent_50: t.percent_50,
      percent_90: t.percent_90,
      collected_at: t.collected_at,
    });
  }
});

run();

const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
console.log(
  `Seeded ${dbPath}: ${count("visa_categories")} categories, ${count("visa_types")} visa types, ` +
  `${count("visa_streams")} streams, ${count("processing_times")} processing times`
);
db.close();
