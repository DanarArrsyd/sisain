import "server-only";
import { googleEndpoints } from "./oauth";

const apiEndpoints = {
  revoke: "https://oauth2.googleapis.com/revoke",
  drive: "https://www.googleapis.com/drive/v3",
  sheets: "https://sheets.googleapis.com/v4",
};

/** Alamat tiruan hanya untuk test di komputer. Di Vercel selalu alamat Google asli. */
export function currentEndpoints() {
  const fake = process.env.VERCEL ? undefined : process.env.TEST_GOOGLE_URL;
  if (!fake) return { ...googleEndpoints, ...apiEndpoints };
  const base = `${fake}/google`;
  return {
    authorize: `${base}/authorize`,
    token: `${base}/token`,
    revoke: `${base}/revoke`,
    drive: `${base}/drive`,
    sheets: `${base}/sheets`,
  };
}
