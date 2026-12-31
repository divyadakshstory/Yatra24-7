import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { connectTurso } from "./turso.mjs";

// Only the initial, additive schema is applied here. Production migrations
// that change existing columns or rows require an explicit release step.
export async function initialize(client) {
  const statements = ["0000_bookings", "0001_desk_devices"].flatMap((file) =>
    readFileSync(
      new URL("../database/" + file + ".sql", import.meta.url),
      "utf8",
    )
      .split("--> statement-breakpoint")
      .map((sql) => sql.trim())
      .filter(Boolean)
      .map((sql) => {
        const create = /^CREATE (?:TABLE|UNIQUE INDEX|INDEX) /;
        if (!create.test(sql)) throw new Error("Unexpected migration");
        return sql.replace(create, "$&IF NOT EXISTS ");
      }),
  );
  await client.batch(
    [
      ...statements,
      "SELECT id,request,owner,payload,pickup,created,cancelled,notice,cancellation_notice FROM bookings LIMIT 0",
      "SELECT endpoint,subscription,created FROM desk_devices LIMIT 0",
    ],
    "write",
  );
}

export async function prepare(env) {
  if (env.VERCEL_ENV !== "production" && env.CONTEXT !== "production") return;
  if (!env.TURSO_DATABASE_URL && !env.TURSO_AUTH_TOKEN) return;
  const client = connectTurso(env);
  try {
    await initialize(client);
    console.info("Verified booking and staff tables.");
  } finally {
    client.close();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  prepare(process.env).catch(() => {
    // Provider errors can contain database addresses. Do not log raw errors.
    console.error(
      "Could not initialize the booking database. Check the production connection.",
    );
    process.exitCode = 1;
  });
}
