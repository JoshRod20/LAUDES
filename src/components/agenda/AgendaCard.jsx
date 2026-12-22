import ListCard from "../ui/ListCard";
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
  return (
    <ListCard
      to={`/agenda/${a.id}`}
      border={a.type === "mis" && fmt?.color ? fmt.color : t.color}
      title={a.title}
      subtitle={(tag ? tag + " · " : "") + agendaWhen(a)}
      badge={`${(a.items || []).length} cantos`}
    />
  );
}
