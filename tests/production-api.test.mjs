import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { POST } from "../app/api/bookings/route.js";

// Local D1 adapter for the actual production route. Never contact live services.
test("Vercel handler with a test D1 connection persists a booking, protects staff records and handles cancellation", async () => {
  const db = new DatabaseSync(":memory:");
  for (const sql of ["0000_bookings", "0001_desk_devices"])
    db.exec(
      readFileSync(
        new URL("../database/" + sql + ".sql", import.meta.url),
        "utf8",
      ),
    );
  const secret = crypto.randomUUID();
  const env = {
    NODE_ENV: "production",
    VERCEL_ENV: "production",
    VERCEL: "1",
    WA_ENABLED: "0",
    BOOKING_DESK_KEY: secret,
    CF_ACCOUNT_ID: "example",
    CF_DATABASE_ID: "example",
    CF_D1_TOKEN: crypto.randomUUID(),
    VAPID_PRIVATE_KEY: "",
    VAPID_PUBLIC_KEY: "",
  };
  const old = Object.fromEntries(
    Object.keys(env).map((key) => [key, process.env[key]]),
  );
  const realFetch = globalThis.fetch;
  Object.assign(process.env, env);
  const device = crypto.randomUUID(),
    key = crypto.randomUUID();
  const api = async (action, extra = {}, site = "same-origin") => {
    const req = new Request("https://example.org/api/bookings", {
      method: "POST",
      headers: { "sec-fetch-site": site, "Content-Type": "application/json" },
      body: JSON.stringify({ action, key, device, ...extra }),
    });
    const res = await POST(req);
    assert.match(res.headers.get("cache-control"), /no-store/);
    const text = await res.text();
    assert.ok(!text.includes(secret) && !text.includes(env.CF_D1_TOKEN));
    return { code: res.status, ...JSON.parse(text) };
  };
  let requests = 0;
  try {
    globalThis.fetch = async (url, init) => {
      requests++;
      assert.equal(
        url,
        "https://api.cloudflare.com/client/v4/accounts/example/d1/database/example/query",
      );
      assert.equal(init.redirect, "error");
      assert.equal(init.headers.Authorization, "Bearer " + env.CF_D1_TOKEN);
      const { sql, params } = JSON.parse(init.body);
      const results = db.prepare(sql).all(...params);
      return Response.json({
        success: true,
        result: [{ success: true, results }],
      });
    };
    assert.equal((await api("list", {}, "cross-site")).code, 403);
    assert.equal((await api("desk")).code, 403);
    assert.equal(requests, 0);
    const trip = {
      mode: "one",
      car: "sedan",
      date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      time: "10:00",
      from: "Patna",
      to: "Saharsa",
    };
    const passenger = {
      name: "Demo Passenger",
      phone: "9000000000",
      count: 2,
      pickup: "Test Gate A",
      destination: "Test Gate B",
    };
    const first = await api("confirm", { trip, passenger, estimate: 3940 });
    assert.match(first.booking.id, /^YT-[A-F0-9]{16}$/);
    const id = first.booking.id;
    assert.equal(first.booking.alert, "not_configured");
    assert.equal((await api("get")).booking.id, id);
    assert.equal(
      (await api("confirm", { trip, passenger, estimate: 3940 })).booking.id,
      id,
    );
    assert.equal((await api("list")).bookings.length, 1);
    assert.equal(
      (await api("list", { device: crypto.randomUUID() })).bookings.length,
      0,
    );
    assert.equal((await api("desk", { secret })).bookings[0].id, id);
    assert.equal((await api("cancel", { id })).booking.status, "cancelled");
    assert.equal(
      (await api("desk", { secret })).bookings[0].status,
      "cancelled",
    );
    assert.equal((await api("list")).bookings[0].status, "cancelled");
    globalThis.fetch = async () =>
      Response.json({ success: false }, { status: 503 });
    assert.equal(
      (
        await api("confirm", {
          trip,
          passenger,
          estimate: 3940,
          key: crypto.randomUUID(),
        })
      ).code,
      503,
    );
  } finally {
    db.close();
    globalThis.fetch = realFetch;
    for (const [key, value] of Object.entries(old))
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
  }
});
