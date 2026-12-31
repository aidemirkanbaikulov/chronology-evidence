import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../src/demo.js";
import { create, validate, index, blank } from "../src/domain.js";
import {
  plan,
  deriveHints,
  dismiss,
  existingTask,
  dueText,
} from "../src/prep.js";
import { csv, prepare, appendRows, parseDate } from "../src/import.js";
test("Подсказки, правовой вопрос, чистота функции, скрытие и изменение", () => {
  let p = demo(),
    find = (c) => p.rows.find((r) => r.code === c);
  find("D-001").availability = "Запрошен";
  let before = structuredClone(p),
    h = deriveHints(p);
  assert.deepEqual(p, before);
  assert(!h.some((x) => x.r.code === "F-006"));
  assert(h.some((x) => x.r.code === "F-002" && x.type === "opposite"));
  let q = h.find((x) => x.r.code === "F-001" && x.type === "pending");
  assert(q);
  p = dismiss(p, q, "Для дальнейшего анализа не нужно");
  assert(!deriveHints(p).some((x) => x.key === q.key));
  find("D-001").updated = "2027-01-01T13:10:22.000Z";
  assert(deriveHints(p).some((x) => x.key === q.key));
});
test("Задача, независимость документов и сроков", () => {
  let p = demo(),
    h = deriveHints(p).find((x) => x.type === "pending"),
    r = create(p, "T", h.action, { hint: h.key, due: "2027-01-20" });
  assert.equal(existingTask(p, h), r);
  r.state = "Выполнено";
  assert(!existingTask(p, h));
  assert.equal(index(p).near(h.r, "D")[0].r.availability, "Запрошен");
  assert.match(dueText(r, { date: "2027-01-19" }), /после/);
  assert.equal(r.due, "2027-01-20");
  validate(p);
});
test("План: заметки, результат, фильтр по заседанию", () => {
  let p = demo(),
    h = p.rows.find((r) => r.t === "H");
  create(p, "T", "Проверка", {
    outcome: "Ответ из архива",
    state: "Выполнено",
  });
  assert.deepEqual(plan(p), plan(p));
  assert(!JSON.stringify(plan(p)).includes("Внутреннее:"));
  assert(JSON.stringify(plan(p, "", true, true)).includes("Внутреннее:"));
  assert(!JSON.stringify(plan(p)).includes("из архива"));
  assert(!JSON.stringify(plan(p, h.id, true)).includes("из архива"));
  assert(JSON.stringify(plan(p, "", true)).includes("из архива"));
});
test("CSV: кавычки, границы, даты и атомарность", () => {
  const p = blank(),
    rows = csv('Дата;Событие;Документ\n2026-01-03;"Строка;\nдве";Акт', ";");
  let { items, errors } = prepare(
    rows,
    "E",
    { date: 0, event: 1, doc: 2 },
    "ГГГГ-ММ-ДД",
    false,
  );
  assert.equal(errors.length, 0);
  assert.equal(items[0].title, "Строка;\nдве");
  assert.equal(appendRows(p, "E", items).links.length, 1);
  assert.equal(p.rows.length, 0);
  assert.throws(() => csv('"незакрыто', ","));
  assert.throws(() => parseDate("60", "Excel"));
  assert.equal(parseDate("61", "Excel"), "1900-03-01");
  assert.throws(() => parseDate("31.04.2026", "ДД.ММ.ГГГГ"));
});
