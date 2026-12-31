// Only configuration checks belong here. No database IDs or credentials leave the server.
export function hasStorage(env) {
  return !!(env.CF_ACCOUNT_ID && env.CF_DATABASE_ID && env.CF_D1_TOKEN);
}
export function allowLocal(env) {
  return (
    env.NODE_ENV === "development" &&
    !env.VERCEL &&
    !env.CF_ACCOUNT_ID &&
    !env.CF_DATABASE_ID &&
    !env.CF_D1_TOKEN
  );
}
export function bookingsReady(env) {
  if (allowLocal(env)) return true;
  return hasStorage(env) && (env.BOOKING_DESK_KEY?.trim().length || 0) >= 32;
}
export function liveAlerts(env) {
  return (
    env.WA_ENABLED === "1" &&
    env.NEXT_PUBLIC_PREVIEW !== "1" &&
    (!env.VERCEL_ENV || env.VERCEL_ENV === "production")
  );
}
export function bookingSettings(env) {
  return {
    BOOKING_DESK_KEY: env.BOOKING_DESK_KEY,
    VAPID_PRIVATE_KEY: env.VAPID_PRIVATE_KEY,
    VAPID_PUBLIC_KEY: env.VAPID_PUBLIC_KEY,
    WA_ACCESS_TOKEN: env.WA_ACCESS_TOKEN,
    WA_ACCOUNT_ID: env.WA_ACCOUNT_ID,
    WA_PHONE_NUMBER_ID: env.WA_PHONE_NUMBER_ID,
    WA_TEMPLATE: env.WA_TEMPLATE || "yatra_booking_alert",
    WA_LANGUAGE: env.WA_LANGUAGE || "en",
    WA_GRAPH_VERSION: env.WA_GRAPH_VERSION || "v25.0",
    WA_ENABLED: liveAlerts(env),
  };
}
export function bookingFallback(status = 503) {
  return Response.json(
    { error: "offline" },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
