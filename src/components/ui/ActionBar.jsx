import { Link } from "react-router-dom";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};
const ICONS = {
  add: (
    <>
      <path d="M3.5 7.5a1.5 1.5 0 0 1 1.5-1.5h3.6l1.7 2H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" />
      <path d="M12 11.5v4M10 13.5h4" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z" />
      <path d="M14.5 7.5l3 3" />
    </>
  ),
  del: (
    <>
      <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
      <path d="M10.5 11v5M13.5 11v5" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M4 17l5-4.5 3.5 3 3-2.5L20 16" />
    </>
  ),
  song: (
    <>
      <path d="M9 18V6l8-2v8" />
      <circle cx="6.5" cy="18" r="2.5" />
      <path d="M17 15v5M14.5 17.5h5" />
    </>
  ),
  full: (
    <>
      <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
    </>
  ),
  plus: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  pdf: (
    <>
      <path d="M12 4v10M8 10.5l4 4 4-4" />
      <path d="M5 19h14" />
    </>
  ),
  audio: (
    <>
      <path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2" />
    </>
  ),
  video: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
      <path d="M10.5 9.5v5l4-2.5z" />
    </>
  ),
  archive: (
    <>
      <rect x="3.5" y="5" width="17" height="4" rx="1" />
      <path d="M5 9v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4" />
    </>
  ),
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="17.5" cy="6" r="2.5" />
      <circle cx="17.5" cy="18" r="2.5" />
      <path d="M8.2 10.8l7-3.6M8.2 13.2l7 3.6" />
    </>
  ),
};

/** Fila de acciones minimalistas (icono + etiqueta corta). items: [{icon, label, full, to?, href?, onClick?, danger?}] (href abre un enlace externo en otra pestaña) */
export default function ActionBar({ items, grid }) {
  return (
    <div className={grid ? "actbar grid3" : "actbar"}>
      {items.map((it) => {
        const c = `act${it.danger ? " dg" : ""}`;
        const inner = (
          <>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              aria-hidden="true"
              {...P}
            >
              {ICONS[it.icon]}
            </svg>
            <span>{it.label}</span>
          </>
        );
        return it.href ? (
          <a
            key={it.label}
            className={c}
            href={it.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={it.full || it.label}
          >
            {inner}
          </a>
        ) : it.to ? (
          <Link
            key={it.label}
            className={c}
            to={it.to}
            aria-label={it.full || it.label}
          >
            {inner}
          </Link>
        ) : (
          <button
            key={it.label}
            type="button"
            className={c}
            onClick={it.onClick}
            aria-label={it.full || it.label}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
