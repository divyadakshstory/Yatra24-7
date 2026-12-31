import { deskDevice, pushKey, pushTeam } from "./desk-alerts.mjs";
import {
  cars,
  priceFor,
  placeName,
  isTransfer,
  validateTrip,
  dateText,
  timeText,
  money,
  modes,
} from "../app/rides.mjs";

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const validKey = (key) => typeof key === "string" && uuid.test(key);
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const error = (code, status = 400) => json({ error: code }, status);
async function digest(value) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
const clean = (s, n) =>
  typeof s === "string" && s.length <= n && !/[\u0000-\u001f\u007f]/.test(s)
    ? s.trim().replace(/\s+/g, " ")
    : "";
function day(d) {
  if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const at = Date.parse(d + "T12:00:00Z");
  return Number.isFinite(at) && new Date(at).toISOString().slice(0, 10) === d;
}
function validated(raw, passenger, now) {
  if (
    !raw ||
    !passenger ||
    !["one", "round", "airport", "railway"].includes(raw.mode) ||
    !cars.some((c) => c.id === raw.car) ||
    !day(raw.date) ||
    typeof raw.time !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time)
  )
    return null;
  const trip = {
    mode: raw.mode,
    car: raw.car,
    from: placeName(clean(raw.from, 90)),
    to: placeName(clean(raw.to, 90)),
    date: raw.date,
    time: raw.time,
  };
  if (raw.mode === "round") {
    if (!day(raw.back)) return null;
    trip.back = raw.back;
  }
  if (isTransfer(trip.mode)) {
    trip.drop = raw.drop === true;
    trip.reference = clean(raw.reference, 20);
    if (
      !(trip.drop ? trip.to : trip.from).endsWith(
        trip.mode === "airport" ? " Airport" : " Junction",
      )
    )
      return null;
  }
  if (validateTrip(trip, now)) return null;
  const total = priceFor(trip);
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  const p = {
    name: clean(passenger.name, 80),
    phone: clean(passenger.phone, 18)
      .replace(/[\s-]/g, "")
      .replace(/^\+91/, ""),
    count: passenger.count,
    pickup: clean(passenger.pickup, 180),
    destination: clean(passenger.destination, 180),
  };
  if (
    !/\p{L}/u.test(p.name) ||
    p.name.length < 2 ||
    !/^[6-9]\d{9}$/.test(p.phone) ||
    !Number.isInteger(p.count) ||
    p.count < 1 ||
    p.count > (trip.car === "suv" ? 6 : 4) ||
    p.pickup.length < 3 ||
    p.destination.length < 3
  )
    return null;
  return { trip, passenger: p, total };
}
function ticket(row, desk = false) {
  return {
    ...JSON.parse(row.payload),
    id: row.id,
    created: row.created,
    pickup: row.pickup,
    cancelled: row.cancelled,
    status: row.cancelled ? "cancelled" : "confirmed",
    alert: row.cancelled ? row.cancellation_notice : row.notice,
    ...(desk && { initialAlert: row.notice }),
  };
}
const whatsappSender = "918603998990";
const alertRecipient = "916299055745";
function configured(env) {
  return !!(
    /^\d+$/.test(env.WA_ACCOUNT_ID) &&
    env.WA_TEMPLATE === "yatra_booking_alert" &&
    env.WA_LANGUAGE === "en" &&
    env.WA_ACCESS_TOKEN &&
    /^\d+$/.test(env.WA_PHONE_NUMBER_ID) &&
    /^v\d+\.\d+$/.test(env.WA_GRAPH_VERSION)
  );
}
function senderURL(env) {
  return (
    "https://graph.facebook.com/" +
    env.WA_GRAPH_VERSION +
    "/" +
    env.WA_PHONE_NUMBER_ID
  );
}
async function checkSender(env, send) {
  if (!configured(env)) return "not_configured";
  try {
    const status = await inspect(env, env.WA_ACCESS_TOKEN, send);
    if (status.issue === "approved") return "verified";
    if (!status.sender && status.issue !== "sender_mismatch") return "failed";
    return status.issue;
  } catch {
    return "failed";
  }
}
async function lookup(env, token, send, path) {
  const endpoint =
    "https://graph.facebook.com/" +
    env.WA_GRAPH_VERSION +
    "/" +
    env.WA_ACCOUNT_ID +
    "/" +
    path;
  try {
    const result = await send(endpoint, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(5500),
      headers: { Authorization: "Bearer " + token },
    });
    const data = await result.json();
    if (!result.ok || data?.error) {
      const code = data?.error?.code;
      if (code === 190 || result.status === 401)
        return { error: "invalid_token" };
      if ([10, 100, 200].includes(code) || result.status === 403)
        return { error: "account_access" };
      return { error: "provider" };
    }
    return Array.isArray(data?.data)
      ? { items: data.data, more: Boolean(data.paging?.next) }
      : { error: "provider" };
  } catch {
    return { error: "provider" };
  }
}
async function inspect(env, token, send) {
  const numbers = await lookup(
    env,
    token,
    send,
    "phone_numbers?fields=id,display_phone_number&limit=50",
  );
  if (numbers.error) return { issue: numbers.error };
  if (
    !numbers.items.some(
      (n) =>
        String(n.id) === env.WA_PHONE_NUMBER_ID &&
        String(n.display_phone_number).replace(/\D/g, "") === whatsappSender,
    )
  )
    return { issue: "sender_mismatch" };
  const list = await lookup(
    env,
    token,
    send,
    "message_templates?name=" +
      encodeURIComponent(env.WA_TEMPLATE) +
      "&fields=name,language,status,category,components",
  );
  if (list.error) return { sender: true, issue: list.error };
  let matching = list.items.filter((t) => t.name === env.WA_TEMPLATE);
  if (!matching.length) {
    // Confirm an empty name lookup with the account catalog. Do not infer
    // absence from truncated results, or follow provider-supplied URLs.
    const catalog = await lookup(
      env,
      token,
      send,
      "message_templates?fields=name,language,status,category,components&limit=100",
    );
    if (catalog.error) return { sender: true, issue: catalog.error };
    matching = catalog.items.filter((t) => t.name === env.WA_TEMPLATE);
    if (!matching.length && (catalog.more || list.more))
      return { sender: true, issue: "partial" };
  }
  const template = matching.find((t) => t.language === env.WA_LANGUAGE);
  if (!template)
    return { sender: true, issue: matching.length ? "language" : "missing" };
  if (template.status !== "APPROVED") {
    const statuses = {
      PENDING: "pending",
      IN_APPEAL: "pending",
      REJECTED: "rejected",
      PAUSED: "paused",
      DISABLED: "disabled",
    };
    return { sender: true, issue: statuses[template.status] || "inactive" };
  }
  if (template.category !== "UTILITY")
    return { sender: true, issue: "category" };
  const parts = template.components || [];
  const vars = parts
    .find((p) => p.type === "BODY")
    ?.text?.match(/\{\{[^{}]+\}\}/g);
  if (
    vars?.join("|") !== "{{1}}|{{2}}|{{3}}|{{4}}|{{5}}|{{6}}" ||
    parts.some(
      (p) =>
        p.type !== "BODY" &&
        !(p.type === "FOOTER" && !p.text?.includes("{{")) &&
        !(
          p.type === "HEADER" &&
          p.format === "TEXT" &&
          !p.text?.includes("{{")
        ),
    )
  )
    return { sender: true, issue: "format" };
  return { sender: true, issue: "approved" };
}
async function notify(record, env, send) {
  if (env.WA_ENABLED !== true) return "not_configured";
  const check = await checkSender(env, send);
  if (check !== "verified") return check;
  const { passenger: p, trip: t, id, total, status } = record;
  const params = [
    status.toUpperCase(),
    id,
    modes[t.mode][0] + " · " + t.from + " to " + t.to,
    dateText(t.date) +
      " " +
      timeText(t.time) +
      " IST" +
      (t.back ? " / return " + dateText(t.back) : ""),
    cars.find((c) => c.id === t.car).name[0] +
      " · " +
      p.count +
      " pax · " +
      money(total),
    p.name + " +91 " + p.phone,
  ];
  try {
    const response = await send(senderURL(env) + "/messages", {
      redirect: "error",
      method: "POST",
      signal: AbortSignal.timeout(5500),
      headers: {
        Authorization: "Bearer " + env.WA_ACCESS_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: alertRecipient,
        type: "template",
        template: {
          name: env.WA_TEMPLATE,
          language: { code: env.WA_LANGUAGE || "en" },
          components: [
            {
              type: "body",
              parameters: params.map((text) => ({ type: "text", text })),
            },
          ],
        },
      }),
    });
    if (!response.ok) return "failed";
    return (await response.json()).messages?.[0]?.id ? "accepted" : "failed";
  } catch {
    return "failed";
  }
}
async function announce(row, query, env, send) {
  const col = row.cancelled ? "cancellation_notice" : "notice";
  const [whatsappResult] = await Promise.allSettled([
    notify(ticket(row), env, send),
    pushTeam(row, env, query, send),
  ]);
  row[col] =
    whatsappResult.status === "fulfilled" ? whatsappResult.value : "failed";
  // The reservation already exists. A provider outage must not undo it.
  try {
    await query("UPDATE bookings SET " + col + "=? WHERE id=?", [
      row[col],
      row.id,
    ]);
  } catch {
    /* Pending state stays visible at the desk. */
  }
  return json({ booking: ticket(row) });
}
export async function handleBooking(
  req,
  {
    query,
    env = {},
    viewer = null,
    staff = false,
    now = Date.now(),
    send = fetch,
  },
) {
  if (req.method !== "POST") return error("method", 405);
  if (
    !req.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return error("forbidden", 403);
  if (Number(req.headers.get("content-length")) > 10000)
    return error("size", 413);
  let body;
  try {
    const raw = await req.text();
    if (raw.length > 10000) return error("size", 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object") return error("input");
  } catch {
    return error("input");
  }
  try {
    const { action, key, id } = body;
    if (
      [
        "desk",
        "check-sender",
        "subscribe",
        "unsubscribe",
        "test-push",
        "subscription",
      ].includes(action)
    ) {
      const secret = env.BOOKING_DESK_KEY;
      if (
        !staff &&
        !(
          secret?.length >= 32 &&
          typeof body.secret === "string" &&
          (await digest(secret)) === (await digest(body.secret))
        )
      )
        return error("restricted", 403);
      if (action === "check-sender")
        return json({ sender: await checkSender(env, send) });
      if (action !== "desk") {
        const outcome = await deskDevice(body, env, query, send, now);
        return json(outcome, outcome.error ? 400 : 200);
      }
      const offset =
        Number.isSafeInteger(body.offset) && body.offset > 0 ? body.offset : 0;
      const rows = await query(
        "SELECT * FROM bookings ORDER BY COALESCE(cancelled,created) DESC,id DESC LIMIT 31 OFFSET ?",
        [offset],
      );
      return json({
        bookings: rows.slice(0, 30).map((r) => ticket(r, true)),
        more: rows.length > 30,
        pushKey: pushKey(env),
        whatsappReady: configured(env) && env.WA_ENABLED === true,
      });
    }
    if (!viewer && !validKey(body.device)) return error("device", 403);
    const owner = await digest(
      viewer ? "user:" + viewer : "device:" + body.device,
    );
    if (action === "list") {
      const rows = await query(
        "SELECT * FROM bookings WHERE owner=? ORDER BY created DESC",
        [owner],
      );
      return json({ bookings: rows.map((r) => ticket(r)) });
    }
    if (action === "cancel") {
      if (typeof id !== "string" || !/^YT-[A-F0-9]{16}$/.test(id))
        return error("missing", 404);
      const [updated] = await query(
        "UPDATE bookings SET cancelled=?, cancellation_notice='pending' WHERE id=? AND owner=? AND cancelled IS NULL AND pickup>? RETURNING *",
        [now, id, owner, now],
      );
      if (updated) return announce(updated, query, env, send);
      const [old] = await query(
        "SELECT * FROM bookings WHERE id=? AND owner=?",
        [id, owner],
      );
      if (!old) return error("missing", 404);
      return old.cancelled
        ? json({ booking: ticket(old) })
        : error("started", 409);
    }
    if (!validKey(key) || !["get", "confirm"].includes(action))
      return error("input");
    const request = await digest(owner + ":" + key);
    const find = async () =>
      (
        await query("SELECT * FROM bookings WHERE request=? AND owner=?", [
          request,
          owner,
        ])
      )[0];
    const prior = await find();
    if (prior || action === "get")
      return json({ booking: prior ? ticket(prior) : null });
    const payload = validated(body.trip, body.passenger, now);
    if (!payload) return error("invalid", 422);
    if (body.estimate !== payload.total) return error("price", 409);
    const bookingId =
      "YT-" + crypto.randomUUID().replaceAll("-", "").slice(-16).toUpperCase();
    const pickup = Date.parse(
      payload.trip.date + "T" + payload.trip.time + ":00+05:30",
    );
    const [row] = await query(
      "INSERT INTO bookings(id,owner,request,payload,pickup,created,notice) SELECT ?,?,?,?,?,?,'pending' WHERE (SELECT COUNT(*) FROM bookings WHERE owner=? AND created>?) < 10 ON CONFLICT(request) DO NOTHING RETURNING *",
      [
        bookingId,
        owner,
        request,
        JSON.stringify(payload),
        pickup,
        now,
        owner,
        now - 3600000,
      ],
    );
    if (!row) {
      const existing = await find();
      return existing
        ? json({ booking: ticket(existing) })
        : error("limit", 429);
    }
    return announce(row, query, env, send);
  } catch {
    return error("unavailable", 503);
  }
}
