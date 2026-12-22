import { Link } from "react-router-dom";
import "../../styles/actions.css";

const P = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

/** Chincheta: contorno si no está fijado, rellena si lo está. */
export function PinIcon({ filled, size = 20, className }) {
  return (
    <svg {...P} width={size} height={size} className={className}>
      <path d="M12 17v5" />
      <path
        d="M8 3h8l-1 6 3 3.5V16H6v-3.5L9 9z"
        fill={filled ? "currentColor" : "none"}
      />
    </svg>
  );
}

/** Fila de botones del coordinador: fijar, editar y eliminar. */
export default function CardActions({ pinned, onPin, editTo, onDelete }) {
  const label = pinned ? "Quitar de fijados" : "Fijar";
  return (
    <div className="card-actions">
      <button
        type="button"
        className={pinned ? "ib on" : "ib"}
        onClick={onPin}
        aria-label={label}
        aria-pressed={!!pinned}
        title={label}
      >
        <PinIcon filled={pinned} />
      </button>
      <Link className="ib" to={editTo} aria-label="Editar" title="Editar">
        <svg {...P} width="20" height="20">
          <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z" />
          <path d="M14.5 7.5l3 3" />
        </svg>
      </Link>
      <button
        type="button"
        className="ib dg"
        onClick={onDelete}
        aria-label="Eliminar"
        title="Eliminar"
      >
        <svg {...P} width="20" height="20">
          <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
          <path d="M10.5 11v5M13.5 11v5" />
        </svg>
      </button>
    </div>
  );
}
