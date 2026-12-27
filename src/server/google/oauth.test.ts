import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { DRIVE_SCOPE, authorizeUrl, createFlow, googleEndpoints, readGrant } from "./oauth.ts";

const claims = { iss: "https://accounts.google.com", aud: "client", sub: "123", exp: 2_000 };
const body = (changes: object = {}, rest: object = {}) => ({
  id_token: `x.${Buffer.from(JSON.stringify({ ...claims, ...changes })).toString("base64url")}.x`,
  refresh_token: "1//r",
  scope: `openid ${DRIVE_SCOPE}`,
  ...rest,
});
const read = (value: unknown) => readGrant(value, "client", 1_000_000);

test("alamat izin hanya meminta identitas dan drive.file, dengan PKCE", () => {
  const { state, verifier } = createFlow();
  const url = new URL(authorizeUrl(googleEndpoints, { clientId: "client", redirectUri: "https://a.test/cb", state, verifier, email: "a@example.test" }));
  assert.equal(url.searchParams.get("scope"), `openid email ${DRIVE_SCOPE}`);
  assert.equal(url.searchParams.get("access_type"), "offline");
  assert.equal(url.searchParams.get("state"), state);
  assert.equal(url.searchParams.get("code_challenge"), createHash("sha256").update(verifier).digest("base64url"));
  assert.ok(!url.href.includes(verifier));
});

test("menerima izin yang sah dan mengenali scope Drive yang tidak dicentang", () => {
  assert.deepEqual(read(body()), { sub: "123", refreshToken: "1//r", hasDriveScope: true });
  assert.equal(read(body({}, { scope: "openid email" }))?.hasDriveScope, false);
  assert.equal(read(body({}, { scope: `${DRIVE_SCOPE}.readonly` }))?.hasDriveScope, false);
});

test("menolak penerbit, client, masa berlaku, dan jawaban yang salah", () => {
  for (const value of [
    body({ iss: "https://jahat.test" }),
    body({ aud: "client-lain" }),
    body({ exp: 1_000 }),
    body({ sub: undefined }),
    body({}, { refresh_token: undefined }),
    body({}, { id_token: "rusak" }),
    null,
  ]) {
    assert.equal(read(value), null);
  }
});
