const aborted = (e) => e?.name === "AbortError";

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* sin permiso: se usa el respaldo */
  }
  try {
    const t = document.createElement("textarea");
    t.value = text;
    t.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Todas devuelven: "shared" | "copied" | "downloaded" | "cancelled" | "failed". */
export async function shareLink({ title, text, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (e) {
      if (aborted(e)) return "cancelled";
    }
  }
  return (await copyText(url)) ? "copied" : "failed";
}

export async function shareText(text, title) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (e) {
      if (aborted(e)) return "cancelled";
    }
  }
  return (await copyText(text)) ? "copied" : "failed";
}

export async function shareImage(blob, filename, title) {
  if (!blob) return "failed";
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return "shared";
    } catch (e) {
      if (aborted(e)) return "cancelled";
    }
  }
  // Respaldo: se descarga la imagen.
  return downloadImage(blob, filename);
}

/** Guarda la imagen en el dispositivo, sin abrir el menú de compartir. */
export function downloadImage(blob, filename) {
  if (!blob) return "failed";
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}
