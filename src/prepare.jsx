import React, { useState } from "react";
import { ArrowRight, Plus, CalendarDays } from "lucide-react";
import { Ref, Tag } from "./lists.jsx";
import { fmt } from "./domain.js";
import {
  deriveHints,
  dismiss,
  existingTask,
  nextH,
  dateH,
  dueText,
  today,
  openTask,
} from "./prep.js";
export function Actions({ p, ix, edit, go, add, commit, notify }) {
  let hints = deriveHints(p),
    [limit, more] = useState(4),
    h =
      nextH(p) ||
      p.rows.find((r) => r.t === "H" && !r.date && r.state === "Планируется");
  const tasks = p.rows
    .filter((r) => r.t === "T" && openTask(r))
    .sort((a, b) => (a.due || "~").localeCompare(b.due || "~"));
  return (
    <div>
      <section className="panel">
        <div className="between">
          <h2>Следующие действия</h2>
          <button className="text" onClick={() => go("R", undefined, "H")}>
            Рабочий лист <ArrowRight />
          </button>
        </div>
        {h ? (
          <div className="meeting">
            <CalendarDays />
            <div>
              <strong>{dateH(h)}</strong>
              <Ref r={h} edit={edit} />
            </div>
          </div>
        ) : (
          <button onClick={() => add("H")}>Добавить заседание</button>
        )}
        {tasks.slice(0, 4).map((r) => (
          <div className="line" key={r.id}>
            <Ref r={r} edit={edit} />
            {r.due && (
              <Tag>{(r.due < today() ? "Просрочено · " : "") + fmt(r.due)}</Tag>
            )}
          </div>
        ))}
        <button className="text" onClick={() => go("T", "Открытые")}>
          Все открытые задачи <ArrowRight />
        </button>
      </section>
      <section className="panel">
        <h2>Требует внимания · {hints.length}</h2>
        <small>Подсказки по записям, не выводы о доказанности.</small>
        {hints.slice(0, limit).map((h) => {
          let task = existingTask(p, h);
          return (
            <div
              key={h.key}
              className="line"
              data-hint={h.r.code + "-" + h.type}
            >
              <Tag>{h.text}</Tag>
              <Ref r={h.r} edit={edit} />
              <div className="row wrap">
                <button
                  className="text"
                  onClick={() =>
                    task
                      ? edit(task)
                      : add(
                          "T",
                          { title: h.action, hint: h.key, description: h.text },
                          h.refs,
                        )
                  }
                >
                  {task ? "Открыть " + task.code : "Создать задачу"}
                </button>
                {h.type === "opposite" && (
                  <button className="text" onClick={() => add("C", {}, h.refs)}>
                    Сопоставить
                  </button>
                )}
                <button
                  className="text secondary"
                  onClick={() => {
                    const reason = prompt("Почему проверка не требуется?");
                    if (reason?.trim())
                      try {
                        commit(dismiss(p, h, reason));
                      } catch (e) {
                        notify(e.message);
                      }
                  }}
                >
                  Не требуется
                </button>
              </div>
            </div>
          );
        })}
        {limit < hints.length && (
          <button onClick={() => more(limit + 10)}>
            Ещё подсказки · {hints.length - limit}
          </button>
        )}
      </section>
    </div>
  );
}
export function extra(refs, main) {
  return {
    C: [
      [
        "Противоречие",
        "Обстоятельства",
        "Источники",
        "Что проверить",
        "Состояние",
        "Задачи",
      ],
      (r) => [
        main(r),
        refs(r, "F"),
        refs(r, "D"),
        r.check,
        <Tag>{r.state}</Tag>,
        refs(r, "T"),
      ],
    ],
    Q: [
      ["Вопрос", "Адресат", "Основание", "Статус", "Ответ"],
      (r) => [main(r), r.recipient, refs(r), r.state, r.outcome],
    ],
    T: [
      [
        "Задача",
        "Состояние",
        "Приоритет",
        "Срок",
        "Ответственный",
        "Основания",
        "Результат",
      ],
      (r) => [
        main(r),
        <Tag>{r.state}</Tag>,
        r.priority,
        <>
          {fmt(r.due)}
          {openTask(r) && r.due && r.due < today() && <Tag>Просрочено</Tag>}
        </>,
        r.assignee,
        refs(r),
        r.outcome,
      ],
    ],
    H: [
      ["Заседание", "Дата и время", "Суд", "Состояние", "Вопросы", "Задачи"],
      (r) => [main(r), dateH(r), r.court, r.state, r.agenda, refs(r, "T")],
    ],
  };
}
