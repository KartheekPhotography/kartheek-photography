// Generates your private push-notification keys. Run on YOUR computer:  node tools/gen-vapid.mjs
import { generateKeyPairSync } from "node:crypto";
const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const pub = publicKey.export({ format: "jwk" }), prv = privateKey.export({ format: "jwk" });
const raw = Buffer.concat([Buffer.from([4]), Buffer.from(pub.x, "base64url"), Buffer.from(pub.y, "base64url")]).toString("base64url");
console.log("\nVAPID_PUBLIC_KEY  = " + raw + "\nVAPID_PRIVATE_KEY = " + prv.d + "\n");
console.log("Keep the private key secret. Add both as secrets (see CRM_UPGRADE_README.md, 'Phone notifications').\n");
