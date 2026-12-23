import { useSearchParams } from "react-router-dom";
import Page from "../components/layout/Page";
import AgendaCard from "../components/agenda/AgendaCard";
import Empty from "../components/ui/Empty";
import { AGENDA_TYPES } from "../config/constants";
import { useData } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { useToast, useConfirm } from "../context/ToastContext";
import { COL } from "../config/constants";
import { update } from "../services/firestore";
import "../styles/actions.css";
import useNow from "../hooks/useNow";
import { groupOf } from "../lib/agenda";
import { expiresAt, isPast } from "../lib/dates";

export default function HistoryPage() {
  const tipo = useSearchParams()[0].get("tipo") || "all";
  const { agendas } = useData();
  const { isAdmin } = useAuth();
  const toast = useToast(),
    ask = useConfirm();
  useNow();

  const restore = async (a) => {
    const until = new Date(expiresAt(a, Date.now())).toLocaleString("es", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "numeric",
      minute: "2-digit",
    });
    const ok = await ask({
      title: "¿Restablecer esta agenda?",
      message: `“${a.title}” volverá a mostrarse en Inicio y pasará sola al historial el ${until}.`,
      confirmLabel: "Restablecer",
      danger: false,
    });
    if (!ok) return;
    try {
      await update(COL.agendas, a.id, {
        archivedAt: null,
        restoredAt: Date.now(),
      });
      toast("Agenda restablecida", "success");
    } catch {
      toast("No se pudo restablecer la agenda");
    }
  };
  const list = agendas
    .filter(
      (a) =>
        isPast(a) &&
        (tipo === "all" ||
          (tipo === "mix" ? a.type === "mix" : groupOf(a) === tipo)),
    )
    .sort((x, y) => new Date(y.dateTime) - new Date(x.dateTime));
  return (
    <Page
      title={AGENDA_TYPES[tipo]?.past || "Todo lo pasado"}
      subtitle="Se conservan los últimos 3 meses"
      back
    >
      {list.map((a) => (
        <div className={isAdmin ? "hist-item adm" : "hist-item"} key={a.id}>
          <AgendaCard agenda={a} showType />
          {isAdmin && (
            <button
              type="button"
              className="hist-restore"
              onClick={() => restore(a)}
              aria-label={`Restablecer “${a.title}” a las activas`}
            >
              ↺ Restablecer
            </button>
          )}
        </div>
      ))}
      {!list.length && (
        <Empty>No hay agendas pasadas en los últimos 3 meses.</Empty>
      )}
    </Page>
  );
}
