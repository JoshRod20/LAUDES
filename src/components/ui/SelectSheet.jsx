import { Children, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LITURGICAL } from "../../config/constants";
import { useData } from "../../context/DataContext";
import { isOther } from "../../lib/category";
import { norm } from "../../lib/text";
import "../../styles/select-sheet.css";

const SEARCH_FROM = 8; // con muchas opciones aparece un buscador

const Check = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const FolderIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinejoin="round"
  >
    <path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h3.6l1.7 2H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" />
  </svg>
);

/**
 * Reemplaza a un <select> de tiempos o subcarpetas: abre una hoja con el estilo de la app.
 * Se usa igual que <Field as="select">: recibe <option> y llama onChange({ target: { value } }).
 * El color del tiempo y la cantidad de cantos se toman solos de los datos.
 * Las carpetas salen como en el Cancionero: al final, las de "Otras categorías".
 * Con `numbered` (momentos) cada opción muestra su número de orden.
 */
export default function SelectSheet({
  label,
  hideLabel,
  value,
  onChange,
  children,
  numbered,
}) {
  const { categories, songs } = useData();
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);

  const options = Children.toArray(children).map((o) => ({
    value: String(o.props.value ?? ""),
    label: Children.toArray(o.props.children).join(""),
    disabled: o.props.disabled,
  }));
  const current = options.find((o) => o.value === String(value ?? ""));

  /** Color y detalle de una opción según lo que representa. */
  const info = (id) => {
    const cat = categories.find((c) => c.id === id);
    const season = LITURGICAL.find((l) => l.id === id);
    const parent = categories.find((c) => c.subs?.some((b) => b.id === id));
    const isSub = !cat && !!parent;
    const n =
      cat || isSub
        ? songs.filter((s) => (cat ? s.categoryId : s.subId) === id).length
        : null;
    return {
      color: cat?.color || season?.color || parent?.color,
      other: isOther(cat),
      isSub, // las subcarpetas llevan icono de carpeta, con el color de su tiempo
      detail: n === null ? "" : n === 1 ? "1 canto" : `${n} cantos`,
    };
  };

  const mark = (id) => {
    if (numbered) {
      const i = options.filter((o) => !o.disabled).findIndex((o) => o.value === id);
      return (
        <span className="ss-mark" aria-hidden="true">
          <b>{i < 0 ? "♪" : i + 1}</b>
        </span>
      );
    }
    const { color, isSub } = info(id);
    return (
      <span
        className="ss-mark"
        style={color ? { "--c": color } : undefined}
        aria-hidden="true"
      >
        {color && !isSub ? <i /> : <FolderIcon />}
      </span>
    );
  };

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  return (
    <div className="field ss-field">
      {!hideLabel && <span>{label}</span>}
      <button
        ref={trigger}
        type="button"
        className="ss-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label || "sin elegir"}`}
        onClick={() => setOpen(true)}
      >
        {mark(current?.value)}
        <span
          className={`ss-value${current && !current.disabled ? "" : " ss-none"}`}
        >
          {current?.label || "Elegir"}
        </span>
        <span className="ss-chev" aria-hidden="true">
          ▾
        </span>
      </button>
      {open &&
        createPortal(
          <Sheet
            title={label.replace(/^\d+\.\s*/, "")}
            options={options.filter((o) => !o.disabled)}
            value={String(value ?? "")}
            info={info}
            mark={mark}
            onPick={(v) => {
              onChange({ target: { value: v } });
              close();
            }}
            onClose={close}
          />,
          document.body,
        )}
    </div>
  );
}

function Sheet({ title, options, value, info, mark, onPick, onClose }) {
  const [q, setQ] = useState("");
  const list = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const found = options.filter((o) => norm(o.label).includes(norm(q)));
  const isExtra = (o) => !!info(o.value).other;
  const shown = [...found.filter((o) => !isExtra(o)), ...found.filter(isExtra)];
  const firstExtra = shown.find(isExtra);

  useEffect(() => {
    // En captura: Escape cierra solo esta hoja, no la que esté debajo
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      closeRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const chosen = list.current?.querySelector('[aria-pressed="true"]');
    (chosen || list.current?.querySelector("button"))?.focus({
      preventScroll: true,
    });
    chosen?.scrollIntoView({ block: "nearest" });
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = before;
    };
  }, []);

  return (
    <div
      className="sheet-back ss-back"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="sheet ss-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <header>
          <h3>{title}</h3>
          <button
            type="button"
            className="ss-close"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </header>
        {options.length >= SEARCH_FROM && (
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar"
            aria-label={`Buscar en ${title}`}
          />
        )}
        <ul ref={list}>
          {shown.map((o) => {
            const { color, detail } = info(o.value);
            const selected = o.value === value;
            return (
              <li key={o.value}>
                {o === firstExtra && (
                  <h4 className="ss-group">Otras categorías</h4>
                )}
                <button
                  type="button"
                  className="ss-opt"
                  style={color ? { "--c": color } : undefined}
                  aria-pressed={selected}
                  onClick={() => onPick(o.value)}
                >
                  {mark(o.value)}
                  <span className="ss-text">
                    <b>{o.label}</b>
                    {detail && <span className="mu">{detail}</span>}
                  </span>
                  <span className="ss-check">{selected && <Check />}</span>
                </button>
              </li>
            );
          })}
          {!shown.length && <li className="empty">Nada coincide con “{q}”.</li>}
        </ul>
      </div>
    </div>
  );
}