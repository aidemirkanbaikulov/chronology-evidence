import { index, sorted, dateText, fmt, now, validate } from "./domain.js";
export const openTask = (r) => !["Выполнено", "Отменено"].includes(r.state);
export const dueOrder = (a, b) =>
  Number(!a.due) - Number(!b.due) || a.due.localeCompare(b.due);
export const openIssue = (r) =>
  !["Разрешено", "Снято как несущественное"].includes(r.state);
export const missing = (r) => r.availability !== "Имеется";
export const factual = (r) => r.kind === "Фактический вопрос";
export const today = () => new Date().toLocaleDateString("sv-SE");
export const dateH = (r) =>
  [fmt(r.date) || "Дата не выбрана", r.time, r.zone].filter(Boolean).join(" ");
export function nextH(p, day = today()) {
  return p.rows
    .filter(
      (r) =>
        r.t === "H" &&
        r.date >= day &&
        ["Планируется", "Назначено по сведениям пользователя"].includes(
          r.state,
        ),
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
}
export const dueText = (r, h) =>
  r.due && h.date
    ? fmt(r.due) +
      " · " +
      (r.due === h.date
        ? "в день заседания"
        : r.due < h.date
          ? "до заседания"
          : "после заседания")
    : "Срок или дата не заданы";
export const existingTask = (p, h) =>
  p.rows.find((r) => r.t === "T" && r.hint === h.key && openTask(r));
export function deriveHints(p) {
  const ix = index(p),
    res = [],
    hidden = new Map(p.dismissed.map((h) => [h.key, h.revision]));
  for (const r of p.rows) {
    const ds = ix.near(r, "D");
    function push(type, text, action, related = []) {
      const key = r.id + ":" + type,
        revision = [
          r.updated,
          ...related.map(({ r, l }) => l.id + l.updated + r.updated),
        ].join("/");
      if (hidden.get(key) !== revision)
        res.push({
          key,
          type,
          r,
          text,
          action,
          revision,
          refs: [...new Set([r.id, ...related.map((x) => x.r.id)])],
        });
    }
    if (r.t === "F" && factual(r)) {
      if (!ds.length)
        push("empty", "Нет связанных материалов", "Уточнить источники");
      if (ds.length && ds.every((x) => missing(x.r)))
        push(
          "pending",
          "Нет отметки о получении материалов",
          "Получить документы",
          ds,
        );
      if (
        ds.some((x) => x.l.relation === "Поддерживает") &&
        ds.some((x) => x.l.relation === "Противоречит")
      )
        push(
          "opposite",
          "Есть связи противоположных направлений",
          "Сопоставить материалы",
          ds,
        );
      if (r.burden === "Не определено")
        push(
          "burden",
          "Не указано, кто должен подтвердить",
          "Проверить распределение обязанности",
        );
    }
    if (["F", "E"].includes(r.t))
      for (const x of ds)
        if (!missing(x.r) && !x.l.at.trim())
          push(
            "locator-" + x.l.id,
            x.r.code + ": не указан фрагмент",
            "Указать фрагмент",
            [x],
          );
    if (r.t === "E" && r.precision === "Неизвестна")
      push("date", "Дата события неизвестна", "Уточнить дату");
    if (r.t === "D" && missing(r))
      push(
        "document",
        "Доступность: " + r.availability,
        "Уточнить наличие материала",
      );
    if (r.t === "C" && openIssue(r) && !ix.near(r, "T").length)
      push("task", "Нет связанной задачи", "Проверить противоречие");
  }
  const order = [
    "opposite",
    "pending",
    "empty",
    "document",
    "task",
    "date",
    "burden",
  ];
  return res.sort(
    (a, b) =>
      (order.includes(a.type) ? order.indexOf(a.type) : 9) -
      (order.includes(b.type) ? order.indexOf(b.type) : 9),
  );
}
export function dismiss(p, h, reason) {
  const v = structuredClone(p);
  v.dismissed = v.dismissed.filter((x) => x.key !== h.key);
  v.dismissed.push({ key: h.key, reason, revision: h.revision, when: now() });
  return validate(v);
}
export function plan(p, hid = "", done = false, priv = false) {
  const ix = index(p),
    h = ix.by.get(hid),
    rows = [["Раздел", "Запись", "Сведения и источники"]],
    get = (t) => p.rows.filter((r) => r.t === t);
  const add = (k, r, detail) =>
    rows.push([
      k,
      typeof r === "string" ? r : r.code + " " + r.title,
      detail.filter(Boolean).join("\n"),
    ]);
  const refs = (r, t) =>
    ix
      .near(r, t)
      .map(({ l, r: d }) =>
        [d.code, d.title, l.at, l.quote, l.explanation]
          .filter(Boolean)
          .join(" · "),
      )
      .join("\n");
  if (h)
    add("Заседание", h, [
      dateH(h),
      h.court,
      h.instance,
      h.number,
      h.source,
      h.state,
      h.agenda,
    ]);
  add("Предмет спора", p.title, [p.summary, p.goal]);
  for (let r of get("P").filter((v) => v.review !== "Неактуально"))
    add("Позиции", r, [
      refs(r, "A"),
      r.kind,
      r.description,
      r.outcome,
      r.law,
      r.source,
    ]);
  for (let r of sorted(get("E")).filter(
    (v) => v.important || (h && ix.near(h, "E").some((x) => x.r === v)),
  ))
    add("Ключевые события", r, [dateText(r), r.nature, r.source, refs(r, "D")]);
  for (let r of get("F").filter(
    (v) => factual(v) && v.priority === "Критический",
  ))
    add("Критические вопросы", r, [r.check, r.review, refs(r, "D")]);
  for (let d of [...get("D")].sort(
    (a, b) => Number(missing(a)) - Number(missing(b)),
  ))
    add(missing(d) ? "Нужно получить" : "Материалы", d, [
      d.availability,
      d.storage,
      d.restricted ? "Использование ограничено" : "",
      ...ix
        .near(d)
        .filter((x) => ["F", "E", "C"].includes(x.r.t))
        .map(({ l, r }) =>
          [
            r.code,
            r.t === "F" ? l.relation : "",
            l.at || "Фрагмент не указан",
            l.quote,
          ]
            .filter(Boolean)
            .join(" · "),
        ),
    ]);
  for (let r of get("C").filter(openIssue))
    add("Открытые противоречия", r, [refs(r, "D"), r.check]);
  for (let r of get("Q").filter(
    (r) =>
      r.state === "Открыт" &&
      (!h || !ix.near(r, "H").length || ix.near(r, "H").some((x) => x.r === h)),
  ))
    add("Вопросы: " + r.recipient, r, [r.description, refs(r, "F")]);
  for (let r of get("T")
    .filter((r) => !h || ix.near(r, "H").some((x) => x.r === h))
    .filter((v) => openTask(v) || (done && v.state === "Выполнено"))
    .sort(dueOrder))
    add("Задачи", r, [
      r.state,
      r.assignee,
      h ? dueText(r, h) : fmt(r.due),
      r.description,
      r.expected,
      r.outcome,
      ix
        .near(r)
        .map((x) => x.r.code)
        .join(", "),
    ]);
  add("К заседанию", "Что заявить / проверить", [p.plan, h?.plan]);
  if (priv)
    for (let r of [p, ...p.rows])
      if (r.notes) add("Внутренние заметки", r.code || "Дело", [r.notes]);
  return rows;
}
