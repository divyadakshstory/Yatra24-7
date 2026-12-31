import { buildPushPayload } from "@block65/webcrypto-web-push";
import { business } from "../app/rides.mjs";

export function pushKey(env) {
  return (env.VAPID_PRIVATE_KEY && env.VAPID_PUBLIC_KEY) || null;
}
function trusted(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    const host = url.hostname;
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.hash &&
      url.pathname.length > 1 &&
      (host === "fcm.googleapis.com" ||
        host === "updates.push.services.mozilla.com" ||
        host === "push.apple.com" ||
        host.endsWith(".push.apple.com") ||
        host.endsWith(".notify.windows.com") ||
        host === "push.services.mozilla.com")
    );
  } catch {
    return false;
  }
}
export function validDevice(sub) {
  return !!(
    trusted(sub?.endpoint) &&
    typeof sub.keys?.auth === "string" &&
    typeof sub.keys?.p256dh === "string" &&
    /^[A-Za-z0-9_-]{22}$/.test(sub.keys.auth) &&
    /^B[A-Za-z0-9_-]{86}$/.test(sub.keys.p256dh)
  );
}
async function sendOne(subscription, event, env, query, send) {
  if (!validDevice(subscription)) return "invalid";
  const options = await buildPushPayload(
    { data: event, options: { ttl: 1800, urgency: "high" } },
    subscription,
    {
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
      subject: "mailto:" + business.email,
    },
  );
  const result = await send(subscription.endpoint, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (result.status === 410 || result.status === 404) {
    await query("DELETE FROM desk_devices WHERE endpoint=?", [
      subscription.endpoint,
    ]);
    return "expired";
  }
  return result.ok ? "accepted" : "failed";
}
export async function deskDevice(body, env, query, send, now) {
  if (!pushKey(env)) return { error: "unconfigured" };
  if (!trusted(body.endpoint)) return { error: "invalid_device" };
  const { endpoint } = body;
  if (body.action === "unsubscribe") {
    await query("DELETE FROM desk_devices WHERE endpoint=?", [endpoint]);
    return { subscribed: false };
  }
  if (body.action === "subscribe") {
    const sub = {
      endpoint,
      expirationTime: null,
      keys: { auth: body.keys?.auth, p256dh: body.keys?.p256dh },
    };
    if (!validDevice(sub)) return { error: "invalid_device" };
    try {
      await crypto.subtle.importKey(
        "raw",
        Uint8Array.from(
          atob(sub.keys.p256dh.replace(/-/g, "+").replace(/_/g, "/") + "="),
          (c) => c.charCodeAt(0),
        ),
        { name: "ECDH", namedCurve: "P-256" },
        false,
        [],
      );
    } catch {
      return { error: "invalid_device" };
    }
    await query(
      "INSERT INTO desk_devices(endpoint,subscription,created) VALUES (?,?,?) ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription,created=excluded.created",
      [endpoint, JSON.stringify(sub), now],
    );
    return { subscribed: true };
  }
  const [device] = await query(
    "SELECT subscription FROM desk_devices WHERE endpoint=?",
    [endpoint],
  );
  if (body.action === "test-push" && device)
    return {
      result: await sendOne(
        JSON.parse(device.subscription),
        { event: "test" },
        env,
        query,
        send,
      ),
    };
  return { subscribed: !!device };
}
export async function pushTeam(row, env, query, send) {
  if (!pushKey(env)) return;
  // Leave passenger and trip data on the restricted desk, off the lock screen.
  const event = {
    event: row.cancelled ? "cancelled" : "confirmed",
    ref: row.id.slice(-6),
  };
  const devices = await query("SELECT subscription FROM desk_devices", []);
  for (let i = 0; i < devices.length; i += 5) {
    await Promise.allSettled(
      devices
        .slice(i, i + 5)
        .map(async (d) =>
          sendOne(JSON.parse(d.subscription), event, env, query, send),
        ),
    );
  }
}
