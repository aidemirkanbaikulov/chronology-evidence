import { Unzip, UnzipInflate } from "fflate";
import { check, validDate, create, link, validate, dates } from "./domain.js";
export function csv(s, sep) {
  const rows = [];
  let row = [],
    cell = "",
    quoted = false,
    after = false;
  s = s.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i <= s.length; i++) {
    let c = i === s.length ? "\n" : s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          after = true;
        }
      } else cell += c;
    } else if (c === sep || c === "\n") {
      row.push(cell);
      cell = "";
      after = false;
      check(row.length <= 80, "Не более 80 столбцов");
      if (c === "\n") {
        if (row.some((x) => x.trim())) rows.push(row);
        row = [];
        check(rows.length <= 2001, "Не более 2 000 строк");
      }
    } else if (c === '"' && !cell && !after) quoted = true;
    else {
      check(!after, "Проверьте кавычки в CSV");
      cell += c;
    }
  }
  check(!quoted, "Незакрытая кавычка в CSV");
  return rows;
}
const decode = (a) => new TextDecoder("utf-8", { fatal: true }).decode(a);
function unpack(bytes) {
  const files = new Map();
  let n = 0,
    sum = 0,
    finished = 0;
  const zip = new Unzip((f) => {
    check(
      ++n <= 240 &&
        [0, 8].includes(f.compression) &&
        !files.has(f.name) &&
        !/(?:\.bin$|externalLinks|activeX|embeddings|macrosheets|\.\.)/i.test(
          f.name,
        ),
      "Архив содержит неподдерживаемые объекты",
    );
    let chunks = [],
      size = 0;
    files.set(f.name, null);
    f.ondata = (err, b, last) => {
      check(!err, "Ошибка чтения ZIP");
      sum += b.length;
      size += b.length;
      check(sum <= 16000000 && size <= 8000000, "Превышен лимит распаковки");
      chunks.push(b);
      if (last) {
        let raw = new Uint8Array(size),
          pos = 0;
        for (let c of chunks) {
          raw.set(c, pos);
          pos += c.length;
        }
        files.set(f.name, raw);
        finished++;
      }
    };
    f.start();
  });
  zip.register(UnzipInflate);
  for (let i = 0; i < bytes.length; i += 1024)
    zip.push(bytes.subarray(i, i + 1024), i + 1024 >= bytes.length);
  check(n === finished && n > 0, "Неполный архив");
  return files;
}
function xml(bytes) {
  check(bytes, "Не найден элемент книги");
  const s = decode(bytes);
  check(
    !/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(s),
    "Недопустимые инструкции XML",
  );
  const d = new DOMParser().parseFromString(s, "application/xml");
  check(!d.querySelector("parsererror"), "Некорректный XML");
  return d;
}
const tags = (d, k) => [...d.getElementsByTagNameNS("*", k)];
const rich = (r) =>
  tags(r, "t")
    .map((s) => s.textContent)
    .join("");
export function book(bytes) {
  const files = unpack(bytes);
  check(
    !/macroEnabled|vbaProject/i.test(decode(files.get("[Content_Types].xml"))),
    "Макросы не поддерживаются",
  );
  const wb = xml(files.get("xl/workbook.xml")),
    rels = tags(xml(files.get("xl/_rels/workbook.xml.rels")), "Relationship");
  check(
    !["true", "1"].includes(
      tags(wb, "workbookPr")[0]?.getAttribute("date1904"),
    ),
    "Система 1904 не поддерживается. Преобразуйте даты в текст.",
  );
  const strings = files.has("xl/sharedStrings.xml")
    ? tags(xml(files.get("xl/sharedStrings.xml")), "si").map(rich)
    : [];
  return tags(wb, "sheet").map((sh) => {
    const id = sh.getAttributeNS(
      "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      "id",
    );
    const target =
      rels.find((r) => r.getAttribute("Id") === id)?.getAttribute("Target") ||
      "";
    const path = target.startsWith("/") ? target.slice(1) : "xl/" + target;
    check(
      /^xl\/worksheets\/[^/]+\.xml$/.test(path),
      "Неподдерживаемая ссылка на лист",
    );
    return {
      name: sh.getAttribute("name"),
      read() {
        const sheet = xml(files.get(path));
        check(
          !tags(sheet, "f").length,
          "Лист содержит формулы. Скопируйте только значения в отдельный лист.",
        );
        let rows = tags(sheet, "row");
        check(rows.length <= 2001, "Не более 2 000 строк и заголовок");
        return rows
          .map((row) => {
            let result = [];
            for (let c of tags(row, "c")) {
              const letters = /^[A-Z]+/.exec(c.getAttribute("r") || "")?.[0];
              check(
                letters && letters.length <= 2,
                "Неподдерживаемые координаты",
              );
              const n = [...letters].reduce(
                (a, x) => a * 26 + x.charCodeAt(0) - 64,
                0,
              );
              check(n <= 80, "Не более 80 столбцов");
              const t = c.getAttribute("t"),
                v = tags(c, "v")[0]?.textContent || "";
              check(!["e", "str"].includes(t), "Ошибка ячейки или формула");
              const value =
                t === "s"
                  ? strings[Number(v)]
                  : t === "inlineStr"
                    ? rich(c)
                    : v;
              check(typeof value === "string", "Недопустимая строка Excel");
              result[n - 1] = value;
            }
            return Array.from(result, (s) => s ?? "");
          })
          .filter((r) => r.some((s) => s.trim()));
      },
    };
  });
}
export function readTables(bytes, name, sep) {
  check(bytes.length <= 4000000, "Не более 4 МБ");
  if (/\.csv$/i.test(name))
    return [{ name: "CSV", read: () => csv(decode(bytes), sep) }];
  check(/\.xlsx$/i.test(name), "Только XLSX или CSV UTF-8");
  return book(bytes);
}
export function parseDate(s, mode) {
  if (!s) return "";
  if (mode === "Excel" && /^\d+$/.test(s)) {
    const n = Number(s);
    check(n > 0 && n !== 60 && n <= 2958465, "Проверьте число Excel");
    s = new Date(Date.UTC(1899, 11, n < 60 ? 31 : 30) + n * 86400000)
      .toISOString()
      .slice(0, 10);
  } else if (mode === "ДД.ММ.ГГГГ") s = s.split(".").reverse().join("-");
  check(validDate(s), "Проверьте дату и выбранный формат");
  return s;
}
export function prepare(rows, t, map, mode, unknown) {
  const errors = [],
    items = [];
  rows.slice(1).forEach((row, i) => {
    const get = (k) => (row[map[k]] || "").trim();
    try {
      let date = parseDate(get("date"), mode);
      check(date || unknown, "Подтвердите неизвестную дату");
      let title = get(t === "E" ? "event" : "doc");
      check(title && title.length <= 2000, "Нужно название до 2 000 знаков");
      check(
        !(t === "E" && get("storage") && !get("doc")),
        "Укажите материал для места хранения",
      );
      items.push({
        date,
        title,
        doc: get("doc"),
        storage: get("storage"),
        notes: get("notes"),
      });
    } catch (e) {
      errors.push("Строка " + (i + 2) + ": " + e.message);
    }
  });
  return { items, errors };
}
export function appendRows(p, t, items) {
  const out = structuredClone(p);
  for (let x of items) {
    const r = create(out, t, x.title, {
      date: x.date,
      precision: dates[x.date ? 1 : 0],
      notes: x.notes,
    });
    if (t === "D") r.storage = x.storage;
    else if (x.doc)
      link(out, r, create(out, "D", x.doc, { storage: x.storage }));
  }
  return validate(out);
}
