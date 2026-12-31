import React, { useState, useMemo, useDeferredValue, useEffect } from "react";
import {
  Search,
  Network,
  ChevronRight,
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  FileDown,
} from "lucide-react";
import { findRecords, trace, agenda, excerptLine, normalize } from "./work.js";
import { sections, fmt, names } from "./domain.js";
import { today, deriveHints } from "./prep.js";
import { Ref, Tag } from "./lists.jsx";
import { Select, Modal } from "./editor.jsx";

function More({ length, max, set }) {
  return length > max ? (
    <button onClick={() => set(max + 40)}>Показать ещё · {length - max}</button>
  ) : null;
}
const kinds = [
  ["", "Все разделы"],
  ...Object.keys(names)
    .filter((k) => k !== "K")
    .map((k) => [k, sections[k]]),
];
function Fragment({ l, ix }) {
  if (!l) return null;
  const directed = ix.by.get(l.a).t === "D" && ix.by.get(l.b).t === "F";
  return (
    <div className="fragment">
      <small>
        {l.code}
        {directed && (
          <>
            {" "}
            · {ix.by.get(l.a).code} <Tag>{l.relation}</Tag>{" "}
            {ix.by.get(l.b).code}
          </>
        )}
      </small>
      {l.at && (
        <div>
          {l.pointer === "Иное" ? "" : l.pointer + ": "}
          {l.at}
        </div>
      )}
      {l.quote && <blockquote>{l.quote}</blockquote>}
      {l.explanation && <small>{l.explanation}</small>}
    </div>
  );
}
export function Explorer({ p, ix, edit, add }) {
  const [q, setQ] = useState(""),
    [kind, type] = useState(""),
    [notes, personal] = useState(false),
    [trail, visit] = useState([]),
    [to, target] = useState(""),
    [max, more] = useState(40),
    [edges, expand] = useState(40);
  const query = useDeferredValue(q);
  const hits = useMemo(
    () => findRecords(p, ix, query, kind, notes),
    [p, ix, query, kind, notes],
  );
  const focus = ix.by.get(trail.at(-1)) || hits[0]?.r;
  const rank = ({ r, l }) =>
    (r.t === "D" ? 4 : 0) + (l.at.trim() ? 2 : 0) + (l.quote.trim() ? 1 : 0);
  const near = focus ? ix.near(focus).sort((a, b) => rank(b) - rank(a)) : [];
  const end = ix.by.get(to);
  const path = useMemo(() => trace(ix, focus?.id, end?.id), [ix, focus, end]);
  function reset() {
    visit([]);
    target("");
    more(40);
    expand(40);
  }
  function choose(r) {
    if (r === focus) {
      document.getElementById("connections")?.scrollIntoView();
      return;
    }
    visit(
      [...(trail.length ? trail : focus ? [focus.id] : []), r.id].slice(-60),
    );
    target("");
    expand(40);
    if (innerWidth < 851)
      document.getElementById("connections")?.scrollIntoView();
  }
  return (
    <>
      <div className="heading">
        <div>
          <h1>Поиск и связи</h1>
          <span className="muted">
            Слова можно вводить в любом порядке. Поиск охватывает карточки,
            коды, цитаты и указатели.
          </span>
        </div>
      </div>
      <section className="panel searchbar">
        <div className="row wrap">
          <Search />
          <input
            type="search"
            autoFocus
            maxLength={250}
            className="grow"
            aria-label="Поиск по делу"
            placeholder="Код, дата, фраза или фрагмент"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              reset();
            }}
          />
          <Select
            label="Раздел поиска"
            value={kind}
            options={kinds}
            onChange={(v) => {
              type(v);
              reset();
            }}
          />
          <label className="tick">
            <input
              type="checkbox"
              checked={notes}
              onChange={(e) => {
                personal(e.target.checked);
                reset();
              }}
            />
            Включить заметки
          </label>
        </div>
      </section>
      <div className="workgrid">
        <section className="panel" id="results">
          <h2 aria-live="polite">Найдено: {hits.length}</h2>
          {!hits.length && (
            <p>Нет совпадений. Измените запрос или раздел поиска.</p>
          )}
          {hits.slice(0, max).map(({ r, detail }) => (
            <button
              key={r.id}
              className="hit"
              aria-pressed={r.id === focus?.id}
              onClick={() => choose(r)}
            >
              <span>
                <small>
                  {r.code} · {names[r.t]}
                </small>
                {r.title}
                {detail && <small>{detail}</small>}
              </span>
              <ChevronRight />
            </button>
          ))}
          <More length={hits.length} max={max} set={more} />
        </section>
        {focus && (
          <section className="panel" id="connections">
            <div className="between wrap">
              <h2>
                <Network /> Связи · {near.length}
              </h2>
              {trail.length > 1 && (
                <button
                  className="text"
                  onClick={() => {
                    visit(trail.slice(0, -1));
                    target("");
                    expand(40);
                  }}
                >
                  <ArrowLeft />
                  Назад
                </button>
              )}
              <button
                className="text mobileResults"
                onClick={() =>
                  document.getElementById("results").scrollIntoView()
                }
              >
                К результатам
              </button>
            </div>
            <div className="subject">
              <Ref r={focus} edit={edit} />
              <small>
                {[focus.kind, focus.state, focus.review, focus.availability]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              {["E", "F", "D", "C", "P", "Q", "H"].includes(focus.t) && (
                <button
                  className="text"
                  onClick={() => add("T", {}, [focus.id])}
                >
                  Создать связанную задачу
                </button>
              )}
            </div>
            <label>
              Показать цепочку до записи
              <Select
                label="Конечная запись"
                options={[
                  ["", "Все прямые связи"],
                  ...p.rows
                    .filter((r) => r.id !== focus.id)
                    .map((r) => [r.id, r.code + " · " + r.title.slice(0, 85)]),
                ]}
                value={end?.id || ""}
                onChange={(v) => {
                  target(v);
                  expand(40);
                }}
              />
            </label>
            {end && (
              <p>
                {path.length
                  ? "Кратчайшая цепочка, связей: " +
                    (path.length - 1) +
                    ". Показан один из возможных путей."
                  : "Введённые связи не соединяют эти записи."}{" "}
                Связь сама по себе не доказывает факт.
              </p>
            )}
            {!end && !near.length && (
              <p>
                Пока нет связей. Откройте карточку по названию, чтобы добавить
                их.
              </p>
            )}
            {(end ? path.slice(1) : near).slice(0, edges).map(({ l, r }) => (
              <div className="line" key={l.id}>
                <Fragment l={l} ix={ix} />
                <Ref r={r} edit={edit} />
                <div>
                  <button className="text" onClick={() => choose(r)}>
                    Связи {r.code}
                    <ChevronRight />
                  </button>
                </div>
              </div>
            ))}
            <More
              length={end ? path.length - 1 : near.length}
              max={edges}
              set={expand}
            />
          </section>
        )}
      </div>
    </>
  );
}
export function Planner({ p, ix, edit, add, commit }) {
  const [mode, select] = useState("Все"),
    [who, person] = useState(""),
    [day, change] = useState(today),
    [max, more] = useState(40);
  useEffect(() => {
    const t = setInterval(() => change(today()), 60000);
    return () => clearInterval(t);
  }, []);
  const data = useMemo(() => agenda(p, day), [p, day]);
  useEffect(() => {
    if (who && !data.some((x) => x.r.assignee === who)) person("");
  }, [data, who]);
  const choices = [
    "Все",
    "Дата прошла",
    "Сегодня",
    "Предстоит",
    "Без даты",
    "После заседания",
  ];
  const choose = (m) =>
    data.filter(
      (x) =>
        (!who || x.r.assignee === who) &&
        (m === "Все" ||
          (m === "После заседания" ? x.late.length : x.period === m)),
    );
  const rows = choose(mode);
  return (
    <>
      <div className="heading">
        <div>
          <h1>План работы</h1>
          <span className="muted">
            На {fmt(day)} по часам устройства. Только открытые задачи и
            планируемые или назначенные заседания.
          </span>
        </div>
        <div className="row wrap">
          <button onClick={() => add("H")}>
            <CalendarDays />
            Новое заседание
          </button>
          <button className="primary" onClick={() => add("T")}>
            <ClipboardList />
            Новая задача
          </button>
        </div>
      </div>
      <section className="panel">
        <div className="row wrap switches">
          {choices.map((m) => (
            <button
              key={m}
              aria-pressed={m === mode}
              onClick={() => {
                select(m);
                more(40);
              }}
            >
              {m} · {choose(m).length}
            </button>
          ))}
        </div>
        <label className="assignee">
          Ответственный
          <Select
            label="Ответственный за задачи"
            options={[
              ["", "Все задачи и заседания"],
              ...new Set(data.map((x) => x.r.assignee).filter(Boolean)),
            ]}
            value={who}
            onChange={(v) => {
              person(v);
              more(40);
            }}
          />
        </label>
        <small>
          Сравниваются введённые даты без пересчёта часовых поясов. Программа не
          рассчитывает процессуальные сроки и не изменяет их.
        </small>
        {!rows.length && <p>Нет записей с такими условиями.</p>}
        {rows.slice(0, max).map(({ r, date, period, late }) => (
          <div className="line dayrow" key={r.id}>
            <div>
              <strong>{fmt(date) || "Без даты"}</strong>
              <small>
                {r.t === "H" ? [r.time, r.zone].join(" ") : r.assignee}
              </small>
            </div>
            <div>
              <Ref r={r} edit={edit} />
              <small>
                {[names[r.t], r.state, r.priority, r.court]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              {late.map((h) => (
                <div key={h.id}>
                  <Tag>Срок после заседания</Tag>{" "}
                  <Ref r={h} edit={edit} short /> · {fmt(h.date)}
                </div>
              ))}
            </div>
            <div>
              {date && (
                <Tag>
                  {period === "Дата прошла" && r.t === "T"
                    ? "Просрочено"
                    : period}
                </Tag>
              )}
            </div>
          </div>
        ))}
        <More length={rows.length} max={max} set={more} />
      </section>
      <Hidden {...{ p, ix, edit, commit }} />
    </>
  );
}
function Hidden({ p, ix, edit, commit }) {
  const [max, more] = useState(40);
  const all = useMemo(
    () => new Map(deriveHints({ ...p, dismissed: [] }).map((h) => [h.key, h])),
    [p],
  );
  return (
    <section className="panel">
      <h2>Скрытые подсказки · {p.dismissed.length}</h2>
      <small>
        Изменение исходных данных может вернуть подсказку автоматически. Здесь
        остаётся причина предыдущего решения.
      </small>
      {p.dismissed.slice(0, max).map((h, i) => {
        const hint = all.get(h.key),
          active = hint?.revision === h.revision;
        return (
          <div className="line" key={h.key + i}>
            <Ref r={ix.by.get(h.key.split(":")[0])} edit={edit} />
            <small>
              {new Date(h.when).toLocaleDateString("ru")} ·{" "}
              {hint?.text || "Условие больше не выполняется"}
            </small>
            <p>{h.reason}</p>
            <button
              onClick={() =>
                commit({
                  ...p,
                  dismissed: p.dismissed.filter((x) => x.key !== h.key),
                })
              }
            >
              {active ? "Вернуть подсказку" : "Удалить прежнее решение"}
            </button>
          </div>
        );
      })}
      <More length={p.dismissed.length} max={max} set={more} />
    </section>
  );
}

export function Verify({ p, close, result, busy, read }) {
  const [max, more] = useState(40);
  return (
    <Modal title="Сверка сохранённой копии" close={() => !busy && close()}>
      <div className="scroll">
        <p>
          Выберите сохранённый JSON или .case того же дела. Файл не заменит
          открытое дело. Для защищённой копии потребуется пароль.
        </p>
        <label>
          Файл для сверки
          <input
            type="file"
            accept=".case,.json"
            disabled={busy}
            onChange={read}
          />
        </label>
        {busy && <p>Чтение…</p>}
        {result?.error && <p role="alert">{result.error}</p>}
        {result?.changes && (
          <>
            <h3 role="status">
              {result.changes.length
                ? "Различий: " + result.changes.length
                : "Копия совпадает с открытым делом"}
            </h3>
            <p>
              Сравниваются данные проекта, а не байты файла. Содержимое
              различающихся полей здесь не раскрывается.
            </p>
            {result.changes.slice(0, max).map(({ label, info }, i) => (
              <div className="line" key={i}>
                <strong>{label}</strong>
                <small>{info}</small>
              </div>
            ))}
            <More length={result.changes.length} max={max} set={more} />
          </>
        )}
      </div>
      <footer>
        <button disabled={busy} onClick={close}>
          Готово
        </button>
      </footer>
    </Modal>
  );
}

export function Excerpt({ p, download, close }) {
  const [draft, write] = useState(""),
    [approved, approve] = useState(false),
    [q, set] = useState(""),
    [max, more] = useState(20);
  function update(s) {
    write(s);
    approve(false);
  }
  const rows = p.rows.filter(
    (r) =>
      !r.restricted && normalize(r.code + " " + r.title).includes(normalize(q)),
  );
  return (
    <Modal
      wide
      title="Выборочная выписка"
      close={() => {
        if (!draft || confirm("Закрыть выписку и удалить черновик из памяти?"))
          close();
      }}
    >
      <div className="scroll">
        <p>
          Выберите строки вручную. В черновик попадают только код и название.
          Материалы с ограничением использования исключены. Другие названия тоже
          могут содержать личные сведения.
        </p>
        <div className="workgrid">
          <div>
            <label>
              Найти запись
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  set(e.target.value);
                  more(20);
                }}
              />
            </label>
            {rows.slice(0, max).map((r) => (
              <button
                className="hit"
                key={r.id}
                onClick={() =>
                  update((draft ? draft + "\n" : "") + excerptLine(r))
                }
              >
                <span>{excerptLine(r)}</span>
                <ChevronRight />
              </button>
            ))}
            <More length={rows.length} max={max} set={more} />
          </div>
          <div>
            <label>
              Полный текст файла
              <textarea
                rows={12}
                value={draft}
                onChange={(e) => update(e.target.value)}
              />
            </label>
            <p>
              Замените имена и реквизиты вручную. Это не автоматическое
              обезличивание. Файл TXT не зашифрован.
            </p>
            <label className="tick">
              <input
                type="checkbox"
                checked={approved}
                disabled={!draft.trim()}
                onChange={(e) => approve(e.target.checked)}
              />
              Я проверил весь текст выписки
            </label>
          </div>
        </div>
      </div>
      <footer>
        <button
          disabled={!approved || !draft.trim()}
          className="primary"
          onClick={() => {
            download(draft, "Excerpt.txt");
            approve(false);
          }}
        >
          <FileDown />
          Скачать TXT
        </button>
      </footer>
    </Modal>
  );
}
