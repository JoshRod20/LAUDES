import ListCard from "../ui/ListCard";
import { AGENDA_TYPES } from "../../config/constants";
import { agendaWhen } from "../../lib/dates";

export default function AgendaCard({ agenda: a, showType }) {
  const t = AGENDA_TYPES[a.type] || AGENDA_TYPES.mis;
  return <ListCard to={`/agenda/${a.id}`} border={t.color} title={a.title} subtitle={(showType && a.type !== "mis" ? t.label + " · " : "") + agendaWhen(a)} badge={`${(a.items || []).length} cantos`} />;
}
