import { PlainCodec } from "./codec";
import { AesCodec } from "./aes";
import { ApishCodec } from "./apishCodec";
import { HttpTransport } from "./httpTransport";

/**
 * NEXT_PUBLIC_ENCRYPT selects the codec:
 *   "apish" | "apisi" → ApishCodec  (PayBy random-key AES-256-CBC + Ol header)
 *   "aes"   → AesCodec    (fixed key/IV)
 *   (unset) → PlainCodec  (plaintext JSON)
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function pickCodec() {
  switch (process.env.NEXT_PUBLIC_ENCRYPT) {
    case "apish": return new ApishCodec();
    case "aes": return new AesCodec();
    case "apisi": return new ApishCodec();
    default: return new PlainCodec();
  }
}

export const transport = new HttpTransport(BASE_URL, pickCodec());
