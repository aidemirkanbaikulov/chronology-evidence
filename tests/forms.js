import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const ctx = await b.newContext({
      offline: true,
      acceptDownloads: true,
      viewport: { width: 1440, height: 950 },
    }),
    p = await ctx.newPage();
  let errors = [];
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) =>
    d.type() === "prompt"
      ? d.accept("Проверка перенесена в другое производство")
      : d.accept(),
  );
  const $ = (s) => p.locator(s),
    btn = (n, root = p) =>
      root.getByRole("button", { name: n, exact: true }).first().click();
  const nav = (n) => btn(n, $("aside")),
    open = (c) => $("main .ref").filter({ hasText: c }).first().click();
  const input = (k) => $("dialog [name=" + k + "]"),
    fill = (k, v) => input(k).fill(v),
    sel = (k, v) => input(k).selectOption(v),
    save = () => btn("Сохранить", $("dialog"));
  await p.goto(pathToFileURL(process.cwd() + "/dist/Chronology.html").href);
  await btn("Не требуется", $('[data-hint="F-004-pending"]'));
  assert.equal(await $('[data-hint="F-004-pending"]').count(), 0);
  await btn("Отменить последнее действие");
  assert.equal(await $('[data-hint="F-004-pending"]').count(), 1);
  await $("button").filter({ hasText: "Нужно получить" }).first().click();
  assert.equal(await $("tbody tr").count(), 1);
  await nav("Хронология");
  for (let [k, v] of [
    ["Точная дата", "2026-01-02"],
    ["Месяц", "2026-05"],
    ["Год", "2025"],
    ["Приблизительно", "в конце весны"],
    ["Период", "2026-05-04"],
  ]) {
    await btn("Событие");
    await fill("title", "Проверка: " + k);
    await sel("precision", k);
    if (k === "Приблизительно") await fill("label", v);
    else if (["Месяц", "Год"].includes(k)) await fill("partial", v);
    else await fill("date", v);
    if (k === "Период") {
      await fill("end", "2026-04-01");
      await save();
      await $("[role=alert]").waitFor();
      await fill("end", "2026-05-12");
    }
    await fill("tags", "образец, проверка");
    await save();
    await $("dialog").waitFor({ state: "hidden" });
  }
  await btn("Фильтры");
  await $('[aria-label="Тег"]').selectOption("образец");
  assert.equal(await $("tbody tr").count(), 5);
  await btn("Сбросить");
  await open("E-001");
  await sel("nature", "Вывод суда");
  await save();
  await $("[role=alert]").waitFor();
  await fill("source", "Учебный источник");
  await save();
  await nav("Матрица доказывания");
  await btn("Сопоставить");
  assert.equal(await $("tbody tr").count(), 1);
  await open("F-002");
  await btn("Изменить связь D-002");
  await sel("relation", "Контекст");
  await fill("at", "Новое место");
  await fill("quote", "Содержание фрагмента");
  await save();
  assert.equal(await $("tbody tr").count(), 0);
  await btn("Сбросить");
  await open("F-002");
  assert.match(await $("dialog").innerText(), /Новое место/);
  await sel("dispute", "Признано другой стороной");
  await save();
  await $("[role=alert]").waitFor();
  await fill("source", "Учебная отметка");
  await save();
  await nav("Противоречия");
  await open("C-001");
  await sel("state", "Разрешено");
  await save();
  await $("[role=alert]").waitFor();
  await fill("closed", "2026-09-10");
  await fill("resolution", "Объекты разные");
  await save();
  await nav("Вопросы");
  await open("Q-001");
  await sel("recipient", "Архив");
  await fill("outcome", "Справка получена");
  await sel("state", "Ответ получен");
  await save();
  await nav("Задачи");
  await open("T-001");
  await fill("due", "2026-05-11");
  await save();
  await nav("Заседания");
  await open("H-001");
  await fill("date", "2026-05-10");
  await fill("time", "10:00");
  await save();
  await $("[role=alert]").waitFor();
  await fill("zone", "UTC+03:00");
  assert.match(await $("dialog").innerText(), /после заседания/);
  await save();
  await nav("Задачи");
  assert.match(await $("tbody").innerText(), /11.05.2026/);
  await nav("Отчёты и экспорт");
  await $('[aria-label="Вид отчёта"]').selectOption("H");
  // The closed issue is still referenced by T-003 and its sources.
  assert(!/Открытые противоречия|Вопросы: Архив/.test(await $(".print").innerText()));
  assert.match(await $(".print").innerText(), /C-001/);
  await nav("Учебный пример");
  await btn("Карточка дела");
  await fill("number", "Учебное");
  await save();
  await nav("Настройки и сохранение");
  await btn("Импорт Excel / CSV");
  await $("dialog input[type=file]").setInputFiles({
    name: "empty.xlsx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("bogus"),
  });
  await $("[role=alert]").waitFor();
  await btn("Отмена");
  await nav("Материалы дела");
  assert.equal(await $("tbody tr").count(), 6);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: dismissal, undo, counter, dates, tag filter, source guards, reassessment, issue closing, question, hearing deadline, malformed table and reset",
  );
} finally {
  await b.close();
}
