import { validate, check } from "./domain.js";
const utf8 = new TextEncoder(),
  version = {
    format: "case-vault",
    version: 1,
    kdf: "PBKDF2-HMAC-SHA-256",
    iterations: 600000,
    cipher: "AES-256-GCM",
  };
export const capable = () =>
  Boolean(globalThis.crypto?.subtle && globalThis.crypto?.getRandomValues);
function encode(a) {
  let bin = "";
  for (let i = 0; i < a.length; i += 16384)
    bin += String.fromCharCode(...a.subarray(i, i + 16384));
  return btoa(bin);
}
function decode(s, limit) {
  check(typeof s === "string" && s.length <= limit, "Неверный размер поля");
  let b = atob(s);
  check(btoa(b) === s, "Недопустимая кодировка");
  let a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a;
}
async function derive(password, salt) {
  check(capable(), "Web Crypto недоступен. Не сохраняйте данные открыто.");
  check(
    typeof password === "string" &&
      password.length <= 1024 &&
      password.trim().length >= 12,
    "Нужен пароль не короче 12 знаков",
  );
  let raw = utf8.encode(password);
  const base = await crypto.subtle.importKey("raw", raw, "PBKDF2", false, [
    "deriveKey",
  ]);
  raw.fill(0);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: version.iterations, salt },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
const params = (iv) => ({
  name: "AES-GCM",
  iv,
  tagLength: 128,
  additionalData: utf8.encode(JSON.stringify(version)),
});
export async function seal(p, password) {
  const data = utf8.encode(JSON.stringify(validate(p))),
    salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  try {
    let key = await derive(password, salt),
      result = await crypto.subtle.encrypt(params(iv), key, data);
    return {
      ...version,
      salt: encode(salt),
      iv: encode(iv),
      ciphertext: encode(new Uint8Array(result)),
    };
  } finally {
    data.fill(0);
  }
}
export function envelope(v) {
  check(
    v &&
      Object.keys(v).length === 8 &&
      Object.entries(version).every(([k, vv]) => v[k] === vv) &&
      ["salt", "iv", "ciphertext"].every((k) => typeof v[k] === "string"),
    "Неизвестная версия или параметры защиты",
  );
  return v;
}
export async function unseal(value, password) {
  const v = envelope(value);
  check(capable(), "Web Crypto недоступен");
  try {
    const salt = decode(v.salt, 24),
      iv = decode(v.iv, 16),
      data = decode(v.ciphertext, 32000024);
    check(salt.length === 16 && iv.length === 12 && data.length >= 16);
    let key = await derive(password, salt),
      clear = new Uint8Array(
        await crypto.subtle.decrypt(params(iv), key, data),
      );
    try {
      return validate(
        JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(clear)),
      );
    } finally {
      clear.fill(0);
    }
  } catch {
    throw Error(
      "Неверный пароль или повреждённый файл. Текущее дело не изменено.",
    );
  }
}
