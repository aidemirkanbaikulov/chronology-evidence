import React, { useState, useEffect } from "react";
import {
  names,
  sections,
  schema,
  sorted,
  dateText,
  fmt,
  dates,
} from "./domain.js";
import {
  Search,
  Plus,
  SlidersHorizontal,
  Printer,
  ChevronRight,
  ArrowUpDown,
  ListTree,
  Table2,
} from "lucide-react";
import { Select, Modal } from "./editor.jsx";
import { now, validate } from "./domain.js";
import { openTask, openIssue, missing, factual, today } from "./prep.js";
export { openTask, openIssue, missing, factual, today };
export function Ref({ r, edit, short = false }) {
  return (
    <button className="ref" title={r.title} onClick={() => edit(r)}>
      <b>{r.code}</b>
      {!short && <span>{r.title}</span>}
    </button>
  );
}
export function Tag({ children }) {
  return (
    <span
      className={
        "tag " +
        (/противореч|Оспаривается|Просроч|Спорная/i.test(children)
          ? "red"
          : /роверить|Нужен|Запрошен|Требует|Нет |Не найден|Сверить/i.test(
                children,
              )
            ? "amber"
            : /Имеется|Проверен|Выполнено|Поддерживает/i.test(children)
              ? "green"
              : "")
      }
    >
      {children}
    </span>
  );
}
export function markers(r, ix) {
  let ds = ix.near(r, "D"),
    flags = [];
  if (r.t === "E") {
    if (!ds.length) flags.push("Без материала");
    else flags.push("Есть материал");
    if (r.precision === dates[0]) flags.push("Без даты");
    if (r.conflict) flags.push("Спорная дата");
  }
  if (r.t === "F") {
    if (factual(r) && !ds.length) flags.push("Без материалов");
    if (ds.some((x) => missing(x.r))) flags.push("Не получены");
    if (
      ds.some((x) => x.l.relation === "Поддерживает") &&
      ds.some((x) => x.l.relation === "Противоречит")
    )
      flags.push("Сопоставить");
    if (ds.some((x) => !x.l.at)) flags.push("Без фрагмента");
    if (
      flags.length ||
      [
        "Нужен материал",
        "Материалы есть, проверить",
        "Есть противоречащие материалы",
      ].includes(r.review)
    )
      flags.push("Требуют действий");
  }
  if (r.t === "D" && missing(r)) flags.push("Получить");
  if (r.t === "T" && openTask(r)) {
    flags.push("Открытые");
    if (r.due && r.due < today()) flags.push("Просрочены");
  }
  if (r.t === "C" && openIssue(r)) flags.push("Открытые");
  return flags;
}
const quick = {
  E: ["Без даты", "Без материала", "Есть материал", "Спорная дата"],
  F: [
    "Без материалов",
    "Не получены",
    "Сопоставить",
    "Без фрагмента",
    "Требуют действий",
  ],
  D: ["Получить"],
  T: ["Открытые", "Просрочены"],
  C: ["Открытые"],
};
export function visible(p, ix, t, f = {}) {
  const q = (f.q || "").toLowerCase().trim();
  let rows = p.rows.filter(
    (r) =>
      r.t === t &&
      (!f.flag || markers(r, ix).includes(f.flag)) &&
      (!f.party ||
        ix.near(r, "A").some((x) => x.r.code === f.party) ||
        ix
          .near(r, "P")
          .some((x) => ix.near(x.r, "A").some((y) => y.r.code === f.party))) &&
      (!f.position || ix.near(r, "P").some((x) => x.r.code === f.position)) &&
      (!f.tag ||
        r.tags
          .split(",")
          .map((x) => x.trim())
          .includes(f.tag)) &&
      [
        "priority",
        "assignee",
        "kind",
        "review",
        "nature",
        "availability",
        "state",
        "category",
        "recipient",
      ].every((k) => !f[k] || r[k] === f[k]) &&
      (!q ||
        [
          ...Object.values(r),
          r.precision ? dateText(r) : "",
          ...ix
            .near(r)
            .flatMap((x) => [
              x.r.code,
              x.r.title,
              x.l.at,
              x.l.quote,
              x.l.explanation,
            ]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  return t === "E" ? sorted(rows, f.reverse) : rows;
}
export function Table({ cols, rows, render }) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {cols.map((c) => (
              <th scope="col" key={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {render(r).map((c, i) => (
                <td data-label={cols[i]} key={i}>
                  {c || "–"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Batch({ rows, p, commit, close }) {
  const [review, choose] = useState("Требует проверки"),
    [checked, select] = useState([]),
    [err, error] = useState("");
  function apply() {
    try {
      const draft = structuredClone(p),
        ids = new Set(checked);
      for (const r of draft.rows)
        if (r.t === "E" && ids.has(r.id)) {
          r.review = review;
          r.updated = now();
        }
      commit(validate(draft));
      close();
    } catch (e) {
      error(e.message);
    }
  }
  return (
    <Modal title="Проверка событий" close={close}>
      <div className="scroll">
        <p>
          Изменится только отметка проверки у выбранных событий. Факты и
          материалы не изменятся.
        </p>
        <label>
          Новая отметка
          <Select
            label="Новая отметка"
            value={review}
            options={schema.E.review[1]}
            onChange={choose}
          />
        </label>
        {rows.map((r) => (
          <div key={r.id} className="line">
            <label className="tick">
              <input
                type="checkbox"
                checked={checked.includes(r.id)}
                onChange={(e) =>
                  select(
                    e.target.checked
                      ? [...checked, r.id]
                      : checked.filter((id) => id !== r.id),
                  )
                }
              />
              {r.code} · {r.title}
            </label>
            <small>
              {r.review} → {review}
            </small>
          </div>
        ))}
      </div>
      {err && <p role="alert">{err}</p>}
      <footer>
        <button onClick={close}>Отмена</button>
        <button className="primary" onClick={apply} disabled={!checked.length}>
          Изменить ({checked.length})
        </button>
      </footer>
    </Modal>
  );
}
export function List({ p, ix, t, f, set, edit, add, print, extra, commit }) {
  const [batch, openBatch] = useState(false);
  const [count, more] = useState(60),
    [filters, toggle] = useState(false),
    [feed, mode] = useState(false);
  useEffect(() => more(60), [f.q]);
  let all = p.rows.filter((r) => r.t === t),
    rows = visible(p, ix, t, f),
    page = rows.slice(0, count),
    setOne = (k, v) => set({ ...f, [k]: v });
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  let options = {};
  for (const key of [
    "kind",
    "nature",
    "priority",
    "review",
    "availability",
    "state",
    "category",
    "recipient",
    "assignee",
  ]) {
    if (!schema[t][key]) continue;
    const [title, s] = schema[t][key];
    if (Array.isArray(s) || key === "assignee")
      options[key] = [title, s || uniq(all.map((r) => r[key]))];
  }
  for (let k of ["A", "P"])
    if (k === "A" ? ["E", "P", "F"].includes(t) : t === "F")
      options[k === "A" ? "party" : "position"] = [
        names[k],
        p.rows
          .filter((r) => r.t === k)
          .map((r) => [r.code, r.code + " " + r.title]),
      ];
  options.tag = [
    "Тег",
    uniq(all.flatMap((r) => r.tags.split(",").map((x) => x.trim()))),
  ];
  function refs(r, k, rel) {
    return ix
      .near(r, k)
      .filter((x) => !rel || x.l.relation === rel)
      .map(({ l, r: d }) => (
        <div className="item" key={l.id}>
          <Ref r={d} edit={edit} />
          {k === "D" && (
            <small>
              {l.at || "Фрагмент не указан"}
              {missing(d) ? " · " + d.availability : ""}
            </small>
          )}
        </div>
      ));
  }
  const main = (r) => <Ref r={r} edit={edit} />;
  const specs = {
    E: [
      [
        "Дата",
        "Событие",
        "Сведения",
        "Обстоятельства",
        "Материалы",
        "Проверка",
      ],
      (r) => [
        <>
          <strong>{dateText(r)}</strong>
          {r.conflict && <Tag>Спорная дата</Tag>}
        </>,
        main(r),
        <>
          {refs(r, "A")}
          {r.nature}
          <small>{r.source}</small>
        </>,
        refs(r, "F"),
        refs(r, "D").length ? refs(r, "D") : <Tag>Нет материала</Tag>,
        <Tag>{r.review}</Tag>,
      ],
    ],
    P: [
      ["Позиция", "Сторона", "Вид", "Источник", "Обстоятельства", "Статус"],
      (r) => [
        main(r),
        refs(r, "A"),
        r.kind,
        r.source,
        refs(r, "F"),
        <Tag>{r.review}</Tag>,
      ],
    ],
    A: [
      ["Участник", "Роль", "Наша сторона", "Позиции", "События"],
      (r) => [
        main(r),
        r.role,
        r.ours ? "Да" : "Нет",
        refs(r, "P"),
        refs(r, "E"),
      ],
    ],
    D: [
      [
        "Материал",
        "Дата и вид",
        "Расположение",
        "Доступность",
        "Проверка",
        "Обстоятельства",
      ],
      (r) => [
        main(r),
        <>
          {dateText(r)}
          <small>
            {r.category} {r.number}
          </small>
        </>,
        r.storage,
        <Tag>{r.availability}</Tag>,
        <>
          {r.restricted && <Tag>Ограничено</Tag>}
          <Tag>{r.review}</Tag>
        </>,
        refs(r, "F"),
      ],
    ],
    F: [
      [
        "Обстоятельство",
        "Позиции",
        "Кто подтверждает",
        "Поддерживают",
        "Противоречат",
        "Что проверить",
        "Рабочая оценка",
      ],
      (r) => [
        <>
          {main(r)}
          <small>{r.kind}</small>
        </>,
        refs(r, "P"),
        <>
          {r.burden}
          <small>{r.basis}</small>
        </>,
        refs(r, "D", "Поддерживает"),
        refs(r, "D", "Противоречит"),
        <>
          {r.check}
          {["Контекст", "Требует оценки"].map((k) =>
            refs(r, "D", k).length ? (
              <div key={k}>
                <small>{k}</small>
                {refs(r, "D", k)}
              </div>
            ) : null,
          )}
        </>,
        <>
          <Tag>{r.review}</Tag>
          {markers(r, ix)
            .filter((x) => x !== "Требуют действий")
            .map((x) => (
              <small key={x}>Авто: {x}</small>
            ))}
        </>,
      ],
    ],
    ...extra?.(refs, main),
  };
  let [cols, render] = specs[t],
    has = Object.values(f).some(Boolean);
  return (
    <>
      <div className="heading">
        <div>
          <h1>{sections[t]}</h1>
          <span className="muted">
            Записей: {rows.length} из {all.length} · Нажмите на название, чтобы
            открыть карточку.
          </span>
        </div>
        <div className="row">
          {print && (
            <button onClick={print}>
              <Printer />
              Отчёт
            </button>
          )}
          <button className="primary" onClick={() => add(t)}>
            <Plus />
            {names[t]}
          </button>
        </div>
      </div>
      <div className="tools row wrap">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Поиск"
            placeholder="Поиск по тексту, коду или связи"
            value={f.q || ""}
            onChange={(e) => setOne("q", e.target.value)}
          />
        </label>
        <button onClick={() => toggle(!filters)}>
          <SlidersHorizontal />
          Фильтры {Object.keys(options).filter((k) => f[k]).length || ""}
        </button>
        {t === "E" && (
          <>
            <button onClick={() => setOne("reverse", !f.reverse)}>
              <ArrowUpDown />
              {f.reverse ? "Сначала новые" : "Сначала ранние"}
            </button>
            <button onClick={() => mode(!feed)}>
              {feed ? (
                <>
                  <Table2 />
                  Таблица
                </>
              ) : (
                <>
                  <ListTree />
                  Лента
                </>
              )}
            </button>
          </>
        )}
        {t === "E" && rows.length > 1 && (
          <button onClick={() => openBatch(true)}>Отметки проверки</button>
        )}
        {batch && (
          <Batch
            rows={rows}
            p={p}
            commit={commit}
            close={() => openBatch(false)}
          />
        )}
        {has && <button onClick={() => set({})}>Сбросить</button>}
      </div>
      {filters && (
        <div className="row wrap filters">
          {Object.entries(options)
            .filter(([, v]) => v[1].length)
            .map(([k, [n, o]]) => (
              <Select
                label={n}
                key={k}
                options={[["", n], ...o]}
                value={f[k] || ""}
                onChange={(v) => setOne(k, v)}
              />
            ))}
        </div>
      )}
      {quick[t] && (
        <div className="tabs">
          {["", ...quick[t]].map((k) => (
            <button
              key={k}
              aria-pressed={(f.flag || "") === k}
              onClick={() => setOne("flag", k)}
            >
              {k || "Все"}
            </button>
          ))}
        </div>
      )}
      {!rows.length ? (
        <section className="panel empty">
          <h2>{all.length ? "Ничего не найдено" : "Здесь пока нет записей"}</h2>
          <button onClick={() => (has ? set({}) : add(t))}>
            {has ? "Сбросить фильтры" : "Добавить запись"}
          </button>
        </section>
      ) : t === "E" && feed ? (
        <div className="panel feed">
          {page.map((r) => (
            <article key={r.id}>
              <strong>{dateText(r)}</strong>
              {main(r)}
              <p>
                {r.nature} · {r.description}
              </p>
              {refs(r, "D")}
            </article>
          ))}
        </div>
      ) : (
        <Table cols={cols} rows={page} render={render} />
      )}
      {rows.length > count && (
        <button onClick={() => more(count + 60)}>
          Ещё записи · {rows.length - count}
        </button>
      )}
    </>
  );
}
