import { Link } from "react-router-dom";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

/**
 * Tarjeta de lista: enlace (to) o botón (onClick). `folder` muestra un icono de carpeta minimalista.
 * `selected` la marca como elegida (atenuada, con borde y una palomita); `done` es una elegida que ya estaba guardada (no se puede tocar).
 */
export default function ListCard({
  to,
  onClick,
  dot,
  border,
  folder,
  title,
  subtitle,
  badge,
  selected,
  done,
}) {
  const body = (
    <>
      {dot && <span className="dot" style={{ background: dot }} />}
      {folder && (
        <svg
          className="fold-ic"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          aria-hidden="true"
          {...P}
        >
          <path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h3.6l1.7 2H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" />
        </svg>
      )}
      <span className="grow">
        <b>{title}</b>
        {subtitle && <span className="mu block">{subtitle}</span>}
      </span>
      {badge != null && <span className="pill">{badge}</span>}
      {(selected || done) && (
        <svg
          className="sel-ic"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" fill="currentColor" />
          <path
            d="M7.5 12.5l3 3 6-6.5"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </>
  );
  const cls = ["card", "row", (selected || done) && "sel", done && "done"]
    .filter(Boolean)
    .join(" ");
  const style = border ? { borderLeft: `6px solid ${border}` } : undefined;
  return to ? (
    <Link className={cls} to={to} style={style}>
      {body}
    </Link>
  ) : (
    <button
      type="button"
      className={cls}
      onClick={onClick}
      disabled={done}
      aria-pressed={
        selected === undefined && !done ? undefined : !!(selected || done)
      }
      style={style}
    >
      {body}
    </button>
  );
}
