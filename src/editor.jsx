import React, { useState, useRef, useLayoutEffect } from "react";
import { dueText } from "./prep.js";
import {
  X,
  Plus,
  ArrowLeft,
  Trash2,
  Copy,
  Link2,
  ChevronRight,
  PenLine,
} from "lucide-react";
import {
  schema,
  names,
  defaults,
  targets,
  relations,
  pointers,
  pair,
  active,
  create,
  link,
  index,
  remove,
  validate,
  now,
  dates,
  validateRow,
} from "./domain.js";
export function Modal({ children, close, title, wide = false, small = false }) {
  const el = useRef();
  useLayoutEffect(() => {
    const d = el.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      className={small ? "small" : wide ? "wide" : ""}
      ref={el}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Select({ label, options, value, onChange, ...props }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...props}
    >
      {options.map((o) => {
        const [k, n] = Array.isArray(o) ? o : [o, o];
        return (
          <option key={k} value={k}>
            {n}
          </option>
        );
      })}
    </select>
  );
}
export function Field({ name, spec, value, change, id, required = false }) {
  let common = {
    value,
    onChange: (e) => change(e.target.value),
    maxLength: id === "title" ? 2000 : 12000,
    required,
    name: id,
  };
  if (spec === "check")
    return (
      <label className="tick">
        <input
          type="checkbox"
          name={id}
          checked={value}
          onChange={(e) => change(e.target.checked)}
        />
        {name}
      </label>
    );
  return (
    <label className={spec === "area" || id === "title" ? "span" : ""}>
      {name}
      {required ? " *" : ""}
      {Array.isArray(spec) ? (
        <Select
          label={name}
          name={id}
          value={value}
          options={spec}
          onChange={change}
        />
      ) : spec === "area" ? (
        <textarea rows="3" {...common} />
      ) : (
        <input type={spec || "text"} {...common} />
      )}
    </label>
  );
}
function Links({ p, r, change, open }) {
  const [kind, set] = useState(
      targets(r.t).includes("D") ? "D" : targets(r.t)[0],
    ),
    [to, choose] = useState(""),
    [edit, editing] = useState(""),
    [q, search] = useState("");
  const ix = index(p),
    ls = ix.near(r),
    opts = p.rows.filter(
      (x) =>
        x.t === kind &&
        (!q ||
          (x.code + " " + x.title).toLowerCase().includes(q.toLowerCase())),
    );
  function update(l, k, v) {
    l[k] = v;
    l.updated = now();
    change();
  }
  function attach() {
    let l = link(p, r, ix.by.get(to));
    editing(l.id);
    change();
    choose("");
    search("");
  }
  return (
    <section className="links">
      <h3>
        <Link2 /> Связи · {ls.length}
      </h3>
      {[
        ...new Set(
          ls.map(({ l, r: d }) =>
            pair(r.t, d.t) === "DF" ? l.relation : names[d.t],
          ),
        ),
      ]
        .sort()
        .map((g) => (
          <div key={g}>
            <small>{g}</small>
            {ls
              .filter(
                ({ l, r: d }) =>
                  (pair(r.t, d.t) === "DF" ? l.relation : names[d.t]) === g,
              )
              .map(({ l, r: d }) => (
                <div className="relation" key={l.id}>
                  <div className="row">
                    <button
                      type="button"
                      className="text grow"
                      onClick={() => open(d)}
                    >
                      <b>{d.code}</b> {d.title}
                    </button>
                    <button
                      type="button"
                      aria-label={"Изменить связь " + d.code}
                      onClick={() => editing(edit === l.id ? "" : l.id)}
                    >
                      <PenLine />
                    </button>
                    <button
                      type="button"
                      aria-label={"Убрать связь " + d.code}
                      onClick={() => {
                        p.links = p.links.filter((v) => v.id !== l.id);
                        change();
                      }}
                    >
                      <X />
                    </button>
                  </div>
                  {[r.t, d.t].includes("D") && (
                    <div className="muted">
                      {d.availability && d.availability + " · "}
                      {l.at || "Фрагмент не указан"}{" "}
                      {l.quote && "«" + l.quote + "»"}
                    </div>
                  )}
                  {l.explanation}
                  {r.t === "H" && d.t === "T" && <small>{dueText(d, r)}</small>}
                  {edit === l.id && (
                    <div className="fields">
                      {Object.entries({
                        ...(pair(r.t, d.t) === "DF"
                          ? { relation: ["Направление", relations] }
                          : {}),
                        ...([r.t, d.t].includes("D")
                          ? {
                              pointer: ["Тип указателя", pointers],
                              at: ["Фрагмент"],
                              quote: ["Краткая цитата", "area"],
                            }
                          : {}),
                        explanation: ["Пояснение / роль", "area"],
                      }).map(([k, [n, s]]) => (
                        <Field
                          key={k}
                          id={k}
                          name={n}
                          spec={s}
                          value={l[k]}
                          change={(v) => update(l, k, v)}
                        />
                      ))}
                      <button type="button" onClick={() => editing("")}>
                        Свернуть
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        ))}
      <div className="row wrap">
        <Select
          label="Тип связи"
          options={targets(r.t).map((t) => [t, names[t]])}
          value={kind}
          onChange={(v) => {
            set(v);
            choose("");
            search("");
          }}
        />
        <button type="button" onClick={() => open(null, kind)}>
          <Plus />
          Создать и связать
        </button>
      </div>
      {p.rows.some((v) => v.t === kind) && (
        <>
          <input
            placeholder="Поиск по коду и названию"
            aria-label="Поиск связи"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              choose("");
            }}
          />
          <div className="row">
            <Select
              label="Запись для связи"
              value={to}
              onChange={choose}
              options={[
                ["", "Выбрать из дела"],
                ...opts.map((x) => [x.id, x.code + " · " + x.title]),
              ]}
            />
            <button disabled={!to} type="button" onClick={attach}>
              Связать
            </button>
          </div>
        </>
      )}
    </section>
  );
}
export function Editor({ p, request, close, commit }) {
  const [draft] = useState(() => {
    let w = structuredClone(p);
    let t = request.t;
    let r =
      t === "K"
        ? w
        : request.id
          ? w.rows.find((x) => x.id === request.id)
          : create(w, t, "", request.fields);
    for (const id of request.refs || [])
      link(
        w,
        r,
        w.rows.find((x) => x.id === id),
      );
    return {
      w,
      stack: [{ r, t, new: !request.id && t !== "K" }],
      dirty: false,
    };
  });
  const [, tick] = useState(0),
    [err, error] = useState(""),
    box = useRef(),
    { w, stack } = draft,
    { r, t, new: fresh } = stack.at(-1);
  function change() {
    draft.dirty = true;
    tick((v) => v + 1);
    error("");
  }
  useLayoutEffect(() => {
    box.current.scrollTop = 0;
    box.current.querySelector("[name=title]")?.focus();
  }, [r.id]);
  function open(d, k) {
    if (stack.length >= 8) {
      error("Вернитесь к основной карточке перед дальнейшими переходами.");
      return;
    }
    const saved = structuredClone(w),
      dirty = draft.dirty;
    let next = d || create(w, k);
    if (!d) link(w, r, next);
    stack.push({
      r: next,
      t: next.t,
      new: !d,
      saved,
      dirty,
      scroll: box.current.scrollTop,
    });
    change();
  }
  function back(revert = false) {
    let old = stack.pop();
    if (revert) {
      draft.w = old.saved;
      draft.dirty = old.dirty;
      for (const s of stack)
        s.r = s.t === "K" ? draft.w : draft.w.rows.find((x) => x.id === s.r.id);
    }
    tick((x) => x + 1);
    error("");
    requestAnimationFrame(() => {
      if (box.current) box.current.scrollTop = old.scroll;
    });
  }
  function cancel() {
    if (stack.length > 1) back(true);
    else if (!draft.dirty || confirm("Отменить изменения в карточке?")) close();
  }
  function set(k, v) {
    r[k] = v;
    if (k === "precision") {
      for (let key in schema[t]) if (!active(key, r)) r[key] = "";
      r.partial = "";
    }
    change();
  }
  function save(e) {
    e.preventDefault();
    try {
      validateRow(r, t);
      if (t === "H" && r.date !== p.rows.find((v) => v.id === r.id)?.date) {
        let tasks = index(w)
          .near(r, "T")
          .map(({ r: d }) => d.code + ": " + dueText(d, r));
        if (
          tasks.length &&
          !confirm(
            "Сроки не изменятся. Проверьте их:\n" +
              tasks.join("\n") +
              "\nСохранить дату?",
          )
        )
          return;
      }
      if (
        t === "C" &&
        index(w)
          .near(r, "D")
          .filter((x) => x.l.at.trim()).length < 2 &&
        !confirm(
          "Указано меньше двух фрагментов. Оставить для дальнейшей проверки?",
        )
      )
        return;
      if (
        t === "D" &&
        fresh &&
        w.rows.some(
          (v) =>
            v !== r &&
            v.t === "D" &&
            v.title.trim() === r.title.trim() &&
            v.number === r.number &&
            v.date === r.date,
        ) &&
        !confirm("Возможно, такой материал уже добавлен. Всё равно создать?")
      )
        return;
      if (
        t === "T" &&
        fresh &&
        r.hint &&
        w.rows.some(
          (v) =>
            v !== r &&
            v.t === "T" &&
            v.hint === r.hint &&
            !["Выполнено", "Отменено"].includes(v.state),
        ) &&
        !confirm("У подсказки есть открытая задача. Создать ещё одну?")
      )
        return;
      const keys = index(w)
        .near(r)
        .map(({ l }) =>
          JSON.stringify([
            l.a,
            l.b,
            l.relation,
            l.pointer,
            l.at,
            l.quote,
            l.explanation,
          ]),
        );
      if (
        new Set(keys).size < keys.length &&
        !confirm("Есть одинаковые связи. Оставить обе?")
      )
        return;
      r.updated = now();
      if (stack.length > 1) {
        back();
        return;
      }
      commit(validate(w));
    } catch (e) {
      error(e.message);
      const key =
        (r.nature === "Вывод суда" && !r.source.trim()) ||
        (r.dispute === "Признано другой стороной" && !r.source.trim())
          ? "source"
          : r.time && !r.zone.trim()
            ? "zone"
            : r.precision && [dates[3], dates[4]].includes(r.precision)
              ? "partial"
              : r.precision === dates[5]
                ? "label"
                : r.precision === dates[2] && r.date
                  ? "end"
                  : r.precision
                    ? "date"
                    : "title";
      box.current.querySelector("[name=" + key + "]")?.focus();
    }
  }
  function del() {
    let affected = index(w).near(r),
      count = (t) =>
        new Set(affected.filter((x) => x.r.t === t).map((x) => x.r.id)).size;
    if (
      confirm(
        "Удалить " +
          r.code +
          " и его связи (" +
          affected.length +
          ")? Затронуто задач: " +
          count("T") +
          ", противоречий: " +
          count("C") +
          ". Соседние записи останутся.",
      )
    ) {
      remove(w, r);
      commit(w);
    }
  }
  const field = (k) => {
    let [n, s] = schema[t][k];
    if (k === "partial")
      n = r.precision === dates[3] ? "Месяц (ГГГГ-ММ)" : "Год (ГГГГ)";
    if (k === "date" && r.precision === dates[5]) n = "Ориентир для сортировки";
    return (
      <Field
        id={k}
        key={k}
        name={n}
        spec={s}
        value={r[k]}
        change={(v) => set(k, v)}
      />
    );
  };
  return (
    <Modal title={names[t] + (r.code ? " · " + r.code : "")} close={cancel}>
      <form onSubmit={save}>
        <div className="scroll" ref={box}>
          {stack.length > 1 && (
            <p>Изменения попадут в дело после сохранения основной карточки.</p>
          )}
          <Field
            id="title"
            name={t === "A" ? "Имя или псевдоним" : "Название"}
            value={r.title}
            change={(v) => set("title", v)}
            required
          />
          {t !== "K" && (
            <Links p={w} r={r} key={r.id} open={open} change={change} />
          )}
          <div className="fields">
            {Object.keys(schema[t])
              .filter((k) => active(k, r) && k !== "hint")
              .map(field)}
          </div>
          <small>
            Создано: {new Date(r.created).toLocaleString("ru")} · Изменено:{" "}
            {new Date(r.updated).toLocaleString("ru")}
          </small>
        </div>
        {err && <div role="alert">{err}</div>}
        <footer>
          {!fresh && stack.length === 1 && t !== "K" && (
            <button
              className="danger"
              aria-label="Удалить запись"
              title="Удалить запись"
              type="button"
              onClick={del}
            >
              <Trash2 />
            </button>
          )}
          {t === "E" && !fresh && stack.length === 1 && (
            <button
              type="button"
              aria-label="Дублировать событие"
              title="Дублировать событие"
              onClick={() => {
                const twin = create(
                  w,
                  "E",
                  r.title,
                  Object.fromEntries(
                    Object.keys(schema.E).map((k) => [k, r[k]]),
                  ),
                );
                for (const { r: d, l } of index(w).near(r))
                  if (["A", "D", "F", "P"].includes(d.t)) {
                    const { id, code, a, b, created, updated, ...fields } = l;
                    link(w, twin, d, fields);
                  }
                stack[0] = { r: twin, t, new: true };
                change();
              }}
            >
              <Copy />
            </button>
          )}
          <span className="grow" />
          <button type="button" onClick={cancel}>
            Отмена
          </button>
          <button className="primary" type="submit">
            {stack.length > 1 ? "Применить" : "Сохранить"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
