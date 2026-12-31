import { chromium } from "playwright";
import { blank, create, link, dates, validate } from "../src/domain.js";
import { pathToFileURL } from "node:url";
import { writeFileSync, mkdirSync } from "node:fs";
const p = blank("Нагрузочная проверка", true);
const n = 400,
  ds = [],
  fs = [],
  es = [];
for (let i = 0; i < n; i++) {
  let d = create(p, "D", "Материал для проверки " + i, {
    availability: "Имеется",
    storage: "Учебный том " + i,
  });
  let f = create(p, "F", "Нужно установить обстоятельство " + i);
  let e = create(p, "E", "Запись хронологии " + i, {
    precision: dates[1],
    date: "2026-05-" + String((i % 28) + 1).padStart(2, "0"),
    description: "Описание события. ".repeat(10),
  });
  ds.push(d);
  fs.push(f);
  es.push(e);
}
for (let i = 0; i < n; i++) {
  link(p, fs[i], es[i]);
  link(p, ds[i], es[i], { at: "Том " + i });
  for (let j = 0; j < 6; j++)
    link(p, fs[i], ds[(i + j) % n], {
      relation: j ? "Поддерживает" : "Противоречит",
      at: "Лист " + j,
    });
}
const bytes = Buffer.from(JSON.stringify(validate(p))),
  out = process.env.OUT || "checks";
mkdirSync(out, { recursive: true });
if (process.env.FIXTURE) writeFileSync(process.env.FIXTURE, bytes);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await b.newPage({
    offline: true,
    viewport: { width: 1440, height: 930 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto(pathToFileURL(process.cwd() + "/dist/Chronology.html").href);
  const click = (n) =>
    page.getByRole("button", { name: n, exact: true }).first().click();
  let log = {
    browser: b.version(),
    size: bytes.length,
    rows: p.rows.length,
    links: p.links.length,
  };
  const measure = async (name, fn) => {
    let t = performance.now();
    await fn();
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    log[name] = Math.round(performance.now() - t);
  };
  await measure("import", async () => {
    await page.locator("input[type=file]").first().setInputFiles({
      name: "bulk.json",
      mimeType: "application/json",
      buffer: bytes,
    });
    await page.getByText("Нагрузочная проверка", { exact: true }).waitFor();
  });
  await measure("matrix", () => click("Матрица доказывания"));
  await measure("search", () => page.locator("[type=search]").fill("D-400"));
  await measure("linkedSearch", async () => {
    await click("Поиск и связи");
    await page.locator(".searchbar [type=search]").fill("D-400");
    await page
      .locator("#connections .subject")
      .filter({ hasText: "D-400" })
      .waitFor();
  });
  await measure("events", () => click("Хронология"));
  await measure("feed", () => click("Лента"));
  await measure("report", () => click("Отчёт"));
  await measure("xlsx", async () => {
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      click("Полная книга XLSX"),
    ]);
    await file.saveAs(out + "/bulk.xlsx");
  });
  await measure("pdf", () =>
    page.pdf({ path: out + "/bulk.pdf", preferCSSPageSize: true }),
  );
  console.log(log, errors);
  if (errors.length) throw Error("Runtime");
} finally {
  await b.close();
}
