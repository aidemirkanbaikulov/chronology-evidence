import { chromium, webkit } from "playwright";
import { strict as ok } from "node:assert";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const out = process.env.OUT || "checks",
  url = pathToFileURL(process.cwd() + "/dist/Chronology.html").href;
fs.mkdirSync(out, { recursive: true });
const isWK = process.env.WEBKIT,
  b = await (isWK ? webkit : chromium).launch(
    process.env.CHROMIUM_PATH && !isWK
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  );
console.log("Browser", b.version());
let errors = [],
  requests = [],
  dialogs = [];
const ctx = await b.newContext({
  offline: true,
  acceptDownloads: true,
  viewport: { width: 1440, height: 970 },
});
let blobs = 0;
ctx.on("request", (r) => {
  if (r.url().startsWith("blob:")) blobs++;
  else if (!r.url().startsWith("file:")) requests.push(r.url().slice(0, 50));
});
function watch(p) {
  p.setDefaultTimeout(4000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  p.on("dialog", async (d) => {
    dialogs.push(d.type());
    if (reject) {
      reject = false;
      await d.dismiss();
    } else await d.accept();
  });
}
let reject = false;
const p = await ctx.newPage();
watch(p);
const $ = (s) => p.locator(s),
  button = (name, root = p) => root.getByRole("button", { name, exact: true }),
  click = (n, r) => button(n, r).first().click(),
  nav = async (n) => {
    if (!(await $("aside").isVisible())) await click("Меню");
    await click(n, $("aside"));
  },
  shot = async (name) => {
    ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    );
    if (!isWK)
      await p.screenshot({
        path: out + "/" + name + ".png",
        fullPage: !(await dialog.isVisible()),
      });
  };
const dialog = $("dialog"),
  title = $("dialog [name=title]"),
  save = () => click("Сохранить", dialog),
  ref = (code) => $("main .ref").filter({ hasText: code }).first().click();
async function download(n, path) {
  const [file] = await Promise.all([p.waitForEvent("download"), click(n)]);
  await file.saveAs(out + "/" + path);
  return out + "/" + path;
}
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const load = async (file) => {
  await $("input[type=file]").first().setInputFiles(file);
  await p.waitForFunction(() => !document.querySelector(".busy"));
};
try {
  await p.goto(url);
  await $("h1").waitFor();
  await shot("overview-1440");
  await nav("Хронология");
  await shot("events-1440");
  await click("Отметки проверки");
  await dialog.locator("[type=checkbox]").nth(0).check();
  await dialog.locator("[type=checkbox]").nth(2).check();
  await dialog.locator("select").selectOption("Проверено пользователем");
  await click("Изменить (2)");
  ok.equal(
    await $("tbody tr").filter({ hasText: "Проверено пользователем" }).count(),
    2,
  );
  await click("Отменить последнее действие");
  await click("Фильтры");
  await $('[aria-label="Характер сведений"]').selectOption(
    "Утверждение участника",
  );
  ok.equal(await $("tbody tr").count(), 1);
  await click("Сбросить");
  await click("Фильтры");
  await click("Лента");
  ok.equal(await $("article").count(), 6);
  await click("Таблица");
  await click("Сначала ранние");
  ok.match(await $("tbody tr").last().innerText(), /Неизвестна/);
  await $("[aria-label=Поиск]").fill("D-002");
  ok.equal(await $("tbody tr").count(), 1);
  await click("Сбросить");
  await nav("Матрица доказывания");
  await shot("matrix-1440");
  await ref("F-002");
  ok(await title.evaluate((el) => document.activeElement === el));
  await p.keyboard.press("Tab");
  ok(await dialog.evaluate((d) => d.contains(document.activeElement)));
  await dialog.getByText("D-002", { exact: true }).click();
  await shot("evidence-1440");
  await title.fill("=Письмо & <тест>");
  await click("Применить");
  await save();
  ok((await $("tbody").innerText()).includes("=Письмо & <тест>"));
  await nav("Материалы дела");
  await click("Материал");
  await title.fill("Подтверждение доставки");
  for (let [code, at, dir] of [
    ["F-002", "стр. 5", "Поддерживает"],
    ["F-003", "стр. 7", "Контекст"],
  ]) {
    await $('[aria-label="Тип связи"]').selectOption("F");
    let opt = await $('[aria-label="Запись для связи"] option')
      .filter({ hasText: code })
      .getAttribute("value");
    await $('[aria-label="Запись для связи"]').selectOption(opt);
    await click("Связать");
    await $("[name=relation]").selectOption(dir);
    await $("[name=at]").fill(at);
  }
  await shot("editor-1440");
  await save();
  await ref("D-007");
  await click("Убрать связь F-002");
  await save();
  await ref("D-007");
  ok(!(await dialog.innerText()).includes("F-002"));
  ok((await dialog.innerText()).includes("F-003"));
  await p.keyboard.press("Escape");
  ok(!(await dialog.isVisible()));
  await nav("Хронология");
  await ref("E-001");
  await click("Дублировать событие");
  await save();
  ok.equal(await $("tbody tr").count(), 7);
  await ref("E-007");
  await click("Удалить запись");
  ok.equal(await $("tbody tr").count(), 6);
  await click("Отменить последнее действие");
  ok.equal(await $("tbody tr").count(), 7);
  await ref("E-007");
  await click("Удалить запись");
  await nav("Обзор дела");
  const hint = $('[data-hint="F-004-pending"]');
  await click("Создать задачу", hint);
  ok.equal(await title.inputValue(), "Получить документы");
  await save();
  await click("Открыть T-004", hint);
  await $("[name=state]").selectOption("Выполнено");
  await $("[name=outcome]").fill("Запрос направлен");
  await save();
  await nav("Заседания");
  await ref("H-001");
  await $("[name=date]").fill("2027-01-27");
  await $("[name=time]").fill("11:30");
  await $("[name=zone]").fill("UTC+03:00");
  await save();
  await nav("Обзор дела");
  await click("Рабочий лист");
  await p.getByLabel("Внутренние заметки", { exact: true }).check();
  ok((await $(".print").innerText()).includes("Внутреннее:"));
  await p.getByLabel("Внутренние заметки", { exact: true }).uncheck();
  ok(!(await $(".print").innerText()).includes("Внутреннее:"));
  await p.getByLabel("Выполненные задачи", { exact: true }).check();
  ok((await $(".print").innerText()).includes("Запрос направлен"));
  await shot("plan-1440");
  await download("Рабочий лист DOCX", "plan.docx");
  if (!isWK) await p.pdf({ path: out + "/plan.pdf", preferCSSPageSize: true });
  await $('[aria-label="Заседание"]').selectOption({ index: 1 });
  ok(!(await $(".print").innerText()).includes("Запрос направлен"));
  const json = await download("Сохранить файл дела", "roundtrip.json"),
    before = read(json);
  ok.equal(before.rows.filter((r) => r.t === "T").length, 4);
  ok.equal(
    before.rows.find((r) => r.code === "D-005").availability,
    "Запрошен",
  );
  await nav("Новое дело");
  await title.fill("Пустое дело");
  await click("Создать дело");
  await nav("Хронология");
  ok.equal(await $("tbody tr").count(), 0);
  reject = true;
  await load(json);
  ok((await $(".case").innerText()).includes("Пустое дело"));
  await load(json);
  let after = read(await download("Сохранить файл дела", "reloaded.json"));
  ok.deepEqual(before, after);
  await load({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  ok.match(await $(".toast").innerText(), /Не удалось/);
  ok.match(await $(".case").innerText(), /ремонта/);
  await nav("Матрица доказывания");
  await $("[aria-label=Поиск]").fill("F-003");
  await click("Отчёт");
  ok.equal(await $(".print tbody tr").count(), 1);
  if (!isWK)
    await p.pdf({ path: out + "/filtered.pdf", preferCSSPageSize: true });
  await download("Полная книга XLSX", "all.xlsx");
  await download("XLSX отчёта", "selection.xlsx");
  const second = await ctx.newPage();
  watch(second);
  await second.goto(url);
  await second.locator("h1").waitFor();
  ok(
    !(await second.locator("body").innerText()).includes(
      "Подтверждение доставки",
    ),
  );
  await second.close();
  await nav("Материалы дела");
  await ref("D-007");
  await title.fill("Ничего");
  await click("Отмена");
  ok((await $("tbody").innerText()).includes("Подтверждение доставки"));
  await ref("D-007");
  reject = true;
  await click("Удалить запись");
  ok(await dialog.isVisible());
  await click("Удалить запись");
  ok(!(await $("tbody").innerText()).includes("Подтверждение доставки"));
  await click("Отменить последнее действие");
  await ref("D-007");
  ok((await dialog.innerText()).includes("F-003"));
  await click("Отмена");
  if (!isWK) {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
    ok.equal(await p.evaluate(() => visualViewport.scale), 2);
    await shot("scale-200");
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
  }
  for (let width of [1024, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    await nav("Обзор дела");
    await shot("overview-" + width);
    await nav("Хронология");
    await shot("events-" + width);
    await nav("Матрица доказывания");
    if (await button("Сбросить").count()) await click("Сбросить");
    await shot("matrix-" + width);
    await ref("F-002");
    await shot("editor-" + width);
    await dialog.getByText("D-002", { exact: true }).click();
    await shot("evidence-" + width);
    await click("Отмена");
    await click("Отмена");
  }
  await nav("Обзор дела");
  await click("Рабочий лист");
  await shot("plan-390");
  await nav("Хронология");
  await click("Событие");
  await title.fill("Телефон");
  await save();
  await ref("E-008");
  await click("Удалить запись");
  await download("Сохранить файл дела", "mobile.json");
  await p.setViewportSize({ width: 1440, height: 940 });
  await nav("Новое дело");
  await title.fill("Чистое дело");
  await click("Создать дело");
  await nav("Настройки и сохранение");
  const tableFile = $("dialog input[type=file]");
  await click("Импорт Excel / CSV");
  await tableFile.setInputFiles({
    name: "rows.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Дата;Событие;Материал\n;Переписка;Акт"),
  });
  await $('[aria-label="Столбец: Событие *"]').selectOption("1");
  await $('[aria-label="Столбец: Материал"]').selectOption("2");
  ok(await button("Добавить в дело").isDisabled());
  await dialog.locator("[type=checkbox]").check();
  await click("Добавить в дело");
  await click("Импорт Excel / CSV");
  await tableFile.setInputFiles(out + "/all.xlsx");
  await $('[aria-label="Импортировать"]').selectOption("D");
  await $('[aria-label="Лист"]').selectOption({ label: "Материалы" });
  await $('[aria-label="Столбец: Материал *"]').selectOption("1");
  await dialog.locator("[type=checkbox]").check();
  await click("Добавить в дело");
  await nav("Материалы дела");
  ok.equal(await $("tbody tr").count(), 8);
  for (const [section, entity] of [
    ["Участники", "Участник"],
    ["Требования и возражения", "Позиция"],
    ["Матрица доказывания", "Обстоятельство"],
    ["Противоречия", "Противоречие"],
    ["Вопросы", "Вопрос"],
    ["Задачи", "Задача"],
    ["Заседания", "Заседание"],
  ]) {
    await nav(section);
    await click(entity);
    await title.fill("Проверка: " + entity);
    await save();
    ok.equal(await $("tbody tr").count(), 1);
  }
  await nav("Хронология");
  await click("Событие");
  await title.fill("Черновик события");
  await click("Создать и связать");
  await title.fill("Акт из события");
  await click("Применить");
  ok.equal(await title.inputValue(), "Черновик события");
  await save();
  await nav("Обзор дела");
  await click("Рабочий лист");
  ok((await $(".print").innerText()).includes("Акт из события"));
  await load({
    name: "v1.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        title: "Прежний проект",
        demo: true,
        rows: [
          {
            id: "1",
            date: "",
            document: "Образец",
            location: "Том",
            event: "Событие",
            status: "verify",
            clarify: "Сверить",
          },
        ],
      }),
    ),
  });
  await click("Перенести");
  ok.match(await $(".case").innerText(), /Прежний проект/);
  console.log(
    "PASS B: подсказки, задачи, заседания, рабочий лист, DOCX, чистое дело, CSV, XLSX, v1",
  );
  const storage = await p.evaluate(async () => [
    localStorage.length,
    sessionStorage.length,
    (await indexedDB.databases()).length,
  ]);
  await click("Зашифровать дело");
  const pw = crypto.randomUUID();
  await $("[name=password]").fill(pw);
  await $("[name=repeat]").fill(pw);
  let tm = performance.now();
  const locked = await download("Зашифровать", "encrypted.case");
  console.log("seal ms", Math.round(performance.now() - tm));
  await nav("Новое дело");
  await title.fill("Контроль");
  await click("Создать дело");
  await load(locked);
  await $("[name=password]").fill(crypto.randomUUID());
  await click("Расшифровать");
  await dialog.getByRole("alert").waitFor();
  ok.match(await $(".case").innerText(), /Контроль/);
  await $("[name=password]").fill(pw);
  tm = performance.now();
  await click("Расшифровать");
  await dialog.waitFor({ state: "hidden" });
  ok.match(await $(".case").innerText(), /Прежний проект/);
  console.log("unseal ms", Math.round(performance.now() - tm));
  await nav("Обзор дела");
  await click("Карточка дела");
  await title.fill("Закрытие");
  await save();
  let focus = await p.evaluate(() => document.activeElement.textContent);
  ok(focus.includes("Карточка дела"));
  if (!isWK) {
    reject = true;
    const wait = p.waitForEvent("dialog");
    await p.close({ runBeforeUnload: true });
    ok.equal((await wait).type(), "beforeunload");
  }
  console.log(
    "PASS C: Web Crypto, неверный пароль, отказ без замены, фокус, закрытие (Chromium)",
  );
  ok.deepEqual(storage, [0, 0, 0]);
  ok.deepEqual(errors, []);
  ok.deepEqual(requests, []);
  console.log(
    "PASS A: offline, cross-links, JSON, XLSX, report, navigation, mobile, storage",
    storage,
    "dialogs",
    dialogs.length,
  );
} finally {
  console.log({ errors, requests, localBlobWorkers: blobs });
  await b.close();
}
