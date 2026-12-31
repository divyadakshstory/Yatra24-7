import { tripTotal } from "./quotes.mjs";

export const lines = ["8603998990", "8002697331", "6299055745"].map(
  (number) => ({
    phone: "91" + number,
    label: number.slice(0, 5) + " " + number.slice(5),
  }),
);
export const business = {
  name: "Rathvaah Yatra 24-7 Private Limited",
  brand: "Yatra 24-7",
  cin: "U79120BR2026PTC087523",
  incorporated: "2026-08-21",
  address:
    "Ward No. 15, Rani Bag, Bataua, Simri Bakhtiarpur, Saharsa, Bihar 852127",
  gstin: "10AAQCR2383C1ZM",
  email: "Kumarshushant844@gmail.com",
  phone: lines[0].phone,
  phoneLabel: lines[0].label,
  whatsapp: lines[1].phone,
  site: "https://www.yatra24-7.com",
};

export const modes = {
  one: ["One way", "एक तरफ़"],
  round: ["Round trip", "आना-जाना"],
  local: ["Rental", "रेंटल"],
  airport: ["Airport", "एयरपोर्ट"],
  railway: ["Railway", "रेलवे"],
};
export const cars = [
  {
    id: "mini",
    name: ["Mini", "मिनी"],
    models: "Maruti Suzuki",
  },
  {
    id: "sedan",
    name: ["Sedan", "सेडान"],
    models: "Dzire / Aura",
  },
  {
    id: "suv",
    name: ["SUV", "एसयूवी"],
    models: "Ertiga",
  },
];
export const routes = [
  ["Rajgir", "राजगीर", "rajgir"],
  ["Saharsa", "सहरसा", "saharsa"],
  ["Gaya", "गया", "gaya"],
  ["Muzaffarpur", "मुज़फ़्फ़रपुर", "muzaffarpur"],
  ["Begusarai", "बेगूसराय"],
  ["Khagaria", "खगड़िया"],
  ["Munger", "मुंगेर"],
  ["Lakhisarai", "लखीसराय"],
  ["Bihar Sharif", "बिहार शरीफ़"],
  ["Nawada", "नवादा"],
  ["Sheikhpura", "शेखपुरा"],
].map(([en, hi, art]) => ({ to: [en, hi], art }));
export const places = [
  ["Patna", "पटना"],
  ["Patna Airport", "पटना एयरपोर्ट"],
  ["Patna Junction", "पटना जंक्शन"],
  ...routes.map((route) => route.to),
  ["Darbhanga", "दरभंगा"],
  ["Darbhanga Airport", "दरभंगा एयरपोर्ट"],
  ["Bhagalpur", "भागलपुर"],
  ["Madhepura", "मधेपुरा"],
  ["Supaul", "सुपौल"],
  ["Purnea", "पूर्णिया"],
  ["Bodh Gaya", "बोधगया"],
  ["Chhapra", "छपरा"],
  ["Siwan", "सीवान"],
  ["Ara", "आरा"],
  ["Gopalganj", "गोपालगंज"],
  ["Samastipur", "समस्तीपुर"],
  ["Hajipur", "हाजीपुर"],
  ["Madhubani", "मधुबनी"],
  ["Sitamarhi", "सीतामढ़ी"],
  ["Araria", "अररिया"],
  ["Arwal", "अरवल"],
  ["Aurangabad", "औरंगाबाद"],
  ["Banka", "बांका"],
  ["Bhabua", "भभुआ"],
  ["Bettiah", "बेतिया"],
  ["Buxar", "बक्सर"],
  ["Jamui", "जमुई"],
  ["Jehanabad", "जहानाबाद"],
  ["Katihar", "कटिहार"],
  ["Kishanganj", "किशनगंज"],
  ["Motihari", "मोतिहारी"],
  ["Sasaram", "सासाराम"],
  ["Sheohar", "शिवहर"],
  ["Simri Bakhtiyarpur", "सिमरी बख्तियारपुर"],
  ["Barauni", "बरौनी"],
  ["Mokama", "मोकामा"],
  ["Forbesganj", "फारबिसगंज"],
  ["Bakhtiyarpur", "बख्तियारपुर"],
];
export const clean = (s) =>
  s.trim().normalize("NFC").replace(/\s+/g, " ").toLowerCase();
const aliases = new Map(
  Object.entries({
    purnia: "purnea",
    arrah: "ara",
    chapra: "chhapra",
    "बिहार शरीफ": "bihar sharif",
    मुजफ्फरपुर: "muzaffarpur",
    खगड़िया: "khagaria",
    खगडिया: "khagaria",
    सिवान: "siwan",
    हाजीपुर: "hajipur",
    biharsarif: "bihar sharif",
    biharsharif: "bihar sharif",
    "simri bakhtiarpur": "simri bakhtiyarpur",
    "patna jn": "patna junction",
    "patna railway station": "patna junction",
  }).map(([key, value]) => [clean(key), value]),
);
export function placeName(s, lang = 0) {
  const key = aliases.get(clean(s)) ?? clean(s);
  return (
    places.find((names) => names.some((n) => clean(n) === key))?.[lang] ??
    s.trim()
  );
}
export const isTransfer = (mode) => mode === "airport" || mode === "railway";
export function switchMode(trip, mode, lang = 0) {
  if (mode === trip.mode) return trip;
  const updated = { ...trip, mode };
  // Keep separate route drafts so changing a transfer never overwrites a city trip.
  const group = (type) =>
    isTransfer(type) ? type : type === "local" ? "local" : "city";
  const prev = group(trip.mode),
    next = group(mode);
  if (next === prev) return updated;
  const drafts = {
    ...trip.drafts,
    [prev]: {
      from: trip.from,
      to: trip.to,
      drop: trip.drop,
      reference: trip.reference,
    },
  };
  const terminal = mode === "airport" ? "Patna Airport" : "Patna Junction";
  const source = isTransfer(trip.mode)
    ? trip.drop
      ? trip.from
      : trip.to
    : trip.from;
  const dest = isTransfer(trip.mode) ? source : trip.to;
  const initial = isTransfer(mode)
    ? { from: terminal, to: placeName(dest) === terminal ? "" : dest }
    : { from: source, to: trip.to };
  const draft = drafts[next] || initial;
  return {
    ...updated,
    drafts,
    from: placeName(draft.from, lang),
    to: placeName(draft.to, lang),
    drop: draft.drop ?? false,
    reference: draft.reference ?? "",
  };
}
export function priceFor({ from, to, mode, car }) {
  if (mode === "local" || !from || !to) return null;
  return tripTotal(
    placeName(from),
    placeName(to),
    isTransfer(mode) ? "one" : mode,
    car,
  );
}
export function routeEstimate(route, car, from = "Patna") {
  return priceFor({ mode: "one", car, from, to: route.to[0] });
}
export function money(x) {
  return "₹" + x.toLocaleString("en-IN");
}
export const indiaDay = (now = Date.now()) =>
  new Date(now + 330 * 60000).toISOString().slice(0, 10);
export function validateTrip(t, now = Date.now()) {
  if (!t.from.trim())
    return ["from", "Enter a pickup location.", "पिकअप की जगह लिखें।"];
  if (t.mode !== "local") {
    if (!t.to.trim())
      return ["to", "Enter your destination.", "जहाँ जाना है वह जगह लिखें।"];
    if (clean(placeName(t.from)) === clean(placeName(t.to)))
      return [
        "to",
        "Choose a different destination.",
        "पिकअप और ड्रॉप अलग होने चाहिए।",
      ];
  }
  if (t.mode === "local" && !t.date && !t.time) return null;
  if (!t.date || t.date < indiaDay(now))
    return [
      "date",
      "Select today or a later date.",
      "आज की या बाद की तारीख चुनें।",
    ];
  const start = Date.parse(t.date + "T" + t.time + ":00+05:30");
  if (!Number.isFinite(start) || start <= now)
    return [
      "time",
      "Choose a future pickup time (IST).",
      "आगे का समय चुनें (भारतीय समय)।",
    ];
  if (t.mode === "round" && (!t.back || t.back < t.date))
    return [
      "back",
      "Select a return date on or after pickup.",
      "वापसी की सही तारीख चुनें।",
    ];
  return null;
}
export function dateText(date, lang = 0) {
  return new Date(date + "T12:00:00+05:30").toLocaleDateString(
    lang ? "hi-IN" : "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    },
  );
}
export function timeText(value) {
  const [hour, min] = value.split(":");
  return (
    (hour % 12 || 12) + ":" + min + " " + (Number(hour) < 12 ? "AM" : "PM")
  );
}
export const whatsapp = (text) =>
  "https://wa.me/" + business.whatsapp + "?text=" + encodeURIComponent(text);
export function enquiry(t, lang = 0) {
  const car = cars.find((c) => c.id === t.car);
  const total = priceFor(t);
  const local = t.mode === "local";
  const at =
    t.date && t.time
      ? dateText(t.date, lang) + " · " + timeText(t.time) + " IST"
      : null;
  return whatsapp(
    [
      local
        ? lang
          ? "नमस्ते Yatra 24-7, मुझे लोकल रेंटल का किराया जानना है।"
          : "Hello Yatra 24-7, please quote a local rental."
        : lang
          ? "नमस्ते Yatra 24-7, मुझे कैब चाहिए।"
          : "Hello Yatra 24-7, I would like to request a cab.",
      modes[t.mode][lang] +
        (isTransfer(t.mode)
          ? t.drop
            ? lang
              ? " ड्रॉप"
              : " drop-off"
            : lang
              ? " पिकअप"
              : " pickup"
          : "") +
        " · " +
        car.name[lang] +
        " (" +
        car.models +
        ")",
      isTransfer(t.mode) &&
        t.reference?.trim() &&
        (t.mode === "airport"
          ? lang
            ? "फ़्लाइट"
            : "Flight"
          : lang
            ? "ट्रेन"
            : "Train") +
          " – " +
          t.reference.trim(),
      (lang ? "पिकअप – " : "Pickup – ") + t.from.trim(),
      local
        ? t.hours + (lang ? " घंटे" : " hours")
        : (lang ? "ड्रॉप – " : "Drop – ") + t.to.trim(),
      at,
      t.mode === "round" &&
        t.back &&
        (lang ? "वापसी – " : "Return – ") + dateText(t.back, lang),
      total &&
        (lang ? "अनुमानित किराया – " : "Estimated fare – ") +
          money(total) +
          (lang ? " + टोल" : " + toll"),
      lang
        ? "कृपया उपलब्धता और सभी शुल्क सहित कुल किराया बताएं।"
        : "Please confirm availability and the full fare including any extra charges.",
    ]
      .filter(Boolean)
      .join("\n"),
  );
}
