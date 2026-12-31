import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { initialize, prepare } from "../server/prepare-storage.mjs";
import { connectTurso, tursoQuery } from "../server/turso.mjs";
import {
  allowLocal,
  bookingsReady,
  liveAlerts,
  storageProvider,
} from "../server/release.mjs";
import { handleBooking } from "../server/bookings.mjs";

const production = {
  VERCEL_ENV: "production",
  TURSO_DATABASE_URL: "libsql://example.turso.io",
  TURSO_AUTH_TOKEN: "not-a-real-token",
  BOOKING_DESK_KEY: crypto.randomUUID(),
};

test("Turso requires isolated server settings, a secure host and staff access", async () => {
  assert.equal(bookingsReady(production), true);
  assert.equal(storageProvider(production), "turso");
  const connection = connectTurso(production);
  assert.equal(connection.protocol, "http");
  connection.close();
  for (const change of [
    { VERCEL_ENV: "preview" },
    { CONTEXT: "deploy-preview" },
    { TURSO_AUTH_TOKEN: "" },
    { CF_DATABASE_ID: "second-db" },
    { TURSO_DATABASE_URL: "https://example.turso.io.invalid" },
    { TURSO_DATABASE_URL: "libsql://example.turso.io?tls=0" },
    { TURSO_DATABASE_URL: "file:local.db" },
  ]) {
    assert.equal(bookingsReady({ ...production, ...change }), false);
    assert.throws(() => connectTurso({ ...production, ...change }));
  }
  assert.equal(bookingsReady({ ...production, BOOKING_DESK_KEY: "" }), false);
  assert.equal(
    allowLocal({ NODE_ENV: "development", TURSO_DATABASE_URL: "file:x" }),
    false,
  );
  assert.equal(
    liveAlerts({ CONTEXT: "deploy-preview", WA_ENABLED: "1" }),
    false,
  );
  await prepare({ ...production, VERCEL_ENV: "preview" });
  await assert.rejects(prepare({ ...production, TURSO_AUTH_TOKEN: "" }));
});

test("libSQL schema can be installed repeatedly without losing bookings or device records", async (t) => {
  const db = createClient({ url: "file::memory:" });
  t.after(() => db.close());
  await initialize(db);
  const query = (sql, args) => tursoQuery(db, sql, args);
  const key = crypto.randomUUID(),
    device = crypto.randomUUID();
  const api = async (action, fields = {}) => {
    const r = await handleBooking(
      new Request("https://example.invalid/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, key, device, ...fields }),
      }),
      {
        query,
        env: { BOOKING_DESK_KEY: production.BOOKING_DESK_KEY },
        send: () => {
          throw new Error("No network in tests");
        },
      },
    );
    return { code: r.status, ...(await r.json()) };
  };
  const trip = {
    mode: "one",
    car: "suv",
    from: "Patna",
    to: "Saharsa",
    date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    time: "11:30",
  };
  const passenger = {
    name: "Demo Passenger",
    phone: "9000000000",
    count: 2,
    pickup: "Gate A",
    destination: "Gate B",
  };
  const fields = { trip, passenger, estimate: 4334 };
  const first = await api("confirm", fields);
  assert.equal(first.code, 200);
  assert.equal(first.booking.total, 4334);
  const { id } = first.booking;
  assert.match(id, /^YT-[A-F0-9]{16}$/);
  await query("INSERT INTO desk_devices VALUES(?,?,?)", ["test", "{}", 1]);
  await initialize(db);
  assert.equal((await query("SELECT * FROM desk_devices")).length, 1);
  assert.equal((await api("confirm", fields)).booking.id, id);
  assert.equal((await api("list")).bookings.length, 1);
  assert.equal((await api("desk")).code, 403);
  assert.equal(
    (await api("cancel", { id, device: crypto.randomUUID() })).code,
    404,
  );
  assert.equal((await api("cancel", { id })).booking.status, "cancelled");
  assert.equal(
    (await api("desk", { secret: production.BOOKING_DESK_KEY })).bookings[0]
      .status,
    "cancelled",
  );
});
