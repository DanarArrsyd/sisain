import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { GoogleApiError, GoogleDisconnectedError, callGoogle, requestAccessToken, revokeToken } from "./api.ts";

async function serve(statuses: number[], body: object, run: (url: string, calls: () => number) => Promise<void>) {
  let calls = 0;
  const server = createServer((_, res) => {
    res.writeHead(statuses[Math.min(calls++, statuses.length - 1)]!, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, () => calls);
  } finally {
    server.close();
  }
}

test("429 dicoba ulang sampai berhasil", () =>
  serve([429, 429, 200], { id: "x" }, async (url, calls) => {
    assert.deepEqual(await callGoogle(url, "t", {}, { baseDelay: 1 }), { id: "x" });
    assert.equal(calls(), 3);
  }));

test("429 terus-menerus berhenti setelah tiga kali", () =>
  serve([429], {}, async (url, calls) => {
    await assert.rejects(callGoogle(url, "t", {}, { baseDelay: 1 }), GoogleApiError);
    assert.equal(calls(), 3);
  }));

test("500 tidak diulang, karena filenya mungkin sudah jadi", () =>
  serve([500], {}, async (url, calls) => {
    await assert.rejects(callGoogle(url, "t", {}, { baseDelay: 1 }), GoogleApiError);
    assert.equal(calls(), 1);
  }));

test("izin yang dicabut dibedakan dari gangguan Google", async () => {
  await serve([400], { error: "invalid_grant" }, (url) =>
    assert.rejects(requestAccessToken(url, { id: "a", secret: "b" }, "r"), GoogleDisconnectedError));
  await serve([503], {}, (url) =>
    assert.rejects(requestAccessToken(url, { id: "a", secret: "b" }, "r"), GoogleApiError));
});

test("mencabut izin yang sudah tidak ada dianggap berhasil, gangguan Google tidak", async () => {
  await serve([200], {}, (url) => revokeToken(url, "r"));
  await serve([400], { error: "invalid_token" }, (url) => revokeToken(url, "r"));
  await serve([503], {}, (url) => assert.rejects(revokeToken(url, "r"), GoogleApiError));
});
