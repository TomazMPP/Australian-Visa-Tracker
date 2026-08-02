// Daily scraper: pulls current processing times for every visa subclass in
// the database from the Home Affairs "Global Processing Times" API and
// appends one measurement per visa/stream to processing_times.
//
// Run manually with `pnpm scrape`; scheduled daily via cron on the VPS.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API_URL =
  "https://immi.homeaffairs.gov.au/_layouts/15/api/GPT.aspx/GetProcessGuideInfo";
const CONTEXT_URL = "https://immi.homeaffairs.gov.au/_api/contextinfo";
const REFERER_URL =
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-processing-times/global-visa-processing-times";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dbPath =
  process.env.DATABASE_PATH ?? path.join(root, "data", "visa-tracker.db");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getRequestDigest() {
  try {
    const res = await fetch(CONTEXT_URL, {
      method: "POST",
      headers: {
        Accept: "application/json;odata=verbose",
        "Content-Type": "application/json;odata=verbose",
        "User-Agent": USER_AGENT,
        Referer: REFERER_URL,
      },
    });
    if (!res.ok) throw new Error(`contextinfo ${res.status}`);
    const data = await res.json();
    return data.d.GetContextWebInformation.FormDigestValue;
  } catch (err) {
    console.warn(`Could not get request digest (${err.message}), trying without`);
    return null;
  }
}

async function fetchProcessingTimes(visaCode, requestDigest) {
  const headers = {
    Accept: "application/json;odata=verbose",
    "Content-Type": "application/json;odata=verbose",
    "User-Agent": USER_AGENT,
    Referer: REFERER_URL,
    Origin: "https://immi.homeaffairs.gov.au",
    "X-Requested-With": "XMLHttpRequest",
  };
  if (requestDigest) headers["X-RequestDigest"] = requestDigest;

  const res = await fetch(API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ gptRequest: { VisaSubclassCode: visaCode } }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data?.d?.data ?? null;
}

function main(db, results) {
  const visas = db
    .prepare("SELECT id, code, name FROM visa_types ORDER BY code")
    .all();

  const getStream = db.prepare(
    "SELECT id FROM visa_streams WHERE visa_type_id = ? AND name = ?"
  );
  const addStream = db.prepare(
    "INSERT INTO visa_streams (visa_type_id, name) VALUES (?, ?)"
  );
  const addTime = db.prepare(`
    INSERT INTO processing_times
      (visa_type_id, visa_stream_id, percent_50, percent_90, percent_25, percent_75, collected_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);

  const now = new Date().toISOString();
  let saved = 0;

  const save = db.transaction((visa, entries) => {
    for (const entry of entries) {
      const p50 = parseInt(entry.Percent50, 10);
      const p90 = parseInt(entry.Percent90, 10);
      if (Number.isNaN(p50) || Number.isNaN(p90)) continue;
      const p25 = parseInt(entry.Percent25, 10);
      const p75 = parseInt(entry.Percent75, 10);

      let streamId = null;
      if (entry.StreamText) {
        const existing = getStream.get(visa.id, entry.StreamText);
        streamId = existing
          ? existing.id
          : addStream.run(visa.id, entry.StreamText).lastInsertRowid;
      }
      addTime.run(
        visa.id,
        streamId,
        p50,
        p90,
        Number.isNaN(p25) ? null : p25,
        Number.isNaN(p75) ? null : p75,
        now
      );
      saved++;
    }
  });

  for (const [code, entries] of results) {
    const visa = visas.find((v) => v.code === code);
    if (visa && entries?.length) save(visa, entries);
  }
  return { visas: visas.length, saved };
}

const db = new Database(dbPath);
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(path.join(root, "db", "schema.sql"), "utf8"));

const codes = db
  .prepare("SELECT DISTINCT code FROM visa_types ORDER BY code")
  .all()
  .map((r) => r.code);

console.log(`Scraping ${codes.length} visa subclasses...`);
const digest = await getRequestDigest();

const results = [];
let failures = 0;
for (const code of codes) {
  try {
    const entries = await fetchProcessingTimes(code, digest);
    if (entries?.length) {
      results.push([code, entries]);
      console.log(`  ${code}: ${entries.length} entr${entries.length === 1 ? "y" : "ies"}`);
    } else {
      console.log(`  ${code}: no data published`);
    }
  } catch (err) {
    failures++;
    console.error(`  ${code}: FAILED (${err.message})`);
  }
  await sleep(1500);
}

const { saved } = main(db, results);
console.log(
  `Done: ${saved} measurements saved, ${results.length}/${codes.length} subclasses returned data, ${failures} request failures`
);
db.close();

// Non-zero exit if the whole run produced nothing — lets cron/monitoring alert.
if (saved === 0) process.exit(1);
