import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
const worker = (
  await build({
    entryPoints: ["src/export.worker.js"],
    bundle: true,
    minify: true,
    write: false,
    target: "es2021",
  })
).outputFiles[0].text;
const js = (
  await build({
    entryPoints: ["src/app.jsx"],
    bundle: true,
    minify: true,
    legalComments: "inline",
    write: false,
    target: "es2021",
    define: {
      XLSX_WORKER: JSON.stringify(worker),
      "process.env.NODE_ENV": '"production"',
    },
  })
).outputFiles[0].text;
const css = readFileSync("src/style.css", "utf8");
const sha = (s) =>
  "'sha256-" + createHash("sha256").update(s).digest("base64") + "'";
const csp =
  "default-src 'none'; worker-src blob:; connect-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; script-src " +
  sha(js) +
  "; style-src " +
  sha(css);
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/Chronology.html",
  '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    csp +
    '"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Хронология и доказательства</title><style>' +
    css +
    '</style></head><body><div id="app"></div><script>' +
    js +
    "</script></body></html>",
);
