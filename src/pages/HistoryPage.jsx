import { useSearchParams } from "react-router-dom";
import Page from "../components/layout/Page";
import AgendaCard from "../components/agenda/AgendaCard";
import Empty from "../components/ui/Empty";
import { AGENDA_TYPES } from "../config/constants";
import { useData } from "../context/DataContext";
import useNow from "../hooks/useNow";
import { groupOf } from "../lib/agenda";
import { isPast } from "../lib/dates";

export default function HistoryPage() {
  const tipo = useSearchParams()[0].get("tipo") || "all";
  const { agendas } = useData();
  useNow();
  const list = agendas.filter(a => isPast(a.dateTime) && (tipo === "all" || groupOf(a) === tipo)).sort((x, y) => new Date(y.dateTime) - new Date(x.dateTime));
  return (
    <Page title={AGENDA_TYPES[tipo]?.past || "Todo lo pasado"} subtitle="Se conservan los últimos 3 meses" back>
      {list.map(a => <AgendaCard key={a.id} agenda={a} showType />)}
      {!list.length && <Empty>No hay agendas pasadas en los últimos 3 meses.</Empty>}
    </Page>
  );
}