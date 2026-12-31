import React, { useState, useMemo } from "react";
import { Modal, Select } from "./editor.jsx";
import { readTables, prepare, appendRows } from "./import.js";
export function Importer({ p, commit, close }) {
  let [file, set] = useState(),
    [sep, delimiter] = useState(";"),
    [t, kind] = useState("E"),
    [sheet, choose] = useState("0"),
    [map, bind] = useState({}),
    [mode, format] = useState("ГГГГ-ММ-ДД"),
    [unknown, allow] = useState(false),
    [error, fail] = useState("");
  const data = useMemo(() => {
    if (!file) return {};
    let sheets = [];
    try {
      sheets = readTables(file.bytes, file.name, sep);
      let rows = sheets[+sheet]?.read();
      if (!rows || rows.length < 2)
        throw Error("Нужны заголовок и хотя бы одна запись");
      return { sheets, rows };
    } catch (e) {
      return {
        sheets,
        error: /^[А-ЯЁ]/.test(e.message)
          ? e.message
          : "Невозможно прочитать файл. Проверьте формат и UTF-8.",
      };
    }
  }, [file, sep, sheet]);
  const { items, errors } = useMemo(
    () => prepare(data.rows || [], t, map, mode, unknown),
    [data, t, map, mode, unknown],
  );
  const cols = {
    ...(t === "E" ? { event: "Событие *" } : {}),
    doc: "Материал" + (t === "D" ? " *" : ""),
    date: "Дата",
    storage: "Место",
    notes: "Внутренняя заметка",
  };
  return (
    <Modal title="Импорт таблицы" close={close}>
      <div className="scroll">
        <p>
          CSV в UTF-8 или XLSX до 4 МБ, первая строка с заголовками. Каждая
          строка создаёт новую запись. Совпадения не объединяются.
        </p>
        <input
          aria-label="Выбрать таблицу"
          type="file"
          accept=".xlsx,.csv"
          onChange={async (e) => {
            let f = e.target.files[0];
            set(null);
            choose("0");
            bind({});
            fail("");
            allow(false);
            if (!f) return;
            if (f.size > 4000000) return fail("Файл больше 4 МБ");
            try {
              set({
                name: f.name,
                bytes: new Uint8Array(await f.arrayBuffer()),
              });
            } catch {
              fail("Не удалось прочитать файл");
            }
          }}
        />
        <div className="fields">
          <label>
            Импортировать
            <Select
              label="Импортировать"
              options={[
                ["E", "События"],
                ["D", "Материалы"],
              ]}
              value={t}
              onChange={(v) => {
                kind(v);
                bind({});
              }}
            />
          </label>
          {file?.name.match(/csv$/i) ? (
            <label>
              Разделитель
              <Select
                label="Разделитель"
                options={[";", ",", ["\t", "Табуляция"], "|"]}
                value={sep}
                onChange={(v) => {
                  delimiter(v);
                  bind({});
                }}
              />
            </label>
          ) : (
            data.sheets?.length > 0 && (
              <label>
                Лист
                <Select
                  label="Лист"
                  options={data.sheets.map((s, i) => [String(i), s.name])}
                  value={sheet}
                  onChange={(v) => {
                    choose(v);
                    bind({});
                    fail("");
                  }}
                />
              </label>
            )
          )}
          {data.rows &&
            Object.entries(cols).map(([k, n]) => (
              <label key={k}>
                {n}
                <Select
                  label={"Столбец: " + n}
                  options={[
                    ["", "Не переносить"],
                    ...data.rows[0].map((x, i) => [
                      String(i),
                      i + 1 + ". " + x,
                    ]),
                  ]}
                  value={map[k] ?? ""}
                  onChange={(v) => bind({ ...map, [k]: v })}
                />
              </label>
            ))}
          <label>
            Формат дат
            <Select
              label="Формат дат"
              options={[
                "ГГГГ-ММ-ДД",
                "ДД.ММ.ГГГГ",
                ["Excel", "Число Excel (1900)"],
              ]}
              value={mode}
              onChange={format}
            />
          </label>
        </div>
        <label className="tick">
          <input
            type="checkbox"
            checked={unknown}
            onChange={(e) => allow(e.target.checked)}
          />
          Пустые даты считать неизвестными
        </label>
        {data.rows && (
          <>
            <h3>
              Предпросмотр · готово: {items.length}, ошибок: {errors.length}
            </h3>
            {items.slice(0, 5).map((x, i) => (
              <p key={i}>
                {[
                  x.date || "Без даты",
                  x.title,
                  t === "E" ? x.doc : "",
                  x.storage,
                  x.notes,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ))}
            {errors.slice(0, 6).map((s) => (
              <small key={s}>{s}</small>
            ))}
          </>
        )}
      </div>
      {(error || data.error) && <div role="alert">{error || data.error}</div>}
      <footer>
        <button onClick={close}>Отмена</button>
        <button
          className="primary"
          disabled={!items.length || errors.length > 0}
          onClick={() => {
            try {
              commit(appendRows(p, t, items));
            } catch (e) {
              fail(e.message);
            }
          }}
        >
          Добавить в дело
        </button>
      </footer>
    </Modal>
  );
}
