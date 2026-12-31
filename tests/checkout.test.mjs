import { generateKeyPairSync, randomBytes } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { handleBooking } from "../server/bookings.mjs";

import { priceFor } from "../app/rides.mjs";
const now = Date.parse("2026-12-30T16:00:00+05:30");
const trip = {
  mode: "one",
  date: "2026-12-31",
  time: "17:24",
  from: "Patna",
  to: "Saharsa",
  car: "sedan",
};
const passenger = {
  name: "Sample Rider",
  phone: "9000000000",
  count: 2,
  pickup: "Test gate A",
  destination: "Test gate B",
};
const fakeEnv = {
  WA_PHONE_NUMBER_ID: "12345",
  WA_ACCESS_TOKEN: "test",
  WA_GRAPH_VERSION: "v99.0",
  WA_TEMPLATE: "yatra_booking_alert",
  WA_LANGUAGE: "en",
  WA_ACCOUNT_ID: "67890",
  WA_ENABLED: true,
};
function setup(opts = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(
    readFileSync(
      new URL("../database/0000_bookings.sql", import.meta.url),
      "utf8",
    ),
  );
  db.exec(
    readFileSync(
      new URL("../database/0001_desk_devices.sql", import.meta.url),
      "utf8",
    ),
  );
  const query = async (sql, params) => db.prepare(sql).all(...params);
  const key = crypto.randomUUID(),
    device = crypto.randomUUID();
  const calls = [];
  const send = async (url, init) => {
    if (url.includes("/67890/phone_numbers?"))
      return Response.json({
        data: [{ id: "12345", display_phone_number: "+91 86039 98990" }],
      });
    if (url.includes("/67890/message_templates?"))
      return Response.json({
        data: [
          {
            name: fakeEnv.WA_TEMPLATE,
            language: "en",
            category: "UTILITY",
            status: "APPROVED",
            components: [
              {
                type: "BODY",
                text: "Status {{1}} ID {{2}} route {{3}} date {{4}} cab {{5}} passenger {{6}}.",
              },
            ],
          },
        ],
      });
    calls.push({
      url,
      data:
        typeof init.body === "string" ? JSON.parse(init.body) : init.headers,
    });
    return Response.json({ messages: [{ id: "accepted-test" }] });
  };
  async function post(action, extra = {}, options = {}) {
    const request = new Request("https://example.org/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key,
        device,
        action,
        trip,
        passenger,
        estimate: 3940,
        ...extra,
      }),
    });
    const res = await handleBooking(request, {
      now,
      query,
      send,
      ...opts,
      ...options,
    });
    assert.match(res.headers.get("cache-control"), /no-store/);
    const data = await res.json();
    return { code: res.status, ...data };
  }
  return { post, calls };
}
test("A saved booking survives a reload, without an API connection", async () => {
  const { post, calls } = setup();
  const { booking: b } = await post("confirm");
  assert.match(b.id, /^YT-[0-9A-F]{16}$/);
  assert.equal(b.total, 3940);
  assert.equal(b.alert, "not_configured");
  assert.equal(calls.length, 0);
  assert.deepEqual((await post("get")).booking, b);
  assert.deepEqual((await post("list")).bookings, [b]);
  assert.equal(b.status, "confirmed");
  assert.equal(b.pickup, Date.parse("2026-12-31T11:54:00Z"));
});
test("Concurrent retry and repeat cancellation send only one alert per event", async () => {
  const { post, calls } = setup({ env: fakeEnv });
  const [first, other] = await Promise.all([post("confirm"), post("confirm")]);
  const id = first.booking.id;
  assert.equal(id, other.booking.id);
  assert.equal((await post("get")).booking.alert, "accepted");
  const [a, b] = await Promise.all([
    post("cancel", { id }),
    post("cancel", { id }),
  ]);
  assert.equal(a.booking.status, "cancelled");
  assert.equal(b.booking.status, "cancelled");
  assert.equal((await post("confirm")).booking.status, "cancelled");
  assert.equal((await post("list")).bookings.length, 1);
  assert.equal(calls.length, 2);
  assert.deepEqual(
    calls.map((c) => c.data.template.components[0].parameters[0].text),
    ["CONFIRMED", "CANCELLED"],
  );
  for (const { data } of calls) {
    assert.equal(data.to, "916299055745");
    assert.equal(data.template.components[0].parameters[1].text, id);
    assert.equal(data.template.components[0].parameters.length, 6);
  }
});
test("Another browser cannot use a booking ID or URL to see or cancel a ride", async () => {
  const { post } = setup();
  const {
    booking: { id },
  } = await post("confirm");
  const device = crypto.randomUUID();
  assert.equal((await post("get", { device })).booking, null);
  assert.deepEqual((await post("list", { device })).bookings, []);
  assert.equal((await post("cancel", { device, id })).code, 404);
  assert.equal((await post("desk")).code, 403);
  assert.equal((await post("desk", {}, { staff: true })).bookings[0].id, id);
  assert.equal(
    (await post("cancel", { id }, { now: Date.parse("2026-12-31T11:54:00Z") }))
      .code,
    409,
  );
  assert.equal((await post("get")).booking.status, "confirmed");
});
test("Signed-in history is scoped by site identity, independent of browser", async () => {
  const { post } = setup({ viewer: "account1" });
  const { booking } = await post("confirm");
  assert.equal(
    (await post("list", { device: crypto.randomUUID() })).bookings[0].id,
    booking.id,
  );
  assert.deepEqual(
    (await post("list", {}, { viewer: "account2" })).bookings,
    [],
  );
});
test("Server rejects altered prices, impossible dates, incomplete details, custom routes and rentals", async () => {
  const { post } = setup();
  assert.equal((await post("confirm", { estimate: 1 })).error, "price");
  for (const bad of [
    { to: "Other" },
    { mode: "local" },
    { mode: "round" },
    { mode: "airport" },
    { date: "2027-02-30" },
    { date: "2026-12-29" },
    { time: "24:81" },
    { car: "bus" },
    { from: 42 },
  ]) {
    assert.equal(
      (await post("confirm", { trip: { ...trip, ...bad } })).code,
      422,
    );
  }
  for (const bad of [
    { phone: "12345" },
    { count: 5 },
    { count: 0 },
    { name: " " },
    { pickup: "" },
    { destination: "ab" },
  ])
    assert.equal(
      (await post("confirm", { passenger: { ...passenger, ...bad } })).code,
      422,
    );
  assert.equal((await post("list")).bookings.length, 0);
});
test("Supports round trips, Hindi inputs and transfers, handles provider failure", async () => {
  for (const data of [
    {
      mode: "round",
      from: "पटना",
      to: "सहरसा",
      back: "2027-01-02",
      car: "suv",
    },
    { mode: "airport", from: "Patna Airport", reference: "6E 1" },
    { mode: "railway", from: "Saharsa", drop: true, to: "Patna Junction" },
  ]) {
    const { post } = setup({
      env: fakeEnv,
      send: async () => {
        throw Error("offline");
      },
    });
    const route = { ...trip, ...data };
    const { booking } = await post("confirm", {
      trip: route,
      estimate: priceFor(route),
      passenger: { ...passenger, name: "आशा देवी" },
    });
    assert.equal(booking.alert, "failed");
    assert.equal(booking.status, "confirmed");
    assert.deepEqual((await post("get")).booking, booking);
  }
});
test("No false confirmation after a database failure", async () => {
  const { post } = setup({
    query: async () => {
      throw Error("offline");
    },
  });
  const result = await post("confirm");
  assert.equal(result.code, 503);
  assert.equal(result.booking, undefined);
});
function keyPair() {
  const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const { x, y, d } = pair.privateKey.export({ format: "jwk" });
  return {
    pub: Buffer.concat([
      Buffer.from([4]),
      Buffer.from(x, "base64url"),
      Buffer.from(y, "base64url"),
    ]).toString("base64url"),
    priv: d,
  };
}
function alertSetup() {
  const { pub, priv } = keyPair();
  const env = { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv };
  const device = {
    endpoint: "https://fcm.googleapis.com/fcm/send/test-only",
    keys: {
      p256dh: keyPair().pub,
      auth: randomBytes(16).toString("base64url"),
    },
  };
  return { env, device };
}
test("Only staff can register, inspect or remove an alert device", async () => {
  const { env, device } = alertSetup();
  const { post } = setup({ env });
  for (const action of [
    "subscribe",
    "subscription",
    "unsubscribe",
    "test-push",
  ])
    assert.equal((await post(action, device)).code, 403);
  const staff = { staff: true };
  assert.equal(
    (
      await post(
        "subscribe",
        { ...device, endpoint: "https://example.com/push" },
        staff,
      )
    ).code,
    400,
  );
  assert.equal((await post("subscribe", device, staff)).subscribed, true);
  assert.equal((await post("subscription", device, staff)).subscribed, true);
  assert.equal((await post("unsubscribe", device, staff)).subscribed, false);
  assert.equal((await post("subscription", device, staff)).subscribed, false);
});
test("Without WhatsApp, new and cancelled trips automatically send one encrypted push each", async () => {
  const { env, device } = alertSetup();
  const { post, calls } = setup({ env });
  await post("subscribe", device, { staff: true });
  const { booking } = await post("confirm");
  await post("confirm");
  await post("cancel", { id: booking.id });
  await post("cancel", { id: booking.id });
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.url, device.endpoint);
    assert.equal(call.data["content-encoding"], "aes128gcm");
    assert.equal(call.data.urgency, "high");
  }
});
test("Expired push registrations are removed and provider outages do not undo reservations", async () => {
  const { env, device } = alertSetup();
  const { post } = setup({
    env,
    send: async () => new Response(null, { status: 410 }),
  });
  const staff = { staff: true };
  await post("subscribe", device, staff);
  const { booking } = await post("confirm");
  assert.equal(booking.status, "confirmed");
  assert.equal((await post("subscription", device, staff)).subscribed, false);
  await post("subscribe", device, staff);
  const result = await post(
    "cancel",
    { id: booking.id },
    {
      send: async () => {
        throw Error("timeout");
      },
    },
  );
  assert.equal(result.booking.status, "cancelled");
});
test("Optional WhatsApp sender and device notifications work together", async () => {
  const { env, device } = alertSetup();
  const { post, calls } = setup({ env: { ...env, ...fakeEnv } });
  await post("subscribe", device, { staff: true });
  await post("confirm");
  assert.equal(calls.length, 2);
  assert.equal(
    calls.find((c) => c.url.includes("graph.facebook.com")).data.to,
    "916299055745",
  );
  assert.ok(calls.find((c) => c.url === device.endpoint));
});
test("Desk lists the most recent cancellation first and exposes only the public application key", async () => {
  const { env, device } = alertSetup();
  const { post, calls } = setup({ env });
  const first = await post("confirm");
  await post("confirm", { key: crypto.randomUUID() }, { now: now + 1000 });
  await post("cancel", { id: first.booking.id }, { now: now + 2000 });
  const desk = await post("desk", {}, { staff: true });
  assert.equal(desk.bookings[0].id, first.booking.id);
  assert.equal(desk.pushKey, env.VAPID_PUBLIC_KEY);
  assert.equal(JSON.stringify(desk).includes(env.VAPID_PRIVATE_KEY), false);
  assert.equal((await post("list")).pushKey, undefined);
  assert.equal(
    (await post("test-push", device, { staff: true })).subscribed,
    false,
  );
  await post("subscribe", device, { staff: true });
  assert.equal(
    (await post("test-push", device, { staff: true })).result,
    "accepted",
  );
  assert.equal(calls.length, 1);
});
test("Passenger tickets have a support link with no manual notification step", () => {
  const page = readFileSync(
    new URL("../app/components/Checkout.jsx", import.meta.url),
    "utf8",
  );
  const helper = readFileSync(
    new URL("../app/checkout.mjs", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(
    page + helper,
    /shareBooking|Share booking on WhatsApp|Share cancellation|tap Send|wa\.me\/916299055745/,
  );
  assert.match(page, /WhatsApp support/);
});

test("Sender lookup is private, never sends a message and requires configured Meta settings", async () => {
  const { post, calls } = setup();
  assert.equal((await post("check-sender")).code, 403);
  assert.equal(
    (await post("check-sender", {}, { staff: true })).sender,
    "not_configured",
  );
  const res = await post("check-sender", {}, { staff: true, env: fakeEnv });
  assert.deepEqual(res, { code: 200, sender: "verified" });
  assert.equal(calls.length, 0);
});
test("A different number cannot send alerts even on cancellation", async () => {
  const methods = [];
  const { post } = setup({
    env: fakeEnv,
    send: async (url, init) => {
      methods.push(init.method);
      return Response.json({
        data: [{ id: "12345", display_phone_number: "+91 6299055745" }],
      });
    },
  });
  const b = (await post("confirm")).booking;
  assert.equal(b.alert, "sender_mismatch");
  const cancelled = (await post("cancel", { id: b.id })).booking;
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.alert, "sender_mismatch");
  assert.deepEqual(methods, ["GET", "GET"]);
});

test("The customer support number cannot be used as the production alert sender", async () => {
  const methods = [];
  const { post } = setup({
    env: fakeEnv,
    send: async (url, init) => {
      methods.push(init.method);
      return Response.json({
        data: [{ id: "12345", display_phone_number: "+91 80026 97331" }],
      });
    },
  });
  const result = await post("confirm");
  assert.equal(result.booking.status, "confirmed");
  assert.equal(result.booking.alert, "sender_mismatch");
  assert.deepEqual(methods, ["GET"]);
});

test("WhatsApp stays off until explicitly enabled, even with provisioned credentials", async () => {
  const { post, calls } = setup({ env: { ...fakeEnv, WA_ENABLED: false } });
  const b = (await post("confirm")).booking;
  assert.equal(b.status, "confirmed");
  assert.equal(b.alert, "not_configured");
  assert.equal(
    (await post("cancel", { id: b.id })).booking.status,
    "cancelled",
  );
  assert.deepEqual(calls, []);
});
test("In-review templates never send messages, and do not interfere with a saved reservation", async () => {
  const methods = [];
  const { post } = setup({
    env: fakeEnv,
    send: async (url, init) => {
      methods.push(init.method);
      return Response.json({
        data: url.includes("/phone_numbers?")
          ? [{ id: "12345", display_phone_number: "+918603998990" }]
          : [{ name: fakeEnv.WA_TEMPLATE, language: "en", status: "PENDING" }],
      });
    },
  });
  const booking = (await post("confirm")).booking;
  assert.equal(booking.status, "confirmed");
  assert.equal(booking.alert, "pending");
  assert.equal(
    (await post("cancel", { id: booking.id })).booking.status,
    "cancelled",
  );
  assert.deepEqual(methods, ["GET", "GET", "GET", "GET"]);
});
