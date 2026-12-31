import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { readFileSync, mkdirSync } from "node:fs";
import { demo } from "../src/demo.js";
const wk = !!process.env.WEBKIT;
const b = await (wk ? webkit : chromium).launch(
  wk ? {} : { executablePath: process.env.CHROMIUM_PATH },
);
const out = process.env.OUT || "checks";
mkdirSync(out, { recursive: true });
try {
  const ctx = await b.newContext({
    offline: true,
    acceptDownloads: true,
    viewport: { width: 1440, height: 965 },
  });
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (!/^(file:|blob:)/.test(r.url())) errors.push(r.url());
  });
  p.on("dialog", (d) =>
    d.type() === "prompt" ? d.accept("Отдельная проверка") : d.accept(),
  );
  const $ = (s) => p.locator(s),
    btn = (s, el = p) =>
      el.getByRole("button", { name: s, exact: true }).first().click(),
    nav = (s) => btn(s, $("aside"));
  const download = async (name) => {
    const [file] = await Promise.all([p.waitForEvent("download"), btn(name)]);
    return await file.path();
  };
  const shot = async (name) =>
    p.screenshot({ path: out + "/" + name + ".png" });
  const put = async (data) =>
    $("dialog input[type=file]").setInputFiles(
      typeof data === "string"
        ? data
        : {
            name: "case.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(data)),
          },
    );
  const verify = async (file) => {
    await btn("Сверить копию");
    await put(file);
  };
  const title = async (s) => {
    await btn("Карточка дела");
    await $("dialog input[name=title]").fill(s);
    await btn("Сохранить", $("dialog"));
  };
  await p.goto(pathToFileURL(process.cwd() + "/dist/Chronology.html").href);
  await title("Первое");
  await title("Второе");
  await btn("Отменить последнее действие");
  assert.match(await $(".case").innerText(), /Первое/);
  await p.keyboard.press("Control+z");
  assert.match(await $(".case").innerText(), /ремонта/);
  await p.keyboard.press("Control+Shift+z");
  assert.match(await $(".case").innerText(), /Первое/);
  await btn("Повторить действие");
  await btn("Отменить последнее действие");
  await title("Третье");
  assert.ok(await $('[aria-label="Повторить действие"]').isDisabled());
  const file = await download("Сохранить файл дела");
  await verify(demo());
  await $("dialog [role=alert]").waitFor();
  await put(file);
  await p.getByText("Копия совпадает с открытым делом").waitFor();
  await btn("Готово");
  assert.equal(await $(".verifybar").count(), 0);
  await title("После сохранения");
  await nav("Настройки и сохранение");
  await btn("Сверить файл с делом");
  await put(file);
  await p.getByText(/Различий:/).waitFor();
  await btn("Готово");
  assert.match(await $(".case").innerText(), /После сохранения/);
  await btn("Зашифровать дело");
  const password = crypto.randomUUID();
  await $("[name=password]").fill(password);
  await $("[name=repeat]").fill(password);
  const locked = await download("Зашифровать");
  await verify(locked);
  await $("[name=password]").fill(password);
  await btn("Расшифровать");
  await p.getByText("Копия совпадает с открытым делом").waitFor();
  await btn("Готово");
  await btn("Очистить историю");
  assert.ok(await $('[aria-label="Отменить последнее действие"]').isDisabled());
  await nav("Учебный пример");
  await p.keyboard.press("Control+k");
  const search = $(".searchbar input[type=search]");
  await search.fill("этапов ремонта");
  await p.getByText("Найдено: 0", { exact: true }).waitFor();
  await $(".searchbar [type=checkbox]").check();
  await $("#connections .subject").waitFor();
  await $(".searchbar [type=checkbox]").uncheck();
  await search.fill("F-002");
  await $("#connections .subject").filter({ hasText: "F-002" }).waitFor();
  await btn("Связи D-002");
  await btn("Назад", $("#connections"));
  await btn("Создать связанную задачу");
  assert.match(await $("dialog").innerText(), /F-002/);
  await btn("Отмена", $("dialog"));
  const select = $('[aria-label="Конечная запись"]');
  await select.selectOption({ label: "H-001 · Подготовка по спору об оплате" });
  await p.getByText(/Кратчайшая цепочка/).waitFor();
  await select.selectOption("");
  await shot("connections-1440");
  for (const width of [1024, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "overflow " + width,
    );
    if (width === 390) await shot("connections-390");
  }
  await p.setViewportSize({ width: 1440, height: 965 });
  await nav("Обзор дела");
  await btn("Не требуется", $('[data-hint="F-004-pending"]'));
  await nav("План работы");
  await btn("Без даты · 4");
  await btn("Вернуть подсказку");
  await p.getByText(/Скрытые подсказки · 0/).waitFor();
  await $('[aria-label="Ответственный за задачи"]').selectOption("Я");
  assert.equal(await $(".dayrow").count(), 3);
  await nav("Отчёты и экспорт");
  await btn("Составить выписку");
  await $("dialog .hit").first().click();
  const field = $("dialog textarea"),
    check = $("dialog [type=checkbox]");
  await check.check();
  await field.fill("Разрешённая строка");
  assert.ok(!(await check.isChecked()));
  await check.check();
  const txt = await download("Скачать TXT");
  assert.equal(readFileSync(txt, "utf8"), "Разрешённая строка");
  await btn("Закрыть", $("dialog"));
  await nav("Учебный пример");
  assert.ok(await $('[aria-label="Отменить последнее действие"]').isDisabled());
  assert.deepEqual(errors, []);
  console.log(
    "PASS 0.4",
    b.version(),
    "history, comparison JSON + .case, traversal, task, planner, restoration, exact TXT, widths, no network",
  );
} finally {
  await b.close();
}
