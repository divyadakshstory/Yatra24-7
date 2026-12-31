// Run only in a private terminal. Keep this new key pair in server secret storage.
import { generateKeyPairSync } from "node:crypto";
const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const { x, y, d } = privateKey.export({ format: "jwk" });
console.log(
  "VAPID_PUBLIC_KEY=" +
    Buffer.concat([
      Buffer.from([4]),
      Buffer.from(x, "base64url"),
      Buffer.from(y, "base64url"),
    ]).toString("base64url"),
);
console.log("VAPID_PRIVATE_KEY=" + d);
