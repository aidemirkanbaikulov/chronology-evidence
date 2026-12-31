import test from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  create,
  link,
  validate,
  remove,
  index,
  sorted,
  dates,
  dateText,
  migrate,
  schema,
} from "../src/domain.js";
import { demo } from "../src/demo.js";
import { matrices, xlsx, report } from "../src/reports.js";
import { unzipSync, strFromU8 } from "fflate";
test("Даты, сортировка и стабильность", () => {
  const p = blank(),
    r = (i, date = "", partial = "") =>
      create(p, "E", "A", { precision: dates[i], date, partial });
  let a = r(0),
    b = r(1, "2026-03-12"),
    c = r(1, b.date),
    d = r(3, "", "2026-03"),
    e = r(4, "", "2025"),
    g = r(2, "2026-03-01");
  g.end = b.date;
  assert.deepEqual(sorted(p.rows), [e, d, g, b, c, a]);
  assert.equal(sorted(p.rows, true).at(-1), a);
  assert.match(dateText(d), /март 2026/);
  validate(p);
  g.end = "2020-01-01";
  assert.throws(() => validate(p));
});
test("Все типы, ID и обратимость", () => {
  let p = blank();
  for (const t in schema) if (t !== "K") create(p, t, t);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(p))), p);
  p = demo();
  assert.deepEqual(validate(JSON.parse(JSON.stringify(p))), p);
});
test("Связи и удаление", () => {
  let p = demo(),
    d = create(p, "D", "=Письмо"),
    fs = p.rows.filter((x) => x.t === "F"),
    l = link(p, fs[0], d, { at: "стр. 1" });
  link(p, fs[1], d, { at: "стр. 2" });
  d.title = "Новое";
  for (let f of fs.slice(0, 2))
    assert.equal(index(p).near(f, "D").at(-1).r.title, "Новое");
  p.links = p.links.filter((x) => x !== l);
  assert.equal(index(p).near(d).length, 1);
  validate(p);
  remove(p, d);
  assert.equal(create(p, "D", "Иное").code, "D-008");
  assert.ok(p.rows.includes(fs[0]));
  validate(p);
});
test("Отказ до смены проекта", () => {
  for (let mutate of [
    (p) => (p.rows[0].id = p.rows[1].id),
    (p) => (p.links[1].b = p.id),
    (p) => (p.schemaVersion = 3),
    (p) => (p.rows[1].title = 3),
    (p) => (p.rows[0].title = "a".repeat(2001)),
    (p) => (p.rows.find((x) => x.t === "E").date = "2026-02-30"),
    (p) => (p.rows.find((x) => x.t === "E").nature = "Вывод суда"),
    (p) =>
      (p.rows.find((x) => x.t === "F").dispute = "Признано другой стороной"),
    (p) => (p.rows[1].code = p.rows[0].code),
    (p) => (p.links[1].relation = "test"),
  ]) {
    let p = demo();
    mutate(p);
    assert.throws(() => validate(p));
  }
  for (let v of [null, {}, "", []]) assert.throws(() => validate(v));
});
test("Миграция v1 с повтором", () => {
  const row = {
    id: "one",
    event: "Запись",
    date: "",
    document: "Письмо",
    location: "папка",
    clarify: "ответ",
    status: "found",
  };
  let v = {
    version: 1,
    demo: true,
    title: "Тест",
    rows: [row, { ...row, id: "two", status: "missing" }],
  };
  const { p, warnings } = migrate(v);
  assert.equal(p.rows.length, 3);
  assert.equal(p.links.length, 2);
  assert.equal(p.rows[0].notes, "ответ");
  assert.equal(warnings.length, 1);
  assert.equal(p.rows[1].availability, "Имеется");
  row.date = "2026-02-31";
  assert.throws(() => migrate(v));
});
test("Excel: длинный текст и формулы; заметки только по выбору", () => {
  let p = demo();
  for (const c of "=+-@") create(p, "D", c + "<>&" + "Ю".repeat(1900));
  let bytes = xlsx(matrices(p)),
    doc = unzipSync(bytes),
    s = Object.values(doc)
      .map((v) => strFromU8(v))
      .join("");
  assert.ok(s.includes("Ю".repeat(1900)));
  assert.ok(!s.includes("<f>") && !s.includes("Внутреннее:"));
  assert.ok(JSON.stringify(matrices(p, true)).includes("Внутреннее:"));
  const rows = p.rows.filter((x) => x.t === "F");
  assert.deepEqual(report(p, "F", rows), report(p, "F", rows));
  assert.ok(!JSON.stringify(report(p, "F", rows)).includes("Внутреннее:"));
});
