import { createClient } from "@libsql/client/http";
import { storageProvider } from "./release.mjs";

export function connectTurso(env) {
  if (storageProvider(env) !== "turso")
    throw Error("Booking database unavailable");
  return createClient({
    url: env.TURSO_DATABASE_URL,
    authToken: env.TURSO_AUTH_TOKEN,
    fetch: (req, opts) =>
      fetch(req, {
        ...opts,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }),
  });
}

export async function tursoQuery(client, sql, args = []) {
  const result = await client.execute({ sql, args });
  return result.rows;
}
