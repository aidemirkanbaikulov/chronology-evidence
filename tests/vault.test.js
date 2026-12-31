import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../src/demo.js";
import { seal, unseal } from "../src/vault.js";
test("Функциональная проверка Web Crypto и отказ при повреждении", async () => {
  const p = demo(),
    pw = crypto.randomUUID();
  const v = await seal(p, pw),
    v2 = await seal(p, pw);
  assert(!JSON.stringify(v).includes(p.title));
  assert.notEqual(v.iv, v2.iv);
  assert.notEqual(v.salt, v2.salt);
  assert.deepEqual(await unseal(v, pw), p);
  await assert.rejects(unseal(v, crypto.randomUUID()));
  const data = Buffer.from(v.ciphertext, "base64");
  data[5] ^= 1;
  for (let m of [
    { version: 2 },
    { iterations: 2147483647 },
    { ciphertext: data.toString("base64") },
    { iv: "123" },
    { cipher: "AES" },
  ])
    await assert.rejects(unseal({ ...v, ...m }, pw));
});
