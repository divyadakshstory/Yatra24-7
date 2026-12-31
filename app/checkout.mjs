import { modes } from "./rides.mjs";
const prefix = "yatra.trip.";
export function device() {
  let token = localStorage.getItem("yatra.device");
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem("yatra.device", token);
  }
  return token;
}
export function startBooking(trip, lang) {
  device();
  const key = crypto.randomUUID();
  const { from, to, mode, drop, reference, car, time, date, back } = trip;
  const draft = {
    from,
    to,
    mode,
    car,
    time,
    date,
    ...(mode === "round" && { back }),
    ...(["airport", "railway"].includes(mode) && { drop, reference }),
  };
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith(prefix) && !readDraft(k.slice(prefix.length)))
      localStorage.removeItem(k);
  }
  localStorage.setItem(
    prefix + key,
    JSON.stringify({ trip: draft, lang, until: Date.now() + 2 * 3600000 }),
  );
  const url = "/book#" + key;
  const tab = window.open("about:blank", "_blank");
  if (tab) {
    tab.opener = null;
    tab.location.replace(url);
  } else window.location.assign(url);
}
export function readDraft(key) {
  try {
    const d = JSON.parse(localStorage.getItem(prefix + key));
    if (
      d?.until > Date.now() &&
      d.trip &&
      typeof d.trip.from === "string" &&
      typeof d.trip.to === "string" &&
      Object.hasOwn(modes, d.trip.mode)
    )
      return d;
  } catch {}
  return null;
}
export function clearDraft(key) {
  try {
    localStorage.removeItem(prefix + key);
  } catch {}
}
export async function api(action, data = {}) {
  const body = { action, ...data };
  if (action !== "desk") body.device = device();
  const response = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  const result = await response.json().catch(() => ({ error: "unavailable" }));
  if (!response.ok || result.error)
    throw new Error(result.error || "unavailable");
  return result;
}

export function saveChoice(key, car, lang) {
  try {
    const d = readDraft(key);
    if (d)
      localStorage.setItem(
        prefix + key,
        JSON.stringify({ ...d, lang, trip: { ...d.trip, car } }),
      );
  } catch {}
}
