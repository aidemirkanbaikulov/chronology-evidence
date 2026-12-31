import { schema, names, fmt, index } from "./domain.js";
import { openTask, today } from "./prep.js";

// Each stack is private to a single open case. Keep at least the newest item.
export function pushVersion(stack, p) {
  const data = JSON.stringify(p);
  const result = [data];
  let size = data.length;
  for (const item of stack) {
    if (result.length >= 30 || size + item.length > 12000000) break;
    result.push(item);
    size += item.length;
  }
  return result;
}
export const normalize = (s) =>
  String(s).toLowerCase().replaceAll("ё", "е").replace(/[–‑−]/g, "-").trim();
export function findRecords(p, ix, query, kind = "", notes = false) {
  const parts = normalize(query).split(/\s+/).filter(Boolean);
  const rows = [];
  for (const r of p.rows) {
    if (kind && r.t !== kind) continue;
    if (!parts.length) {
      rows.push({ r });
      continue;
    }
    const pending = new Set(parts);
    let detail = "";
    const match = (label, value) => {
      if (!value || typeof value !== "string" || !pending.size) return;
      const s = normalize(value);
      for (const term of pending) {
        let pos = s.indexOf(term);
        if (pos < 0) continue;
        pending.delete(term);
        if (label && !detail)
          detail =
            label +
            ": " +
            (pos > 55 ? "…" : "") +
            value.slice(Math.max(0, pos - 55), pos + 100) +
            (value.length > pos + 100 ? "…" : "");
      }
    };
    match("", r.code + " " + r.title);
    for (const [k, [label, type]] of Object.entries(schema[r.t])) {
      if (k === "hint" || (!notes && k === "notes")) continue;
      match(label, r[k]);
      if (type === "date" && r[k]) match(label, fmt(r[k]));
    }
    if (pending.size)
      for (const { l, r: other } of ix.near(r)) {
        match(
          "Связь с " + other.code,
          [l.code, other.code, l.at, l.quote, l.explanation].join(" "),
        );
        if (!pending.size) break;
      }
    if (!pending.size) rows.push({ r, detail });
  }
  const q = normalize(query);
  const score = ({ r }) =>
    normalize(r.code) === q ? 0 : normalize(r.title).includes(q) ? 1 : 2;
  return q ? rows.sort((a, b) => score(a) - score(b)) : rows;
}

// One shortest path in the explicitly entered graph, not a legal inference.
export function trace(ix, from, to) {
  if (!ix.by.has(from) || !ix.by.has(to)) return [];
  const queue = [from],
    parent = new Map([[from, null]]);
  for (let i = 0; i < queue.length && !parent.has(to); i++) {
    const id = queue[i];
    for (const { r, l } of ix.near(ix.by.get(id))) {
      if (parent.has(r.id)) continue;
      parent.set(r.id, { id, l });
      queue.push(r.id);
    }
  }
  if (!parent.has(to)) return [];
  const path = [];
  for (let id = to; id; id = parent.get(id)?.id)
    path.push({ r: ix.by.get(id), l: parent.get(id)?.l });
  return path.reverse();
}
const scheduled = (r) =>
  r.t === "H" &&
  ["Планируется", "Назначено по сведениям пользователя"].includes(r.state);
export function agenda(p, day = today()) {
  const ix = index(p);
  return p.rows
    .filter((r) => scheduled(r) || (r.t === "T" && openTask(r)))
    .map((r) => {
      const date = r.t === "T" ? r.due : r.date;
      const late =
        r.t === "T"
          ? ix
              .near(r, "H")
              .filter((x) => scheduled(x.r) && x.r.date && date > x.r.date)
              .map((x) => x.r)
          : [];
      return {
        r,
        date,
        late,
        period: !date
          ? "Без даты"
          : date < day
            ? "Дата прошла"
            : date === day
              ? "Сегодня"
              : "Предстоит",
      };
    })
    .sort(
      (a, b) =>
        Number(!a.date) - Number(!b.date) ||
        (a.date || "").localeCompare(b.date || "") ||
        (a.r.time || "").localeCompare(b.r.time || ""),
    );
}

const labels = {
  title: "Название",
  code: "Код",
  t: "Тип",
  a: "Первый объект",
  b: "Второй объект",
  at: "Фрагмент",
  relation: "Направление",
  quote: "Цитата",
  explanation: "Пояснение",
  pointer: "Указатель",
  created: "Создано",
  updated: "Изменено",
  demo: "Учебный пример",
  seq: "Счётчики",
  dismissed: "Скрытые подсказки",
};
function equal(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]))
  );
}
export function compareCopy(p, file) {
  if (p.id !== file.id)
    throw Error(
      "Это другое дело. Сверка возможна только для копий одного проекта.",
    );
  const changes = [];
  function check(before, after, label) {
    const keys = [
      ...new Set([...Object.keys(after), ...Object.keys(before)]),
    ].filter(
      (k) => k !== "links" && k !== "rows" && !equal(after[k], before[k]),
    );
    if (keys.length)
      changes.push({
        label,
        info: keys
          .map((k) => labels[k] || schema[after.t || "K"]?.[k]?.[0] || k)
          .join(", "),
      });
  }
  check(file, p, names.K);
  for (const key of ["rows", "links"]) {
    const old = new Map(file[key].map((r) => [r.id, r]));
    let reordered = false;
    for (const [i, r] of p[key].entries()) {
      const before = old.get(r.id);
      const label = r.code + (r.title ? " · " + r.title : "");
      if (before) check(before, r, label);
      else changes.push({ label, info: "Только в открытом деле" });
      if (file[key][i]?.id !== r.id) reordered = true;
      old.delete(r.id);
    }
    for (const r of old.values())
      changes.push({ label: r.code, info: "Только в файле" });
    if (reordered && file[key].length === p[key].length)
      changes.push({
        label: key === "rows" ? "Записи" : "Связи",
        info: "Различается последовательность идентификаторов",
      });
  }
  return changes;
}

export function excerptLine(r) {
  if (r.restricted)
    throw Error(
      "Материал с ограничением использования нельзя добавить в выписку.",
    );
  return r.code + " · " + r.title;
}
