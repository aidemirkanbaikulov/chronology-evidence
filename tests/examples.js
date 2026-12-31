import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import { validate } from "../src/domain.js";
import { demo } from "../src/demo.js";
import { strict as assert } from "node:assert";
mkdirSync("examples", { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const p = await b.newPage({
    offline: true,
    viewport: { width: 1440, height: 980 },
  });
  p.on("dialog", (d) => d.accept());
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  async function download(name, path) {
    const [f] = await Promise.all([
      p.waitForEvent("download"),
      btn(name).click(),
    ]);
    await f.saveAs("examples/" + path);
  }
  await p.goto(pathToFileURL(process.cwd() + "/dist/Chronology.html").href);
  await download("Сохранить файл дела", "Demo.json");
  await btn("Отчёты и экспорт").click();
  for (let [t, name] of Object.entries({
    E: "Chronology",
    F: "Matrix",
    D: "Materials",
    H: "Preparation",
  })) {
    await p.locator('[aria-label="Вид отчёта"]').selectOption(t);
    await p.pdf({ path: "examples/" + name + ".pdf", preferCSSPageSize: true });
  }
  await download("Полная книга XLSX", "Case.xlsx");
  await download("Рабочий лист DOCX", "Preparation.docx");
  await p.evaluate(() => {
    window.print = () => (window.printCalled = true);
  });
  await btn("Печать / PDF").click();
  assert(await p.evaluate(() => window.printCalled));
  writeFileSync(
    "examples/Chronology.csv",
    "Дата;Событие;Материал;Место;Заметка\n12.03.2026;Стороны подписали договор;Договор;Учебный том 1;Сверить приложения\n04.04.2026;Направлено письмо;Письмо;Учебная переписка;Уточнить вручение\n",
  );
  writeFileSync(
    "examples/Legacy.json",
    JSON.stringify({
      version: 1,
      title: "Учебный перенос",
      demo: true,
      rows: [
        {
          id: "one",
          date: "2026-03-12",
          event: "Стороны подписали договор",
          document: "Договор",
          location: "Учебный том 1",
          clarify: "Сверить приложения",
          status: "found",
        },
      ],
    }),
  );
  console.log(
    "PASS: four PDF print layouts, print call, demo JSON, XLSX, DOCX",
  );
} finally {
  await b.close();
}
