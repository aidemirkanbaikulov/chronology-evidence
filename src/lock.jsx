import React, { useState } from "react";
import { Modal } from "./editor.jsx";
import { capable, seal, unseal } from "./vault.js";
export function Lock({ p, value, close, onRead, onSave, compare }) {
  const [busy, work] = useState(false),
    [err, fail] = useState("");
  async function run(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.target,
      pw = form.elements.password.value;
    if (!value && form.elements.repeat.value !== pw)
      return fail("Пароли не совпадают");
    work(true);
    fail("");
    try {
      if (value) onRead(await unseal(value, pw));
      else onSave(await seal(p, pw));
    } catch (e) {
      fail(e.message);
    } finally {
      form.reset();
      work(false);
    }
  }
  return (
    <Modal
      title={
        compare
          ? "Сверить защищённую копию"
          : value
            ? "Открыть защищённый файл"
            : "Зашифрованная копия дела"
      }
      small
      close={() => !busy && close()}
    >
      <form onSubmit={run} autoComplete="off">
        <div className="scroll">
          {capable() ? (
            <>
              <p>
                Файл защищается на этом устройстве. Пароль не сохраняется
                приложением. Восстановить доступ без пароля невозможно.
              </p>
              <label>
                Пароль · не менее 12 знаков
                <input
                  name="password"
                  type="password"
                  minLength={12}
                  maxLength={1024}
                  required
                  autoComplete="new-password"
                />
              </label>
              {!value && (
                <>
                  <label>
                    Повторите пароль
                    <input
                      name="repeat"
                      type="password"
                      minLength={12}
                      maxLength={1024}
                      required
                      autoComplete="new-password"
                    />
                  </label>
                  <p>
                    Используйте уникальную длинную парольную фразу. Отдельные
                    отчёты и обычный JSON не шифруются.
                  </p>
                </>
              )}
            </>
          ) : (
            <p>
              Web Crypto недоступен в этом режиме. Откройте приложение в
              совместимом браузере.
            </p>
          )}
          {err && <p role="alert">{err}</p>}
        </div>
        <footer>
          <button type="button" disabled={busy} onClick={close}>
            Отмена
          </button>
          <button className="primary" disabled={busy || !capable()}>
            {busy ? "Обработка…" : value ? "Расшифровать" : "Зашифровать"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
