import "server-only";
import { googleEndpoints } from "./oauth";

/** Alamat tiruan hanya untuk test di komputer. Di Vercel selalu alamat Google asli. */
export function currentEndpoints() {
  const fake = process.env.VERCEL ? undefined : process.env.TEST_GOOGLE_URL;
  return fake ? { authorize: `${fake}/google/authorize`, token: `${fake}/google/token` } : googleEndpoints;
}
