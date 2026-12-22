import Page from "../components/layout/Page";
import EventCard from "../components/calendar/EventCard";
import SortableEvents from "../components/calendar/SortableEvents";
import NoticeCard from "../components/notices/NoticeCard";
import PushCard from "../components/notices/PushCard";
import Button from "../components/ui/Button";
import Empty from "../components/ui/Empty";
import { COL } from "../config/constants";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast, useConfirm } from "../context/ToastContext";
import { sortEvents } from "../lib/events";
import { remove, saveEventOrder, update } from "../services/firestore";

/** Calendario y avisos en una sola pantalla: botones arriba; Actividades y Avisos abajo, en zonas separadas. */
export default function CalendarPage() {
  const { events, notices } = useData();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const ask = useConfirm();
  const sorted = sortEvents(events);
  const pinned = sorted.filter((e) => e.pinned);
  const rest = sorted.filter((e) => !e.pinned);
  // Al fijar, la actividad entra al final de las fijadas
  const togglePin = (e) =>
    (e.pinned
      ? update(COL.events, e.id, { pinned: false })
      : saveEventOrder([...pinned.map((x) => x.id), e.id], e.id)
    ).catch(() => toast("No se pudo guardar"));
  const delEvent = async (e) => {
    if (
      !(await ask({
        title: "¿Eliminar esta actividad?",
        message: "Esta acción no se puede deshacer.",
        confirmLabel: "Eliminar",
      }))
    )
      return;
    remove(COL.events, e.id).catch(() => toast("No se pudo eliminar"));
  };
  const toggleNoticePin = (n) =>
    update(COL.notices, n.id, { pinned: !n.pinned }).catch(() =>
      toast("No se pudo guardar"),
    );
  const delNotice = async (n) => {
    if (
      !(await ask({
        title: "¿Eliminar este aviso?",
        message: "Esta acción no se puede deshacer.",
        confirmLabel: "Eliminar",
      }))
    )
      return;
    remove(COL.notices, n.id).catch(() => toast("No se pudo eliminar"));
  };

  return (
    <Page title="Calendario" subtitle="Actividades y avisos del coro">
      {isAdmin && (
        <div className="topbtns">
          <Button to="/admin/evento/nuevo">+ Actividad</Button>
          <Button to="/admin/aviso/nuevo" variant="alt">
            + Aviso
          </Button>
        </div>
      )}

      <PushCard hideWhenOn />

      <section className="zone">
        <h2>Actividades</h2>
        <SortableEvents
          events={pinned}
          admin={isAdmin}
          onPin={togglePin}
          onDelete={delEvent}
        />
        {rest.map((e) => (
          <EventCard
            key={e.id}
            event={e}
            admin={isAdmin}
            onPin={() => togglePin(e)}
            onDelete={() => delEvent(e)}
          />
        ))}
        {!sorted.length && <Empty>No hay actividades en el calendario.</Empty>}
      </section>

      <section className="zone zone-notices">
        <h2>Avisos</h2>
        {notices.map((n) => (
          <NoticeCard
            key={n.id}
            notice={n}
            admin={isAdmin}
            onPin={() => toggleNoticePin(n)}
            onDelete={() => delNotice(n)}
          />
        ))}
        {!notices.length && <Empty>No hay avisos.</Empty>}
      </section>
    </Page>
  );
}
