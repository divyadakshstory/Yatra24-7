import {
  allowLocal,
  bookingSettings,
  bookingFallback,
  bookingsReady,
  storageProvider,
} from "../../../server/release.mjs";
import { connectTurso, tursoQuery } from "../../../server/turso.mjs";
import { handleBooking } from "../../../server/bookings.mjs";
import { readFileSync, mkdirSync } from "node:fs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
let local;
let remote;
async function query(sql, params) {
  if (storageProvider(process.env) === "turso") {
    remote ??= connectTurso(process.env);
    return tursoQuery(remote, sql, params);
  }
  const { CF_ACCOUNT_ID, CF_DATABASE_ID, CF_D1_TOKEN } = process.env;
  if (CF_ACCOUNT_ID && CF_DATABASE_ID && CF_D1_TOKEN) {
    const response = await fetch(
      "https://api.cloudflare.com/client/v4/accounts/" +
        encodeURIComponent(CF_ACCOUNT_ID) +
        "/d1/database/" +
        encodeURIComponent(CF_DATABASE_ID) +
        "/query",
      {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + CF_D1_TOKEN,
        },
        body: JSON.stringify({ sql, params }),
      },
    );
    if (!response.ok) throw new Error("Database unavailable");
    const data = await response.json();
    if (!data.success || !data.result?.[0]?.success)
      throw new Error("Database query failed");
    return data.result[0].results;
  }
  if (!allowLocal(process.env)) throw new Error("Persistent database required");
  if (!local) {
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    mkdirSync(".data", { recursive: true });
    local = new DatabaseSync(".data/bookings.sqlite");
    if (
      !local
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='bookings'",
        )
        .get()
    ) {
      local.exec(readFileSync("database/0000_bookings.sql", "utf8"));
    }
    if (
      !local
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='desk_devices'",
        )
        .get()
    ) {
      local.exec(readFileSync("database/0001_desk_devices.sql", "utf8"));
    }
  }
  return local.prepare(sql).all(...params);
}
export async function POST(request) {
  if (!bookingsReady(process.env)) return bookingFallback();
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none")
    return bookingFallback(403);
  return handleBooking(request, { query, env: bookingSettings(process.env) });
}
