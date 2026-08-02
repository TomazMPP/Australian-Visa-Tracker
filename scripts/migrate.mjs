// Apply db/schema.sql to the SQLite database (idempotent).
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dbPath =
  process.env.DATABASE_PATH ?? path.join(root, "data", "visa-tracker.db");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.exec(fs.readFileSync(path.join(root, "db", "schema.sql"), "utf8"));
console.log(`Schema applied to ${dbPath}`);
db.close();
