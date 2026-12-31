import test from "node:test";
import assert from "node:assert/strict";
import {
  lines,
  business,
  switchMode,
  priceFor,
  validateTrip,
  enquiry,
  places,
  placeName,
  routeEstimate,
} from "../app/rides.mjs";
const original = {
  mode: "one",
  from: "Patna",
  to: "Saharsa",
  car: "sedan",
  date: "2027-05-06",
  time: "17:45",
  hours: "8",
};
const now = Date.parse("2027-05-04T12:00+05:30");
test("contact numbers and WhatsApp are independent", () => {
  assert.deepEqual(
    lines.map((l) => l.phone),
    ["918603998990", "918002697331", "916299055745"],
  );
  assert.equal(business.whatsapp, "918002697331");
  assert.equal(business.phone, lines[0].phone);
});
test("transfers use one-way estimates and keep optional travel details in the relevant request", () => {
  for (const [mode, stop, ref] of [
    ["airport", "Patna Airport", "6E 123"],
    ["railway", "Patna Junction", "12345"],
  ]) {
    const trip = { ...switchMode(original, mode), reference: ref };
    assert.equal(trip.from, stop);
    assert.equal(validateTrip(trip, now), null);
    assert.equal(priceFor(trip), priceFor({ ...original, from: stop }));
    const swapped = { ...trip, drop: true, from: trip.to, to: trip.from };
    assert.equal(priceFor(swapped), priceFor({ ...swapped, mode: "one" }));
    const url = new URL(enquiry(swapped));
    assert.equal(url.pathname, "/918002697331");
    assert.ok(url.searchParams.get("text").includes(ref));
    assert.match(url.searchParams.get("text"), /drop-off/);
    assert.doesNotMatch(url.searchParams.get("text"), /km|×|undefined/);
    const other = switchMode(swapped, "local");
    assert.equal(priceFor(other), null);
    assert.ok(!enquiry(other).includes(ref));
    const back = switchMode(other, "round", 1);
    assert.equal(back.from, "पटना");
    assert.equal(back.to, "सहरसा");
    assert.equal(back.reference, "");
    const restored = switchMode(back, mode, 1);
    assert.equal(restored.to, placeName(stop, 1));
    assert.equal(restored.reference, ref);
    assert.equal(restored.drop, true);
    assert.equal(priceFor({ ...trip, from: "Other terminal" }), null);
  }
});
test("all route browser totals agree with the booking form", () => {
  for (const [from] of places)
    for (const to of places) {
      if (from === to[0]) continue;
      const fare = routeEstimate({ to }, "sedan", from);
      assert.ok(Number.isFinite(fare));
      assert.equal(fare, priceFor({ ...original, from, to: to[0] }));
    }
});
