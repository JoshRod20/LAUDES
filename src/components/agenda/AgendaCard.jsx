import { Link } from "react-router-dom";
import { AGENDA_TYPES, MASS_FORMATS } from "../../config/constants";
import { agendaWhen } from "../../lib/dates";

export default function AgendaCard({ agenda: a, showType }) {
  const t = AGENDA_TYPES[a.type] || AGENDA_TYPES.mis;
  // Misas cuaresmales y del Santísimo (en mixtas, el formato de su parte de misa)
  const fmt =
    a.type === "mis" || a.type === "mix" ? MASS_FORMATS[a.format] : null;
  const tag = [
    showType && a.type !== "mis" ? t.label : "",
    a.format !== "normal" ? fmt?.label : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const color = a.type === "mis" && fmt?.color ? fmt.color : t.color;
  const date = new Date(a.dateTime);
  return (
    <Link
      className="card row agcard tres-d"
      to={`/agenda/${a.id}`}
      style={{
        "--c": color,
        ...(color === "var(--acc)" && { "--on": "var(--on-acc)" }),
      }}
    >
      <span className="agdate" aria-hidden="true">
        <b>{date.getDate()}</b>
        <small>{date.toLocaleDateString("es", { month: "short" })}</small>
      </span>
      <span className="grow">
        <b>{a.title}</b>
        <span className="mu block">
          {(tag ? tag + " · " : "") + agendaWhen(a)}
        </span>
      </span>
      <span className="pill">{(a.items || []).length} cantos</span>
    </Link>
  );
}
