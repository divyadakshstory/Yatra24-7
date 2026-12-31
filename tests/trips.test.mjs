import test from "node:test";
import assert from "node:assert/strict";
import {
  priceFor,
  business,
  places,
  cars,
  routeEstimate,
  placeName,
  enquiry,
  indiaDay,
  validateTrip,
  timeText,
  routes,
} from "../app/rides.mjs";

const ride = {
  mode: "one",
  from: "Patna",
  to: "Saharsa",
  car: "sedan",
  date: "2027-01-04",
  time: "08:00",
  hours: "8",
};
const now = Date.parse("2027-01-04T07:00+05:30");
const error = (args) => validateTrip({ ...ride, ...args }, now)?.[0];
test("IST regardless of customer timezone", () => {
  assert.equal(indiaDay(Date.parse("2027-01-03T19:00Z")), "2027-01-04");
  assert.equal(timeText("00:05"), "12:05 AM");
  assert.equal(timeText("12:15"), "12:15 PM");
  assert.equal(timeText("23:45"), "11:45 PM");
  assert.equal(error({ time: "07:00" }), "time");
  assert.equal(error({ time: "06:00" }), "time");
  assert.equal(error({ time: "" }), "time");
  assert.equal(error({ date: "2027-01-03" }), "date");
  assert.equal(validateTrip(ride, now), null);
});
test("local and return trips validate the right fields", () => {
  assert.equal(error({ mode: "round" }), "back");
  assert.equal(error({ mode: "round", back: "2027-01-02" }), "back");
  assert.equal(error({ mode: "round", back: "2027-01-04" }), undefined);
  assert.equal(error({ mode: "local", to: "" }), undefined);
  assert.equal(error({ from: "  " }), "from");
  assert.equal(error({ to: "" }), "to");
  assert.equal(error({ to: "पटना" }), "to");
});
const message = (trip, lang = 0) =>
  new URL(enquiry(trip, lang)).searchParams.get("text");
test("business details match the registration certificate", () => {
  assert.equal(business.cin, "U79120BR2026PTC087523");
  assert.equal(business.incorporated, "2026-08-21");
  assert.equal(business.name, "Rathvaah Yatra 24-7 Private Limited");
  assert.match(
    business.address,
    /Rani Bag, Bataua, Simri Bakhtiarpur, Saharsa, Bihar 852127/,
  );
});

test("Patna to Saharsa returns final amounts for all three vehicles", () => {
  for (const [car, models, one, round] of [
    ["mini", "Maruti Suzuki", 3546, 6160],
    ["sedan", "Dzire / Aura", 3940, 6930],
    ["suv", "Ertiga", 4334, 7700],
  ]) {
    const vehicle = cars.find((c) => c.id === car);
    assert.equal(vehicle.models, models);
    assert.deepEqual(Object.keys(vehicle).sort(), ["id", "models", "name"]);
    assert.equal(priceFor({ ...ride, car }), one);
    assert.equal(priceFor({ ...ride, car, mode: "round" }), round);
    assert.equal(priceFor({ ...ride, car, mode: "local" }), null);
  }
  assert.equal(priceFor({ ...ride, car: "other" }), null);
  assert.equal(priceFor({ ...ride, mode: "unknown" }), null);
  assert.equal(priceFor({ ...ride, from: "Saharsa", to: "Patna" }), 3760);
});

test("WhatsApp quotes include only the selected vehicle and its total in both languages", () => {
  const round = { ...ride, mode: "round", back: "2027-01-07", car: "suv" };
  assert.match(message(round), /Return/);
  assert.match(message(round), /Ertiga/);
  for (const lang of [0, 1]) {
    const text = message(round, lang);
    assert.match(text, /₹7,700/);
    assert.match(text, /toll|टोल/);
    assert.equal(text.match(/₹/g).length, 1);
    assert.doesNotMatch(text, /Dzire|Maruti|×|km|किमी|distance|दूरी/i);
    assert.match(message(ride, lang), /₹3,940/);
  }
});

test("every location pair resolves in either language, for every vehicle and trip type", () => {
  assert.equal(places.length, 48);
  for (const [en, hi] of places) {
    assert.equal(placeName(hi), en);
    for (const [to, destination] of places) {
      for (const { id: car } of cars)
        for (const mode of ["one", "round"]) {
          const amount = priceFor({ from: en, to, mode, car });
          assert.equal(
            priceFor({ from: hi, to: destination, mode, car }),
            amount,
          );
          if (en === to) assert.equal(amount, null);
          else assert.ok(Number.isSafeInteger(amount) && amount > 0);
          if (mode === "round")
            assert.equal(priceFor({ from: to, to: en, mode, car }), amount);
        }
    }
  }
  for (const r of routes)
    for (const car of cars)
      assert.equal(
        routeEstimate(r, car.id),
        priceFor({ ...ride, to: r.to[0], car: car.id }),
      );
  assert.equal(placeName("PATNA", 1), "पटना");
  assert.equal(placeName(" arrah "), "Ara");
});

test("custom routes use an enquiry and customer input cannot override a total", () => {
  const custom = { ...ride, from: "A & B #2", car: "mini" };
  assert.equal(priceFor(custom), null);
  assert.doesNotMatch(message(custom), /₹|Invalid|undefined/);
  assert.match(message(custom), /A & B #2/);
  assert.equal(priceFor({ ...custom, km: 1 }), null);
  assert.equal(priceFor({ ...ride, km: 1 }), priceFor(ride));
});
test("local rental opens a quote request without requiring a date or price", () => {
  const local = {
    ...ride,
    from: "A & B #2",
    car: "suv",
    mode: "local",
    date: "",
    time: "",
  };
  assert.equal(validateTrip(local, now), null);
  assert.equal(
    new URL(enquiry(local)).origin + new URL(enquiry(local)).pathname,
    "https://wa.me/918002697331",
  );
  const text = message(local);
  assert.match(text, /local rental/);
  assert.match(text, /A & B #2/);
  assert.match(text, /8 hours/);
  assert.match(text, /SUV \(Ertiga\)/);
  assert.doesNotMatch(text, /₹|Drop|Saharsa|undefined|Invalid|IST/);
  assert.match(
    message({ ...local, date: ride.date, time: ride.time }),
    /8:00 AM IST/,
  );
  assert.doesNotMatch(message(local, 1), /₹|टोल/);
});
