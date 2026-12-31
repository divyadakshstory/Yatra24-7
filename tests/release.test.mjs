import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowLocal,
  bookingsReady,
  bookingFallback,
  liveAlerts,
  bookingSettings,
} from "../server/release.mjs";
const live = {
  NODE_ENV: "production",
  VERCEL: "1",
  VERCEL_ENV: "production",
  CF_ACCOUNT_ID: "demo",
  CF_DATABASE_ID: "demo",
  CF_D1_TOKEN: "demo",
  BOOKING_DESK_KEY: "x".repeat(40),
};
test("Production needs both persistent storage and staff access", async () => {
  assert.equal(bookingsReady(live), true);
  for (const k of [
    "CF_ACCOUNT_ID",
    "CF_DATABASE_ID",
    "CF_D1_TOKEN",
    "BOOKING_DESK_KEY",
  ]) {
    assert.equal(bookingsReady({ ...live, [k]: "" }), false);
  }
  assert.equal(bookingsReady({ ...live, BOOKING_DESK_KEY: "weak" }), false);
  assert.equal(allowLocal({ NODE_ENV: "development" }), true);
  assert.equal(allowLocal({ NODE_ENV: "production" }), false);
  assert.equal(allowLocal({ ...live, NODE_ENV: "development" }), false);
  const r = bookingFallback();
  assert.equal(r.status, 503);
  assert.match(r.headers.get("cache-control"), /no-store/);
  assert.deepEqual(await r.json(), { error: "offline" });
});
test("The review period, missing switch and preview builds never turn on live WhatsApp sends", () => {
  const settings = { ...live, WA_ENABLED: "1" };
  assert.equal(liveAlerts(live), false);
  assert.equal(bookingSettings(settings).WA_ENABLED, true);
  assert.equal(
    bookingSettings({ ...settings, VERCEL_ENV: "preview" }).WA_ENABLED,
    false,
  );
  assert.equal(
    bookingSettings({ ...settings, NEXT_PUBLIC_PREVIEW: "1" }).WA_ENABLED,
    false,
  );
  assert.equal(bookingSettings(settings).CF_D1_TOKEN, undefined);
});
