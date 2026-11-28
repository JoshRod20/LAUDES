/** Id corto para subcarpetas. crypto.randomUUID solo existe en HTTPS/localhost; aquí hay respaldo. */
export const newId = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 6) +
      Date.now().toString(36).slice(-4);
