import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../src/demo.js";
import { blank, index, create, link, validate } from "../src/domain.js";
import {
  pushVersion,
  compareCopy,
  trace,
  findRecords,
  agenda,
  excerptLine,
} from "../src/work.js";
test("История: ограничение и независимость снимка", () => {
  const p = demo();
  let stack = [];
  for (let i = 0; i < 40; i++) {
    p.title = String(i);
    stack = pushVersion(stack, p);
  }
  p.title = "Заменено";
  assert.equal(stack.length, 30);
  assert.equal(JSON.parse(stack[0]).title, "39");
  assert.equal(JSON.parse(stack.at(-1)).title, "10");
  assert.equal(pushVersion(["x".repeat(12000000)], p).length, 1);
});
test("Сверка: проверяются поля, связи, порядок, метаданные, но не порядок ключей", () => {
  const p = demo(),
    file = structuredClone(p);
  file.rows[0] = Object.fromEntries(Object.entries(file.rows[0]).reverse());
  assert.deepEqual(compareCopy(p, file), []);
  file.rows[0].notes = "Не разглашать";
  file.links[0].at = "Сведения";
  file.updated = "2020-05-01T00:00:00.000Z";
  assert.equal(compareCopy(p, file).length, 3);
  assert.doesNotMatch(
    JSON.stringify(compareCopy(p, file)),
    /Не разглашать|Сведения/,
  );
  file.rows.reverse();
  assert.equal(compareCopy(p, file).length, 4);
  assert.throws(() => compareCopy(p, demo()), /другое дело/);
});
test("Поиск: замечания, направление поиска, даты, границы внутренней заметки", () => {
  const p = demo(),
    ix = index(p),
    find = (q, t, n) => findRecords(p, ix, q, t, n).map((x) => x.r.code);
  assert.deepEqual(find("ЭТАПОВ ремонта"), []);
  assert.deepEqual(find("ЭТАПОВ ремонта", "F", true), ["F-002"]);
  assert.deepEqual(find("перечень замечаний", "D"), ["D-003"]);
  assert.deepEqual(find("04.04.2026", "E"), ["E-002"]);
  assert.equal(find("f‑002")[0], "F-002");
  assert.equal(find("объем", "F")[0], "F-001");
});
test("Связи: минимум рёбер на цикле, нет пути, параллельные указатели", () => {
  const p = blank(),
    a = create(p, "A", "Участник"),
    e = create(p, "E", "Событие"),
    d = create(p, "D", "Акт"),
    f = create(p, "F", "Факт"),
    z = create(p, "F", "Отдельно");
  link(p, a, e);
  link(p, e, d);
  link(p, d, f);
  link(p, a, f);
  link(p, d, f, { at: "п. 5" });
  const ix = index(validate(p));
  assert.equal(trace(ix, a.id, d.id).length, 3);
  assert.equal(trace(ix, f.id, d.id).length, 2);
  assert.equal(ix.near(d, "F").length, 2);
  assert.deepEqual(trace(ix, z.id, d.id), []);
  assert.equal(trace(ix, d.id, d.id).length, 1);
});
test("План: сроки после заседания, открытые дела и задачи без даты", () => {
  const p = demo(),
    h = p.rows.find((r) => r.t === "H"),
    tasks = p.rows.filter((r) => r.t === "T");
  h.date = "2027-01-03";
  tasks[0].due = "2027-01-04";
  tasks[1].state = "Отменено";
  const snapshot = structuredClone(p);
  const result = agenda(p, "2027-01-04");
  assert.deepEqual(
    result.map((x) => x.period),
    ["Дата прошла", "Сегодня", "Без даты"],
  );
  assert.equal(result[1].late[0].code, h.code);
  assert.deepEqual(p, snapshot);
  h.state = "Отменено";
  assert.equal(agenda(p)[0].late.length, 0);
});
test("Выписка: нет скрытых полей и закрытых материалов", () => {
  const p = demo(),
    d = p.rows.find((r) => r.t === "D");
  d.notes = "Скрыто";
  assert.equal(excerptLine(d), d.code + " · " + d.title);
  d.restricted = true;
  assert.throws(() => excerptLine(d), /ограничением/);
});
