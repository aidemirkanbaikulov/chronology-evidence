import React, { useState, useMemo, useRef, useEffect } from "react";
import { Lock } from "./lock.jsx";
import { Explorer, Planner, Verify, Excerpt } from "./work.jsx";
import { compareCopy, pushVersion } from "./work.js";
import { Redo2, Search, CalendarRange, FileCheck2 } from "lucide-react";
import { envelope } from "./vault.js";
import { openProject } from "./domain.js";
import { Actions, extra } from "./prepare.jsx";
import { Importer } from "./importer.jsx";
import { docx } from "./reports.js";
import { openTask, openIssue, plan } from "./prep.js";
import { createRoot } from "react-dom/client";
import {
  Layers3,
  LayoutGrid,
  CalendarDays,
  Scale,
  Grid2X2,
  FolderOpen,
  Users,
  FileOutput,
  Settings2,
  Undo2,
  Download,
  FilePlus2,
  Menu,
  ShieldCheck,
  ChevronRight,
  BookOpen,
  PenLine,
  ArrowRight,
  Printer,
  FileSpreadsheet,
  GitCompare,
  SquareCheckBig,
  MessagesSquare,
  CalendarClock,
  LockKeyhole,
  X,
  AlertCircle,
} from "lucide-react";
import {
  index,
  sections,
  blank,
  validate,
  migrate,
  now,
  sorted,
  fmt,
  dateText,
  names,
} from "./domain.js";
import { demo } from "./demo.js";
import { report, reportNames, fields, sheets } from "./reports.js";
import { spreadsheet } from "./exporter.js";
import { Editor, Modal, Select } from "./editor.jsx";
import {
  List,
  Ref,
  Tag,
  markers,
  visible,
  factual,
  missing,
} from "./lists.jsx";
const icons = {
  X: Search,
  W: CalendarRange,
  O: LayoutGrid,
  A: Users,
  E: CalendarDays,
  P: Scale,
  F: Grid2X2,
  D: FolderOpen,
  C: GitCompare,
  Q: MessagesSquare,
  T: SquareCheckBig,
  H: CalendarClock,
  R: FileOutput,
  S: Settings2,
};
const unprotected =
  "Файл не зашифрован. Проверьте содержимое и выберите безопасную папку без общей синхронизации.";
function download(data, name) {
  const url = URL.createObjectURL(
    new Blob([data], { type: "application/octet-stream" }),
  );
  let a = document.createElement("a");
  a.download = name;
  a.href = url;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function Overview({ p, ix, go, edit, add, commit, notify }) {
  const group = (t) => p.rows.filter((r) => r.t === t),
    ds = group("D"),
    es = sorted(group("E")),
    fs = group("F");
  let stats = [
    ["E", "События", es.length],
    ["F", "Обстоятельства", fs.length],
    [
      "F",
      "Без материалов",
      fs.filter((r) => factual(r) && !ix.near(r, "D").length).length,
      "Без материалов",
    ],
    ["D", "Нужно получить", ds.filter(missing).length, "Получить"],
    [
      "C",
      "Открытые противоречия",
      group("C").filter(openIssue).length,
      "Открытые",
    ],
    ["T", "Открытые задачи", group("T").filter(openTask).length, "Открытые"],
  ];
  return (
    <>
      <div className="heading">
        <div>
          <h1>Обзор дела</h1>
          <span className="muted">
            {[p.category, p.stage, p.court, p.instance, p.role]
              .filter(Boolean)
              .join(" · ") ||
              "Укажите суд, стадию и вашу роль в карточке дела."}
          </span>
        </div>
        <button onClick={() => edit(p)}>
          <PenLine />
          Карточка дела
        </button>
      </div>
      <div className="stats">
        {stats.map(([t, n, v, f]) => (
          <button key={n} onClick={() => go(t, f || "")}>
            <strong>{v}</strong>
            <span>{n}</span>
          </button>
        ))}
      </div>
      <div className="columns">
        <div>
          <section className="panel">
            <div className="between">
              <h2>Предмет спора</h2>
              <button className="text" onClick={() => go("P")}>
                Все позиции <ArrowRight />
              </button>
            </div>
            <p>{p.summary || "Опишите предмет спора в карточке дела."}</p>
            {group("P")
              .slice(0, 3)
              .map((r) => (
                <div className="line" key={r.id}>
                  <small>
                    {ix
                      .near(r, "A")
                      .map((x) => x.r.title)
                      .join(", ")}{" "}
                    · {r.kind}
                  </small>
                  <Ref r={r} edit={edit} />
                </div>
              ))}
            {!group("P").length && (
              <button onClick={() => add("P")}>Добавить позицию</button>
            )}
          </section>
          <section className="panel">
            <div className="between">
              <h2>Хронология</h2>
              <button className="text" onClick={() => go("E")}>
                Все события <ArrowRight />
              </button>
            </div>
            {es.slice(0, 6).map((r) => (
              <div className="line row" key={r.id}>
                <small>{dateText(r)}</small>
                <Ref r={r} edit={edit} />
              </div>
            ))}
            {!es.length && (
              <button onClick={() => add("E")}>Добавить событие</button>
            )}
          </section>
        </div>
        <div>
          <Actions {...{ p, ix, edit, go, add, commit, notify }} />
          <section className="panel">
            <h2>Участники</h2>
            {group("A")
              .slice(0, 5)
              .map((r) => (
                <div key={r.id} className="line">
                  <Ref r={r} edit={edit} />
                </div>
              ))}
            <button onClick={() => add("A")}>Добавить участника</button>
          </section>
        </div>
      </div>
    </>
  );
}
function Reports({ p, ix, filters, start, notify, excerpt }) {
  const [t, set] = useState(start || "E"),
    [priv, setPriv] = useState(false),
    [filtered, limit] = useState(!!start),
    [busy, wait] = useState(false);
  const [hid, selectH] = useState(""),
    [done, include] = useState(false);
  const f = filtered && t !== "H" ? filters[t] || {} : {};
  const rows = visible(p, ix, t, f);
  const table = useMemo(
    () => (t === "H" ? plan(p, hid, done, priv) : report(p, t, rows, priv)),
    [p, t, filtered, priv, hid, done],
  );
  const note =
    t === "H"
      ? [
          hid ? ix.by.get(hid)?.code : "Общая подготовка",
          done ? "С выполненными задачами" : "Только открытые задачи",
          priv ? "С внутренними заметками" : "Без внутренних заметок",
        ].join(" · ")
      : Object.entries(f)
          .filter(([k, v]) => v)
          .map(([k, v]) =>
            k === "reverse" ? "Сначала новые" : k === "q" ? "Поиск: " + v : v,
          )
          .join(", ") || "Все записи";
  const heading = reportNames[t];
  const subtitle = [
    p.title,
    p.number,
    p.demo ? "Вымышленное дело" : "",
    new Date().toLocaleDateString("ru"),
    note,
  ]
    .filter(Boolean)
    .join(" · ");
  async function excel(full) {
    if (!confirm(unprotected)) return;
    wait(true);
    try {
      download(
        await spreadsheet(p, priv, full ? null : { [heading]: table }),
        full ? "Workbook.xlsx" : "Selection.xlsx",
      );
      notify("Книга сформирована для скачивания");
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="noprint">
        <h1>Отчёты и экспорт</h1>
        <section className="panel between wrap">
          <div>
            <h2>Выборочная выписка</h2>
            <small>Соберите текст вручную и проверьте перед скачиванием.</small>
          </div>
          <button onClick={excerpt}>Составить выписку</button>
        </section>
        <section className="panel">
          <div className="row wrap">
            <Select
              label="Вид отчёта"
              options={Object.entries(reportNames)}
              value={t}
              onChange={(v) => {
                set(v);
                limit(false);
              }}
            />
            {t === "H" ? (
              <>
                <Select
                  label="Заседание"
                  options={[
                    ["", "Общая подготовка"],
                    ...p.rows
                      .filter((r) => r.t === "H")
                      .map((r) => [r.id, r.code + " " + r.title]),
                  ]}
                  value={hid}
                  onChange={selectH}
                />
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={(e) => include(e.target.checked)}
                  />
                  Выполненные задачи
                </label>
              </>
            ) : (
              <label className="tick">
                <input
                  type="checkbox"
                  checked={filtered}
                  onChange={(e) => limit(e.target.checked)}
                />
                Фильтры раздела
              </label>
            )}
            <label className="tick">
              <input
                type="checkbox"
                checked={priv}
                onChange={(e) => setPriv(e.target.checked)}
              />
              Внутренние заметки
            </label>
          </div>
          <p>
            В отчёте: {table[0].join(", ")}. Полная книга содержит все записи и
            связи независимо от фильтров
            {priv
              ? ", включая внутренние заметки."
              : ", без внутренних заметок."}
          </p>
          <details>
            <summary>Поля полной книги Excel</summary>
            <p>
              О деле: название, признак учебного дела, даты создания и
              изменения,{" "}
              {fields("K", priv)
                .map(([, v]) => v[0])
                .join(", ")}
              .
            </p>
            {Object.entries(sheets).map(([k, n]) => (
              <p key={k}>
                <strong>{n}</strong>:{" "}
                {k === "L"
                  ? "код, оба объекта, направление, тип указателя, фрагмент, цитата, пояснение, UUID и названия"
                  : "код, название, " +
                    fields(k, priv)
                      .map(([, v]) => v[0])
                      .join(", ") +
                    ", UUID, даты создания и изменения"}
                .
              </p>
            ))}
          </details>
          <div className="row wrap">
            <button className="primary" onClick={() => window.print()}>
              <Printer />
              Печать / PDF
            </button>
            <button disabled={busy} onClick={() => excel(false)}>
              XLSX отчёта
            </button>
            <button disabled={busy} onClick={() => excel(true)}>
              <FileSpreadsheet />
              {busy ? "Подготовка…" : "Полная книга XLSX"}
            </button>
          </div>
          {t === "H" && (
            <button
              onClick={() => {
                if (confirm(unprotected))
                  download(docx(heading, subtitle, table), "Preparation.docx");
              }}
            >
              Рабочий лист DOCX
            </button>
          )}
          <small>
            {unprotected} PDF формирует браузер. При печати отключите системные
            колонтитулы с адресом файла.
          </small>
        </section>
      </div>
      <section className="print">
        <h2>{heading}</h2>
        <p>{subtitle}</p>
        <div className="table">
          <table>
            <thead>
              <tr>
                {table[0].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.slice(1).map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td data-label={table[0][j]} key={j}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
function App() {
  const [p, project] = useState(demo),
    [view, show] = useState("O"),
    [filters, filter] = useState({}),
    [menu, toggle] = useState(false),
    [modal, popup] = useState(null),
    [state, status] = useState("Только в памяти"),
    [old, past] = useState([]),
    [future, forward] = useState([]),
    [msg, flash] = useState(""),
    [start, begin] = useState(""),
    [busy, work] = useState(false);
  const input = useRef(),
    timer = useRef(),
    ix = useMemo(() => index(p), [p]),
    pending =
      state === "Файл сформирован для скачивания" ||
      state === "Защищённый файл сформирован",
    dirty = state === "Изменения не сохранены" || pending;
  useEffect(() => {
    function key(e) {
      if (
        modal ||
        busy ||
        menu ||
        e.defaultPrevented ||
        e.altKey ||
        (!e.ctrlKey && !e.metaKey)
      )
        return;
      if (e.code === "KeyK") {
        e.preventDefault();
        if (view === "X") document.querySelector(".searchbar input")?.focus();
        else go("X");
        return;
      }
      if (e.target.closest?.("input,textarea,select,[contenteditable]")) return;
      if (e.code === "KeyZ" || e.code === "KeyY") {
        e.preventDefault();
        if (e.shiftKey || e.code === "KeyY") redo();
        else undo();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    if (!menu) return;
    const resize = () => {
      if (innerWidth > 1060) toggle(false);
    };
    window.addEventListener("resize", resize);
    const onKey = (e) => {
      if (e.key === "Escape") {
        toggle(false);
        document.querySelector(".mobile")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.querySelector(".newproject")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", resize);
    };
  }, [menu]);
  function notify(s) {
    flash(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flash(""), 4600);
  }
  useEffect(() => {
    function guard(e) {
      if (
        dirty ||
        ["editor", "excerpt", "new", "table"].includes(modal?.type)
      ) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty, modal]);
  function go(t, flag, report = "") {
    flash("");
    if (flag !== undefined) filter((prev) => ({ ...prev, [t]: { flag } }));
    begin(report);
    show(t);
    toggle(false);
    window.scrollTo(0, 0);
  }
  function close() {
    popup(null);
  }
  function edit(r) {
    popup({ type: "editor", t: r.t || "K", id: r.id });
  }
  function add(t, fields = {}, refs = []) {
    popup({
      type: "editor",
      t,
      fields:
        t === "H"
          ? {
              court: p.court,
              instance: p.instance,
              number: p.number,
              ...fields,
            }
          : fields,
      refs,
    });
  }
  function commit(next) {
    next.updated = now();
    validate(next);
    past(pushVersion(old, p));
    forward([]);
    project(next);
    status("Изменения не сохранены");
    close();
    notify("Изменения внесены в память вкладки");
  }
  function undo() {
    if (old.length) {
      forward(pushVersion(future, p));
      project(JSON.parse(old[0]));
      past(old.slice(1));
      status("Изменения не сохранены");
      notify("Последнее действие отменено");
    }
  }
  function redo() {
    if (!future.length) return;
    past(pushVersion(old, p));
    project(JSON.parse(future[0]));
    forward(future.slice(1));
    status("Изменения не сохранены");
    notify("Действие повторено");
  }
  function replace(next, mode) {
    if (
      dirty &&
      !confirm(
        pending
          ? "Запись файла не проверена. Всё равно сменить дело?"
          : "Изменения не сохранены. Сменить дело и потерять их?",
      )
    )
      return;
    project(next);
    past([]);
    forward([]);
    filter({});
    go("O");
    close();
    status(mode);
    notify(mode);
  }
  function fresh() {
    toggle(false);
    popup({ type: "new" });
  }
  function save() {
    if (
      !confirm(
        "JSON содержит всё дело, включая внутренние заметки. " + unprotected,
      )
    )
      return;
    download(JSON.stringify(validate(p)), "Project-v2.json");
    status("Файл сформирован для скачивания");
    notify("Проверьте, что файл записан на диск");
  }
  function verify(file) {
    try {
      const changes = compareCopy(p, file);
      if (!changes.length) status("Совпадение копии проверено");
      popup({ type: "verify", changes });
    } catch (error) {
      popup({ type: "verify", error: error.message });
    }
  }
  async function load(e, compare = false) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    work(true);
    try {
      if (file.size > 33000000) throw Error("Файл больше 33 МБ");
      const value = JSON.parse(await file.text());
      if (value?.format === "case-vault") {
        popup({ type: "lock", value: envelope(value), compare });
        return;
      }
      if (file.size > 24000000) throw Error("Открытый файл больше 24 МБ");
      if (compare) {
        if (value?.version === 1)
          throw Error("Для сверки нужен файл текущего формата v2.");
        verify(openProject(value));
        return;
      }
      if (value?.version === 1) {
        popup({ type: "migrate", ...migrate(value) });
        return;
      }
      replace(openProject(value), "Проект открыт");
    } catch (e) {
      if (compare) {
        popup({
          type: "verify",
          error:
            e instanceof SyntaxError || e instanceof TypeError
              ? "Проверьте формат файла."
              : e.message,
        });
        return;
      }
      notify(
        "Не удалось открыть файл. " +
          (e instanceof SyntaxError || e instanceof TypeError
            ? "Проверьте формат."
            : e.message),
      );
    } finally {
      work(false);
    }
  }
  function open() {
    input.current.click();
  }
  const common = { p, ix, go, edit, add, commit, notify };
  return (
    <>
      <input
        type="file"
        hidden
        aria-label="Выберите файл дела"
        accept=".json,.case"
        ref={input}
        onChange={load}
      />
      {menu && (
        <button
          className="mask"
          aria-label="Скрыть меню"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "shown" : ""}>
        <div className="brand">
          <div>
            <Layers3 />
          </div>
          <strong>
            Хронология
            <br />и доказательства
          </strong>
        </div>
        <button className="newproject" onClick={fresh}>
          <FilePlus2 />
          Новое дело
        </button>
        <nav>
          {Object.entries(sections).map(([k, n]) => {
            let I = icons[k];
            return (
              <React.Fragment key={k}>
                {["O", "R", "W"].includes(k) && (
                  <small>
                    {{ O: "Дело", R: "Инструменты", W: "Подготовка" }[k]}
                  </small>
                )}
                <button
                  aria-current={view === k ? "page" : undefined}
                  onClick={() => go(k)}
                >
                  <I />
                  {n}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <div className="bottom">
          <button onClick={() => replace(demo(), "Только в памяти")}>
            <BookOpen />
            Учебный пример
          </button>
          <small>
            <ShieldCheck /> Локально · без сети
          </small>
        </div>
      </aside>
      <main inert={menu}>
        <header className="top">
          <button
            className="mobile"
            aria-label="Меню"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div className="case grow">
            <strong>{p.title}</strong>
            <small>
              {p.demo && <b>Вымышленное дело · </b>}
              {state}
            </small>
          </div>
          <button
            onClick={undo}
            disabled={!old.length}
            title={"Отменить · Ctrl+Z · доступно: " + old.length}
            aria-label="Отменить последнее действие"
          >
            <Undo2 />
          </button>
          <button
            onClick={redo}
            disabled={!future.length}
            aria-label="Повторить действие"
            title={"Повторить · Ctrl+Shift+Z · доступно: " + future.length}
          >
            <Redo2 />
          </button>
          <button onClick={open} aria-label="Открыть файл дела">
            <FolderOpen />
            <span>Открыть</span>
          </button>
          <button
            onClick={() => popup({ type: "lock" })}
            title="Сохранить с паролем"
            aria-label="Зашифровать дело"
          >
            <LockKeyhole />
          </button>
          <button
            className="primary"
            onClick={save}
            title="Сохранить файл дела JSON без пароля"
            aria-label="Сохранить файл дела"
          >
            <Download />
            <span>Сохранить</span>
          </button>
          <button
            onClick={() => go("R", undefined, reportNames[view] ? view : "")}
            aria-label="Экспортировать отчёт"
          >
            <FileOutput />
            <span>Экспорт</span>
          </button>
        </header>
        <div className="body">
          {location.protocol !== "file:" && (
            <div className="demoNotice noprint">
              Онлайн-демонстрация · Только вымышленные данные. Для автономной
              работы скачайте сборку из GitHub Releases.
            </div>
          )}
          {pending && (
            <div className="verifybar noprint">
              <span>Файл подготовлен. Запись на диск пока не проверена.</span>
              <button onClick={() => popup({ type: "verify" })}>
                <FileCheck2 />
                Сверить копию
              </button>
            </div>
          )}
          {view === "S" && (
            <section className="panel">
              <h2>Перенос данных</h2>
              <button onClick={() => popup({ type: "table" })}>
                Импорт Excel / CSV
              </button>
            </section>
          )}
          {view === "X" ? (
            <Explorer {...common} />
          ) : view === "W" ? (
            <Planner {...common} />
          ) : view === "O" ? (
            <Overview {...common} />
          ) : view === "R" ? (
            <Reports
              {...common}
              filters={filters}
              start={start}
              excerpt={() => popup({ type: "excerpt" })}
            />
          ) : view === "S" ? (
            <>
              <h1>Настройки и сохранение</h1>
              <section className="panel">
                <h2>Файл дела</h2>
                <p>
                  Данные находятся в памяти этой вкладки. Сохраните файл перед
                  закрытием и проверьте загрузку. В приложении хранятся описания
                  и указатели, а не исходные документы.
                </p>
                <div className="row wrap">
                  <button onClick={fresh}>Создать новое дело</button>
                  <button onClick={open}>Открыть файл дела</button>
                  <button onClick={() => popup({ type: "verify" })}>
                    <FileCheck2 />
                    Сверить файл с делом
                  </button>
                  <button className="primary" onClick={save}>
                    Сохранить файл дела · JSON
                  </button>
                  <button onClick={() => popup({ type: "lock" })}>
                    <LockKeyhole />
                    Сохранить с паролем
                  </button>
                </div>
              </section>
              <section className="panel">
                <h2>История вкладки</h2>
                <p>
                  Отмена: {old.length} · Повтор: {future.length}. До 30 шагов в
                  каждую сторону, для больших дел меньше. При смене дела история
                  удаляется. Файл проекта её не содержит.
                </p>
                <small>
                  Ctrl или ⌘ + K: поиск по делу. Вне полей ввода: Ctrl или ⌘ + Z
                  для отмены, с Shift для повтора.
                </small>
                <button
                  disabled={!old.length && !future.length}
                  onClick={() => {
                    if (
                      confirm(
                        "Очистить историю отмены и повтора? Открытое дело не изменится.",
                      )
                    ) {
                      past([]);
                      forward([]);
                      notify("История очищена");
                    }
                  }}
                >
                  Очистить историю
                </button>
              </section>
              <section className="panel">
                <h2>Конфиденциальность</h2>
                <p>
                  Сборка для тестирования на вымышленных данных. Нет
                  синхронизации, автосохранения или передачи материалов.
                  Расширения браузера и общие папки могут раскрывать данные.
                  Только файл .case защищён паролем. JSON, PDF, XLSX и DOCX не
                  зашифрованы.
                </p>
                <p>
                  Рабочая оценка принадлежит пользователю. Приложение не
                  определяет достаточность доказательств и не рассчитывает
                  сроки.
                </p>
              </section>
            </>
          ) : (
            <List
              extra={extra}
              key={view}
              {...common}
              t={view}
              f={filters[view] || {}}
              set={(f) => filter({ ...filters, [view]: f })}
              print={reportNames[view] ? () => go("R", undefined, view) : null}
            />
          )}
        </div>
      </main>
      {modal?.type === "verify" && (
        <Verify
          p={p}
          result={modal}
          busy={busy}
          close={close}
          read={(e) => load(e, true)}
        />
      )}
      {modal?.type === "excerpt" && (
        <Excerpt p={p} close={close} download={download} />
      )}
      {modal?.type === "editor" && (
        <Editor p={p} request={modal} commit={commit} close={close} />
      )}
      {modal?.type === "table" && (
        <Importer p={p} commit={commit} close={close} />
      )}
      {modal?.type === "lock" && (
        <Lock
          p={p}
          value={modal.value}
          close={close}
          compare={modal.compare}
          onRead={(v) =>
            modal.compare ? verify(v) : replace(v, "Защищённый проект открыт")
          }
          onSave={(v) => {
            download(JSON.stringify(v), "Project.case");
            close();
            status("Защищённый файл сформирован");
            notify("Проверьте сохранение файла .case");
          }}
        />
      )}
      {modal?.type === "new" && (
        <Modal title="Новое дело" small close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              let v = e.target.elements.title.value.trim();
              if (v) replace(blank(v), "Изменения не сохранены");
            }}
          >
            <div className="scroll">
              <label>
                Название дела
                <input
                  required
                  pattern=".*\S.*"
                  name="title"
                  maxLength="2000"
                />
              </label>
              <p>
                Начните с условного названия. Данные останутся только в памяти
                до сохранения файла.
              </p>
            </div>
            <footer>
              <button type="button" onClick={close}>
                Отмена
              </button>
              <button className="primary">Создать дело</button>
            </footer>
          </form>
        </Modal>
      )}
      {modal?.type === "migrate" && (
        <Modal title="Перенос v1" close={close}>
          <div className="scroll">
            <h3>{modal.p.title}</h3>
            <p>
              События: {modal.p.rows.filter((r) => r.t === "E").length}.
              Материалы: {modal.p.rows.filter((r) => r.t === "D").length}.
              Связи: {modal.p.links.length}. Уточнения в заметках.
              Обстоятельства создайте вручную.
            </p>
            {modal.warnings.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
            <p>
              Сохраните результат отдельным файлом. Для исправлений отмените
              перенос.
            </p>
          </div>
          <footer>
            <button onClick={close}>Отмена</button>
            <button
              className="primary"
              onClick={() => replace(modal.p, "Изменения не сохранены")}
            >
              Перенести
            </button>
          </footer>
        </Modal>
      )}
      {busy && <div className="busy">Чтение файла…</div>}
      {msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("app")).render(<App />);
