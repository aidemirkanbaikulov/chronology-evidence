export const names = {
  K: "Карточка дела",
  A: "Участник",
  E: "Событие",
  P: "Позиция",
  F: "Обстоятельство",
  D: "Материал",
};
export const sections = {
  O: "Обзор дела",
  X: "Поиск и связи",
  E: "Хронология",
  P: "Требования и возражения",
  F: "Матрица доказывания",
  D: "Материалы дела",
  A: "Участники",
  R: "Отчёты и экспорт",
  S: "Настройки и сохранение",
};
export const priority = ["Обычный", "Критический", "Низкий"];
Object.assign(names, {
  C: "Противоречие",
  Q: "Вопрос",
  T: "Задача",
  H: "Заседание",
});
delete sections.R;
delete sections.S;
Object.assign(sections, {
  W: "План работы",
  C: "Противоречия",
  Q: "Вопросы",
  T: "Задачи",
  H: "Заседания",
  R: "Отчёты и экспорт",
  S: "Настройки и сохранение",
});
export const dates = [
  "Неизвестна",
  "Точная дата",
  "Период",
  "Месяц",
  "Год",
  "Приблизительно",
];
export const relations = [
  "Требует оценки",
  "Поддерживает",
  "Противоречит",
  "Контекст",
];
export const pointers = [
  "Иное",
  "Страница",
  "Лист дела",
  "Пункт",
  "Время записи",
  "Абзац",
];
const dateFields = {
  precision: ["Точность даты", dates],
  date: ["Дата", "date"],
  end: ["Конец периода", "date"],
  partial: ["Месяц или год"],
  label: ["Описание даты"],
  time: ["Время", "time"],
  zone: ["Часовой пояс (например, UTC+03:00)"],
};
export const schema = {
  C: {
    description: ["Описание", "area"],
    reasons: ["Возможные объяснения", "area"],
    check: ["Что установить", "area"],
    state: [
      "Состояние",
      ["Открыто", "Проверяется", "Разрешено", "Снято как несущественное"],
    ],
    resolution: ["Обоснование закрытия", "area"],
    closed: ["Дата закрытия", "date"],
  },
  Q: {
    recipient: [
      "Адресат",
      [
        "Доверитель",
        "Эксперт / специалист",
        "Другая сторона",
        "Суд",
        "Архив",
        "Самостоятельная проверка",
      ],
    ],
    description: ["Подробности", "area"],
    state: ["Состояние", ["Открыт", "Ответ получен", "Снят"]],
    outcome: ["Ответ", "area"],
  },
  T: {
    description: ["Действие", "area"],
    expected: ["Ожидаемый результат", "area"],
    kind: [
      "Вид задачи",
      [
        "Иное",
        "Спросить доверителя",
        "Запросить материал",
        "Проверить источник",
        "Процессуальное действие",
        "Подготовить позицию",
      ],
    ],
    priority: ["Приоритет", priority],
    assignee: ["Ответственный"],
    due: ["Срок", "date"],
    state: [
      "Состояние",
      ["К выполнению", "В работе", "Ожидается ответ", "Выполнено", "Отменено"],
    ],
    outcome: ["Фактический результат", "area"],
    hint: ["Ключ подсказки"],
  },
  H: {
    court: ["Суд"],
    instance: ["Инстанция"],
    number: ["Номер дела"],
    date: ["Дата", "date"],
    time: ["Время", "time"],
    zone: ["Часовой пояс (например, UTC+03:00)"],
    source: ["Источник назначения"],
    state: [
      "Состояние",
      [
        "Планируется",
        "Назначено по сведениям пользователя",
        "Отложено",
        "Завершено",
        "Отменено",
      ],
    ],
    agenda: ["Ключевые вопросы", "area"],
    plan: ["Что заявить / проверить в заседании", "area"],
    outcome: ["Итоги", "area"],
  },
  K: {
    number: ["Номер дела"],
    court: ["Суд"],
    instance: ["Инстанция"],
    category: ["Категория спора"],
    stage: ["Стадия"],
    role: ["Наша роль"],
    goal: ["Задача доверителя", "area"],
    summary: ["Краткая фабула", "area"],
    plan: ["Что заявить / проверить в заседании", "area"],
  },
  A: { role: ["Процессуальная роль"], ours: ["Наша сторона", "check"] },
  E: {
    ...dateFields,
    nature: [
      "Характер сведений",
      [
        "Не оценено",
        "Утверждение участника",
        "Сведения из материала",
        "Вывод суда",
        "Рабочее предположение",
      ],
    ],
    source: ["Источник сведений"],
    description: ["Описание события", "area"],
    important: ["Включить в ключевые события", "check"],
    conflict: ["Спорная датировка", "check"],
    review: [
      "Проверка",
      ["Не оценено", "Требует проверки", "Проверено пользователем"],
    ],
  },
  P: {
    kind: [
      "Вид позиции",
      [
        "Требование",
        "Основание требования",
        "Возражение",
        "Встречное требование",
        "Довод жалобы",
        "Иной вопрос",
      ],
    ],
    outcome: ["Ожидаемый результат", "area"],
    description: ["Изложение позиции", "area"],
    source: ["Реквизиты источника"],
    law: ["Правовое основание", "area"],
    review: [
      "Статус",
      [
        "Получено для анализа",
        "В работе",
        "Проверено пользователем",
        "Неактуально",
      ],
    ],
    version: ["Редакция позиции"],
  },
  F: {
    kind: ["Тип вопроса", ["Фактический вопрос", "Правовой вопрос"]],
    why: ["Значение для спора", "area"],
    dispute: [
      "Оспаривание",
      [
        "Вопрос не оценивался",
        "Оспаривается",
        "Признано другой стороной",
        "Позиция другой стороны не установлена",
      ],
    ],
    source: ["Источник признания"],
    burden: [
      "Кто должен подтвердить",
      [
        "Не определено",
        "Наша сторона",
        "Другая сторона",
        "Обе стороны / разные элементы",
      ],
    ],
    basis: ["Основание рабочей оценки", "area"],
    priority: ["Приоритет", priority],
    assignee: ["Исполнитель"],
    review: [
      "Рабочая оценка",
      [
        "Не оценено",
        "Нужен материал",
        "Материалы есть, проверить",
        "Есть противоречащие материалы",
        "Проверено пользователем",
      ],
    ],
    reason: ["Обоснование оценки", "area"],
    check: ["Что проверить", "area"],
  },
  D: {
    category: [
      "Вид материала",
      [
        "Другой",
        "Договор",
        "Приложение",
        "Акт",
        "Платёжный документ",
        "Переписка",
        "Фотоматериал",
        "Судебный акт",
        "Экспертное заключение",
        "Показания",
      ],
    ],
    number: ["Номер документа"],
    ...dateFields,
    author: ["Автор"],
    sender: ["Отправитель"],
    recipient: ["Адресат"],
    origin: ["Откуда получен"],
    received: ["Дата получения", "date"],
    medium: [
      "Носитель",
      [
        "Неизвестно",
        "Оригинал",
        "Копия",
        "Скан",
        "Электронный документ",
        "Иное",
      ],
    ],
    storage: ["Расположение: папка, том, лист дела", "area"],
    availability: [
      "Доступность",
      [
        "Неизвестно",
        "Имеется",
        "Запрошен",
        "Не найден",
        "Утрачен / недоступен",
      ],
    ],
    review: [
      "Проверка",
      [
        "Не проверялся",
        "Сверить реквизиты",
        "Сверить подлинник",
        "Проверен пользователем",
        "Имеются замечания",
        "Требуется проверка",
      ],
    ],
    restricted: ["Ограничение использования", "check"],
  },
};
for (const fields of Object.values(schema))
  Object.assign(fields, {
    tags: ["Теги через запятую"],
    notes: ["Внутренняя заметка", "area"],
  });
export const pairs = [
  "AE",
  "AP",
  "AF",
  "EP",
  "EF",
  "DE",
  "FP",
  "DP",
  "DF",
  "CF",
  "CD",
  "CE",
  "CT",
  "DT",
  "ET",
  "FT",
  "PT",
  "HT",
  "QT",
  "CQ",
  "DQ",
  "EQ",
  "FQ",
  "PQ",
  "HQ",
  "EH",
  "FH",
  "DH",
  "CH",
];
export const pair = (a, b) => [a, b].sort().join("");
export const targets = (t) =>
  Object.keys(names).filter((k) => pairs.includes(pair(k, t)));
export const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
const meta = () => ({ id: uuid(), created: now(), updated: now() });
export const defaults = (t) =>
  Object.fromEntries(
    Object.entries(schema[t]).map(([k, [, spec]]) => [
      k,
      Array.isArray(spec) ? spec[0] : spec === "check" ? false : "",
    ]),
  );
export function blank(title = "Новое дело", demo = false) {
  return {
    schemaVersion: 2,
    ...meta(),
    title,
    demo,
    ...defaults("K"),
    seq: Object.fromEntries([...Object.keys(names), "L"].map((k) => [k, 0])),
    rows: [],
    links: [],
    dismissed: [],
  };
}
const code = (p, t) => t + "-" + String(++p.seq[t]).padStart(3, "0");
export function create(p, t, title = "", fields = {}) {
  const r = {
    ...meta(),
    t,
    code: code(p, t),
    title,
    ...defaults(t),
    ...(t === "T" ? { assignee: "Я" } : {}),
    ...fields,
  };
  p.rows.push(r);
  return r;
}
export function link(p, x, y, fields = {}) {
  const [a, b] = x.t < y.t ? [x, y] : [y, x];
  const l = {
    ...meta(),
    code: code(p, "L"),
    a: a.id,
    b: b.id,
    relation: relations[0],
    pointer: pointers[0],
    at: "",
    quote: "",
    explanation: "",
    ...fields,
  };
  p.links.push(l);
  return l;
}
export function index(p) {
  const by = new Map(p.rows.map((r) => [r.id, r])),
    adj = new Map(p.rows.map((r) => [r.id, []]));
  for (const l of p.links) {
    adj.get(l.a).push({ l, r: by.get(l.b) });
    adj.get(l.b).push({ l, r: by.get(l.a) });
  }
  return {
    by,
    near: (r, t) => (adj.get(r.id) || []).filter((x) => !t || x.r.t === t),
  };
}
export function remove(p, r) {
  p.rows = p.rows.filter((v) => v.id !== r.id);
  p.links = p.links.filter((v) => v.a !== r.id && v.b !== r.id);
  p.dismissed = p.dismissed.filter((h) => !h.key.startsWith(r.id + ":"));
  for (let v of p.rows) if (v.hint?.startsWith(r.id + ":")) v.hint = "";
}
export const fmt = (s) => (s ? s.split("-").reverse().join(".") : "");
export function dateText(r) {
  let [u, d, s, m, y, a] = dates;
  return (
    {
      [u]: u,
      [d]: fmt(r.date),
      [s]: fmt(r.date) + " – " + fmt(r.end),
      [m]: r.partial
        ? new Intl.DateTimeFormat("ru", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })
            .format(new Date(r.partial + "-01T00:00Z"))
            .replace(" г.", "")
        : "",
      [y]: r.partial,
      [a]: "≈ " + r.label,
    }[r.precision] + (r.time ? " · " + r.time + " " + r.zone : "")
  );
}
export function sorted(rows, reverse = false) {
  const key = (r) => r.date || r.partial || r.end || "";
  return [...rows].sort(
    (a, b) =>
      Number(a.precision === dates[0]) - Number(b.precision === dates[0]) ||
      Number(!key(a)) - Number(!key(b)) ||
      (reverse ? -1 : 1) *
        (key(a).localeCompare(key(b)) || a.time.localeCompare(b.time)),
  );
}
export const active = (k, r) =>
  !r.precision ||
  !["date", "end", "partial", "label", "time", "zone"].includes(k) ||
  [
    [],
    ["date", "time", "zone"],
    ["date", "end"],
    ["partial"],
    ["partial"],
    ["date", "end", "label"],
  ][dates.indexOf(r.precision)]?.includes(k);
export const validDate = (s) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  !s.startsWith("0000") &&
  !isNaN(Date.parse(s + "T00:00Z")) &&
  new Date(s + "T00:00Z").toISOString().slice(0, 10) === s;
export function check(ok, msg = "Некорректная структура файла") {
  if (!ok) throw Error(msg);
}
export const str = (s, max = 12000) =>
  typeof s === "string" &&
  s.length <= max &&
  !/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(s);
const isId = (s) =>
  typeof s === "string" &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s);
const stamp = (s) =>
  str(s, 24) && !isNaN(Date.parse(s)) && new Date(s).toISOString() === s;
function exact(r, keys) {
  check(
    Object.keys(r).length === keys.length &&
      keys.every((k) => Object.hasOwn(r, k)),
    "Состав полей не соответствует версии 2",
  );
}
export function validateRow(r, t) {
  check(str(r.title, 2000) && r.title.trim(), "Укажите название");
  for (let [k, [name, spec]] of Object.entries(schema[t])) {
    let v = r[k];
    check(
      Array.isArray(spec)
        ? spec.includes(v)
        : spec === "check"
          ? typeof v === "boolean"
          : str(v) &&
            (!v || active(k, r)) &&
            (spec !== "date" || !v || validDate(v)) &&
            (spec !== "time" || !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v)),
      "Проверьте поле «" + name + "»",
    );
  }
  if (r.precision) {
    const i = dates.indexOf(r.precision);
    if (i === 1 || i === 2) check(r.date, "Укажите дату");
    if (i === 2) check(r.end, "Укажите конец периода");
    if (r.date && r.end) check(r.date <= r.end, "Конец периода раньше начала");
    if (i === 3 || i === 4)
      check(
        validDate(r.partial + (i === 3 ? "-01" : "-01-01")),
        i === 3
          ? "Введите месяц в формате ГГГГ-ММ"
          : "Введите год в формате ГГГГ",
      );
    if (i === 5) check(r.label.trim(), "Опишите приблизительную дату");
  }
  if (r.time) check(r.date && r.zone.trim(), "Укажите дату и часовой пояс");
  if (t === "C" && ["Разрешено", "Снято как несущественное"].includes(r.state))
    check(r.resolution.trim() && r.closed, "Нужны дата и обоснование закрытия");
  if (r.dispute === "Признано другой стороной" || r.nature === "Вывод суда")
    check(r.source.trim(), "Необходим источник признания или вывода суда");
}
export function validate(p) {
  check(p?.schemaVersion === 2, "Неизвестная версия проекта");
  const ids = new Set(),
    codes = new Set(),
    by = new Map();
  function identity(r, t) {
    check(
      isId(r.id) && !ids.has(r.id) && stamp(r.created) && stamp(r.updated),
      "Повтор ID или ошибка метаданных",
    );
    ids.add(r.id);
    if (!t) return;
    check(
      str(r.code, 18) &&
        new RegExp("^" + t + "-[0-9]{3,}$").test(r.code) &&
        Number(r.code.slice(2)) > 0 &&
        Number(r.code.slice(2)) <= p.seq[t] &&
        r.code === t + "-" + String(+r.code.slice(2)).padStart(3, "0") &&
        !codes.has(r.code),
      "Ошибка кода записи",
    );
    codes.add(r.code);
  }
  const common = ["id", "created", "updated"];
  exact(p, [
    ...common,
    "schemaVersion",
    "demo",
    "seq",
    "title",
    "rows",
    "links",
    "dismissed",
    ...Object.keys(schema.K),
  ]);
  identity(p);
  validateRow(p, "K");
  check(
    typeof p.demo === "boolean" &&
      Array.isArray(p.rows) &&
      p.rows.length <= 10000 &&
      Array.isArray(p.links) &&
      p.links.length <= 50000 &&
      Array.isArray(p.dismissed) &&
      p.dismissed.length <= 50000,
    "Проверьте формат или лимит записей",
  );
  exact(p.seq, [...Object.keys(names), "L"]);
  check(
    Object.values(p.seq).every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n < 1e10,
    ),
  );
  for (const r of p.rows) {
    check(str(r.t, 1) && Object.hasOwn(schema, r.t) && r.t !== "K");
    exact(r, [...common, "title", "code", "t", ...Object.keys(schema[r.t])]);
    identity(r, r.t);
    validateRow(r, r.t);
    by.set(r.id, r);
  }
  for (const l of p.links) {
    exact(l, [
      ...common,
      "code",
      "a",
      "b",
      "relation",
      "pointer",
      "at",
      "quote",
      "explanation",
    ]);
    identity(l, "L");
    const a = by.get(l.a),
      b = by.get(l.b);
    check(
      a && b && pairs.includes(a.t + b.t),
      "Связь с отсутствующей или неподходящей записью",
    );
    check(
      a.t + b.t === "DF" || l.relation === relations[0],
      "Направление допустимо только для связи материала с обстоятельством",
    );
    check(
      relations.includes(l.relation) &&
        pointers.includes(l.pointer) &&
        [l.at, l.quote, l.explanation].every((v) => str(v)),
      "Проверьте реквизиты связи",
    );
  }
  for (const r of p.rows)
    if (r.hint)
      check(by.has(r.hint.split(":")[0]), "Неизвестный источник задачи");
  for (const h of p.dismissed) {
    exact(h, ["key", "reason", "revision", "when"]);
    check(
      str(h.key, 100) &&
        by.has(h.key.split(":")[0]) &&
        str(h.reason) &&
        h.reason.trim() &&
        str(h.revision, 50000) &&
        stamp(h.when),
    );
  }
  check(
    new TextEncoder().encode(JSON.stringify(p)).length <= 24000000,
    "Размер проекта превышает 24 МБ",
  );
  return p;
}
export function migrate(v) {
  check(
    v.version === 1 &&
      str(v.title, 2000) &&
      Array.isArray(v.rows) &&
      v.rows.length <= 2000 &&
      typeof v.demo === "boolean",
    "Некорректный формат v1",
  );
  const p = blank(v.title.trim() ? v.title : "Без названия", v.demo),
    warnings = [],
    docs = new Map(),
    ids = new Set();
  for (const [i, r] of v.rows.entries()) {
    check(
      [
        "event",
        "date",
        "document",
        "location",
        "clarify",
        "id",
        "status",
      ].every((k) => str(r[k], 2000)) &&
        r.id &&
        !ids.has(r.id) &&
        ["found", "verify", "missing", "none"].includes(r.status) &&
        (!r.date || validDate(r.date)),
      "Ошибка строки " + (i + 1) + " в v1. Проверьте дату, ID и поля.",
    );
    exact(r, [
      "id",
      "date",
      "event",
      "document",
      "location",
      "clarify",
      "status",
    ]);
    ids.add(r.id);
    check(
      r.event.trim() || r.document.trim(),
      "Строка " + (i + 1) + " без события и документа. Исправьте файл.",
    );
    let e = r.event.trim()
      ? create(p, "E", r.event, {
          date: r.date,
          precision: dates[r.date ? 1 : 0],
          notes: r.clarify,
        })
      : null;
    if (!r.document.trim()) {
      e.notes += "\nСтатус v1: " + r.status + "; место: " + r.location;
      warnings.push(
        "Строка " + (i + 1) + ": без документа, реквизиты в заметке",
      );
      continue;
    }
    const key = JSON.stringify([r.document, r.location]);
    let d = docs.get(key);
    if (!d) {
      d = create(p, "D", r.document, {
        storage: r.location,
        availability:
          { found: "Имеется", missing: "Не найден" }[r.status] || "Неизвестно",
        review: r.status === "verify" ? "Требуется проверка" : "Не проверялся",
      });
      docs.set(key, d);
    } else {
      warnings.push(
        "Строка " +
          (i + 1) +
          ": повтор названия и места, сверить статус " +
          r.status +
          " у " +
          d.code,
      );
      d.notes += "\nСтрока " + (i + 1) + ": " + r.status;
    }
    if (e) link(p, e, d);
    else {
      warnings.push("Строка " + (i + 1) + ": без события, дата в заметке");
      d.notes += "\n" + r.date + " " + r.clarify;
    }
  }
  return { p: validate(p), warnings };
}
// The local stage A build used the same graph, without preparation counters.
export function openProject(v) {
  if (
    v?.schemaVersion === 2 &&
    v.seq &&
    ["C", "Q", "T", "H"].every((k) => !Object.hasOwn(v.seq, k)) &&
    Array.isArray(v.rows) &&
    v.rows.every((r) => !["C", "Q", "T", "H"].includes(r?.t))
  )
    return validate({ ...v, seq: { ...v.seq, C: 0, Q: 0, T: 0, H: 0 } });
  return validate(v);
}
