import { schema, index, sorted, dateText, fmt, pair } from "./domain.js";
import { zipSync, strToU8 } from "fflate";
export const sheets = {
  E: "Хронология",
  P: "Позиции",
  F: "Обстоятельства",
  D: "Материалы",
  L: "Связи",
  C: "Противоречия",
  T: "Задачи",
  H: "Заседания",
  A: "Участники",
  Q: "Вопросы",
};
export const reportNames = {
  E: "Хронология",
  F: "Матрица доказывания",
  D: "Реестр материалов",
  H: "План подготовки к заседанию",
};
export const fields = (t, priv) =>
  Object.entries(schema[t]).filter(
    ([k]) => priv || !["notes", "hint"].includes(k),
  );
export const val = (v, s) =>
  typeof v === "boolean" ? (v ? "Да" : "Нет") : s === "date" ? fmt(v) : v;
const ref = (r) => r.code + " " + r.title;
export function matrices(p, priv = false) {
  const { by } = index(p);
  let out = {
    "О деле": [
      ["Поле", "Значение"],
      ["Название", p.title],
      ["Учебный пример", p.demo ? "Да" : "Нет"],
      ["Создано", p.created],
      ["Изменено", p.updated],
      ...fields("K", priv).map(([k, [n]]) => [n, p[k]]),
    ],
  };
  for (let [t, name] of Object.entries(sheets)) {
    if (t === "L") {
      out[name] = [
        [
          "Код",
          "Объект 1",
          "Объект 2",
          "Направление",
          "Тип указателя",
          "Фрагмент",
          "Цитата",
          "Пояснение",
          "UUID",
          "UUID 1",
          "UUID 2",
          "Название 1",
          "Название 2",
        ],
        ...p.links.map((l) => {
          let a = by.get(l.a),
            b = by.get(l.b);
          return [
            l.code,
            a.code,
            b.code,
            pair(a.t, b.t) === "DF" ? l.relation : "",
            l.at ? l.pointer : "",
            l.at,
            l.quote,
            l.explanation,
            l.id,
            l.a,
            l.b,
            a.title,
            b.title,
          ];
        }),
      ];
      continue;
    }
    if (!schema[t]) continue;
    const fs = fields(t, priv),
      rs = p.rows.filter((r) => r.t === t);
    out[name] = [
      [
        "Код",
        "Название",
        ...fs.map(([, [n]]) => n),
        "UUID",
        "Создано",
        "Изменено",
      ],
      ...(t === "E" ? sorted(rs) : rs).map((r) => [
        r.code,
        r.title,
        ...fs.map(([k, [, s]]) => val(r[k], s)),
        r.id,
        r.created,
        r.updated,
      ]),
    ];
  }
  return out;
}
export function report(p, t, rows, priv = false) {
  const { near } = index(p);
  let refs = (r, k, rel) =>
    near(r, k)
      .filter((x) => !rel || x.l.relation === rel)
      .map(({ r: d, l }) =>
        [
          ref(d),
          d.availability,
          d.t === "D" ? l.at || "Фрагмент не указан" : "",
          l.quote,
          l.explanation,
        ]
          .filter(Boolean)
          .join(" · "),
      )
      .join("\n");
  let table = {
    E: [
      [
        "Дата",
        "Событие",
        "Источник и характер",
        "Обстоятельства",
        "Материалы",
        "Проверка",
      ],
      (r) => [
        dateText(r),
        [ref(r), r.description].join("\n"),
        [refs(r, "A"), r.nature, r.source].filter(Boolean).join("\n"),
        refs(r, "F"),
        refs(r, "D"),
        r.review,
      ],
    ],
    D: [
      [
        "Материал",
        "Дата / номер",
        "Участники",
        "Расположение",
        "Наличие и сверка",
        "Связи",
      ],
      (r) => [
        ref(r) + "\n" + r.category,
        [dateText(r), r.number].join("\n"),
        [r.author, r.sender, r.recipient].join("\n"),
        r.storage,
        [r.availability, r.review, r.restricted ? "Ограничено" : ""].join("\n"),
        [refs(r, "F"), refs(r, "E")].join("\n"),
      ],
    ],
    F: [
      [
        "Обстоятельство",
        "Позиции",
        "Кто подтверждает",
        "Поддерживает",
        "Противоречит",
        "Контекст / оценить",
        "Проверка",
      ],
      (r) => [
        [ref(r), r.kind, r.why].join("\n"),
        refs(r, "P"),
        [r.burden, r.basis].join("\n"),
        refs(r, "D", "Поддерживает"),
        refs(r, "D", "Противоречит"),
        [refs(r, "D", "Контекст"), refs(r, "D", "Требует оценки")].join("\n"),
        [r.check, r.review, r.reason].join("\n"),
      ],
    ],
  }[t];
  return [
    [...table[0], ...(priv ? ["Внутренняя заметка"] : [])],
    ...rows.map((r) => [...table[1](r), ...(priv ? [r.notes] : [])]),
  ];
}
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns = "http://schemas.openxmlformats.org/",
  office = ns + "officeDocument/2006/relationships",
  main = ns + "spreadsheetml/2006/main",
  mime = "application/vnd.openxmlformats-officedocument.";
const rels = (items) =>
  '<Relationships xmlns="' +
  ns +
  'package/2006/relationships">' +
  items
    .map(
      ([path, kind], i) =>
        '<Relationship Id="rId' +
        (i + 1) +
        '" Type="' +
        office +
        "/" +
        kind +
        '" Target="' +
        path +
        '"/>',
    )
    .join("") +
  "</Relationships>";
const content = (items) =>
  '<Types xmlns="' +
  ns +
  'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
  items
    .map(
      ([path, type]) =>
        '<Override PartName="/' +
        path +
        '" ContentType="' +
        mime +
        type +
        '+xml"/>',
    )
    .join("") +
  "</Types>";
const pack = (obj) =>
  zipSync(
    Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, strToU8(decl + v)]),
    ),
    { level: 1 },
  );
function col(n) {
  return (
    (n > 26 ? col(Math.floor((n - 1) / 26)) : "") +
    String.fromCharCode(65 + ((n - 1) % 26))
  );
}
function sheet(rows) {
  let widths = rows[0].map((h, i) =>
    i === 0
      ? 16
      : i === 1
        ? 43
        : Math.min(
            50,
            Math.max(
              20,
              h.length + 3,
              ...rows.slice(1, 80).map((r) => String(r[i]).length + 2),
            ),
          ),
  );
  let columns = widths
    .map(
      (w, i) =>
        '<col min="' +
        (i + 1) +
        '" max="' +
        (i + 1) +
        '" width="' +
        w +
        '" customWidth="1"/>',
    )
    .join("");
  let data = rows
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '" ht="' +
        Math.min(
          400,
          Math.max(
            32,
            ...row.map(
              (v, j) =>
                String(v)
                  .split("\n")
                  .reduce(
                    (a, s) => a + Math.ceil((s.length + 1) / (widths[j] * 0.8)),
                    0,
                  ) *
                  16 +
                8,
            ),
          ),
        ) +
        '" customHeight="1">' +
        row
          .map((v, j) => {
            if (String(v).length > 32767)
              throw Error(
                "Ячейка длиннее 32 767 знаков. Выберите полную книгу или сократите текст.",
              );
            return (
              '<c r="' +
              col(j + 1) +
              (i + 1) +
              '" s="' +
              (i ? 0 : 1) +
              '" t="inlineStr"><is><t xml:space="preserve">' +
              esc(v) +
              "</t></is></c>"
            );
          })
          .join("") +
        "</row>",
    )
    .join("");
  return (
    '<worksheet xmlns="' +
    main +
    '"><sheetViews><sheetView workbookViewId="0"><pane state="frozen" ySplit="1" topLeftCell="A2" activePane="bottomLeft"/></sheetView></sheetViews><cols>' +
    columns +
    "</cols><sheetData>" +
    data +
    '</sheetData><autoFilter ref="A1:' +
    col(widths.length) +
    rows.length +
    '"/></worksheet>'
  );
}
export function xlsx(tables) {
  let names = Object.keys(tables),
    paths = names.map((_, i) => "worksheets/sheet" + (i + 1) + ".xml");
  let files = {
    "[Content_Types].xml": content([
      ["xl/workbook.xml", "spreadsheetml.sheet.main"],
      ["xl/styles.xml", "spreadsheetml.styles"],
      ...paths.map((s) => ["xl/" + s, "spreadsheetml.worksheet"]),
    ]),
    "_rels/.rels": rels([["xl/workbook.xml", "officeDocument"]]),
    "xl/_rels/workbook.xml.rels": rels([
      ...paths.map((s) => [s, "worksheet"]),
      ["styles.xml", "styles"],
    ]),
    "xl/workbook.xml":
      '<workbook xmlns="' +
      main +
      '" xmlns:r="' +
      office +
      '"><sheets>' +
      names
        .map(
          (n, i) =>
            '<sheet name="' +
            esc(n) +
            '" sheetId="' +
            (i + 1) +
            '" r:id="rId' +
            (i + 1) +
            '"/>',
        )
        .join("") +
      "</sheets></workbook>",
    "xl/styles.xml":
      '<styleSheet xmlns="' +
      main +
      '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF16574B"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="49" fontId="0" fillId="0" borderId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="49" fontId="1" fillId="2" borderId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  };
  names.forEach((n, i) => (files["xl/" + paths[i]] = sheet(tables[n])));
  return pack(files);
}
export function docx(title, sub, rows) {
  let body = "",
    last = "";
  function para(text, size = 22, bold = false, color = "233431", keep = false) {
    return (
      "<w:p><w:pPr>" +
      (keep ? "<w:keepNext/>" : "") +
      '<w:spacing w:before="' +
      (size > 23 ? 170 : 40) +
      '" w:after="55"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="' +
      size +
      '"/><w:color w:val="' +
      color +
      '"/>' +
      (bold ? "<w:b/>" : "") +
      "</w:rPr>" +
      String(text)
        .split("\n")
        .map((t) => '<w:t xml:space="preserve">' + esc(t) + "</w:t>")
        .join("<w:br/>") +
      "</w:r></w:p>"
    );
  }
  body =
    para(title, 34, true, "145F50", true) +
    para(sub, 21) +
    para("Рабочие сведения пользователя. Не является выводом суда.", 20);
  for (let [group, label, value] of rows.slice(1)) {
    if (last !== group) {
      body += para(group, 26, true, "145F50", true);
      last = group;
    }
    body += para(label, 22, true, "233431", !!value);
    if (value) body += para(value);
  }
  return pack({
    "[Content_Types].xml": content([
      ["word/document.xml", "wordprocessingml.document.main"],
    ]),
    "_rels/.rels": rels([["word/document.xml", "officeDocument"]]),
    "word/document.xml":
      '<w:document xmlns:w="' +
      ns +
      'wordprocessingml/2006/main"><w:body>' +
      body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1100" w:bottom="1100" w:left="1250" w:right="1100"/></w:sectPr></w:body></w:document>',
  });
}
