/**
 * Colocación de los acordes sobre la letra.
 *
 * Los acordes NO ocupan espacio dentro de la letra: van flotando encima, en el
 * punto exacto donde se escribió el corchete (`.cx`, posición absoluta). Así una
 * palabra como "Ale[Re]gría" nunca se parte ni se estira.
 *
 * Lo único que hay que resolver es que dos acordes cercanos no se encimen
 * ("[Lam7]Y[Sol/Si]o"). Para eso se mide dónde cayó cada acorde y, si choca con el
 * anterior, se desliza hacia la derecha (solo el acorde, nunca la letra) usando
 * la variable CSS `--dx`. Todo se calcula en píxeles visuales y se escribe en `em`
 * del propio acorde, así funciona igual con `zoom`, tamaños de letra y columnas.
 */

const GAP = 0.45; // espacio mínimo entre dos acordes, en em del acorde
const GAP_TIGHT = 0.15; // si aun así no caben en la línea, se aprietan hasta este espacio
const BOX = 1.3; // alto del acorde en em (ver .lyr .cx en music.css)

/** Reparte los acordes de un renglón visual sin que se pisen ni se salgan de la línea. */
function settle(items, left, right, gap) {
  items.forEach((it) => (it.p = it.x));

  const forward = () => {
    let end = -Infinity;
    items.forEach((it) => {
      it.p = Math.max(it.p, end + gap);
      end = it.p + it.w;
    });
  };

  forward();

  // Si el último se sale por la derecha, se jala hacia la izquierda lo necesario
  let limit = right;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    const max = limit - it.w;
    if (it.p > max) it.p = Math.max(max, left);
    limit = it.p - gap;
  }

  forward();
}

/** Mide y acomoda todos los acordes dentro de `root` (un `.lyr`). */
export function layoutChords(root) {
  if (!root || !root.isConnected) return;

  const chords = root.querySelectorAll(".cx");
  if (!chords.length) return;

  // 1) Todos a su posición natural (sin desplazar)
  chords.forEach((el) => el.style.removeProperty("--dx"));

  // 2) Leer (sin escribir nada en medio, para que el navegador mida una sola vez)
  const jobs = [];
  root.querySelectorAll(".ln").forEach((ln) => {
    const els = ln.querySelectorAll(".cx");
    if (!els.length) return;

    const box = ln.getBoundingClientRect();
    if (!box.width) return; // oculto (display:none): no hay nada que medir

    const rows = [];
    let row = null;
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      const it = { el, x: r.left, w: r.width, top: r.top, h: r.height, p: 0 };
      // Un renglón visual nuevo empieza cuando el acorde cae más abajo
      if (!row || Math.abs(it.top - row.top) > it.h / 2) {
        row = { top: it.top, items: [] };
        rows.push(row);
      }
      row.items.push(it);
    });

    jobs.push({ box, rows });
  });

  // 3) Calcular y escribir
  jobs.forEach(({ box, rows }) => {
    rows.forEach(({ items }) => {
      const em = items[0].h / BOX; // píxeles visuales de 1em del acorde
      if (!(em > 0)) return;
      settle(items, box.left, box.right, GAP * em);
      const last = items[items.length - 1];
      if (last.p + last.w > box.right + 0.5)
        settle(items, box.left, box.right, GAP_TIGHT * em);
      items.forEach((it) => {
        const dx = (it.p - it.x) / em;
        if (Math.abs(dx) > 0.01) it.el.style.setProperty("--dx", `${dx}em`);
      });
    });
  });
}

/**
 * Acomoda los acordes ahora y los vuelve a acomodar cuando cambia el ancho,
 * terminan de cargar las tipografías o se pasa a vista de impresión.
 * Devuelve la función para limpiar (úsala como retorno de un efecto).
 */
export function watchChords(root) {
  if (!root) return undefined;

  let raf = 0;
  const now = () => layoutChords(root);
  const soon = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(now);
  };

  now();

  const ro =
    typeof ResizeObserver === "function" ? new ResizeObserver(soon) : null;
  ro?.observe(root);

  const fonts = document.fonts;
  fonts?.ready?.then(soon);
  fonts?.addEventListener?.("loadingdone", soon);

  // Impresión / PDF: el ancho de la hoja es otro, se recalcula en el momento
  const mq = window.matchMedia?.("print");
  mq?.addEventListener?.("change", now);

  return () => {
    cancelAnimationFrame(raf);
    ro?.disconnect();
    fonts?.removeEventListener?.("loadingdone", soon);
    mq?.removeEventListener?.("change", now);
  };
}
