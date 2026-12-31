import { xlsx, matrices } from "./reports.js";
export function spreadsheet(p, priv, tables) {
  if (typeof Worker === "undefined")
    return Promise.resolve(xlsx(tables || matrices(p, priv)));
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(
      new Blob([XLSX_WORKER], { type: "text/javascript" }),
    );
    let worker;
    const end = () => {
      worker?.terminate();
      URL.revokeObjectURL(url);
    };
    try {
      worker = new Worker(url);
      worker.onmessage = (e) => {
        end();
        if (e.data.error) reject(Error(e.data.error));
        else resolve(e.data.bytes);
      };
      worker.onerror = () => {
        end();
        reject(Error("Не удалось запустить обработчик Excel в этом браузере"));
      };
      worker.postMessage({ p: tables ? null : p, priv, tables });
    } catch {
      end();
      reject(Error("Обработчик Excel недоступен"));
    }
  });
}
