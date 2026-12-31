import { xlsx, matrices } from "./reports.js";
self.onmessage = ({ data: { p, priv, tables } }) => {
  try {
    const bytes = xlsx(tables || matrices(p, priv));
    self.postMessage({ bytes }, [bytes.buffer]);
  } catch {
    self.postMessage({
      error:
        "Проверьте объём выгрузки. Для больших ячеек используйте полную книгу (не более 32 767 знаков в одной ячейке).",
    });
  }
};
